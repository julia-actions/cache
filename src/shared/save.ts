import * as core from '@actions/core';
import type { SharedPostState } from './state.js';

export function hasCompleteRestore({ cachePathsJson, cacheKey }: SharedPostState): boolean {
    if (!cachePathsJson || !cacheKey) {
        core.info('No cache state found. Skipping post action.');
        return false;
    }

    // Never save a depot that may contain a partially restored cache, e.g., because the
    // job was cancelled while restoring. That would poison the cache for later runs.
    if (core.getState('restore-complete') !== 'true') {
        core.info('Restoring the cache did not complete. Skipping cache save.');
        return false;
    }

    return true;
}

export function shouldSaveCache({ cacheKey, saveAlways, cacheMatchedKey }: SharedPostState): boolean {
    // Determine if we should save the cache
    // - If saveAlways is true, save regardless of job status
    // - Otherwise, only save if the job succeeded
    // Get job status from input (evaluated at post-step time)
    const jobStatus = core.getInput('_job-status') || 'success';
    core.info(`Job status: ${jobStatus}, save-always: ${saveAlways}`);
    const shouldSave = saveAlways || jobStatus === 'success';

    if (!shouldSave) {
        core.info('Job failed and save-always is not enabled. Skipping cache save.');
        return false;
    }

    // Don't save if we got an exact cache hit (cache is already up to date)
    if (cacheMatchedKey === cacheKey) {
        core.info('Cache hit occurred on the exact key, not saving cache.');
        return false;
    }

    return true;
}
