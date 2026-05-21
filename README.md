# Transcriber

Local video-to-text transcription. Drop a video file, pick where to save the transcript, and walk away. No cloud, no API keys — everything runs on your machine via [faster-whisper](https://github.com/SYSTRAN/faster-whisper).

## Requirements

- **Node.js** 18+ and npm
- **Python** 3.9+
- **ffmpeg** on your system PATH (you already have this installed)

## Install

```bash
git clone <repo> && cd transcriber
npm install

# Create the Python virtual environment
python -m venv .venv

# Activate it
# macOS / Linux:
source .venv/bin/activate
# Windows:
.venv\Scripts\activate

# Install Python dependencies
pip install -r python/requirements.txt
```

## Run

```bash
npm start
```

## Where files are stored on your system

| What | Location | Size | Lifetime |
|---|---|---|---|
| Whisper small model | `~/.cache/huggingface/hub/` | ~480 MB | Persistent — downloaded once, reused forever |
| Project files (code + venv + node_modules) | Wherever you cloned the repo | ~1 GB | Until you delete the folder |
| Extracted audio (temp) | OS temp dir | Varies | Auto-deleted after each run |
| Transcripts | Path you choose in the save dialog | Varies | Kept until you delete them |

On Windows the HuggingFace cache is at `%USERPROFILE%\.cache\huggingface\hub\`.

## First-run note

The very first transcription downloads the Whisper `small` model (~480 MB) from HuggingFace. This happens automatically and may take a few minutes depending on your connection. A progress indicator is shown during transcription. **All subsequent runs skip the download and start instantly.**

## Manual cleanup

### Remove the Whisper model cache

**macOS / Linux**
```bash
rm -rf ~/.cache/huggingface/hub/models--Systran--faster-whisper-small
```

**Windows (PowerShell)**
```powershell
Remove-Item -Recurse -Force "$env:USERPROFILE\.cache\huggingface\hub\models--Systran--faster-whisper-small"
```

### Remove the project entirely

**macOS / Linux**
```bash
rm -rf /path/to/transcriber
```

**Windows (PowerShell)**
```powershell
Remove-Item -Recurse -Force "C:\path\to\transcriber"
```

## How it works

1. **ffmpeg** extracts a 16 kHz mono WAV from your video into a temporary directory.
2. **faster-whisper** (`small` model, CPU, int8 quantisation) transcribes the audio with VAD filtering.
3. The transcript is written to the path you chose; the temporary audio file is deleted automatically.
