---
name: space-video
description: Make a realistic 3D space video in the True Scale style, entirely from code. Covers long-form 1920x1080 videos of 7-10 min ("What if you fell into a black hole?") and 1080x1920 Shorts. It runs from a fact-checked script, the creator's cloned voice, ray-traced and three.js scenes with real textures, and pop-in captions, music and SFX, to a HyperFrames render, frame-by-frame QA, upload text and Shorts cut from the long video. Use it when the user asks for a space video, a "what if" video, a scale comparison, a black hole, planet or Sun video, or anything "like True Scale".
---

# True Scale space videos (from code, at full quality)

You build photoreal 3D space videos with code only. Every frame is a seek-driven three.js or WebGL scene inside a HyperFrames composition. HyperFrames renders the HTML to MP4, and FFmpeg handles the audio.

Never use AI video generators, stock footage or another creator's video, script or thumbnail. Everything is made fresh, and every number is fact-checked.

**The working code** lives in the creator's repo, `TvxDark/true-scale` on GitHub. Clone it if you can; the files named below are there.
If you cannot reach it (for example in a plain chat), `code/` in this skill holds copies of the core files to adapt: libraries, builder, a full example scene and plan, and the render and test scripts.
Read these first:
- `references/quality.md`: the quality bar and the mistakes that already cost re-renders.
- `references/pipeline.md`: which file does what, and the exact commands.

## The quality bar (non-negotiable)

1. **Real, not cartoon.** Use real planet textures (Solar System Scope, CC BY 4.0, credited) and real star fields.
   - Rocks sit on the ground and nothing floats.
   - Landers are modelled on real ones.
   - The astronaut has a rigged suit with 5-finger gloves and moves naturally.
   - Before building a scene, find real reference images (NASA, ESA, NASA Goddard visualisations, EHT) and compare your stills with them side by side.
2. **Clean image.**
   - No pixelation, jaggies or shimmering.
   - Ray-traced or shader-heavy views are rendered supersampled (about 1.5×) and filtered by pixel footprint.
   - Flicker is measured, not guessed (see `references/quality.md`).
3. **Calm camera.** Viewers get dizzy from fast spins, whip pans, fast plunges, white flashes and screen shakes. Keep motion slow and readable, using the limits in `references/quality.md`. Something should move in every shot, but gently.
4. **True facts, labelled honestly.**
   - Put every number's source in the plan's docstring.
   - Each shot carries a small corner note such as "ray-traced simulation", "illustration", "not to scale" or "our simulation, not the EHT image".
   - Write "may" or "scientists think" for hypotheses. Nothing unverified goes into the upload text.
5. **The creator's own voice.** Narrate in their cloned voice (`references/voice.md`) and check every line with Whisper.

## Workflow (long video)

1. **Topic and hook.**
   - Pick a "what if" that people search for, and write 3 hook options.
   - The first line has a number, a comparison or a direct "you".
   - The first frame is the best-looking shot, with the title already on screen.
2. **Research.** Collect facts with sources (NASA, ESA, JPL, peer-reviewed papers, recent news with a date), plus reference images for every scene type.
3. **Script and plan.** Write `longN/plan.py` (copy `long4/plan.py`).
   - Each `SEG` entry is one shot: `id`, `shot` (the scene case), `say` (narration), `ttl`/`big`/`sub` (titles), plus optional `ex`/`cfg` (voice emotion) and `pause`.
   - Use 4 chapters with cards, a payoff (`PAY`) per chapter, an open question at the end, and a comment prompt.
   - Aim for 7-10 min and 70-90 shots, with a new visual every 3-7 s.
4. **Voice.** Generate per segment in the creator's voice and check each line with Whisper. This writes `voice.wav`, `words.json` (word timings) and `segs.json`.
5. **Scenes.** Copy the closest scene file (`scenes3d/long4_blackhole.js` for ray-traced black holes, `long3_rocky.js` for surfaces and the Sun, `long1_giants.js` for planet dives) and add one `case` per shot.
   - Scenes are pure functions of time `t` and local time `lt`: no `Date.now()` and no unseeded random.
   - Shared libraries: `lib3d/space_wide.js` (16:9 planets, rings, stars), `surface.js`, `astro.js`, `landers.js`, `sun.js`.
   - For vertical Shorts use `lib3d/space.js`. Never copy it into a 16:9 project.
6. **Test stills before building.** Use `node tools/shoot.js hf_longN OUT 0.5 t1 t2 …` and `python3 tools/sheet.py OUT sheet.jpg 4`.
   Look at every shot's start, middle and end, compare with the reference images, and fix anything before the full build.
7. **Build.** `python3 build_long.py longN` writes `hf_longN/` with the scene, captions (up to 3 words per line, each word popping in as spoken), titles, chapter cards, counters, original music and SFX.
   Set `CALM = True` in the plan for gentle effects (recommended).
8. **Check.** Run `npx hyperframes check`. Then snapshot every shot and look at each frame for:
   - overlapping text
   - labels off screen
   - empty or black frames
   - wrong facts on screen
9. **Render in pieces.** Use `final_long/render_chunk.sh longN i [a|b|q1..q4]`, one 100 s chunk, 50 s half or 25 s quarter per background job, then join with `final_long/render_long.sh longN out.mp4`.
   - After every piece, pull 8 frames into a contact sheet and look at them before starting the next piece.
   - Ray-traced shots cost about 1-3.6 s per frame on a 4-core CPU, so plan for hours.
10. **QA the final file.**
    - The duration matches the voice.
    - Loudness is about −14 to −12 LUFS integrated, with true peak under −1 dB.
    - There's no glitch at the joins.
    - Spot-check the frames again.
11. **Deliver.**
    - The video, plus a copy under 500 MB for sending (libx264 CRF 18, maxrate 7.2M).
    - An SRT (`make_srt.py`).
    - `final_long/longN_upload_text.md`: title, backup titles, description with chapters and sources, tags, pinned comment, and the credit line `Planet textures: Solar System Scope (CC BY 4.0)`.
    - A thumbnail prompt (see the rules below).
    - 3 Shorts cut from the long video with `longN/shorts_from_long.py`.
    - Launch rules from `references/launch.md`.

## Shorts

1080×1920, 20-35 s. Use `lib3d/space.js` and one of the Short builders (`build_jupiter.py` or `build3d.py`).
- Open on the best shot, with the title on screen at frame 1.
- Make a visual change every 1.5-3 s.
- Put the payoff at 75-85% of the runtime.
- End on a loop line.
See `STYLE_GUIDE.md` in the repo for caption sizes, colours and sound.

## Thumbnails

- Use one huge, real-looking subject, 2-4 words of text, and high contrast.
- No NASA logo or other trademarks.
- Astronaut gloves have 5 fingers.
- Uranus has no bright ring.
- The text and the title must not repeat each other.

## Working style with this creator

- Don't wait for permission on routine steps; they gave full access. Never upload or spend paid credits unless asked.
- Give short progress updates while long renders run, with the time each piece took and the estimate left.
- Their feedback on one video applies to all future ones. Research references, compare stills, then render.
- Keep their voice recordings and private notes out of Git (`research/` and voice audio are git-ignored).
