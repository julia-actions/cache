import * as core from '@actions/core';
import * as cache from '@actions/cache';
import { getErrorMessage } from '../shared/errors.js';

    // Save the cache to GitHub Actions
    core.info(`Saving cache with key: ${cacheKey}`);
    try {
        await cache.saveCache(cachePaths, cacheKey);
        core.info('Cache saved successfully');
        cacheSaved = true;
    } catch (error) {
        if (error instanceof cache.ReserveCacheError) {
            core.info('Cache already exists, skipping save.');
        } else {
            core.warning(`Failed to save cache: ${getErrorMessage(error)}`);
        }
    }
