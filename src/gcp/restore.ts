import * as core from '@actions/core';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import type { ChildProcess } from 'child_process';
import type { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { Storage as GoogleCloudStorage } from '@google-cloud/storage';
import { getErrorMessage } from '../shared/errors.js';
import type { RestoreResult } from '../shared/restore.js';
import type { CacheSetup } from '../shared/setup.js';
import type { GcpInputs } from './inputs.js';
import { STAGING_PREFIX, followDirSymlink, lstatOrUndefined, moveInto, removeStaleStagingDirs } from './staging.js';

interface StreamGcsRestoreOptions {
    inStream: Readable;
    useZstd: boolean;
    cwd: string;
}

// Resolves once the child process has exited with status 0.
function exited(proc: ChildProcess, name: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        proc.on('error', reject);
        proc.on('close', (code, signal) => {
            if (code === 0) resolve();
            else reject(new Error(`${name} failed with ${signal ? `signal ${signal}` : `exit code ${code}`}`));
        });
    });
}

// Streams a Google Cloud Storage archive through the decompressor and tar into cwd.
// Settles only once the download and both processes have all finished, in whatever
// order: tar exits 0 on an archive cut at a member boundary, so its exit alone does
// not show that the whole archive arrived.
async function streamGcsRestore({ inStream, useZstd, cwd }: StreamGcsRestoreOptions): Promise<void> {
    const decompressCmd = useZstd ? 'zstd' : 'gzip';
    const decompressProc = spawn(decompressCmd, ['-d', '-c'], { stdio: ['pipe', 'pipe', 'inherit'] });
    const tarProc = spawn('tar', ['-xf', '-'], { cwd, stdio: ['pipe', 'inherit', 'inherit'] });

    let firstError: unknown;
    const fail = (error: unknown): void => {
        if (firstError === undefined) {
            firstError = error;
            inStream.destroy();
            decompressProc.kill();
            tarProc.kill();
        }
    };
    await Promise.all([
        pipeline(inStream, decompressProc.stdin),
        pipeline(decompressProc.stdout, tarProc.stdin),
        exited(decompressProc, decompressCmd),
        exited(tarProc, 'tar extraction'),
    ].map(p => p.catch(fail)));
    if (firstError !== undefined) throw firstError;
}

export async function restoreFromGcs(
    { depotPath, cachePaths, key, restoreKey }: CacheSetup,
    { gcpBucket, gcpCompression }: GcpInputs,
): Promise<RestoreResult> {
    let cacheHit = '';
    let restoreComplete = true;
    try {
        const storage = new GoogleCloudStorage();
        const bucket = storage.bucket(gcpBucket);
        const useZstd = gcpCompression === 'zstd';
        const ext = useZstd ? '.tar.zst' : '.tar.gz';
        let restoredKey = '';

        const exactFile = bucket.file(`${key}${ext}`);
        const [exactExists] = await exactFile.exists();

        let fileToStream = null;
        if (exactExists) {
            fileToStream = exactFile;
            restoredKey = key;
        } else {
            const restoreFile = bucket.file(`${restoreKey}${ext}`);
            const [restoreExists] = await restoreFile.exists();
            if (restoreExists) {
                fileToStream = restoreFile;
                restoredKey = restoreKey;
            }
        }

        if (restoredKey && fileToStream) {
            core.info(`Restoring cache from GCS key: ${restoredKey}`);
            // The archive holds the cache paths relative to the filesystem root.
            const root = process.platform === 'win32' ? depotPath.split(':')[0] + ':/' : '/';
            // Unpack into a staging directory inside the depot (so it is on the same
            // filesystem) and only move the cache paths into place once the whole archive
            // has arrived, so a broken stream leaves the depot as it was. If moving fails
            // part-way, restoreComplete stops the post step from saving the depot.
            fs.mkdirSync(depotPath, { recursive: true });
            removeStaleStagingDirs(depotPath);
            const staging = fs.mkdtempSync(path.join(depotPath, STAGING_PREFIX));
            let restoredPaths = 0;
            try {
                const inStream = fileToStream.createReadStream();
                await streamGcsRestore({ inStream, useZstd, cwd: staging });
                for (const p of cachePaths) {
                    if (p.startsWith('!')) continue;
                    const unpacked = path.join(staging, path.relative(root, p));
                    if (lstatOrUndefined(unpacked) === undefined) continue;
                    try {
                        moveInto(unpacked, followDirSymlink(p));
                    } catch (error) {
                        throw new Error(`moving the restored ${p} into place failed, so the depot may be partially restored: ${getErrorMessage(error)}`);
                    }
                    restoredPaths++;
                }
            } finally {
                try {
                    fs.rmSync(staging, { recursive: true, force: true });
                } catch (error) {
                    core.warning(`Could not remove restore staging directory ${staging}: ${getErrorMessage(error)}`);
                }
            }
            if (restoredPaths > 0) {
                cacheHit = restoredKey === key ? 'true' : '';
                core.info(`Cache restored from GCS key: ${restoredKey}`);
                core.saveState('cache-matched-key', restoredKey);
            } else {
                core.warning(`The cache at GCS key ${restoredKey} contains none of the cache paths, so nothing was restored. It may have been saved with a different depot path.`);
            }
        } else {
            core.info('No cache found in GCS');
        }
    } catch (error) {
        restoreComplete = false;
        core.warning(`Failed to restore cache from GCS: ${getErrorMessage(error)}`);
    }
    return { cacheHit, restoreComplete };
}
