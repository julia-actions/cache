import * as core from '@actions/core';

export interface Inputs {
    cacheName: string;
    includeMatrix: boolean;
    depot: string;
    cacheArtifacts: boolean;
    cachePackages: boolean;
    cacheRegistries: boolean;
    cacheCompiled: boolean;
    cacheScratchspaces: boolean;
    cacheLogs: boolean;
    cacheObjcache: boolean;
    saveAlways: boolean;
    keyPrefix: string;
}

export function getInputs(): Inputs {
    const cacheName = core.getInput('cache-name');
    const includeMatrix = core.getInput('include-matrix') === 'true';
    const depot = core.getInput('depot');
    const cacheArtifacts = core.getInput('cache-artifacts') === 'true';
    const cachePackages = core.getInput('cache-packages') === 'true';
    const cacheRegistries = core.getInput('cache-registries') === 'true';
    const cacheCompiled = core.getInput('cache-compiled') === 'true';
    const cacheScratchspaces = core.getInput('cache-scratchspaces') === 'true';
    const cacheLogs = core.getInput('cache-logs') === 'true';
    const cacheObjcache = core.getInput('cache-objcache') === 'true';
    const saveAlways = core.getInput('save-always') === 'true';
    const keyPrefix = core.getInput('key-prefix');
    return {
        cacheName,
        includeMatrix,
        depot,
        cacheArtifacts,
        cachePackages,
        cacheRegistries,
        cacheCompiled,
        cacheScratchspaces,
        cacheLogs,
        cacheObjcache,
        saveAlways,
        keyPrefix,
    };
}
