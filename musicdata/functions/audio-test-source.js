const { createReadStream } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { demuxProbe, StreamType } = require('@discordjs/voice');

const audioTestPath = join(tmpdir(), 'yanineko-audiotest.webm');

async function openAudioTestSource(mode, signal) {
    const stream = createReadStream(audioTestPath, { signal, highWaterMark: 4096 });
    if (mode === 'reencode') return { stream, type: StreamType.Arbitrary };

    try {
        const probe = await demuxProbe(stream, 65536);
        if (probe.type !== StreamType.WebmOpus) {
            probe.stream.destroy();
            throw new Error('The local test file must be stereo 48 kHz WebM/Opus.');
        }
        return probe;
    } catch (error) {
        stream.destroy();
        throw error;
    }
}

module.exports = { audioTestPath, openAudioTestSource };
