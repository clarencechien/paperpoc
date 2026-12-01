"""Create a self-contained native video player for offline viewing."""

import argparse
import base64
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path, default=Path("paper-film-offline.html"))
args = parser.parse_args()
mp4 = base64.b64encode((root / "taipei-yonghe.mp4").read_bytes()).decode("ascii")
args.output.write_text(
    '<!doctype html><html lang="zh-Hant"><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">'
    "<title>紙上歸途</title><style>body{margin:0;background:#173b3a;height:100svh;"
    "display:grid;place-items:center}video{width:100%;max-height:100svh}</style>"
    '<video controls playsinline aria-label="紙上歸途" src="data:video/mp4;base64,'
    + mp4
    + '"></video></html>',
    encoding="utf-8",
)
