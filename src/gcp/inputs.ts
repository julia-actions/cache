import * as core from '@actions/core';
import { isZstdAvailable, parseGcpCompressionInput } from './compression.js';
import type { GcpCompression } from './compression.js';

    const gcpBucket = core.getInput('gcp-bucket');
    const gcpCompression = parseGcpCompressionInput(core.getInput('gcp-compression'));

    if (gcpBucket && gcpCompression === 'zstd' && !isZstdAvailable()) {
        throw new Error("zstd is not available on this runner. Please install zstd or set `gcp-compression: 'gzip'` to use gzip compression.");
    }

    core.saveState('gcp-bucket', gcpBucket);
    core.saveState('gcp-compression', gcpCompression);

    const gcpBucket = core.getState('gcp-bucket');
    const gcpCompression = core.getState('gcp-compression');
    const useZstd = gcpCompression === 'zstd';
