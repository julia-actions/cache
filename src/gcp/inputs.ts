import * as core from '@actions/core';
import { isZstdAvailable, parseGcpCompressionInput } from './compression.js';
import type { GcpCompression } from './compression.js';

export interface GcpInputs {
    gcpBucket: string;
    gcpCompression: GcpCompression;
}

export function getGcpInputs(): GcpInputs {
    const gcpBucket = core.getInput('gcp-bucket');
    const gcpCompression = parseGcpCompressionInput(core.getInput('gcp-compression'));

    if (gcpBucket && gcpCompression === 'zstd' && !isZstdAvailable()) {
        throw new Error("zstd is not available on this runner. Please install zstd or set `gcp-compression: 'gzip'` to use gzip compression.");
    }

    return { gcpBucket, gcpCompression };
}

export function saveGcpState({ gcpBucket, gcpCompression }: GcpInputs): void {
    core.saveState('gcp-bucket', gcpBucket);
    core.saveState('gcp-compression', gcpCompression);
}

export interface GcpPostState {
    gcpBucket: string;
    useZstd: boolean;
}

export function getGcpPostState(): GcpPostState {
    const gcpBucket = core.getState('gcp-bucket');
    const gcpCompression = core.getState('gcp-compression');
    const useZstd = gcpCompression === 'zstd';
    return { gcpBucket, useZstd };
}
