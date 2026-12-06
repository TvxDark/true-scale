# Your voice → every video

Put **one recording of your own voice** in this folder, named `my_voice` plus its file extension (`.m4a`, `.mp3`, `.wav` and others work).
Every session (stickman, space and anything else) clones it for voice-overs.

## Recording tips
- 20–30 s, one take, reading any paragraph in the narrator energy you want in the videos.
- Quiet room, no music or echo, phone about one hand away from your mouth.

## How to upload (phone or PC browser)
1. Open https://github.com/tvxdark/true-scale in a browser (not the GitHub app; it can't upload).
2. Tap the branch button (says `main`) → pick **`ccr-b9efd3cf-3o4pey`**.
3. Open the **`voice`** folder → **Add file → Upload files** → choose your recording → **Commit changes**.
4. Tell Claude "voice uploaded".

## How any Claude session uses it
```bash
git fetch origin ccr-b9efd3cf-3o4pey
git checkout origin/ccr-b9efd3cf-3o4pey -- voice/ stickman/3d/my_voice.py
uv venv -p 3.11 ~/cbx && . ~/cbx/bin/activate
uv pip install chatterbox-tts faster-whisper soundfile
# script.txt = one sentence per line
python stickman/3d/my_voice.py voice/my_voice.m4a script.txt out --speed 1.1
# -> out/voice.wav + out/timing.json (word timings for captions)
```

Options:
- `--speed`: 1.1 means 10% faster, with the pitch kept.
- `--exag`: energy, from 0.25 to 1.0.
- `--cfg`: lower values give a punchier delivery.

The engine is Chatterbox (Resemble AI). Its MIT licence allows commercial use, so it is fine for monetized videos.
Only use your own voice, or a voice you have written permission for.
