# 紙上歸途

[開啟 GitHub Pages 播放頁](https://clarencechien.github.io/paperpoc/)　·　[下載 720p MP4](./taipei-yonghe.mp4)　·　[下載 1080p MP4](./taipei-yonghe-1080.mp4)

紙飛機從天上飛入，機翼攤成印著雙北街網的摺頁，摺頁翻成街景前緣。金黃方紙摺出一部計程車，從台北 101 行經中正橋，停在永和橋頭的世界豆漿大王。梅花剪紙、燕子、花窗與燈籠使用刻空、疊紙和多色套印呈現。

影片長 32 秒。播放頁預設使用 720p H.264 與 AAC、固定 30 fps；可切換 1080p、全螢幕，或點選片段。影片已預先算繪並將索引放在檔案開頭。網站以靜態檔案提供，播放時只解碼使用者選擇的影片。

## 路線

根據 OpenStreetMap 有向道路網，片中路線約 6.9 公里。由信義路五段出發，經基隆路二段、和平東路、和平西路與重慶南路三段，從中正橋北端向南跨越新店溪，抵達永和路二段。可檢查[座標與授權](./data/README.md)及[原始行車線](./data/taipei.geojson)。

## 重製影片

紙藝鏡頭和摺紙面片在 tools/film.py 內。紙張纖維、氈音鋼琴和翻紙聲使用 [Shikhar 的 Papercraft](https://github.com/xikhar/papercraft/tree/30e9aaff8aa244e2237f3ea8921952dcd2e8cda8)。套件的 MIT 授權在 vendor/papercraft/LICENSE。需要 Python 3、Pycairo、Noto CJK 字型與 FFmpeg。重製音軌另需 Node.js。

```sh
node tools/score.mjs /tmp/paper-score.wav
ffmpeg -y -i /tmp/paper-score.wav -c:a aac -b:a 96k score.m4a
python3 tools/render.py --width 1280 --output taipei-yonghe.mp4
python3 tools/render.py --width 1920 --output taipei-yonghe-1080.mp4
python3 -m http.server 3123 --bind 127.0.0.1
```

本機開啟 http://localhost:3123 。若要打包成不需網路的單檔，執行 `python3 tools/standalone.py`，再開啟產出的 paper-film-offline.html。
