import * as core from '@actions/core';
import type { Inputs } from './inputs.js';
import type { CacheSetup } from './setup.js';

export function saveSharedState({ cacheRegistries, saveAlways }: Inputs, { depotPath, cachePaths, key, restoreKey }: CacheSetup): void {
    core.saveState('cache-paths', JSON.stringify(cachePaths));
    core.saveState('cache-key', key);
    core.saveState('restore-key', restoreKey);
    core.saveState('depot', depotPath);
    core.saveState('cache-registries', cacheRegistries.toString());
    core.saveState('save-always', saveAlways.toString());
}

export interface SharedPostState {
    cachePathsJson: string;
    cacheKey: string;
    restoreKey: string;
    saveAlways: boolean;
    cacheMatchedKey: string;
}

export function getSharedPostState(): SharedPostState {
    const cachePathsJson = core.getState('cache-paths');
    const cacheKey = core.getState('cache-key');
    const restoreKey = core.getState('restore-key');
    const saveAlways = core.getState('save-always') === 'true';
    const cacheMatchedKey = core.getState('cache-matched-key');
    return { cachePathsJson, cacheKey, restoreKey, saveAlways, cacheMatchedKey };
}
