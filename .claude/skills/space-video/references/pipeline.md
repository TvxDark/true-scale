# Pipeline: files and commands

Paths are relative to the repo root (`TvxDark/true-scale`). The copies in this skill's `code/` folder keep the same paths.

## Tools to install (all free)

- Node 20+ and `npx hyperframes` (HTML to video).
- Playwright Chromium, for test stills.
- FFmpeg.
- Python 3.11 with numpy, Pillow, soundfile and faster-whisper.
- A voice engine: see `voice.md`.
- three.js `three.module.min.js`, copied into `assets/lib/`.

The render scripts set `F=` and `R=` to `/home/user/true-scale-shorts`. Change both to wherever the repo is.

## Files

| File | What it does |
|---|---|
| `longN/plan.py` | Script and shot list (`SEG`), sources in the docstring, and build config: `PROJ_NAME`, `SCENE`, `CHAPTERS`, `PAY` (payoff shot per chapter), `HIT` (impact shots), `REVEAL`, `SPARK`/`RUMB` (extra SFX), `NOTES` (corner note per shot), `KEYW_EXTRA` (yellow keywords), `CALM`. |
| `long1/tts_cb.py` | Voice per segment with Whisper check. Writes `voice.wav`, `words.json`, `segs.json` and `say.json`. With an old dir, unchanged lines are reused. |
| `scenes3d/longN_*.js` | The 3D scene. `init(w)` builds objects. `render(t)` picks the shot from `window.__SHOTS` and runs its `case`. Everything is a function of time. |
| `lib3d/space_wide.js` | 16:9 planets, atmosphere glow, rings, star field, bloom. (`lib3d/space.js` is the portrait version for Shorts.) |
| `lib3d/surface.js` | Terrain and rocks resting on the height field; `makeEnv` for environment lighting. |
| `lib3d/astro.js` | Rigged astronaut: `makeAstronaut(w, {env})`, poses (walk, jump, float). |
| `lib3d/landers.js`, `lib3d/sun.js` | Real-looking landers; Sun with granulation, limb darkening and corona. |
| `build_long.py` | Builds `hf_longN/`. Copies libraries, textures, scene and SFX; writes `index.html` with captions, titles, chapter cards, counters, overlays and music. Run `python3 build_long.py longN [--skip-music]`. |
| `build_hf.py`, `render.py`, `fx_upgrade.py` | Helpers used by the builder: caption fonts, music synthesis, effect CSS. |
| `sfx_synth.py`, `sfx/` | Original synthesized SFX (whoosh, riser, impact, sparkle, rumble). |
| `tools/shoot.js` | Test stills straight from the scene: `node tools/shoot.js hf_longN OUTDIR 0.5 12.3 40 …` (needs `hf_longN/test.html`). |
| `tools/sheet.py` | Contact sheet from a folder of stills: `python3 tools/sheet.py OUTDIR sheet.jpg 4`. |
| `tools/commons.py` | Finds reference images on Wikimedia Commons, for research only and never put in the video. |
| `final_long/render_chunk.sh` | Renders one piece: `render_chunk.sh longN i` (100 s), `… i a` or `b` (50 s), `… i q1`–`q4` (25 s). It skips finished pieces and joins pieces into chunk `i` automatically. |
| `final_long/render_long.sh` | Renders any missing chunks, then joins them all with a peak limiter: `render_long.sh longN out.mp4`. |
| `make_srt.py` | SRT subtitles from `words.json`. |
| `longN/shorts_from_long.py` | Cuts 3 vertical Shorts out of the finished long video: centre crop over a blurred copy, with a hook title on top and a "full video" pointer below. |

## Command sequence for a new long video

```bash
cp long4/plan.py long5/plan.py                     # then write the new script and shot list
python long1/tts_cb.py long5                        # or the OmniVoice script from voice.md
cp scenes3d/long4_blackhole.js scenes3d/long5_x.js  # then write one case per shot
python3 build_long.py long5                         # makes hf_long5/
node tools/shoot.js hf_long5 /tmp/st 0.5 1 5 9 …    # look at stills, fix, repeat
cd hf_long5 && npx hyperframes check && cd ..
bash final_long/render_chunk.sh long5 1             # one background job per piece; check each piece
…
bash final_long/render_long.sh long5 long5_x.mp4     # joins everything
python3 long5/shorts_from_long.py
```

## Send copy (for files over 500 MB)

```bash
ffmpeg -i in.mp4 -c:v libx264 -preset medium -crf 18 -maxrate 7.2M -bufsize 14M -c:a copy -movflags +faststart in_send.mp4
```
