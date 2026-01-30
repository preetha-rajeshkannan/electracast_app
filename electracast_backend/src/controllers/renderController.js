const ffmpeg = require('fluent-ffmpeg');
const ffmpegStatic = require('ffmpeg-static');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const crypto = require('crypto');

// Set ffmpeg path
ffmpeg.setFfmpegPath(ffmpegStatic);

/**
 * Downloads a file to a local temporary path
 */
const downloadFile = async (url, localPath) => {
    const writer = fs.createWriteStream(localPath);
    const response = await axios({
        url,
        method: 'GET',
        responseType: 'stream',
        timeout: 30000
    });

    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
    });
};

/**
 * Generates an audiogram video from audio and image
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
exports.generateAudiogram = async (req, res) => {
    const tempFiles = [];
    try {
        const {
            audioUrl,
            coverImage,
            title,
            clipStart = 0,
            duration = 60,
            videoFormat = 'horizontal',
            waveformStyle = 'line'
        } = req.body;

        if (!audioUrl || !coverImage) {
            return res.status(400).json({ success: false, message: 'Audio URL and Cover Image are required' });
        }

        const outputId = crypto.randomUUID();
        const baseDir = path.join(__dirname, '../../public/audiograms');
        const tempDir = path.join(__dirname, '../../temp');

        // Ensure directories exist
        [baseDir, tempDir].forEach(dir => {
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        });

        const localAudioPath = path.join(tempDir, `${outputId}_audio.mp3`);
        const localImagePath = path.join(tempDir, `${outputId}_image.jpg`);
        const outputPath = path.join(baseDir, `${outputId}.mp4`);
        const publicUrl = `${req.protocol}://${req.get('host')}/audiograms/${outputId}.mp4`;

        // 1. Download assets locally (FFmpeg handles local files much better on Windows)
        console.log(`Downloading assets for audiogram ${outputId}...`);
        try {
            await Promise.all([
                downloadFile(audioUrl, localAudioPath),
                downloadFile(coverImage, localImagePath)
            ]);
            tempFiles.push(localAudioPath, localImagePath);
        } catch (downloadErr) {
            console.error('Download failed:', downloadErr.message);
            return res.status(500).json({ success: false, message: 'Failed to download media assets', error: downloadErr.message });
        }

        console.log(`Starting FFmpeg render: ${outputId} (${videoFormat}, ${waveformStyle})`);

        // Video dimensions based on format
        let width = 1280;
        let height = 720;
        if (videoFormat === 'vertical') {
            width = 720;
            height = 1280;
        }

        // Waveform mapping
        let waveMode = 'line';
        if (waveformStyle === 'bars') waveMode = 'p2p';
        if (waveformStyle === 'pulse') waveMode = 'cline';
        if (waveformStyle === 'dots') waveMode = 'point';

        const command = ffmpeg()
            .input(localImagePath)
            .inputOptions(['-loop 1'])
            .input(localAudioPath)
            .seekInput(clipStart / 1000) // Convert ms to seconds
            .duration(duration)
            .complexFilter([
                // Scale and crop image to fit format
                {
                    filter: 'scale',
                    options: `${width}:${height}:force_original_aspect_ratio=increase`,
                    inputs: '0:v',
                    outputs: 'scaled'
                },
                {
                    filter: 'crop',
                    options: `${width}:${height}`,
                    inputs: 'scaled',
                    outputs: 'bg'
                },
                // Generate waveform
                {
                    filter: 'showwaves',
                    options: {
                        s: `${width}x${Math.round(height * 0.3)}`,
                        mode: waveMode,
                        colors: 'white',
                        rate: 25
                    },
                    inputs: '1:a',
                    outputs: 'wave'
                },
                // Overlay waveform
                {
                    filter: 'overlay',
                    options: {
                        x: 0,
                        y: Math.round(height * 0.6)
                    },
                    inputs: ['bg', 'wave'],
                    outputs: 'v1'
                }
            ])
            .outputOptions([
                '-map [v1]',        // Explicitly map the filtered video stream
                '-map 1:a',         // Map audio from the second input
                '-c:v libx264',    // H.264 video codec
                '-profile:v main',
                '-level:v 3.1',
                '-preset fast',
                '-crf 23',
                '-c:a aac',        // AAC audio codec
                '-b:a 192k',       // 192kbps audio bitrate
                '-pix_fmt yuv420p',// Standard pixel format for mobile playback
                '-shortest'        // End video when audio ends
            ])
            .on('start', (cmd) => {
                console.log('FFmpeg command:', cmd);
            })
            .on('progress', (p) => {
                if (p.percent) {
                    const percentage = Math.round(p.percent);
                    console.log(`Rendering ${outputId}: ${percentage}%`);

                    // Emit progress via Socket.IO
                    const io = req.app.get('io');
                    if (io) {
                        io.emit('audiogramProgress', {
                            outputId,
                            percentage
                        });
                    }
                }
            })
            .on('error', (err) => {
                console.error('FFmpeg error:', err.message);
                // Clean up
                tempFiles.forEach(f => fs.existsSync(f) && fs.unlinkSync(f));
                if (!res.headersSent) {
                    res.status(500).json({ success: false, message: 'Video generation failed', error: err.message });
                }
            })
            .on('end', () => {
                console.log(`Render complete: ${outputId}`);
                // Clean up temp files
                tempFiles.forEach(f => fs.existsSync(f) && fs.unlinkSync(f));
                res.json({
                    success: true,
                    videoUrl: publicUrl,
                    outputId, // Send outputId so frontend can identify the progress events
                    message: 'Audiogram generated successfully'
                });
            });

        command.save(outputPath);

    } catch (error) {
        console.error('Render error:', error);
        // Clean up temp files
        tempFiles.forEach(f => fs.existsSync(f) && fs.unlinkSync(f));
        if (!res.headersSent) {
            res.status(500).json({ success: false, message: 'Internal server error during rendering' });
        }
    }
};
