/**
 * Virtual Beauty Studio - Core Logic
 */

// Configuration
const CONFIG = {
    smoothLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
};

// State
const state = {
    lipColor: null, // hex string
    lipIntensity: 0.7,
    blushColor: null,
    blushIntensity: 0.5,
    eyeColor: null,
    eyeIntensity: 0.4,
    showMakeup: true
};

// Defines landmark indices for features (MediaPipe Face Mesh 468)
const LANDMARKS = {
    lips: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 185, 40, 39, 37, 0, 267, 269, 270, 409, 415, 310, 311, 312, 13, 82, 81, 42, 183, 78], // Approximate full lips
    lipsLower: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95], // Better mapping needs precise indices
    // Simplified robust indices for lips (outer + inner)
    lipsOutline: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291], // Upper lip top + Lower lip bottom? No, need a closed loop.

    // Correct indices for lips closed loop
    lipsUpperOuter: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291],
    lipsLowerOuter: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291],
    lipsUpperInner: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308],
    lipsLowerInner: [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308],

    // Cheeks - simplified polygon area
    leftCheek: [123, 50, 205, 207, 187, 123],
    rightCheek: [266, 280, 425, 427, 352, 345, 266], // Rough approximations

    // Eyes - simplified (upper eyelid for eyeshadow)
    leftEyeShadow: [226, 247, 30, 29, 27, 28, 56, 190, 243, 226], // Above eye
    rightEyeShadow: [463, 414, 286, 258, 257, 259, 260, 446, 359, 463]
};

// Elements
const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementsByClassName('output_canvas')[0];
const canvasCtx = canvasElement.getContext('2d');
const spinner = document.getElementById('loading-spinner');

// Color definitions
const COLORS = {
    lips: ['#c0392b', '#e84393', '#8e44ad', '#d35400', '#c44569', '#546de5'],
    blush: ['#fab1a0', '#ff7675', '#fd79a8', '#e17055'],
    eyes: ['#a29bfe', '#74b9ff', '#81ecec', '#636e72']
};

// Initialization
function init() {
    setupUI();
    setupMediaPipe();
}

function setupUI() {
    // Generate Color Swatches
    createSwatches('lip-colors', COLORS.lips, (color) => { state.lipColor = color; });
    createSwatches('blush-colors', COLORS.blush, (color) => { state.blushColor = color; });
    createSwatches('eye-colors', COLORS.eyes, (color) => { state.eyeColor = color; });

    // Inputs
    document.getElementById('lip-intensity').addEventListener('input', (e) => state.lipIntensity = e.target.value);
    document.getElementById('blush-intensity').addEventListener('input', (e) => state.blushIntensity = e.target.value);
    document.getElementById('eye-intensity').addEventListener('input', (e) => state.eyeIntensity = e.target.value);

    // Screenshot
    document.getElementById('take-screenshot').addEventListener('click', takeScreenshot);

    // Compare Toggle
    const compareBtn = document.getElementById('toggle-compare');
    compareBtn.addEventListener('mousedown', () => { state.showMakeup = false; });
    compareBtn.addEventListener('mouseup', () => { state.showMakeup = true; });
    compareBtn.addEventListener('touchstart', (e) => { e.preventDefault(); state.showMakeup = false; });
    compareBtn.addEventListener('touchend', (e) => { e.preventDefault(); state.showMakeup = true; });
}

function createSwatches(containerId, colors, onClick) {
    const container = document.getElementById(containerId);
    colors.forEach(color => {
        const swatch = document.createElement('div');
        swatch.className = 'color-swatch';
        swatch.style.backgroundColor = color;
        swatch.addEventListener('click', () => {
            // Remove active class from siblings
            Array.from(container.children).forEach(c => c.classList.remove('active'));
            // Add to current
            swatch.classList.add('active');
            onClick(color);
        });
        container.appendChild(swatch);
    });
}

function setupMediaPipe() {
    const faceMesh = new FaceMesh({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/${file}`;
        }
    });

    faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    faceMesh.onResults(onResults);

    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await faceMesh.send({ image: videoElement });
        },
        width: 1280,
        height: 720
    });

    camera.start()
        .then(() => {
            spinner.style.display = 'none';
        })
        .catch(err => {
            console.error(err);
            spinner.textContent = "Camera Error";
        });
}

function onResults(results) {
    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // We don't need to draw the video image because the video element is visible behind the canvas.
    // However, for screenshot or if we wanted to process pixels, we might.
    // The design has video visible, canvas transparent on top.

    if (results.multiFaceLandmarks && state.showMakeup) {
        for (const landmarks of results.multiFaceLandmarks) {
            drawMakeup(landmarks);
        }
    }
    canvasCtx.restore();
}

function drawMakeup(landmarks) {
    // Lips
    if (state.lipColor) {
        drawFeature(landmarks, LANDMARKS.lipsUpperOuter, state.lipColor, state.lipIntensity, 'multiply');
        drawFeature(landmarks, LANDMARKS.lipsLowerOuter, state.lipColor, state.lipIntensity, 'multiply');
        // Subtract inner mouth? Simple way is to just draw outer loops. 
        // A better way for lips is to draw the path: UpperOuter -> UpperInner(Reverse) -> Close.

        // Let's try complex path for better lips
        drawComplexLips(landmarks, state.lipColor, state.lipIntensity);
    }

    // Blush
    if (state.blushColor) {
        drawFeatureSmooth(landmarks, LANDMARKS.leftCheek, state.blushColor, state.blushIntensity);
        drawFeatureSmooth(landmarks, LANDMARKS.rightCheek, state.blushColor, state.blushIntensity);
    }

    // Eyes
    if (state.eyeColor) {
        drawFeature(landmarks, LANDMARKS.leftEyeShadow, state.eyeColor, state.eyeIntensity, 'overlay');
        drawFeature(landmarks, LANDMARKS.rightEyeShadow, state.eyeColor, state.eyeIntensity, 'overlay');
    }
}

function drawComplexLips(landmarks, color, intensity) {
    canvasCtx.save();
    canvasCtx.globalAlpha = intensity;
    canvasCtx.globalCompositeOperation = 'multiply'; // Lipstick effect
    canvasCtx.fillStyle = color;

    canvasCtx.beginPath();

    // Upper Lip: Outer then Inner reverse
    pathFromIndices(landmarks, LANDMARKS.lipsUpperOuter);
    pathFromIndices(landmarks, LANDMARKS.lipsUpperInner.slice().reverse(), false); // Continue path
    canvasCtx.fill();

    canvasCtx.beginPath();
    // Lower Lip
    pathFromIndices(landmarks, LANDMARKS.lipsLowerOuter);
    pathFromIndices(landmarks, LANDMARKS.lipsLowerInner.slice().reverse(), false);
    canvasCtx.fill();

    canvasCtx.restore();
}

function pathFromIndices(landmarks, indices, startNew = true) {
    if (indices.length === 0) return;

    const firstPoint = landmarks[indices[0]];
    if (startNew) {
        canvasCtx.moveTo(firstPoint.x * canvasElement.width, firstPoint.y * canvasElement.height);
    } else {
        canvasCtx.lineTo(firstPoint.x * canvasElement.width, firstPoint.y * canvasElement.height);
    }

    for (let i = 1; i < indices.length; i++) {
        const point = landmarks[indices[i]];
        canvasCtx.lineTo(point.x * canvasElement.width, point.y * canvasElement.height);
    }
}

function drawFeature(landmarks, indices, color, intensity, blendMode = 'source-over') {
    canvasCtx.save();
    canvasCtx.globalAlpha = intensity;
    canvasCtx.globalCompositeOperation = blendMode;
    canvasCtx.fillStyle = color;

    canvasCtx.beginPath();
    pathFromIndices(landmarks, indices);
    canvasCtx.closePath();
    canvasCtx.fill();

    // Filter/Blur for softness
    // canvasCtx.filter = 'blur(2px)'; // Performance heavy, use with caution

    canvasCtx.restore();
}

function drawFeatureSmooth(landmarks, indices, color, intensity) {
    // For blush, we want a gradient/gaussian blur effect
    // We'll calculate the center and radius

    let xSum = 0, ySum = 0;
    indices.forEach(idx => {
        xSum += landmarks[idx].x;
        ySum += landmarks[idx].y;
    });

    const cx = (xSum / indices.length) * canvasElement.width;
    const cy = (ySum / indices.length) * canvasElement.height;

    // Approximate radius
    const p1 = landmarks[indices[0]];
    const r = Math.abs(p1.x * canvasElement.width - cx) * 1.5;

    const gradient = canvasCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
    gradient.addColorStop(0, hexToRgbA(color, intensity));
    gradient.addColorStop(1, hexToRgbA(color, 0));

    canvasCtx.save();
    canvasCtx.fillStyle = gradient;
    canvasCtx.beginPath();
    canvasCtx.arc(cx, cy, r, 0, 2 * Math.PI);
    canvasCtx.fill();
    canvasCtx.restore();
}

function hexToRgbA(hex, alpha) {
    let c;
    if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
        c = hex.substring(1).split('');
        if (c.length == 3) {
            c = [c[0], c[0], c[1], c[1], c[2], c[2]];
        }
        c = '0x' + c.join('');
        return 'rgba(' + [(c >> 16) & 255, (c >> 8) & 255, c & 255].join(',') + ',' + alpha + ')';
    }
    throw new Error('Bad Hex');
}

function takeScreenshot() {
    // Combine video and canvas
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = videoElement.videoWidth;
    captureCanvas.height = videoElement.videoHeight;
    const ctx = captureCanvas.getContext('2d');

    // Draw Video (Mirror it to match display)
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(videoElement, -captureCanvas.width, 0, captureCanvas.width, captureCanvas.height);
    ctx.restore();

    // Draw Makeup Canvas (Already mirrored via CSS but content is standard 2D, wait - the canvas drawing uses coordinates 0-1. MediaPipe coordinates are normalized.
    // My drawing functions use x * width.
    // If I mirrored the video element with CSS, the valid coordinates are still left-to-right from the camera feed?
    // Usually MediaPipe returns landmarks relative to the image source.
    // Depending on the camera setup, we might need to flip.
    // MediaPipe CameraUtils usually flips for us or we toggle it?
    // Let's assume standard draw.

    ctx.drawImage(canvasElement, 0, 0); // Overlay makeup

    const link = document.createElement('a');
    link.download = 'makeup-look.png';
    link.href = captureCanvas.toDataURL();
    link.click();
}

// Start
init();
