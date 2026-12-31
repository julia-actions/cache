import * as core from '@actions/core';
import * as exec from '@actions/exec';
import path from 'path';
import { fileURLToPath } from 'url';
import { getErrorMessage } from '../shared/errors.js';
import type { GhaPostState } from './inputs.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export enum DeleteOldCachesMode {
    Disabled = 'false',
    Enabled = 'true',
    Required = 'required'
}

export function parseDeleteOldCachesMode(inputValue: string): DeleteOldCachesMode {
    switch (inputValue) {
        case DeleteOldCachesMode.Disabled:
        case DeleteOldCachesMode.Enabled:
        case DeleteOldCachesMode.Required:
            return inputValue;
        default:
            throw new Error(
                `Invalid value for input 'delete-old-caches': '${inputValue}'. Expected 'true', 'false', or 'required'.`
            );
    }
}

export async function deleteOldCaches(
    deleteOldCachesMode: DeleteOldCachesMode,
    { token, repository, ref, defaultBranch }: GhaPostState,
    restoreKey: string,
): Promise<void> {
    const deleteOldCaches = deleteOldCachesMode !== DeleteOldCachesMode.Disabled;
    const requireOldCacheDeletion = deleteOldCachesMode === DeleteOldCachesMode.Required;

    // Check if on default branch
    const isDefaultBranch = ref === `refs/heads/${defaultBranch}`;

    // Run Pkg.gc() and handle old caches using the Julia script
    if (deleteOldCaches && !isDefaultBranch) {
        // GITHUB_ACTION_PATH points to the action root directory
        // __dirname points to dist/post/ when bundled, so go up two levels to get to root
        const actionPath = process.env.GITHUB_ACTION_PATH || path.resolve(__dirname, '..', '..');
        const handleCachesScript = path.join(actionPath, 'handle_caches.jl');
        const allowFailure = (!requireOldCacheDeletion).toString();

        core.info(`Running Pkg.gc() and cleaning up old caches...`);
        core.debug(`Action path: ${actionPath}`);
        core.debug(`Handle caches script: ${handleCachesScript}`);
        try {
            await exec.exec('julia', [
                handleCachesScript,
                'rm',
                repository,
                restoreKey,
                ref,
                allowFailure
            ], {
                env: {
                    ...process.env,
                    GH_TOKEN: token
                }
            });
        } catch (error) {
            if (requireOldCacheDeletion) {
                core.setFailed(`Failed to delete old caches: ${getErrorMessage(error)}`);
                return;
            } else {
                core.warning(`Failed to delete old caches: ${getErrorMessage(error)}`);
            }
        }
    }
}
