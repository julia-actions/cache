import * as core from '@actions/core';
import path from 'path';
import { spawn } from 'child_process';
import type { Writable } from 'stream';
import { Storage as GoogleCloudStorage } from '@google-cloud/storage';
import { getErrorMessage } from '../shared/errors.js';
import { isZstdAvailable } from './compression.js';
import type { GcpPostState } from './inputs.js';

interface StreamSaveOptions {
    outStream: Writable;
    compressCmd: string;
    compressArgs: string[];
    cwd: string;
    excludePaths: string[];
    includePaths: string[];
}

function streamSave({ outStream, compressCmd, compressArgs, cwd, excludePaths, includePaths }: StreamSaveOptions): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        const tarArgs = ['-cf', '-', ...excludePaths, ...includePaths];
        const tarProc = spawn('tar', tarArgs, { cwd, stdio: ['ignore', 'pipe', 'inherit'] });

        const compressProc = spawn(compressCmd, compressArgs, { stdio: ['pipe', 'pipe', 'inherit'] });

        let errorOccurred = false;
        const onError = (err: Error): void => {
            if (!errorOccurred) {
                errorOccurred = true;
                tarProc.kill();
                compressProc.kill();
                outStream.destroy(err);
                reject(err);
            }
        };

        tarProc.on('error', onError);
        compressProc.on('error', onError);
        outStream.on('error', onError);

        tarProc.on('close', (code) => {
            if (code !== 0 && !errorOccurred) {
                onError(new Error(`tar process failed with exit code ${code}`));
            }
        });

        compressProc.on('close', (code) => {
            if (code !== 0 && !errorOccurred) {
                onError(new Error(`${compressCmd} process failed with exit code ${code}`));
            }
        });

        outStream.on('finish', () => {
            if (!errorOccurred) resolve();
        });

        tarProc.stdout.pipe(compressProc.stdin);
        compressProc.stdout.pipe(outStream);
    });
}

// Returns whether a new cache was saved.
export async function saveToGcs(
    cachePaths: string[],
    cacheKey: string,
    restoreKey: string,
    { gcpBucket, useZstd }: GcpPostState,
): Promise<boolean> {
    let cacheSaved = false;
    if (useZstd && !isZstdAvailable()) {
        throw new Error("zstd is not available on this runner. Please install zstd or set `gcp-compression: 'gzip'` to use gzip compression.");
    }
    // Save the cache to Google Cloud Storage
    core.info(`Saving cache to GCS with key: ${cacheKey}`);
    try {
        const depotPath = core.getState('depot');
        const cwd = process.platform === 'win32' && depotPath ? depotPath.split(':')[0] + ':/' : '/';
        const excludePaths = cachePaths.filter(p => p.startsWith('!')).map(p => {
            const rel = path.relative(cwd, p.slice(1));
            return `--exclude=${process.platform === 'win32' ? rel.replace(/\\/g, '/') : rel}`;
        });
        const includePaths = cachePaths.filter(p => !p.startsWith('!')).map(p => {
            const rel = path.relative(cwd, p);
            return process.platform === 'win32' ? rel.replace(/\\/g, '/') : rel;
        });

        const compressCmd = useZstd ? 'zstd' : 'gzip';
        const compressArgs = useZstd ? ['-T0'] : ['-c'];
        const ext = useZstd ? '.tar.zst' : '.tar.gz';

        const storage = new GoogleCloudStorage();
        const bucket = storage.bucket(gcpBucket);

        const exactFile = bucket.file(`${cacheKey}${ext}`);
        const outStream = exactFile.createWriteStream({
            metadata: {
                contentType: useZstd ? 'application/zstd' : 'application/gzip'
            }
        });

        core.info(`Streaming tar + ${useZstd ? 'zstd' : 'gzip'} directly to GCS (${cacheKey}${ext})...`);
        await streamSave({ outStream, compressCmd, compressArgs, cwd, excludePaths, includePaths });

        if (restoreKey !== cacheKey) {
            core.info(`Copying cache to restore key: ${restoreKey}${ext}`);
            const restoreFile = bucket.file(`${restoreKey}${ext}`);
            await exactFile.copy(restoreFile);
        }

        core.info('Cache saved to GCS successfully');
        cacheSaved = true;
    } catch (error) {
        core.warning(`Failed to save cache to GCS: ${getErrorMessage(error)}`);
    }
    return cacheSaved;
}
