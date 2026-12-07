# The creator's own voice

The creator wants every video narrated in a clone of their own voice.

**Privacy:** the recording and every audio file made from it stay out of Git and are never uploaded anywhere. Only clone the creator's own voice, never anyone else's.

## Reference clip

- A clean 6 s clip of the creator speaking works best: one take, quiet room, no music.
- Give the clone the exact words spoken in the clip (`ref_text`). Without them the engine may invent words at the start.
- If no clip is available in the session, ask for one once. Until it arrives, use a neutral placeholder voice and say so.

## Engine A: OmniVoice (the creator's preferred sound)

```bash
python3.11 -m venv ovx && ovx/bin/pip install omnivoice==0.2.1 torch==2.8.0 soundfile faster-whisper
```
```python
import torch, soundfile as sf
from omnivoice import OmniVoice
m = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32,
                              asr_model_name="openai/whisper-small", asr_device="cpu")
torch.manual_seed(1)
a = m.generate(text=line, ref_audio="ref_6s.wav", ref_text="<exact words in the clip>",
               language="en", num_step=32, speed=1.0)     # 1.1-1.15 for Shorts
sf.write("line.wav", a[0], 24000)
```

**Licence:** the OmniVoice weights are CC-BY-NC (non-commercial). Before the channel is monetised, switch to a commercial-safe engine (Engine B) or confirm the licence has changed. Tell the creator this.

## Engine B: Chatterbox (MIT licence, commercial use is fine)

`pip install chatterbox-tts faster-whisper "setuptools<81"`, then pass `audio_prompt_path="ref.wav"` to `generate()`. Tune with:
- `exaggeration` between 0.5 and 0.75
- `cfg_weight` between 0.35 and 0.5

`long1/tts_cb.py` runs it per segment, with timings.

## Check every line (always)

1. Transcribe each generated line with faster-whisper (`small.en`).
2. Compare it with the script, ignoring case and punctuation.
3. If a word is missing, added or garbled, regenerate with another seed.
4. Check the speaker likeness with a speaker-embedding cosine (for example Chatterbox's `VoiceEncoder`) against the reference clip, and reject takes that score clearly lower than the rest.
5. Get word timings from the Whisper word timestamps; they drive the captions and the shot cuts.
