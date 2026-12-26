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
        const inputs = getInputs();
        const ghaInputs = getGhaInputs();
        const gcpInputs = getGcpInputs();

        const setup = setUpCache(inputs);

        // Save state for post action
        saveSharedState(inputs, setup);
        saveGhaState(ghaInputs);
        saveGcpState(gcpInputs);

        // Restore cache
        let result: RestoreResult = { cacheHit: '', restoreComplete: true };
        if (setup.cachePaths.length > 0) {
            if (gcpInputs.gcpBucket) {
                result = await restoreFromGcs(setup, gcpInputs);
            } else {
                result = await restoreFromGha(setup);
            }
        }

        await finishRestore(inputs, setup, result);
    } catch (error) {
        core.setFailed(getErrorMessage(error));
    }
}

run();
