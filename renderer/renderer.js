'use strict';

const CIRCUMFERENCE = 2 * Math.PI * 70; // r=70 matches SVG circle

let currentOutputPath = null;
let isTranscribing = false;

// ── Screen management ───────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ── ffmpeg startup check ────────────────────────────────────────
window.api.onFfmpegStatus((ok) => {
  if (!ok) {
    document.getElementById('upload-ui').style.display = 'none';
    document.getElementById('ffmpeg-missing').style.display = 'block';
  }
});

// ── Progress ring setup ─────────────────────────────────────────
const ringFg  = document.querySelector('.ring-fg');
const ringPct = document.querySelector('.ring-pct');

ringFg.style.strokeDasharray  = CIRCUMFERENCE;
ringFg.style.strokeDashoffset = CIRCUMFERENCE;

function setProgress(frac) {
  const clamped = Math.min(Math.max(frac, 0), 1);
  ringFg.style.strokeDashoffset = CIRCUMFERENCE * (1 - clamped);
  ringPct.textContent = Math.round(clamped * 100) + '%';
}

function setStageLabel(text) {
  document.getElementById('stage-label').textContent = text;
}

function resetProgress() {
  setProgress(0);
  setStageLabel('Preparing…');
}

// ── Progress events from Python ─────────────────────────────────
window.api.onProgress((event) => {
  if (!isTranscribing) return; // ignore stale events after cancel

  const { stage } = event;

  if (stage === 'extracting_audio') {
    setStageLabel('Extracting audio…');
    setProgress(0.05);
  } else if (stage === 'loading_model') {
    setStageLabel('Loading Whisper model…');
    setProgress(0.1);
  } else if (stage === 'transcribing') {
    setStageLabel('Transcribing…');
    // reserve 0–10% for setup, 10–100% for transcription
    setProgress(0.1 + (event.progress || 0) * 0.9);
  } else if (stage === 'done') {
    isTranscribing = false;
    currentOutputPath = event.output;
    document.getElementById('output-path').textContent = event.output;
    showScreen('done');
  } else if (stage === 'error') {
    isTranscribing = false;
    resetProgress();
    showScreen('upload');
    // short delay so the screen transition is visible before alert
    setTimeout(() => alert('Transcription error:\n\n' + event.message), 120);
  }
});

// ── Dropzone drag-and-drop ──────────────────────────────────────
const dropzone = document.getElementById('dropzone');

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('dragover');
});

['dragleave', 'dragend'].forEach((type) => {
  dropzone.addEventListener(type, () => dropzone.classList.remove('dragover'));
});

dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file && file.path) handleFile(file.path);
});

// ── Browse button ───────────────────────────────────────────────
document.getElementById('browse-btn').addEventListener('click', async () => {
  const filePath = await window.api.pickVideo();
  if (filePath) handleFile(filePath);
});

// ── Start transcription flow ────────────────────────────────────
async function handleFile(videoPath) {
  // normalise separators for basename extraction on all platforms
  const baseName =
    videoPath.replace(/\\/g, '/').split('/').pop().replace(/\.[^.]+$/, '') + '.txt';

  const outputPath = await window.api.pickSaveLocation(baseName);
  if (!outputPath) return; // user cancelled save dialog

  resetProgress();
  isTranscribing = true;
  showScreen('processing');
  window.api.transcribe(videoPath, outputPath);
}

// ── Cancel ──────────────────────────────────────────────────────
document.getElementById('cancel-btn').addEventListener('click', async () => {
  isTranscribing = false; // stop processing stale events before kill
  await window.api.cancel();
  resetProgress();
  showScreen('upload');
});

// ── Done screen actions ─────────────────────────────────────────
document.getElementById('reveal-btn').addEventListener('click', () => {
  if (currentOutputPath) window.api.reveal(currentOutputPath);
});

document.getElementById('again-btn').addEventListener('click', () => {
  currentOutputPath = null;
  resetProgress();
  showScreen('upload');
});
