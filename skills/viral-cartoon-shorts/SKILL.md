---
name: viral-cartoon-shorts
description: One-command pipeline for viral cartoon story Shorts in the "2D cartoon people in a colourful 3D world, one-word captions" format that is exploding on YouTube (Ricks Clips, Afterhour Theory style) - picks a proven idea, writes the hook and story with the viral formula, fact-checks it, renders it with faceless-shorts Tall Tale 3D, and writes the title, description and pinned comment. Use when the user says "make a viral cartoon short", "make a video like Ricks Clips / Afterhour Theory", "autopilot video", "make today's short", "give me video ideas in this style", or gives just a topic for a cartoon story short. Works for any niche; default niche is space/science (True Scale channel).
---

# Viral Cartoon Shorts (autopilot)

Turns a topic (or nothing at all) into a finished vertical Short in the cartoon-story format.
This skill is the **brain** (ideas, hook, story, packaging). The **renderer** is the `faceless-shorts` skill, style
`tall-tale`. Read `faceless-shorts/SKILL.md` and `faceless-shorts/styles/tall-tale/STYLE.md` before building.

Read `references/formula.md` (the script formula, hook bank, title patterns) every time before writing.

## Modes
- **Autopilot** (default when the user says "autopilot", "just make it", "make today's video", or gives no details):
  ask NOTHING. Pick the idea, write, fact-check, render, QA, package. Show the plan in one message, then build
  without waiting. Only stop for: money/credits, uploading, or a fact you could not verify (drop that idea instead).
- **Guided**: one intake message with defaults filled in (topic, length, voice, niche), then the plan, then "Build it?".

Defaults: niche = space & science, length 60-65 s (~215 words), voice `am_michael` x1.05, music "bounce",
captions one word at a time, own characters (never another channel's).

## Pipeline
1. **Idea.**
   - If the user gave a topic, use it.
   - Else take the next unused idea from `references/ideas-space.md` (or the niche's list), or find fresh proven formats:
     `python3 scripts/outliers.py @channel1 @channel2 ...` ranks a channel's public Shorts by views vs that channel's median
     (needs `yt-dlp`; public listing only, no downloads). A multiple of 3x+ = proven format. Take the FORMAT, never the story.
   - Keep a log in `~/viral-cartoon-shorts/used_ideas.txt` so ideas never repeat.
2. **Facts first.** Web-search the core fact. Need 2 reliable sources (NASA/ESA, encyclopaedia, major outlet, museum).
   If the fact is a myth or disputed, drop the idea and pick another. Never make claims about a real living person's private
   life, crimes or scandals.
3. **Script** with the formula in `references/formula.md`: impossible-consequence hook → "You see," → characters doubt
   the hero → 3-beat escalation → payoff proves it → "So how does this happen? Well, it's called ___" → simple real
   explanation → ironic last line that loops to the hook. 200-240 words. Score 3 hook options with the hook checklist and
   keep the best.
4. **Cast & sets.** 2-4 original characters (Toon looks: own hats/colours; give the channel one recurring mascot, see
   formula.md "Channel identity"). For space stories build space sets in the Tall Tale look (sunny saturated toy world,
   ink lines): `spaceship interior`, `ISS module`, `mission control`, `launch pad`, `moon surface`, `window view of Earth`.
   Add new sets to the project's `src/core/world.js` in the same style.
5. **Render** with faceless-shorts: `new_video.sh tall-tale <name>` → `script.json` → `voice.py` → `words.py` →
   `shots.js` → `capture.mjs check` → `cues` → `mix.py` → QA sheet → `capture.mjs video`.
   No GPU: `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024' FPS=24`, run in the background, tell the user the ETA.
6. **QA** per faceless-shorts section 4, plus: hook spoken in the first 2 s, a new shot every 1.5-3 s, the explanation is
   correct, the last line flows back into the first.
7. **Package** (formula.md "Packaging"): title (≤ 40 chars, a pattern from the bank), 1-line description + sources +
   3 hashtags, pinned comment question, cover frame. Save as `renders/<name>_upload.md`.
8. **Upload** only when the user asks, via faceless-shorts section 5b (confirm title + visibility first).

## Batch
"Make 5 videos" = run the pipeline 5 times with 5 different ideas; render in the background one after another;
deliver all at the end with one upload pack.

## Fewer permission prompts
If the user is tired of approving every step, tell them once (they must do it themselves):
- run Claude Code in auto mode, or
- add allow rules to `.claude/settings.json`: `Bash(node:*)`, `Bash(ffmpeg:*)`, `Bash(ffprobe:*)`, `Bash(python3:*)`,
  `Bash(bash:*)`, `Bash(yt-dlp:*)`, `Write(~/faceless-shorts/**)`, `Edit(~/faceless-shorts/**)`, or run the
  `fewer-permission-prompts` skill.
Never add these rules yourself without the user asking.

## Never
Copy another creator's script, characters, frames, thumbnails or channel name; download their videos to reuse;
state unverified facts; make scandal stories about real people; spend credits or upload without the user's OK.
