# Your voice → every video (kept PRIVATE)

**Never commit voice recordings to this repo.** The user's voice is private.
Audio files in this folder are git-ignored as a safety net.

## How a session gets the voice
The user attaches the recording directly in the chat of that session (in the Claude app).
The session copies it to its private scratch folder, outside the repo, and uses it from there.

## How a session uses it
```bash
uv venv -p 3.11 ~/cbx && . ~/cbx/bin/activate
uv pip install chatterbox-tts faster-whisper soundfile
# script.txt = one sentence per line
python stickman/3d/my_voice.py <path-to-attached-recording> script.txt <scratch-out-dir> --speed 1.1
# -> voice.wav + timing.json (word timings for captions), both kept out of the repo
```

Options:
- `--speed`: 1.1 means 10% faster, with the pitch kept.
- `--exag`: energy, from 0.25 to 1.0.
- `--cfg`: lower values give a punchier delivery.

Recording tips for a better clone:
- 15–30 s, one take, in the narrator energy you want.
- Quiet room, phone about one hand away from your mouth.

The engine is Chatterbox (Resemble AI). Its MIT licence allows commercial use, so it is fine for monetized videos.
Only clone the user's own voice.
