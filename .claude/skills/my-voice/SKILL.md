---
name: my-voice
description: Make voice-overs in the user's OWN cloned voice (Chatterbox, MIT licence, fine for monetized videos) with word timings for captions. Use whenever a video, Short or voice-over is made in this repo, when the user attaches a voice recording, or says "use my voice". Replaces Kokoro stock voices when the user's recording is available.
---

# The user's own voice for every voice-over

The user wants **all** their videos (space, stickman and any others) voiced in their own cloned voice.

> **Engine choice (Dec 2026):** the user listened to a Chatterbox clone of their voice and rejected it. They asked for OmniVoice (the VoiceStudio engine) with their clean 6 s clip. Use the OmniVoice recipe in `../space-video/references/voice.md` first; keep Chatterbox below as the commercial-safe fallback (the OmniVoice weights are non-commercial).

## Privacy (non-negotiable)
- The user's recording is **private**. Never commit it to Git, or any audio made from it, and never upload it anywhere.
- Keep the recording and every generated voice file in the session's scratch folder, outside the repo.
- `.gitignore` already blocks `voice/*` audio and `my_voice*` audio as a safety net. Do not override it with `git add -f`.
- Only clone the user's own voice. Never clone a third party's voice.

## 1. Get the recording
The user attaches it in the chat. It appears as an uploaded file path (for example `/root/.claude/uploads/.../xxxx.m4a`).
Copy it to the scratch folder (for example `$SCRATCH/myvoice/my_voice.m4a`).
If there is no recording yet, ask once:

> Attach your voice recording here: 15–30 s of you reading anything in your narrator energy, in a quiet room.

Until it arrives, use Kokoro as a placeholder and say so.

## 2. Install (once per session, about 3 min)
```bash
uv venv -q -p 3.11 ~/cbx && . ~/cbx/bin/activate
uv pip install -q chatterbox-tts faster-whisper soundfile
```
The first run downloads the Chatterbox weights (about 3 GB) from Hugging Face. CPU works, at about 5 s per sentence.

## 3. Generate
Write the script with one sentence per line (one shot per line). Then run:
```bash
. ~/cbx/bin/activate
python stickman/3d/my_voice.py "$SCRATCH/myvoice/my_voice.m4a" "$SCRATCH/script.txt" "$SCRATCH/vo" --speed 1.1
```
This writes `$SCRATCH/vo/voice.wav` and `$SCRATCH/vo/timing.json`.

`timing.json` has this shape, the same as the Kokoro `tts.py` output:
```json
{"words": [{"w", "s", "e"}], "segs": [{"text", "s", "e"}], "total": seconds}
```
Drive shot cuts from `segs` and word-by-word captions from `words`.

Tuning:
- `--speed 1.1` is the default: viral narration runs at about 1.1–1.2×, with the pitch kept.
- `--exag 0.6` sets energy (range 0.25–1.0). Raise it for hype, lower it for calm.
- `--cfg 0.4`: lower values give a faster, punchier delivery.
- If a line comes out garbled, rerun that line or rephrase it. Check the clip with Whisper: the script prints `approx timings` when the words heard don't match the script.

## 4. Deliver
Use the voice in the video build as usual. Send the finished video to the user with SendUserFile.
Rendered videos are already git-ignored (`*.mp4`). Never commit the audio.
