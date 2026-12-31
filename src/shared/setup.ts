import * as core from '@actions/core';
import fs from 'fs';
import os from 'os';
import type { Inputs } from './inputs.js';

export interface CacheSetup {
    depotPath: string;
    registriesPath: string;
    cachePaths: string[];
    key: string;
    restoreKey: string;
}

export function setUpCache({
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
    keyPrefix,
}: Inputs): CacheSetup {
    // Determine depot path
    let depotPath;
    if (depot) {
        depotPath = depot;
    } else if (process.env.JULIA_DEPOT_PATH) {
        const delimiter = process.platform === 'win32' ? ';' : ':';
        depotPath = process.env.JULIA_DEPOT_PATH.split(delimiter)[0];
    } else {
        depotPath = '~/.julia';
    }

    // Expand ~ to home directory
    if (depotPath.startsWith('~')) {
        depotPath = depotPath.replace('~', os.homedir());
    }

    // On Windows, replace backslashes with forward slashes
    if (process.platform === 'win32') {
        depotPath = depotPath.replace(/\\/g, '/');
    }

    core.info(`Using depot path: ${depotPath}`);
    core.setOutput('depot', depotPath);

    // Build cache paths
    const cachePaths = [];
    const artifactsPath = `${depotPath}/artifacts`;
    const packagesPath = `${depotPath}/packages`;
    const registriesPath = `${depotPath}/registries`;
    const compiledPath = `${depotPath}/compiled`;
    const scratchspacesPath = `${depotPath}/scratchspaces`;
    const logsPath = `${depotPath}/logs`;
    const objcachePath = `${depotPath}/cache`;

    if (cacheArtifacts) cachePaths.push(artifactsPath);
    if (cachePackages) cachePaths.push(packagesPath);
    if (cacheRegistries) {
        if (fs.existsSync(registriesPath)) {
            core.warning('Julia depot registries already exist. Skipping restoring of cached registries to avoid potential merge conflicts when updating. Please ensure that `julia-actions/cache` precedes any workflow steps which add registries.');
        } else {
            cachePaths.push(registriesPath);
        }
    }
    if (cacheCompiled) cachePaths.push(compiledPath);
    if (cacheScratchspaces) cachePaths.push(scratchspacesPath);
    if (cacheLogs) cachePaths.push(logsPath);
    if (cacheObjcache) cachePaths.push(objcachePath);

    // Exclude stale pidfiles – they are auto-cleaned but should not be cached.
    // Each pattern targets only the specific depth where Julia/Pkg places them.
    // Both .pid and .pidfile extensions are matched for forward-compatibility.
    // Note: @actions/glob does not support brace expansion, so each
    // extension needs its own entry.
    cachePaths.push(`!${depotPath}/artifacts/*.pid`);                     // Pkg artifact locks
    cachePaths.push(`!${depotPath}/artifacts/*.pidfile`);
    cachePaths.push(`!${depotPath}/compiled/v*.*/*.pid`);                 // Julia base precompile locks (UUID-less packages)
    cachePaths.push(`!${depotPath}/compiled/v*.*/*.pidfile`);
    cachePaths.push(`!${depotPath}/compiled/v*.*/*/*.pid`);               // Julia base precompile locks (registry packages)
    cachePaths.push(`!${depotPath}/compiled/v*.*/*/*.pidfile`);
    cachePaths.push(`!${depotPath}/packages/*/*.pid`);                    // Pkg package source locks
    cachePaths.push(`!${depotPath}/packages/*/*.pidfile`);
    cachePaths.push(`!${depotPath}/registries/*/.pid`);                   // Pkg registry locks
    cachePaths.push(`!${depotPath}/registries/*/.pidfile`);
    cachePaths.push(`!${depotPath}/logs/*.pid`);                          // Pkg usage file locks
    cachePaths.push(`!${depotPath}/logs/*.pidfile`);
    // LMDB reader-lock tables are per-machine state and recreated on open.
    cachePaths.push(`!${depotPath}/cache/v*.*/*/lock.mdb`);              // Julia objcache LMDB lock files

    core.setOutput('cache-paths', cachePaths.join('\n'));

    // Generate cache keys
    const runnerOS = core.getInput('_runner-os') || process.env.RUNNER_OS;
    const matrixJson = core.getInput('_matrix-json') || 'null';
    const runId = core.getInput('_github-run-id') || process.env.GITHUB_RUN_ID;
    const runAttempt = core.getInput('_github-run-attempt') || process.env.GITHUB_RUN_ATTEMPT;

    let matrixKey = '';
    // `matrix_key` joins all of matrix keys/values (including nested objects) to ensure that concurrent runs each use a unique cache key.
    // When `matrix` isn't set for the job then `MATRIX_JSON=null`.
    if (includeMatrix && matrixJson !== 'null') {
        try {
            const matrix = JSON.parse(matrixJson);
            const flattenPaths = (obj: Record<string, unknown>, prefix = ''): string[] => {
                const result: string[] = [];
                for (const [key, value] of Object.entries(obj)) {
                    const newKey = prefix ? `${prefix}-${key}` : key;
                    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        result.push(...flattenPaths(value as Record<string, unknown>, newKey));
                    } else {
                        result.push(`${newKey}=${value}`);
                    }
                }
                return result;
            };
            matrixKey = flattenPaths(matrix as Record<string, unknown>).join(';') + ';';
        } catch (e) {
            core.debug(`Failed to parse matrix JSON: ${e}`);
        }
    }

    let restoreKey = `${keyPrefix}${cacheName};os=${runnerOS};${matrixKey}`;
    // URL encode restricted characters
    restoreKey = restoreKey.replace(/,/g, '%2C');

    const key = `${restoreKey}run_id=${runId};run_attempt=${runAttempt}`;

    core.setOutput('restore-key', restoreKey);
    core.setOutput('cache-key', key);
    core.info(`Cache key: ${key}`);
    core.info(`Restore key: ${restoreKey}`);

    return { depotPath, registriesPath, cachePaths, key, restoreKey };
}
