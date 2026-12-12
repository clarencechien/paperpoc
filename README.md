# 紙上歸途

[開啟 GitHub Pages 播放頁](https://clarencechien.github.io/paperpoc/)　·　[下載 720p MP4](./taipei-yonghe.mp4)　·　[下載 1080p MP4](./taipei-yonghe-1080.mp4)

另有 44 秒的 [《紙雕遊永和》互動版](https://clarencechien.github.io/paperpoc/yonghe/)　·　[觀看 MP4](./yonghe/film.mp4)　·　[Three.js 原始碼與部署說明](./projects/yonghe/README.md)。小郵車從臺北出發，沿中正橋、頂溪與樂華夜市開往四號公園。

每一幕從平放的黑白鉛筆線稿開始。機群飛抵後沿摺線展翼，以各自的紙片組出牆面、屋頂、陽台、騎樓、車道、河面、橋墩及兩道橋拱。十三架小紙飛機先拼出小黃的平面車模印刷稿，接著車門、擋風玻璃、引擎蓋與車尾共用鉸鏈摺起。全片以三維座標、深度測試與移動光影逐格算繪。

播放頁可以直接跳到[中正橋](https://clarencechien.github.io/paperpoc/?scene=bridge)或[永和](https://clarencechien.github.io/paperpoc/?scene=yonghe)，也可[展開三幕的鉛筆稿、拼裝與完成畫面](https://clarencechien.github.io/paperpoc/#assembly)。街景是按行程取景的縮尺紙模型。店面、瓦頂、樹冠與小黃使用 ImageGen 製作的模型攝影風格圖材。側牆另使用 [ambientCG / CC0Textures 的 Bricks25 實拍磚紋](https://ambientcg.com/view?id=Bricks025)，採用 [scikit-image 發布的 CC0 版本](https://github.com/scikit-image/scikit-image/blob/v0.25.2/skimage/data/_fetchers.py)。

全片 32 秒。兩種畫質共用 1,920 個逐格算繪的來源畫格，各自編成 60 fps 的 H.264 / AAC 串流。播放頁預設 720p，可切換 1080p、全螢幕或章節。另提供 540p、30 fps 省流量版；瀏覽器回報省流量模式或 2G／3G 連線 時會先選用這一版。MP4 的索引置於檔首。

## 路線

根據 OpenStreetMap 有向道路網，片中路線約 6.9 公里。左上角的小地圖採北朝上，呈現實際行車線。紙雕舞台壓縮了街廓長度及彎道。由信義路五段出發，經基隆路二段、和平東路、和平西路與重慶南路三段，從中正橋北端向南跨越新店溪，抵達永和路二段。可檢查[座標與授權](./data/README.md)及[原始行車線](./data/taipei.geojson)。

## 重製影片

本作採用 [Shikhar 的 Papercraft 技能](https://github.com/xikhar/papercraft/tree/30e9aaff8aa244e2237f3ea8921952dcd2e8cda8/skills/papercraft) 的薄卡紙切邊、插片樹冠、鉸鏈、消光材質與斜俯視微縮攝影規範。紙纖維取自 paperSheet，鋼琴與摺紙聲由上游音效函式產生。授權收錄在 vendor/papercraft/LICENSE。

[paper_city.py](./tools/paper_city.py) 描述每個模型各面的三維切片、照片印紋及接合位置。[pop_up.py](./tools/pop_up.py) 將建成的模型投影到水平紙面，從輪廓、影調和排線產生鉛筆稿；同一個模型的各面沿用 [flock.py](./tools/flock.py) 的連續紙飛機摺線。每張卡片對位、立起後遮住對應底稿。雙拱、橋面、橋墩與水面分別佔有不同高度，影子投射到實際的接收面。小黃使用 [model.py](./tools/model.py) 的連動摺紙車模。[圖材與出處](./data/atelier/README.md)

使用支援 EGL 和桌面 OpenGL 3.3 的 Linux 環境（可用 Mesa llvmpipe）、Python 3.10 以上、Noto Serif CJK 字型和 FFmpeg。重製音軌及執行下列本機播放伺服器需 Node.js。

```sh
python3 -m pip install moderngl glcontext numpy scipy Pillow
node tools/score.mjs /tmp/paper-score.wav
ffmpeg -y -i /tmp/paper-score.wav -c:a aac -b:a 96k score.m4a
python3 tools/render.py --editions .
npx --yes http-server@14.1.1 . -a 127.0.0.1 -p 3123 -c-1
```

本機開啟 http://127.0.0.1:3123/ 。伺服器支援 HTTP Range，可直接跳至影片中段及在同一時間點切換畫質。若要打包成不需網路的單檔，執行 `python3 tools/standalone.py`，再開啟產出的 paper-film-offline.html。
