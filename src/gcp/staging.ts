import * as core from '@actions/core';
import fs from 'fs';
import path from 'path';
import { getErrorMessage } from '../shared/errors.js';

export function lstatOrUndefined(p: string): fs.Stats | undefined {
    try {
        return fs.lstatSync(p);
    } catch {
        return undefined;
    }
}

// Renames src to dst, copying instead when they are on different filesystems
// (e.g. a cache path that is a symlink to another disk).
function renameOrCopy(src: string, dst: string): void {
    try {
        fs.renameSync(src, dst);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EXDEV') throw error;
        fs.cpSync(src, dst, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });
        fs.rmSync(src, { recursive: true, force: true });
    }
}

// Moves what a restore unpacked under src to dst, merging into directories that
// already exist there and replacing files that do.
export function moveInto(src: string, dst: string): void {
    const dstStat = lstatOrUndefined(dst);
    if (dstStat === undefined) {
        renameOrCopy(src, dst);
    } else if (dstStat.isDirectory() && fs.lstatSync(src).isDirectory()) {
        for (const name of fs.readdirSync(src)) {
            moveInto(path.join(src, name), path.join(dst, name));
        }
        fs.rmdirSync(src);
    } else {
        fs.rmSync(dst, { recursive: true, force: true });
        renameOrCopy(src, dst);
    }
}

// A cache path that is a symlink to a directory (e.g. artifacts kept on a larger
// disk) is restored into its target rather than replaced.
export function followDirSymlink(p: string): string {
    if (lstatOrUndefined(p)?.isSymbolicLink() && fs.statSync(p, { throwIfNoEntry: false })?.isDirectory()) {
        return fs.realpathSync(p);
    }
    return p;
}

export const STAGING_PREFIX = '.restore-';
const STALE_STAGING_MS = 6 * 60 * 60 * 1000;

// Removes staging directories left behind by restores that were killed before they
// could clean up (e.g. a cancelled job). Only old ones: several runners can share a
// depot, and a recent one may belong to a restore still in progress. A staging
// directory's own mtime only changes when tar creates its first entry.
export function removeStaleStagingDirs(depotPath: string): void {
    let names: string[];
    try {
        names = fs.readdirSync(depotPath);
    } catch {
        return;
    }
    const cutoff = Date.now() - STALE_STAGING_MS;
    for (const name of names) {
        if (!name.startsWith(STAGING_PREFIX)) continue;
        const dir = path.join(depotPath, name);
        try {
            const stat = fs.lstatSync(dir);
            if (!stat.isDirectory() || stat.mtimeMs > cutoff) continue;
            fs.rmSync(dir, { recursive: true, force: true });
            core.info(`Removed stale restore staging directory ${dir}`);
        } catch (error) {
            core.debug(`Could not remove stale restore staging directory ${dir}: ${getErrorMessage(error)}`);
        }
    }
}
