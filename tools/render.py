"""Render the deterministic film from a local server, with a system Chromium and FFmpeg."""
import argparse
import base64
import shutil
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:3123')
parser.add_argument('--stills', type=Path)
parser.add_argument('--output', type=Path, default=Path('taipei-yonghe.mp4'))
parser.add_argument('--width', type=int, default=1280)
args = parser.parse_args()
width, height = args.width, args.width * 9 // 16
root = Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
                                args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: print(msg.text[:600], flush=True) if msg.type == 'error' else None)
    page.goto(args.url + '/?capture', wait_until='networkidle')
    if errors:
        raise RuntimeError(errors)
    page.wait_for_function('!!window.paperFilm')
    def frame(t, fmt):
        payload = page.evaluate("""([t,fmt])=>{
          window.paperFilm.draw(t);
          return document.querySelector('#film').toDataURL('image/'+fmt,.94).split(',')[1];
        }""", [t, fmt])
        return base64.b64decode(payload)
    if args.stills:
        args.stills.mkdir(parents=True, exist_ok=True)
        for t in [0, 4, 8, 12, 16, 20, 23]:
            (args.stills / f'{t:02}.jpg').write_bytes(frame(t,'jpeg'))
    else:
        fps = 24
        proc = subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe',
            '-framerate',str(fps),'-c:v','mjpeg','-i','-','-i',str(root/'score.m4a'),
            '-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p',
            '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
            '-vf','scale=out_color_matrix=bt709','-c:a','copy','-movflags','+faststart',str(args.output)],stdin=subprocess.PIPE)
        try:
            for i in range(24*fps):
                proc.stdin.write(frame(i/fps,'jpeg'))
                if i%96 == 0: print(f'{i}/{24*fps}', flush=True)
        finally:
            proc.stdin.close()
            if proc.wait(): raise RuntimeError('FFmpeg encoding failed')
    browser.close()
    if errors: raise RuntimeError(errors)
