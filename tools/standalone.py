"""Bundle the scene and its soundtrack into one offline HTML file using esbuild."""
import argparse
import base64
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--esbuild', default='esbuild', help='Path to the esbuild executable')
args = parser.parse_args()
bundle = subprocess.run(
    [args.esbuild, 'scene.js', '--bundle', '--minify', '--format=iife',
     '--alias:three=./vendor/three/three.module.min.js', '--legal-comments=inline'],
    capture_output=True, check=True, text=True, cwd=root,
).stdout.replace('</script', '<\\/script')
licenses = '\n'.join((root / 'vendor' / name / 'LICENSE').read_text() for name in ['papercraft', 'three'])
audio = base64.b64encode((root / 'score.m4a').read_bytes()).decode()
page = (root / 'index.html').read_text()
start = page.index('<script type="importmap">')
end = page.index('</script>', start) + len('</script>')
page = page[:start] + page[end:]
page = page.replace('src="score.m4a"', f'src="data:audio/mp4;base64,{audio}"')
page = page.replace('<script type="module" src="./scene.js"></script>',
                    f'<!--\n{licenses}\n-->\n<script>{bundle}</script>')
(root / 'taipei-yonghe.html').write_text(page)
