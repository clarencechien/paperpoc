# 紙上歸途

[開啟 GitHub Pages 播放頁](https://clarencechien.github.io/paperpoc/)　·　[下載 720p MP4](./taipei-yonghe.mp4)　·　[下載 1080p MP4](./taipei-yonghe-1080.mp4)

紙模型小黃沿著展開圖的摺線立起，從台北 101 開往永和。紙飛機群攜帶各自的印刷區塊，合上信義街屋的窗面、橋面的標線、中正橋的拱肋和永和豆漿店的招牌。

本版先用 ImageGen 製作三張紙雕分鏡，再直接採用同一張畫面的紙紋與切邊製作 2.5D 紙劇場。可在播放頁展開分鏡，或查看[信義街口](./data/storybook/xinyi.jpg)、[中正橋](./data/storybook/bridge.jpg)和[永和](./data/storybook/yonghe.jpg)。場景是藝術化的紙雕模型。

全片 32 秒。兩種畫質共用 1,920 個逐格算繪的來源畫格，各自編成 60 fps 的 H.264 / AAC 串流。播放頁預設 720p，可切換 1080p、全螢幕或章節。另提供 540p、30 fps 省流量版；瀏覽器回報省流量模式或 2G／3G 連線 時會先選用這一版。MP4 的索引置於檔首。

## 路線

根據 OpenStreetMap 有向道路網，片中路線約 6.9 公里。左上角的小地圖採北朝上，呈現實際行車線。紙雕舞台壓縮了街廓長度及彎道。由信義路五段出發，經基隆路二段、和平東路、和平西路與重慶南路三段，從中正橋北端向南跨越新店溪，抵達永和路二段。可檢查[座標與授權](./data/README.md)及[原始行車線](./data/taipei.geojson)。

## 重製影片

本作依照 [Shikhar 的 Papercraft 技能](https://github.com/xikhar/papercraft/tree/30e9aaff8aa244e2237f3ea8921952dcd2e8cda8/skills/papercraft) 的卡紙切邊、鉸鏈摺面、消光紙材和斜俯視微縮攝影規範製作。紙面纖維取自套件的 paperSheet，氈音鋼琴與摺紙聲直接呼叫套件音效函式。[model.py](./tools/model.py) 提供立體摺車鉸鏈，[flock.py](./tools/flock.py) 提供連續展翼的紙飛機摺線。[scenes.py](./tools/scenes.py) 定義分鏡、拼片位置與飛行時序。[storybook.py](./tools/storybook.py) 為車身各面定位印刷圖、逐格合成機群、輪轂、河面、蒸氣與橋欄遮擋，並將未壓縮畫格分流至兩個編碼器。上游 MIT 授權收錄在 vendor/papercraft/LICENSE。

使用支援 EGL 和桌面 OpenGL 3.3 的 Linux 環境（可用 Mesa llvmpipe）、Python 3.10 以上、Noto Serif CJK 字型和 FFmpeg。重製音軌及執行下列本機播放伺服器需 Node.js。

```sh
python3 -m pip install moderngl glcontext numpy scipy Pillow
node tools/score.mjs /tmp/paper-score.wav
ffmpeg -y -i /tmp/paper-score.wav -c:a aac -b:a 96k score.m4a
python3 tools/render.py --editions .
npx --yes http-server@14.1.1 . -a 127.0.0.1 -p 3123 -c-1
```

本機開啟 http://127.0.0.1:3123/ 。伺服器支援 HTTP Range，可直接跳至影片中段及在同一時間點切換畫質。若要打包成不需網路的單檔，執行 `python3 tools/standalone.py`，再開啟產出的 paper-film-offline.html。
