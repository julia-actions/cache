import * as core from '@actions/core';
import { getErrorMessage } from './shared/errors.js';
import { hasCompleteRestore, shouldSaveCache } from './shared/save.js';
import { getSharedPostState } from './shared/state.js';
import { deleteOldCaches, parseDeleteOldCachesMode } from './gha/delete-old-caches.js';
import { getGhaPostState } from './gha/inputs.js';
import { saveToGha } from './gha/save.js';
import { getGcpPostState } from './gcp/inputs.js';
import { saveToGcs } from './gcp/save.js';

async function run() {
    try {
        // Get state from main action

        const deleteOldCachesMode = parseDeleteOldCachesMode(deleteOldCachesState);
        const cachePaths = JSON.parse(cachePathsJson) as string[];

        let cacheSaved = false;
        if (cachePaths.length > 0) {
            if (gcpBucket) {
            } else {
            }
        }

        if (!cacheSaved) {
            core.info('No new cache was saved. Skipping old cache deletion.');
            return;
        }

    } catch (error) {
        core.warning(`Post action failed: ${getErrorMessage(error)}`);
    }
}

run();
