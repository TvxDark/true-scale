# Stickman Shorts channel brief (Dec 2026)

> **For the session making the videos.** New channel, separate from @truescale-hq.
> Main character: **MILO** (code-built 3D stickman, files in `stickman/`). View counts are public YouTube numbers from 6 Dec 2026.

---

## 1. The two channels we studied

### @celyxi: 3D story Shorts (copy this format first)
**17K subscribers from only 32 Shorts.** Description: "making fun animated stories".

| Short | Views |
|---|---|
| The Pickpocket Who Gave Everything Back | 8.1M |
| He Begged to Stay in Prison for 5 More Years! | 6.4M |
| Why Sailors Stitched Noses Back On? | 3.9M |
| The Pilot Who Saved a Stadium | 845K |
| The Dad Your Mom Rented | 711K |
| A Pharaoh Gave His Daughter to a Thief | 685K |
| Why Some Fuel Trucks Drag a Chain on the Road | 668K |
| The Samurai Who Let a Stranger Spit on Him | 483K |
| lowest: Why He Stopped the Manhole Rescue | 4.5K |

**How it's made:**
- **Look:** soft 3D cartoon. Big round white heads, thin black stick arms and legs, small clothed bodies, detailed cosy 3D rooms and streets, warm light.
- **Story:** a short, strange, real-sounding story (history, jobs, odd customs) with a twist or a kind ending.
- **Voice:** one calm narrator from the first second.
- **Captions:** 1–2 words at a time, small, white with a dark outline, centred low.
- **Faces:** big expressions on every line. Each line of the script gets its own shot.
- **Length:** about 30–60 s, a new camera angle every 1–3 s.

**Title formulas (the hook is the title):**
- "The [person] Who [did the opposite of what you expect]": The Pickpocket Who Gave Everything Back, The Samurai Who Let a Stranger Spit on Him
- "Why [people] [do a strange real thing]?": Why Sailors Stitched Noses Back On?, Why Fuel Trucks Drag a Chain
- "He [did something no one would do]!": He Begged to Stay in Prison
- **Flops** are vague titles with no surprise (Why He Stopped the Manhole Rescue: 4.5K).

### @thoughtshine: motivational metaphor Shorts (copy later, for volume)
**62.3K subscribers, 795 Shorts.** "Daily Motivational Videos, Shorts, and Success Quotes". Its 11 long videos get under 1K views each.

| Short | Views |
|---|---|
| Comparing Yourself With Others Can Destroy Your Focus | 6.1M |
| Stop Quitting On Yourself — Give 120% And Win | 6.0M |
| Invest in Your Time, Own Success🔥 | 5.8M |
| The Power of Consistency 💯 | 4.1M |
| Learn from your mistakes 📖 | 3.8M |
| They See the Success, Not the Struggle | 2.8M |
| Job vs Business: Send This to Your Bro | 2.7M |
| Hard work ❌ Smart work ✅ / Perfection is a trap… | 2.1M each |

**How it's made:**
- **Layout:** black frame. Small banner at the top: "SUBSCRIBE NOW… Or you'll never see me again". Under it a 2-line **"POV: …"** text in yellow and red (e.g. "POV: Day one feels heavy… but consistency changes everything."). Under that, a boxed 3D animation.
- **The animation is one visual metaphor that compares two choices:** a stickman dragging a ball and chain "In a day / In a month / In a year"; two balls in water, "Quitting" sinks and "Giving 120%" floats; a crowd walking the "9-5 JOB" road while "YOU" and "BRO" take the "BUSINESS" road.
- **Sound:** no voice. Emotional music only, which makes it cheap and lets every language watch it.
- **Length:** 8–20 s, made to loop.
- **Share trigger:** "Send this to your bro".

## 2. Our main character: MILO

![sheet](MILO_character_sheet.png)

- **Head:** big round off-white ball head (#f4efe6) with a black spiky hair crown.
- **Clothes:** orange hoodie (#ff7a1a) with white drawstrings and a front pocket.
- **Body:** thin black stick arms and legs, round black ball hands, white sneakers with red soles.
- **Feel:** a kind, slightly unlucky everyman. He is always the viewer.
- **Range:** 16 expressions (neutral, happy, laughing, smug, sad, crying, angry, shocked, scared, confused, disgusted, embarrassed, in love, tired, determined, nervous) and 12 poses (idle, wave, cheer, shrug, point, think, sad, angry, scared, run, facepalm, hands on hips).
- **Side characters** use the same body with a new outfit, hair and accessories. Ready now: The Boss, Grandma, The Thief, Officer, Lily. New ones take a few lines in `CAST`.

**Code** (Three.js r170, renders headless with Playwright):

| File | What it does |
|---|---|
| `stickman/character.js` | `makeCharacter(outfit)` builds a character; then `setFace('shocked')` and `setPose('run')` or `applyPose(lerpPose(a, b, t))`. Also holds `EXPRESSIONS`, `POSES`, `CAST` |
| `stickman/main.js` | `buildStreet(scene)` (the 3D street world), studio cells, the cast photo |
| `stickman/anim.js` | the 10 s demo Short: shot list, walk cycle, camera moves, flying money |
| `stickman/tts_demo.py` | Kokoro voice with word timings |
| `stickman/render_anim.cjs` | renders the frames |
| `stickman/MILO_demo_short.mp4` | the finished demo |

**Next to build:** more worlds (a room, a prison, a ship, an office, a desert), lip-flap while a character talks, more props.

## 3. Master prompts for ChatGPT images (optional)

Use these only for thumbnails, backgrounds or new side-character ideas. **For the videos themselves use the code character.** It never changes between frames and it can be animated. AI images drift a little every time.

**A. Main character model sheet** (send first, keep the result as the reference image):
```
Create a character model sheet for a 3D animated YouTube Shorts series.
Character name: MILO. Style: soft, clean 3D cartoon render, like a modern stylized animated short; smooth matte materials, soft studio lighting, gentle ambient occlusion, pastel cream background, no outlines.
Design (must never change):
- Head: a very large, perfectly round, smooth off-white ball head (color #F4EFE6), about the same height as the whole body below it. No ears, no nose.
- Hair: a small crown of 7–9 sharp black spikes on top of the head, pointing up and slightly back.
- Face: drawn-on cartoon face. Two big white oval eyes with thick black outlines and round black pupils with a small white highlight; thick black rounded eyebrows; a simple black line mouth. Soft pink blush when happy.
- Body: small rounded torso wearing a bright orange hoodie (#FF7A1A) with two white drawstrings and a front pocket.
- Limbs: very thin, smooth black stick arms and legs, round black ball hands (no fingers).
- Shoes: chunky white sneakers with red soles.
Layout: one image, 16:9, front view, 3/4 view, side view and back view standing in a row, full body, same scale, evenly lit, labels under each view. Keep every proportion and color identical in all views.
```

**B. Emotion sheet** (attach the model sheet image):
```
Using the attached MILO model sheet as the exact reference (same head shape, hair spikes, hoodie, colors and proportions; only the face and pose change), create an expression sheet: a 4×4 grid of head-and-shoulders portraits on a pastel cream background, each labeled underneath:
neutral, happy, laughing, smug, sad, crying (blue tear streams), angry (red anger mark), shocked (huge eyes, open mouth), scared (pale face, sweat drop), confused (question mark), disgusted (greenish face, tongue out), embarrassed (deep blush, sweat drop), in love (heart eyes), tired (half-closed eyes, eye bags), determined, nervous (wavy mouth, sweat drop).
Faces stay simple and drawn-on: thick black outlines, big readable expressions. Do not change the character's design.
```

**C. Pose sheet** (attach the model sheet):
```
Using the attached MILO model sheet as the exact reference, create a full-body pose sheet, 6×2 grid, pastel background, labeled: idle, waving, cheering with both arms up, shrugging, pointing, thinking with hand on chin, sad slouch, angry fists, scared with hands up, running, facepalm, hands on hips. Same design, same colors, same proportions in every pose; the thin black stick limbs bend smoothly at elbows and knees.
```

**D. Side character** (attach the model sheet; change the bracketed part every video):
```
Create a new side character in exactly the same art style and body proportions as the attached MILO model sheet (same huge round off-white ball head, drawn-on face, thin black stick limbs, ball hands, small rounded torso). Only the outfit, hair or hat, and accessories change:
[an old pirate captain: red bandana, eye patch, striped shirt, grey beard drawn on the face].
Show front view and 3/4 view, full body, pastel background, labeled with the character's name.
```

**E. Scene** (attach the model sheet):
```
Vertical 9:16 frame from a 3D animated Short. Same art style as the attached reference. MILO [is kneeling on a city sidewalk, picking up a brown leather wallet full of money, shocked face]. Setting: [a colorful toy-like city street with pastel apartment buildings, trees and lamp posts, morning sunlight]. Soft cinematic lighting, shallow depth of field, no text in the image.
```

**Tips for consistency in ChatGPT:**
- Always attach the model sheet.
- Repeat the design lines word for word.
- Generate one image per message.
- When something drifts, say exactly what to fix ("hair spikes must be black, hoodie must be orange #FF7A1A").

## 4. First 15 video ideas (our scripts, our characters)

**Story format (like @celyxi).** All are real stories or practices. Fact-check each with 2 sources before writing.
1. The Robber Who Thought Lemon Juice Made Him Invisible (McArthur Wheeler, 1995)
2. The Soldier Who Kept Fighting a War for 29 Years After It Ended (Hiroo Onoda)
3. The Man Who Survived Both Atomic Bombs (Tsutomu Yamaguchi)
4. The Cook Who Survived 3 Days at the Bottom of the Ocean (Harrison Okene, 2013)
5. The Woman Who Survived the Titanic… and Its Two Sister Ships' Disasters (Violet Jessop)
6. The Conman Who Sold the Eiffel Tower (Victor Lustig, 1925)
7. The Dog Who Waited at the Station for 9 Years (Hachikō)
8. The Prisoners Who Escaped Alcatraz With Fake Heads (1962)
9. Why Pilots Never Eat the Same Meal
10. Why Japanese Train Drivers Point at Everything
11. Why Airplane Windows Are Round
12. Why Surgeons Wear Green or Blue

**Motivation format (like @thoughtshine).** No voice; Milo is "YOU", side characters are "BRO", "THE CROWD" or "1%".

13. POV: Day 1 vs Day 365 (Milo dragging a weight that gets lighter)
14. Job vs Business: send this to your bro
15. Everyone saw the success, nobody saw the 3 a.m. nights

## 5. Production rules

- **Same format, same kind of hook, same kind of topic: yes. Same script or same visuals: no.** Write every script in our own words, with our own characters and our own scenes. Near-copies get "reused content" demonetization and copyright claims, and they kill a new channel fast. Facts and true stories are free to retell.
- **Story Shorts:**
  - Voice from 0.0 s, and the first line is the title as a question or a shock.
  - A new shot every 1–3 s.
  - Big faces on every line.
  - The twist lands in the last 5 s.
  - Loop the last line back into the first.
- **Captions:** 1–2 words, white with a black outline, the current word in yellow, at about 65% of the screen height.
- **Posting:** post daily to start. @thoughtshine posted 795 Shorts. After 2 weeks, compare **Viewed vs swiped away** and **Average % viewed** for the two formats in YouTube Studio, then make more of the winner.
