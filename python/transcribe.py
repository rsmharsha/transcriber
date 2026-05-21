import sys
import json
import tempfile
import subprocess
import os


def emit(obj):
    print(json.dumps(obj), flush=True)


def run(video_path, output_path):
    with tempfile.TemporaryDirectory() as tmp:
        audio_path = os.path.join(tmp, "audio.wav")

        # ── Extract audio ────────────────────────────────────────
        emit({"stage": "extracting_audio"})
        result = subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", video_path,
                "-ac", "1",
                "-ar", "16000",
                "-c:a", "pcm_s16le",
                audio_path,
            ],
            capture_output=True,
        )
        if result.returncode != 0:
            stderr = result.stderr.decode(errors="replace")
            raise RuntimeError(f"ffmpeg failed:\n{stderr[:400]}")

        # ── Load model ───────────────────────────────────────────
        emit({"stage": "loading_model"})
        from faster_whisper import WhisperModel
        model = WhisperModel("small", device="cpu", compute_type="int8")

        # ── Transcribe ───────────────────────────────────────────
        emit({"stage": "transcribing", "progress": 0.0})
        segments, info = model.transcribe(audio_path, beam_size=5, vad_filter=True)

        parts = []
        for seg in segments:
            progress = (seg.end / info.duration) if info.duration > 0 else 1.0
            emit({"stage": "transcribing", "progress": min(progress, 1.0)})
            parts.append(seg.text.strip())

        # ── Write transcript ─────────────────────────────────────
        with open(output_path, "w", encoding="utf-8") as f:
            f.write("\n".join(parts))

        emit({"stage": "done", "output": output_path})


if __name__ == "__main__":
    try:
        run(sys.argv[1], sys.argv[2])
    except Exception as exc:
        emit({"stage": "error", "message": str(exc)})
        sys.exit(1)
