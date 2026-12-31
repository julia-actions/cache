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
        const state = getSharedPostState();
        const ghaState = getGhaPostState();
        const gcpState = getGcpPostState();

        if (!hasCompleteRestore(state)) return;

        const deleteOldCachesMode = parseDeleteOldCachesMode(ghaState.deleteOldCachesState);
        const cachePaths = JSON.parse(state.cachePathsJson) as string[];

        if (!shouldSaveCache(state)) return;

        let cacheSaved = false;
        if (cachePaths.length > 0) {
            if (gcpState.gcpBucket) {
                cacheSaved = await saveToGcs(cachePaths, state.cacheKey, state.restoreKey, gcpState);
            } else {
                cacheSaved = await saveToGha(cachePaths, state.cacheKey);
            }
        }

        if (!cacheSaved) {
            core.info('No new cache was saved. Skipping old cache deletion.');
            return;
        }

        // Old caches are GitHub Actions caches, so there are none to delete when using GCS.
        if (gcpState.gcpBucket) {
            core.info('Saved to Google Cloud Storage. Skipping old cache deletion, which only applies to GitHub Actions caches.');
            return;
        }

        await deleteOldCaches(deleteOldCachesMode, ghaState, state.restoreKey);
    } catch (error) {
        core.warning(`Post action failed: ${getErrorMessage(error)}`);
    }
}

run();
