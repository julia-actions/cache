import * as core from '@actions/core';
import { getErrorMessage } from './shared/errors.js';
import { getInputs } from './shared/inputs.js';
import { finishRestore } from './shared/restore.js';
import type { RestoreResult } from './shared/restore.js';
import { setUpCache } from './shared/setup.js';
import { saveSharedState } from './shared/state.js';
import { getGhaInputs, saveGhaState } from './gha/inputs.js';
import { restoreFromGha } from './gha/restore.js';
import { getGcpInputs, saveGcpState } from './gcp/inputs.js';
import { restoreFromGcs } from './gcp/restore.js';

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
