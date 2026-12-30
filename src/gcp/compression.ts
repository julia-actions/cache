type GcpCompression = 'zstd' | 'gzip';

function isZstdAvailable(): boolean {
    try {
        execSync('zstd --version', { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
}

function parseGcpCompressionInput(inputVal: string): GcpCompression {
    if (!inputVal || inputVal.trim() === '') {
        return 'zstd';
    }
    const val = inputVal.trim().toLowerCase();
    if (val === 'zstd' || val === 'gzip') {
        return val;
    }
    throw new Error(`Invalid compression value for input 'gcp-compression': '${inputVal}'. Expected 'zstd' or 'gzip'.`);
}
