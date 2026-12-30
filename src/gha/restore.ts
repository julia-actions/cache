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
