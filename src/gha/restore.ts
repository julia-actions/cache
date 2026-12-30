import * as core from '@actions/core';
import * as cache from '@actions/cache';
import { getErrorMessage } from '../shared/errors.js';
import type { RestoreResult } from '../shared/restore.js';
import type { CacheSetup } from '../shared/setup.js';

export async function restoreFromGha({ cachePaths, key, restoreKey }: CacheSetup): Promise<RestoreResult> {
    let cacheHit = '';
    let restoreComplete = true;
    try {
        const restoredKey = await cache.restoreCache(cachePaths, key, [restoreKey]);
        if (restoredKey) {
            cacheHit = restoredKey === key ? 'true' : '';
            core.info(`Cache restored from key: ${restoredKey}`);
            core.saveState('cache-matched-key', restoredKey);
        } else {
            core.info('No cache found');
        }
    } catch (error) {
        restoreComplete = false;
        core.warning(`Failed to restore cache: ${getErrorMessage(error)}`);
    }
    return { cacheHit, restoreComplete };
}
