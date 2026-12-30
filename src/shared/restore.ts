import * as core from '@actions/core';
import * as exec from '@actions/exec';
import fs from 'fs';
import { getErrorMessage } from './errors.js';
import type { Inputs } from './inputs.js';
import type { CacheSetup } from './setup.js';

export interface RestoreResult {
    cacheHit: string;
    // Whether the depot is in a consistent state, i.e., the restore either completed or
    // did not start. Only then may the post step save it: if restoring failed, or if the job
    // gets cancelled while restoring, the depot may contain partially extracted files, and
    // saving it would poison the cache for later runs.
    restoreComplete: boolean;
}

export async function finishRestore(
    { cacheRegistries }: Inputs,
    { depotPath, registriesPath }: CacheSetup,
    { cacheHit, restoreComplete }: RestoreResult,
): Promise<void> {
    if (restoreComplete) {
        core.saveState('restore-complete', 'true');
    }

    core.setOutput('cache-hit', cacheHit);

    // Create depot directory if it doesn't exist.
    // We do this even if the cache wasn't restored, as this signals that this action ran
    // which other Julia actions to check, e.g.
    //  https://github.com/julia-actions/julia-buildpkg/pull/41
    if (!fs.existsSync(depotPath)) {
        fs.mkdirSync(depotPath, { recursive: true });
        core.info(`Created depot directory: ${depotPath}`);
    }

    // List depot directory sizes
    try {
        await exec.exec('bash', ['-c', `du -shc ${depotPath}/* 2>/dev/null || true`]);
    } catch (error) {
        // Ignore errors from du command
    }

    // issue https://github.com/julia-actions/cache/issues/110
    // Pkg may not run `Registry.update()` if a manifest exists, which may exist because of a
    // `Pkg.dev` call or because one is added to the repo. So be safe and update cached registries here.
    // Older (~v1.0) versions of julia that don't have `Pkg.Registry.update()` seem to always update registries in
    // Pkg operations. So this is only necessary for newer julia versions.
    if (cacheRegistries && fs.existsSync(registriesPath)) {
        const registriesContent = fs.readdirSync(registriesPath);
        if (registriesContent.length > 0) {
            core.info('Registries directory exists and is non-empty. Updating any registries');
            try {
                await exec.exec('julia', ['-e', 'import Pkg; isdefined(Pkg, :Registry) && Pkg.Registry.update();']);
            } catch (error) {
                core.warning(`Failed to update registries: ${getErrorMessage(error)}`);
            }
        } else {
            core.info('Registries directory does not exist or is empty. Skipping registry update');
        }
    }
}
