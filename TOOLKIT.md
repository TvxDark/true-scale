# True Scale Video Toolkit: free tools + build steps

> **For the AI reading this:** use this file to build a realistic 3D space Short for the True Scale channel (@truescale-hq).
> Every tool below is free. Don't use paid AI video generators.
> Follow the steps in order, and don't skip the fact-check or the QA check.

---

## 1. The tools (all free)

| # | Job | Tool | Link | Notes |
|---|---|---|---|---|
| 1 | Fact-check | Web search | — | Every number and claim needs a NASA, ESA, university or major science-outlet source. Say "may" or "scientists think" for hypotheses. |
| 2 | Voiceover | **Kokoro TTS** (`kokoro-onnx`) | https://github.com/thewh1teagle/kokoro-onnx | Free, offline, open-source. Voice `am_michael`, speed `1.12`, `lang="en-us"`. |
| 2b | Long-video voice | **Chatterbox TTS** (`chatterbox-tts`, MIT) + **faster-whisper** check | https://github.com/resemble-ai/chatterbox | Free and more natural than Kokoro, but about 6× slower than real time on CPU. `long1/tts_cb.py` speaks one sentence at a time, has Whisper re-hear it, retries up to 4 seeds below a 0.93 match, and writes the same `voice.wav` / `words.json` / `segs.json`. Install: `pip install chatterbox-tts faster-whisper "setuptools<81"` (CPU torch index). |
| 2a | Voice model files | kokoro-v1.0.onnx + voices-v1.0.bin | https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 | About 350 MB in total. |
| 3 | 3D visuals | **Three.js** (r170) | https://threejs.org | Realistic planets with custom shaders. Turn on `logarithmicDepthBuffer: true` for space scales. |
| 4 | Planet textures | **Solar System Scope** | https://www.solarsystemscope.com/textures/ | CC BY 4.0. **Must credit** "Planet textures: Solar System Scope (CC BY 4.0)" in the description. |
| 4a | Extra space images | NASA Image Library | https://images.nasa.gov | Mostly public domain. Check each image's rights note. |
| 5 | Video assembly, titles, captions | **HyperFrames** (HTML → video) | https://www.npmjs.com/package/hyperframes | Run with `npx hyperframes`. Renders frame by frame, so the output is exact. |
| 6 | Text animation | **GSAP** | https://gsap.com | Free. Load from `https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js`. |
| 7 | Caption font | **Inter** (Black 900) | https://rsms.me/inter/ | Bundled with HyperFrames. Montserrat Black also works: https://fonts.google.com/specimen/Montserrat |
| 8 | Sound effects | HyperFrames SFX pack (whoosh, riser, impact, sparkle) | comes with the HyperFrames media skill | Alternatives: https://pixabay.com/sound-effects/ (free) and https://freesound.org (check each license, prefer CC0) |
| 9 | Audio levelling + checks | **FFmpeg** | https://ffmpeg.org | Bring voice to −14.5 LUFS: `-af loudnorm=I=-14.5:TP=-1.5:LRA=11` |
| 10 | Headless browser for rendering | **Chromium** via **Playwright** | https://playwright.dev | HyperFrames uses it to render the 3D frames. |
| 11 | Runtimes | **Node.js** 18+ and **Python** 3.10+ | https://nodejs.org · https://www.python.org | Node for HyperFrames, Python for build scripts and TTS. |
| 12 | Research (optional) | **yt-dlp** | https://github.com/yt-dlp/yt-dlp | Public metadata only: views, titles, durations. **Never** download or reuse other creators' videos. |
| 13 | Free editor (optional, manual tweaks) | DaVinci Resolve / CapCut | https://www.blackmagicdesign.com/products/davinciresolve · https://www.capcut.com | Only if a human wants to hand-edit. |

**Install:**
```bash
pip install kokoro-onnx soundfile numpy
curl -L -o kokoro.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -L -o voices.bin  https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
npx hyperframes init my_video --skip-skills      # creates a HyperFrames project
# ffmpeg: apt install ffmpeg  (Mac: brew install ffmpeg)
```

---

## 2. Build steps (one video)

1. **Pick the idea.** Use the format "What if…" plus a space or scale topic that's real and checkable. Proven examples: tungsten rod from space (11M views), Earth rings, falling into Jupiter, Sun becomes a black hole.
2. **Fact-check** every claim and write the sources down.
3. **Write the script.** 75–100 words, about 30 seconds:
   - **0–2 s:** the hook question, the same as the title.
   - **3–4 beats**, each with a real number or a new visual.
   - **A twist:** "Here's the crazy part…"
   - **A loop line:** the last line leads back into the first line.
4. **Make the voice** with Kokoro, one clause at a time (split on `, . ? !`), so the word timings are accurate. Save `voice.wav` and `words.json` with each word's start and end time.
5. **Plan the shots.** Cut on clause boundaries, with a new shot or camera move every 1.5–4 s.
6. **Build the 3D scene** in Three.js:
   - Real textures, and the Sun as the light source.
   - The camera always moving slowly (push in, orbit or pull back).
   - Everything driven by timeline time, never real time, so renders are exact.
7. **Add titles at the top** (y about 250–400 px): Inter Black, 68–120 px, keywords in yellow `#FFD60A`, pills for names and dates.
   - **Channel watermark on every video:** `@TrueScale-HQ` with a small yellow dot, top right at `top: 166px; right: 40px`.
     It's a dark see-through pill, Inter 800 at 32 px, white at 92% opacity.
     Don't put it higher: YouTube's top bar (search and menu icons) covers the first ~150 px, and the like and comment buttons cover the lower right.
     It's built into `build3d.py` (`#wm`).
8. **Add captions in the middle** (y about 1040 px):
   - 2–4 words at a time, UPPERCASE, Inter Black 78 px.
   - White with a 12 px black outline.
   - Each word gets a yellow highlight box as it's spoken.
9. **Add sound:**
   - Voice at −14.5 LUFS.
   - A whoosh on every cut (volume 0.3).
   - A riser for 2.6 s before the twist, an impact plus a white flash on the twist, and a sparkle on number reveals.
9a. **Retention upgrades** (all built into `fx_upgrade.py`; every new builder must call it):
   - **Frame 0 = the hook.** The title is fully on screen on the very first frame, with a slow 1.4 s push-in, so there's never an empty opening.
   - **Punch-in on every cut** (4.5% zoom that settles over 0.4 s) and a 9% punch on the payoff. The steady rhythm keeps eyes on screen.
   - **Camera shake on impacts** (payoff and hit moments), with a slight zoom so no black edges show.
   - **Original background score**, generated in code, so there are no copyright claims:
     - A dark minor-key pad with a heartbeat pulse and soft clock ticks.
     - The pulse **speeds up** for 2.6 s before "the crazy part", then **0.4 s of silence**, then a sub-bass **boom**. That silence is the moment the brain leans in.
     - Level −27 LUFS, ducked about 6 dB under the voice.
   - **Vignette:** a soft dark edge pulls the eye to the centre.
10. **QA:** run `npx hyperframes check`, then `npx hyperframes snapshot --at <one time per shot>`, and look at every frame. Fix:
    - Missing objects.
    - Text covering the subject.
    - Anything factually wrong on screen. For example, today's continents in an ancient-Earth scene: hide them or show the night side.
11. **Render:** `npx hyperframes render -o final.mp4`, which gives 1080×1920 at 30 fps. Check it with `ffprobe`.
12. **Upload text:**
    - Title: the hook question plus one emoji.
    - Description: 2–3 sentences, the sources, the texture credit and 5–6 hashtags.
    - Pinned comment: a yes/no or "which one?" question.

---

## 3. Rules
- ✅ Real science only. Label hypotheses ("may have") and artist's impressions on screen.
- ✅ Credit CC BY textures in the description.
- ❌ No copied videos, clips, thumbnails or scripts from other channels.
- ❌ No celebrity faces, logos or trademarked characters.
- ❌ No mass-produced low-effort AI videos. YouTube removes channels for "inauthentic content".
- ⏰ Monetization rules get harder on **1 Feb 2027** (8,000 hours or 20M Shorts views for new applicants). Post consistently before then.

## 4. Reference files in this project
- `STYLE_GUIDE.md`: full visual, caption and sound style.
- `lib3d/space.js`: ready-made Earth (day, night, clouds, aurora), Moon, planets, Sun and asteroid for Three.js.
- `scenes3d/7_earth_rings.js`: a complete example scene (rings, shadows, sky from the ground).
- `build_rings.py`: an example builder that combines voice, captions, titles, sound effects and the 3D scene into a HyperFrames project.
- `UPLOAD.md`: example titles, descriptions and pinned comments.
