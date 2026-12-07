# Quality checklist and lessons that cost re-renders

Each item below came from real feedback on a finished video. Check all of them before rendering.

## 1. Clean image: no pixelation, no shimmer

The black hole video was sent back as "pixelated, not a clean image". There were three causes:

1. **Low-resolution ray trace, upscaled.** The scene was traced into a half-resolution target and stretched.
   - Fix: trace into a target of about 1.5× the output (2880×1620 for 1080p).
   - Downsample in the blit pass with a 4-tap box filter, offsets ±0.25 px in output pixels:
   ```glsl
   uniform sampler2D src; uniform vec2 px;   // px = 1/1920, 1/1080
   vec3 c = texture2D(src, uv + vec2(-.25,-.25)*px).rgb + texture2D(src, uv + vec2(.25,-.25)*px).rgb
          + texture2D(src, uv + vec2(-.25,.25)*px).rgb + texture2D(src, uv + vec2(.25,.25)*px).rgb;
   gl_FragColor = vec4(c * 0.25, 1.0);
   ```
2. **Detail finer than a pixel.** The thin stripes in the accretion disc and the 1-pixel stars aliased and flickered from frame to frame.
   - Fix: filter by footprint. Track the ray's path length `L` in the march. A pixel then covers `pixAng * L / max(|dir.y|, 0.08)` on the disc, where `pixAng = 2*tan(fov/2)/rtHeight`.
   - Fade out any noise octave whose wavelength is close to or below that footprint:
   ```glsl
   float fA = 1.0 - smoothstep(0.2, 0.5, fw * 30.0 / (6.2831 * r));   // 30 = angular frequency of that octave
   float gn = 0.5 + fA * 0.6 * (noise(P) - 0.5) + fB * 0.4 * (noise(P * 2.0) - 0.5);
   ```
   - Give stars a minimum size and keep their energy: `sg = max(0.0125, pow(0.75*fp*420.0, 2.0)); b = exp(-d2*0.5/sg) * (0.0125/sg)`.
   - Use 3D value noise (in angle-cos, angle-sin and log r) rather than `sin(angle * N)` stripes, which shimmer.
3. **Moving texture too fast.** Disc rotation that differs with radius winds the pattern tighter every second until it aliases.
   - Fix: slow the swirl, keeping the time multiplier at about 2.4 or less in the shader, with the swirl factor at most 1.8 on the closest shots.

**Measure it.** Take a shot where the camera holds still and render 30 consecutive frames. The mean absolute frame-to-frame difference (0-255 scale) should be **≤ 0.05**. The black hole went from 0.19 to 0.04.
```bash
ffmpeg -i shot.mp4 -vf "tblend=all_mode=difference,signalstats" -f null - 2>&1 | grep YAVG   # or numpy on extracted frames
```

**Flat-shaded surfaces.** Sun granulation and terrain also alias when cells shrink below a pixel. Use `fwidth()` to soften the cell edges, and blend to the average colour as cells get small:
```glsl
float fw = length(fwidth(p)); float lane = smoothstep(0.0, 0.06 + fw * 1.5, d2 - d1); lane = mix(lane, 0.85, smoothstep(0.04, 0.25, fw));
```

## 2. Calm motion: nothing that makes people dizzy

The black hole video was sent back as "making my head spin". These are the limits that fixed it:

| Thing | Limit |
|---|---|
| Camera roll or spin | ≤ 0.06 rad/s (≈ 3.4°/s) |
| Plunge toward an object | interpolate distance in log space (`loglerp(30, 9, ease(k))`) so speed feels constant, over the whole shot |
| Close orbit or swirl | the disc pattern's angular speed is gentle (see above); never combine a camera orbit and a fast disc swirl |
| Pans | ease in and out, and cover at most about 30% of the frame width per second |
| Wormhole or tunnel textures | a seamless texture (draw everything twice, offset by one tile height) moving slowly; no moving seam |
| White flash on a cut | opacity ≤ 0.15 (it was 0.6 and made grey-pink haze) |
| Light leak overlay | opacity ≤ 0.22 |
| Screen shake | ≤ 4 px, scale ≤ 1.01 (it was 18 px and 1.05) |
| Punch-in on cuts | scale ≤ 1.025 for payoffs, 1.01 elsewhere |
| Pulsing glows | ≤ ±8% brightness at ≤ 0.25 Hz |

`CALM = True` in the plan applies the overlay limits in `build_long.py`. Camera limits belong in the scene code.

## 3. Realism (from the creator's realism feedback)

- Ground objects sit on the surface. Raycast or sample the height function; no floating rocks.
- Astronauts use the rigged `astro.js` (suit, backpack, 5-finger gloves). They walk or float with natural poses, never as a sliding T-pose. In space, pose the arms out (about 0.6), slightly bent.
- Landers are based on real ones (Apollo LM, Viking, Venera, Perseverance) via `landers.js`.
- The Sun has granulation, limb darkening and a soft corona fading to zero by about 1.6 R (no hard ring). The red-giant colour shifts are toned down.
- Planets get an atmosphere glow on the limb, use real textures, and are lit by the Sun's direction.
- Uranus has no bright ring. Saturn's rings cast a shadow.
- Before shipping, compare each new scene type with a real reference image side by side, and fix what differs.

## 4. Text and layout

- Captions show up to 3 words per line, bottom centre. Each word pops in as it is spoken: a 0.16 s rise from blur to sharp.
- Titles sit at the top, with key words in yellow `#FFD60A`.
- Keep everything inside the 90% action-safe area. Labels must never cover the main subject.
- Corner notes stay small: "illustration", "ray-traced simulation", "not to scale".

## 5. QA routine

1. Test stills of every shot, at its start, middle and end, before building.
2. Run `npx hyperframes check`; there must be no errors.
3. After each rendered piece, pull 8 frames into a contact sheet and look at them.
4. Final file: run `ffprobe` for the duration, the `ebur128` filter for loudness (about −14 to −12 LUFS, true peak under −1 dB), and check the frames around each join.
5. Re-cut the Shorts only from the final, approved long video.

## 6. Rendering facts

- The renderer cancels if its parent process exits. Run it as a proper background job, keep stdin open (`exec 3< <(sleep 999999)`), and never use `nohup ... &` from a short-lived shell.
- Background jobs are capped at 2 h. Ray-traced shots ran at about 3.6 s/frame on 4 CPU cores with SwiftShader, so render the heaviest stretches as 25 s quarters.
- Join pieces by copying the video and decoding plus concatenating the audio, then applying a peak limiter. `render_long.sh` and `render_chunk.sh` already do this.
