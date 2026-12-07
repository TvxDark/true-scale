# Free local AI image generation (no API, no credits): FLUX.1-schnell (Apache-2.0, commercial use OK)
# running on stable-diffusion.cpp, the same local engine Open Generative AI uses. CPU works; a GPU is much faster.
#
# setup once:
#   uv venv -p 3.11 ~/sdcpp && . ~/sdcpp/bin/activate && uv pip install stable-diffusion-cpp-python pillow huggingface_hub
#   python tools/free_image.py --download          # ~9.6 GB of model files into ~/models/flux
# usage:
#   python tools/free_image.py "prompt" out.png [--w 768 --h 1344 --steps 4 --seed 1]
import argparse, os, time
D = os.environ.get('FLUX_DIR', os.path.expanduser('~/models/flux'))
FILES = [('city96/FLUX.1-schnell-gguf', 'flux1-schnell-Q4_K_S.gguf'), ('city96/t5-v1_1-xxl-encoder-gguf', 't5-v1_1-xxl-encoder-Q4_K_M.gguf'),
         ('comfyanonymous/flux_text_encoders', 'clip_l.safetensors'), ('second-state/FLUX.1-schnell-GGUF', 'ae.safetensors')]
ap = argparse.ArgumentParser()
ap.add_argument('prompt', nargs='?'); ap.add_argument('out', nargs='?', default='out.png')
ap.add_argument('--w', type=int, default=768); ap.add_argument('--h', type=int, default=768)
ap.add_argument('--steps', type=int, default=4); ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--download', action='store_true')
a = ap.parse_args()
if a.download:
    from huggingface_hub import hf_hub_download
    for r, f in FILES: print(hf_hub_download(r, f, local_dir=D))
    raise SystemExit
from stable_diffusion_cpp import StableDiffusion
sd = StableDiffusion(diffusion_model_path=f'{D}/{FILES[0][1]}', t5xxl_path=f'{D}/{FILES[1][1]}', clip_l_path=f'{D}/{FILES[2][1]}',
                     vae_path=f'{D}/{FILES[3][1]}', vae_decode_only=True, n_threads=os.cpu_count(), verbose=False)
t = time.time()
img = sd.generate_image(prompt=a.prompt, width=a.w, height=a.h, cfg_scale=1.0, sample_method='euler', sample_steps=a.steps, seed=a.seed)[0]
img.save(a.out); print('saved', a.out, img.size, f'{time.time() - t:.0f}s')
