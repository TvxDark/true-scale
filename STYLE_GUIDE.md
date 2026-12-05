# True Scale — Shorts Style Framework
How every Short should look, sound and move so viewers stop scrolling and watch to the end.
Written for the session that builds the videos. Built for space content, but sections 1–7 work for any niche.

---

## 0. Copy-paste brief (give this to the video-making session)

> Make every Short to this spec:
> - **Format:** 1080×1920, 30 fps (60 fps for fast motion), 20–35 s long, H.264 at CRF 18–20, loudness −14 LUFS.
> - **Visuals:** photoreal 3D only, no flat or cartoon art. Use real planet textures (NASA / Solar System Scope), real star fields, an atmosphere glow on planets, and bloom on bright objects. Keep the camera moving all the time.
> - **First frame:** the most striking image of the video, with a big title already on screen at frame 1. No logo, intro or black frame.
> - **Pacing:** change something every 1.5–3 s (cut, zoom, new label, number counter, camera move). Never hold a static frame longer than 3 s.
> - **Captions:** Montserrat Black or Inter Black, UPPERCASE, 78–90 px, white with a 10–12 px black outline. Show 2–4 words at a time and highlight the spoken word in a yellow box (#FFD60A) with dark text. Place captions between y = 960 and 1250.
> - **Titles and labels:** top area (y = 250–450), same font, with key numbers in yellow. Numbers count up instead of just appearing.
> - **Sound:** a whoosh on every cut, a riser into the payoff, a bass impact on the payoff, and quiet cinematic music under the voice (−26 to −30 LUFS). The last line connects back to the first line so the video loops.
> - **Structure:** hook (0–2 s), tease the payoff, a scale reveal every 5–7 s, the payoff at 75–85% of the runtime, then a loop line.
> - **Every video must feel hand-made:** a new script, a new camera path and real facts. No reused template with only the words swapped (YouTube's "inauthentic content" rule demonetizes that).

---

## 1. What the research says (and how sure we can be)

YouTube publishes **no official benchmarks** for Shorts. Almost every number online comes from vendor or creator blogs, so treat the numbers below as **directions to test, not facts**. The methods themselves are consistent across sources.

| Finding | Typical claim | Confidence |
|---|---|---|
| Most swipes happen in the first 1–3 s | "50–60% of drop-off happens in the first 3 s" | High (everyone agrees), exact number unverified |
| "Viewed vs swiped away" target | 70–80% viewed is good, 80%+ is strong | Rule of thumb, compare against your own channel |
| Word-by-word highlighted captions beat plain captions | +18–25% watch time; ~50% vs ~40% completion | Vendor data, but the direction is consistent everywhere |
| Captions on screen from frame 1 | +25–40% retention with sound off (many people scroll muted) | Unsourced number, but sound logic |
| Visual change every 2–3 s | 82% vs 58% retention compared with changes every 6+ s | Unverified study; fits entertainment and facts Shorts |
| Best length | 15–35 s for maximum completion | Medium |
| Seamless loop ending | Replays push retention above 100% | Medium; the audio must loop cleanly |
| Mass-produced template channels get demonetized | YouTube's July 2026 "inauthentic content" clarification; 16 channels (35M subs) removed in Jan 2026 | High (TechCrunch, Tubefilter) |

**Takeaway:** the hook, captions, constant motion and a loop ending matter most. Visual quality is what separates you from "AI slop" channels, both for viewers and for monetization.

---

## 2. The hook (0–2 seconds): the most important part

**Frame 1 rules**
- Open on the best-looking shot in the video (for example a huge Sun, Earth with an atmosphere glow, or a black hole). It must look like a movie still.
- A big title is already visible at frame 1, not faded in. Use 5 words or fewer, with one word in yellow.
- Something is already moving at frame 1 (camera push-in, a planet spinning).
- The voice starts within 0.2 s, with no breath, "hey guys" or intro.

**Hook line formulas that work for space**
1. **Shocking comparison:** "You could fit 1.3 million Earths inside the Sun."
2. **"Right now" urgency:** "Earth has two moons right now. But not for long."
3. **Direct challenge:** "Say hi to Voyager 1. It'll hear you… tomorrow."
4. **What-if:** "What if the Fortnite storm had to close around the Sun?"
5. **Point at something:** "See that tiny dark spot on the Sun?"
6. **Wrong belief:** "The Moon isn't actually white."

**Hook checklist:** a number or comparison in the first sentence, a question left open, and no explanation before the curiosity.

---

## 3. Script structure (20–35 s)

| Time | Beat | What's on screen |
|---|---|---|
| 0–2 s | **Hook** (claim + curiosity gap) | Hero shot + title |
| 2–6 s | **Setup** (name the thing, one number) | Close-up of the object + label pill |
| every 5–7 s | **Scale reveal / re-hook** ("But here's the crazy part…") | Camera pull-back or zoom, counter rolls, whoosh |
| 75–85% | **Payoff** (the biggest number or twist) | Flash + bass impact + punch zoom |
| last 2 s | **Loop line** that leads back into the first line | A shot that matches the first frame |

- Speaking speed: 160–185 words per minute. Short sentences of 4–10 words.
- Every number gets a **comparison people can feel**: cars, Eiffel Tower, Earths, football fields, flight time.
- Make the last sentence flow into the first. For example, end with "...back to just one moon." and start with "Earth has TWO moons right now." The replay then feels natural.

---

## 4. Captions (subtitles): exact spec

The style used by the top Shorts channels: **bold, word-by-word, keyword highlight.**

| Setting | Value |
|---|---|
| Font | **Montserrat Black (900)** or **Inter Black (900)**. Alternatives: *The Bold Font*, *Anton* (for numbers only) |
| Case | UPPERCASE |
| Size | 78–90 px (on 1080 width) |
| Fill | White `#FFFFFF` |
| Outline | Black `#000000`, 10–12 px, painted **under** the fill (`paint-order: stroke fill`) |
| Shadow | `0 4px 18px rgba(0,0,0,.6)` so text stays readable on bright planets |
| Words on screen | 2–4 words per group, never more than 2 lines, ~32 characters per line max |
| Active word | Yellow box `#FFD60A`, radius 16–18 px, text turns dark `#0B0D1A` |
| Emphasis words (numbers, key nouns) | Yellow text `#FFD60A`, or green `#5DFF9A` for "good" words and red `#FF4D4D` for danger |
| Entrance | Each group pops in: scale 0.82→1, y +26→0, 0.3 s `back.out(1.7)` |
| Timing | Locked to the voice word timings (±50 ms). Each group leaves 0.1 s before the next starts |
| Position | Centre of the text block at **y ≈ 1100** (safe range 960–1250). Never in the bottom 670 px or the right 190 px, where YouTube's buttons sit |
| Emoji | Max 1 per video in captions, only if it adds meaning |

**Don'ts:** thin fonts, sentence-length captions, white text without an outline, captions covering the main object, too many colours (no rainbow captions).

---

## 5. Titles, labels and numbers on screen

- **Title zone:** top of frame, y = 250–450, 64–96 px, Inter or Montserrat Black, white with a soft black shadow.
- **Pill labels** for names and dates: rounded rectangle, yellow `#FFD60A` with dark text. Use red `#FF4D4D` for danger or "leaving", green `#3EE07A` for "safe" or "received", cyan `#4CC9F0` for questions or CTAs.
- **Numbers always count up** (0 → 26,000,000,000 km) with tabular figures. A rolling number is a pattern interrupt on its own.
- **Tracked markers:** a yellow circle (`#FFD60A`, 5 px border, glow) that follows small objects in 3D, with the label above it.
- **Comparison objects** (car, Eiffel Tower, people): clean white outline drawings at true scale next to the 3D object, plus a measuring bar with the size ("2 m").
- **Title animation:** blur 10 px → 0 and scale 0.9 → 1 in 0.3 s (`expo.out`). Fully still once landed. Exit in 0.16 s.
- Only one title and one sub-label on screen at a time.

---

## 6. Visual quality: how to look "real", not like a free AI channel

**What makes cheap channels look cheap (avoid all of these):**
- Flat vector or cartoon planets, clip-art, emoji planets
- The same stock clip that 1,000 other channels use
- Wobbly AI-generated video with melting details
- Static images with only a slow Ken Burns zoom
- Low-resolution, blurry or compressed textures
- Text that covers the subject

**What to do instead (the "True Scale" look):**
1. **Real data textures** on 3D spheres:
   - Earth: day map + night city lights + clouds + specular (ocean shine) + normal map.
   - Moon, Sun, planets: 4k–8k maps from Solar System Scope (CC BY 4.0, credit required) or NASA (mostly public domain).
2. **Lighting like a real camera in space:** one hard sunlight (no fill), deep black shadows, a night side with city lights, and a thin blue atmosphere rim on the lit edge.
3. **Background:** real Milky Way panorama (ESO / Solar System Scope), dimmed to 50–60% so it never competes with the subject.
4. **Cinematic finish:**
   - ACES filmic tone mapping.
   - Bloom only on the Sun, glints and light pulses.
   - Very light film grain (2–3%).
   - Slight vignette.
   - Teal-blue shadows and warm highlights.
5. **True scale is the brand.** When comparing sizes or distances, do it at real proportions with log-scale camera zooms (2 m → 3,474 km in one move). Label "not to scale" whenever something isn't.
6. **Resolution:** render 1080×1920 natively (or 1440×2560 and downscale). Bitrate 12–20 Mbps. Never upscale from a small render.
7. **Footage, if used:** prefer real NASA, ESA or ESO footage (credit it) over generic stock. Use AI video only for short B-roll and only if it looks real (no warping).

**Colour palette**

| Role | Hex |
|---|---|
| Background space | `#000000` → `#06081A` |
| Primary accent (highlights, pills, markers) | `#FFD60A` |
| Secondary accent (sub-labels, light pulses) | `#9FD8FF` / `#4CC9F0` |
| Positive | `#3EE07A` / `#5DFF9A` |
| Danger | `#FF4D4D` |
| Sun warm | `#FF8C3C` → `#FFD9A0` |
| Text | `#FFFFFF` with black outline |

Keep it to **one main accent (yellow)**. It becomes the channel's recognisable look.

---

## 7. Editing and motion

- **Something changes every 1.5–3 s:** a cut, camera move, new label, counter, flash or new object. Map these changes to the voice before rendering.
- **The camera never stops.** Use a slow push-in (2–5% per second), orbits or drifts. A still frame reads as a slideshow.
- **Punch-in on every cut:** start at 107% scale and settle to 100% in 0.55 s (`expo.out`).
- **Payoff moment:** white flash (60% → 0 in 0.4 s), 114% punch zoom and a bass impact, all on the same frame.
- **Scale zooms:** log-scale camera moves (distance changes ×10 every ~0.4 s) for "how big / how far" reveals.
- **Transitions:** hard cuts with a whoosh, or a camera move that carries into the next shot. No cheesy wipes, spins or star transitions.
- **Speed:** most shots 1.5–4 s. The payoff shot can hold 3–5 s because the camera keeps moving.
- **Ending:** the last 0.5–1 s matches the first frame (same object and framing) so the loop is seamless.

---

## 8. Sound design

| Layer | Level | Notes |
|---|---|---|
| Voice | Normalise to **−14 LUFS**, true peak −1.5 dB | Clear, close and confident. Cut breaths and silences over 0.25 s |
| Music | **−26 to −30 LUFS** under the voice | Dark cinematic or ambient pulse (Hans-Zimmer-like drones, ticking synths). Royalty-free only, like the YouTube Audio Library |
| Whoosh | On every cut, ~−20 dB | Alternate two or three different whooshes so it doesn't repeat |
| Riser | Last 2–3 s before the payoff | Ends exactly on the payoff frame |
| Bass impact / boom | On the payoff | Hits with the flash |
| Ticks / pops | When counters roll or labels pop in | Very quiet |
| Loop | The music and ambience at the end must flow into the start | Otherwise the loop "clicks" and people notice |

**Voice:** a natural, human-sounding voice. Robotic TTS is one of the clearest "AI slop" signals for viewers and for YouTube. ElevenLabs or a real recorded voice is best; free TTS is the fallback.

---

## 9. Packaging (title, description, pinned comment)

- **Title:** under 50 characters if possible. Lead with a surprising comparison and add one emoji at most. "This Sunspot Is Wider Than 10 Earths ☀️"
- **Description:** the first line restates the hook and adds the facts with sources. Use 3 hashtags; the first one is the topic (#space).
- **Pinned comment:** a choice question ("Storm 🌀 or Sun ☀️?"). Comments help reach.
- **Credits:** always credit textures and footage (for example "Planet textures: Solar System Scope (CC BY 4.0)").

---

## 10. Quality gate: check before every export

- [ ] Frame 1 looks like a movie still, the title is visible and something is moving
- [ ] The voice starts in under 0.2 s and the hook line has a number or comparison
- [ ] No still frame longer than 3 s; something changes every 1.5–3 s
- [ ] Captions are word-synced, 2–4 words, with yellow highlight, inside y 960–1250, never covering the subject
- [ ] No text in the bottom 670 px or the right 190 px
- [ ] All planets and objects are photoreal 3D, with no cartoon, clip-art or warped AI frames
- [ ] Facts are checked and sources are in the description; "not to scale" appears where needed
- [ ] There's a payoff at 75–85% with flash, impact and punch-in
- [ ] The last line loops into the first line; audio loops without a click
- [ ] Voice at −14 LUFS; music under the voice at −26 to −30 LUFS; true peak −1 dB or lower
- [ ] Length 20–35 s; 1080×1920; bitrate ≥ 12 Mbps
- [ ] This video has its own script, camera moves and visuals, not a copy of the last one with swapped words

---

## 11. After posting: what to measure (YouTube Studio → each Short)

- **Viewed vs swiped away:** target 70–80%+. If it's low, the first frame or the hook line is the problem.
- **Average % viewed:** target 80–100%+ for 20–35 s Shorts. If it's low, look at where the retention graph drops and fix the pacing at that second.
- **Re-watches (above 100%):** the loop is working.
- Change **one thing at a time** (hook, caption style, music) and compare against your last 5 Shorts of similar length, not against internet benchmarks.

---

## Sources
- [OpusClip: ideal Shorts length & format](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention)
- [OpusClip: caption presets that boost retention](https://www.opus.pro/blog/best-caption-presets-styles-boost-retention)
- [OpusClip: Shorts caption best practices 2026](https://www.opus.pro/blog/youtube-shorts-caption-subtitle-best-practices)
- [Eliro: 12 caption styles](https://eliro.pro/blog/12-caption-styles-increase-watch-time)
- [Kapwing: caption styles guide](https://www.kapwing.com/resources/social-media-captions-styles-a-complete-guide/)
- [GoFaceless: Shorts retention benchmarks](https://www.gofaceless.ai/en/blog/youtube-shorts-retention-rate-benchmarks)
- [Aibrify: retention curve playbook](https://aibrify.com/blog/youtube-shorts-retention-curve-playbook)
- [Asendify: short-form retention editing](https://www.asendify.co/blog/short-form-retention-editing/)
- [YouTube Help: content performance (Viewed vs swiped)](https://support.google.com/youtube/answer/12220281)
- [Creator Essentials: Viewed vs Swiped Away](https://www.creatoressentials.com/glossary/viewed-vs-swiped-away/)
- [ContentStudio: Shorts analytics guide](https://contentstudio.io/blog/youtube-shorts-analytics-guide)
- [Fluxnote: faceless Shorts retention tips 2026](https://fluxnote.io/guides/faceless-shorts-retention-tips-2026)
- [Creator Essentials: pattern interrupt](https://www.creatoressentials.com/glossary/pattern-interrupt/)
- [vidIQ: looping Shorts](https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts)
- [Virvid: looping structure 2026](https://virvid.ai/blog/looping-structure-shorts-retention-2026)
- [Google: universal safe zones (YouTube)](https://services.google.com/fh/files/misc/universalsafezones-youtube.pdf)
- [Reap: Shorts/Reels/TikTok safe zones](https://reap.video/blog/short-form-video-safe-zones)
- [TechCrunch: YouTube clarifies AI slop policy (Jul 2026)](https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/)
- [Tubefilter: inauthentic content policy update](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/)
- [The Next Web: AI slop crackdown and faceless creators](https://thenextweb.com/news/youtube-ai-slop-crackdown-faceless-creators-collateral-damage)
- [Garywu: faceless channel playbook](https://garywu.github.io/posts/faceless-channel-playbook)
