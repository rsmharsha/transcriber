# Transcriber

> Drop a video. Get a transcript. Feed it to an AI. Never manually write notes again.

Transcriber is a lightweight desktop app that converts any local video file into a plain-text transcript - entirely offline, no API keys, no cloud upload. Everything runs on your own machine using [faster-whisper](https://github.com/SYSTRAN/faster-whisper), a fast CPU-friendly implementation of OpenAI's Whisper speech recognition model.

Once you have the transcript, paste it into **ChatGPT**, **Claude**, or any AI assistant to instantly generate structured notes, summaries, action items, or study guides, turning hours of recorded content into something you can actually reference later.

---

## What it's useful for

- **Lecture or class recordings** - transcribe and ask an AI to produce clean revision notes
- **Meeting recordings** - get a full transcript, then ask for a summary and action items
- **YouTube videos saved locally** - turn long-form content into a skimmable document
- **Interview recordings** - produce a searchable transcript for reference
- **Any video where you'd otherwise write notes by hand**

---

## How it works

```
Your video file
      │
      ▼
  ffmpeg extracts audio (16 kHz mono WAV, temp file)
      │
      ▼
  faster-whisper transcribes speech to text (runs locally on CPU)
      │
      ▼
  Plain .txt transcript saved to wherever you choose
      │
      ▼
  Paste into ChatGPT / Claude → ask for notes, summary, action items
```

1. **ffmpeg** strips the audio track from your video into a temporary WAV file.
2. **faster-whisper** runs the Whisper `small` model locally on your CPU (int8 quantised, fast enough for everyday use) with voice-activity detection to skip silence.
3. The transcript is written to the `.txt` path you chose. The temp audio file is deleted automatically.
4. The app shows live progress: audio extraction → model loading → transcription percentage.

---

## What the transcript looks like

The output is a plain `.txt` file - one paragraph per spoken segment, UTF-8 encoded. Example:

```
Welcome to today's session. We're going to cover three main topics.
The first topic is project planning and how to break down large tasks.
When you have a big goal, the key is to divide it into weekly milestones.
...
```

It won't have speaker labels or timestamps (that's the trade-off for speed on CPU). What it will have is clean, readable text that an AI model can work with immediately.

---

## Using the transcript with AI

Once the `.txt` file is saved, open **ChatGPT**, **Claude**, or any AI chat interface and try prompts like:

| What you want               | Prompt to use                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Clean structured notes      | _"Here is a transcript of a lecture. Produce clean, well-structured notes with headings and bullet points."_ |
| Short summary               | _"Summarise this transcript in 5 bullet points."_                                                            |
| Action items from a meeting | _"Extract all action items and decisions from this meeting transcript."_                                     |
| Study guide                 | _"Turn this transcript into a study guide with key concepts, definitions, and questions."_                   |
| TL;DR                       | _"Give me a one-paragraph TL;DR of this transcript."_                                                        |

Just paste the full transcript text after your prompt. For long transcripts (over ~10,000 words), use a model with a large context window like Claude or GPT-4o.

---

## Requirements

| Requirement | Version    | Notes                                                                                                  |
| ----------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| Node.js     | 18+        | [nodejs.org](https://nodejs.org)                                                                       |
| Python      | 3.9+       | [python.org](https://www.python.org)                                                                   |
| uv          | latest     | Fast Python package manager - [install guide](https://docs.astral.sh/uv/getting-started/installation/) |
| ffmpeg      | any recent | See install instructions below                                                                         |

---

## Installing ffmpeg

ffmpeg is the only system-level dependency. Choose your platform:

### Windows (recommended - winget)

```powershell
winget install Gyan.FFmpeg
```

After installing, **restart your terminal** so the PATH update takes effect. Verify with:

```powershell
ffmpeg -version
```

### Windows (Chocolatey)

```powershell
choco install ffmpeg
```

### macOS

```bash
brew install ffmpeg
```

### Ubuntu / Debian

```bash
sudo apt install ffmpeg
```

If Transcriber starts and shows a "ffmpeg not found" screen, ffmpeg either isn't installed or isn't on your PATH. Fix that first - everything else depends on it.

---

## Install & run

```bash
# 1. Clone
git clone https://github.com/<your-username>/transcriber.git
cd transcriber

# 2. Install Node dependencies
npm install

# 3. Install Python dependencies via uv
cd python
uv add faster-whisper
cd ..

# 4. Launch
npm start
```

> **First run:** The first transcription downloads the Whisper `small` model (~480 MB) from HuggingFace. This happens automatically during the "Loading Whisper model…" stage and may take a few minutes depending on your connection. Every run after that skips the download entirely and starts in seconds.

---

## Where files live on your system

| What                                 | Location                                                                       | Size    | Lifetime                                    |
| ------------------------------------ | ------------------------------------------------------------------------------ | ------- | ------------------------------------------- |
| Whisper model                        | `~/.cache/huggingface/hub/` (Windows: `%USERPROFILE%\.cache\huggingface\hub\`) | ~480 MB | Permanent - downloaded once, reused forever |
| Project (code + venv + node_modules) | Where you cloned the repo                                                      | ~1 GB   | Until you delete the folder                 |
| Extracted audio                      | OS temp directory                                                              | Varies  | Auto-deleted after every run                |
| Transcripts                          | Wherever you save them via the dialog                                          | Varies  | Yours to keep or delete                     |

---

## Uninstall / cleanup

### Remove the Whisper model

**Windows (PowerShell)**

```powershell
Remove-Item -Recurse -Force "$env:USERPROFILE\.cache\huggingface\hub\models--Systran--faster-whisper-small"
```

**macOS / Linux**

```bash
rm -rf ~/.cache/huggingface/hub/models--Systran--faster-whisper-small
```

### Remove the app

Just delete the project folder. Nothing is written outside of it (except the Whisper model cache above and any transcripts you explicitly saved).

---

## Tech stack

| Layer              | Technology                                       |
| ------------------ | ------------------------------------------------ |
| Desktop shell      | Electron                                         |
| Speech recognition | faster-whisper (Whisper `small`, CPU, int8)      |
| Audio extraction   | ffmpeg                                           |
| Python environment | uv                                               |
| IPC                | Electron context bridge (contextIsolation: true) |
