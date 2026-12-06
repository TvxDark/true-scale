# 3D Stickman Channel: Style Research + Production Bible

Audience: adults 18–30. Tone: **weird, spooky, funny, true**. Format: Shorts first; compilations later become long videos.

---

## 1. What the research found (December 2026)

Method: YouTube search listings (sorted by views, this year and this month), channel pages and thumbnails.
Full videos could not be downloaded from here (blocked), so pacing was read from thumbnails, frames and titles.

| Channel | Style | Numbers | What hits |
|---|---|---|---|
| **Ricks Clips** | 3D stickman: round white head, flat drawn face, thin black limbs, real clothes, cinematic 3D sets | 231K subs, 150 Shorts, **475M views**, median **794K per Short** | "The Ancient Jar That Warned an Empire" 36M · "Why Perfect Railroads Don't Work" 33M · "The Job Nobody Wants in Japan" 19M · "Why Sailors Carried Storm Oil" 17M |
| Zelva | AI 2.5D | 18 Shorts, median 216K | "Why Millions Cheer A Real Killer" 3.1M · "He Paid To Feed His Killers" 2.3M |
| StickBait | 3D stick, horror (jinn) | — | 2.7M |
| Headlamp Guy | 3D stick, survival | — | "Absolute Zero: 100 Hours Survival in a Frozen City" 2.4M |
| StickMania | 3D stick, what-if | — | "What If a Giganotosaurus Was Born Today?" 1.6M |
| NoobzyBoo | what-if / rules | — | "Don't Hit 0%" 1.1M · "The Town Where Staying Up Costs You 80 Years" 0.96M |
| Would You Have Lived? | survival what-if | — | "100x Gravity" 0.99M |

Long-form 2D benchmarks for adults (earlier research): Trust Me Bro (1.45M subs, median 1.0M per video), Historically (1.68M), Chat History (1.15M), Serious History (873K).

### The formula behind the 3D stickman hits
1. **Title = "Why ___" or "The ___ Who/That ___".** Every hit is a *true, weird* fact with a hidden reason, aimed at curiosity. It is not lore and not fiction.
2. **One simple character in a rich world.** Cheap character (white ball head with a flat face) placed in expensive-looking sets: moody light, fog, depth of field. That contrast is the look.
3. **Faces do the comedy.** The face is a flat 2D drawing, so expressions switch instantly: deadpan → terrified → grin. The deadpan reaction to something horrible is the joke.
4. **Fast voice, about 1.1–1.2× normal**, one sentence per shot, with a cut at every sentence.
5. **Captions: one word at a time**, huge, white with a thick black outline, in the centre. Key words in yellow.
6. **A twist ending.** The last line flips the premise ("…no record it ever saved anyone"). That drives replays and comments.
7. **15–40 s Shorts**, with a loopable ending.

### Warning: the style is saturating
There are now "Ricks Clips style Shorts don't get views anymore" videos. Hundreds of clones use the same AI-generated look.
**Copying the look is not enough. Our edge:**
- **Recurring characters with personalities** (below). Clones use a random stickman every time; we build a cast people come back for.
- **Spooky + funny topic lane** (graveyards, plague, bodysnatchers, cursed jobs). Ricks covers general trivia.
- **Real 3D renders (Blender)** instead of AI images: consistent characters, real camera moves, no AI glitches.

---

## 2. The cast (built in Blender, reusable)

| Character | Look | Personality / role |
|---|---|---|
| **DEX** (lead) | White round head, spiky black hair, stubble, **yellow raincoat**, black stick limbs | The unlucky everyman, always the one it happens to. Faces: nervous → terrified → fake grin. |
| **THE DIGGER** | Flat cap, mustache, brown coat, red scarf | Deadpan professional who has seen it all. Falls asleep at the worst moment. |
| **THE UNDERTAKER** | Top hat, black coat | Creepy, smiles too much (`creepy` face). For "dark job" topics. |

Faces available: deadpan, smirk, grin, shocked, terrified (scream), nervous, sleep, angry, creepy.
They are drawn by code (`faces.py`), so new expressions take minutes.

---

## 3. Demo made in this session

**Short:** "Why Coffins Had Bells", 15.5 s, 1080×1920.

Script (voice: Kokoro `am_puck`, speed 1.12):
> In the 1800s, people had one huge fear. / Being buried alive. / So inventors built coffins with a bell on top. / Wake up underground? Just pull the string. / Someone hears the bell, and digs you out. / There was just one problem. / There's no record it ever saved anyone.

Shots:
1. Wide moonlit graveyard, DEX nervous
2. Close-up scream with camera shake
3. Orbit around the safety bell
4. Underground cross-section: DEX wakes in the coffin and pulls, the bell rings on the surface
5. The digger hears it and raises his lantern
6. Deadpan DEX in the coffin
7. Payoff: the digger is asleep right beside the ringing bell, snoring

Sound:
- night wind, low drone and a detuned music box;
- a synthesized bell, whooshes on every cut;
- bass hit on "buried alive";
- riser and impact on the twist;
- snoring;
- loudness normalized to -14 LUFS.

**Thumbnail:** "NOBODY CAME". Big screaming DEX in a red satin coffin, a red arrow along the rope to the bell, the digger asleep with "Zzz".

### Packaging for this Short
- **Title:** `Why Coffins Had Bells` (alt A/B: `The Bell That Never Saved Anyone`)
- **Description:**
  > In the 1800s, the fear of being buried alive was so real that inventors patented "safety coffins" with a bell above the grave and a string inside. Sounds genius… there's just one problem. 🔔⚰️
  >
  > Fun fact: "saved by the bell" does NOT come from this. It's a boxing phrase.
  >
  > #history #weirdhistory #shorts #stickman #creepy
- **Tags:** safety coffin, buried alive, why coffins had bells, weird history, creepy history, victorian history, taphophobia, saved by the bell, history shorts, stickman animation, 3d stickman, dark history, history facts
- **Pinned comment:** "Would you trust the bell? 🔔 Or sleep with a shovel?"

---

## 4. Next 20 topics (true, spooky + funny, same formula)
1. Why Graves Had Iron Cages (mortsafes vs. bodysnatchers). The Digger and DEX guard a grave.
2. The Job of Waking People Before Alarm Clocks (knocker-uppers)
3. Why Plague Doctors Wore Bird Masks
4. Why Graveyards Had Watchtowers (resurrection men)
5. The Paint Made From Real Mummies ("mummy brown")
6. When Europeans Ate Mummies as Medicine
7. The People Paid to Eat Your Sins (sin-eaters)
8. The Dancing Plague of 1518
9. The Summer London Smelled So Bad Parliament Fled (Great Stink, 1858)
10. Why Victorian Wallpaper Was Deadly (arsenic green)
11. The Job of Collecting Leeches With Your Own Legs
12. The Men Who Searched London's Sewers for Coins (toshers)
13. Why Romans Washed Clothes in Urine
14. The War Australia Lost to Birds (Emu War, 1932)
15. Why Sailors Never Whistled on Ships
16. "Saved by the Bell" Is a Lie (sequel to this Short)
17. Why Church Bells Rang While You Were Still Dying (the "passing bell")
18. The Undertaker Who Invented the Phone Exchange (Almon Strowger, automatic exchange)
19. Why Old Houses Had "Witch Bottles" in the Walls
20. Why Medieval Animals Were Put on Trial

Check every fact before scripting, and keep the "no record / historians doubt" honesty. Comments punish wrong facts.

**Long videos:** after 8–10 Shorts, stitch them into "Weirdest Jobs in History" or "Creepiest Things Victorians Did" (8–12 min) with linking narration. Same cast, same sets.

---

## 5. Production pipeline (all local, free)

Code lives in `stickman/3d/`:

| File | Purpose |
|---|---|
| `faces.py` | Draws the face expressions as PNGs (PIL) |
| `lib.py` | Blender helpers, materials, the `Char` rig (cast outfits), poses |
| `gset.py` | Graveyard set, lighting, render settings (Cycles, AgX look, mist, glare) |
| `tts.py` | Kokoro voice-over plus word timings (`timing.json`) |
| `shots.py` | The Short's 7 shots, rendered frame by frame |
| `assemble.py` | Upscale, word-by-word captions, sound design, encode |
| `thumb.py`, `thumb3.py`, `compose_thumb.py` | Thumbnail layers and composite |

Commands:
```bash
python3 tts.py                                    # voice.wav + timing.json
python3 faces.py                                  # face PNGs
blender -b -P shots.py -- 0 373 frames            # ~10 s/frame at 540x960 on 4 CPU cores
python3 assemble.py frames short.mp4
blender -b -P thumb3.py -- th_H_hi.png 1200 1140 40
blender -b -P thumb.py  -- B th_B_hi.png 660 720 40
python3 compose_thumb.py
```

Speed: about 1 hour of CPU per 15 s Short. With a GPU it is 10–20× faster.
New topic = new script, a new set file (reuse the cast), and a new `shots.py`.

---

## 6. Honest limits
- Full competitor videos and their tags couldn't be pulled (downloads are blocked here). If you paste transcripts or tags, the formula can be refined.
- No vidIQ data was used (no credits). The kie.ai key returned 401 and wasn't used.
- Numbers are from public listings on the research date and will move.
