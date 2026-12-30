import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as cache from '@actions/cache';
import path from 'path';
import { spawn, execSync } from 'child_process';
import { fileURLToPath } from 'url';
import type { Writable } from 'stream';
import { Storage as GoogleCloudStorage } from '@google-cloud/storage';
import { DeleteOldCachesMode, parseDeleteOldCachesMode } from './delete-old-caches.js';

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
