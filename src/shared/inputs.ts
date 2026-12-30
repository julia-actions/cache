import * as core from '@actions/core';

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
