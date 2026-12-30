import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as cache from '@actions/cache';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn, execSync } from 'child_process';
import type { ChildProcess } from 'child_process';
import type { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { Storage as GoogleCloudStorage } from '@google-cloud/storage';
import { parseDeleteOldCachesMode } from './delete-old-caches.js';

async function run() {
    try {
        // Get inputs

        // Save state for post action

        // Restore cache
        let cacheHit = '';
        let restoreComplete = true;
        if (cachePaths.length > 0) {
            if (gcpBucket) {
            } else {
            }
        }

    } catch (error) {
        core.setFailed(getErrorMessage(error));
    }
}

run();
