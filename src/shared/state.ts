import * as core from '@actions/core';
import type { Inputs } from './inputs.js';
import type { CacheSetup } from './setup.js';

    core.saveState('cache-paths', JSON.stringify(cachePaths));
    core.saveState('cache-key', key);
    core.saveState('restore-key', restoreKey);
    core.saveState('depot', depotPath);
    core.saveState('cache-registries', cacheRegistries.toString());
    core.saveState('save-always', saveAlways.toString());

    const cachePathsJson = core.getState('cache-paths');
    const cacheKey = core.getState('cache-key');
    const restoreKey = core.getState('restore-key');
    const saveAlways = core.getState('save-always') === 'true';
    const cacheMatchedKey = core.getState('cache-matched-key');
