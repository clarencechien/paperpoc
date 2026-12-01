# 紙上歸途

[開啟 GitHub Pages 播放頁](https://clarencechien.github.io/paperpoc/)　·　[下載 720p MP4](./taipei-yonghe.mp4)　·　[下載 1080p MP4](./taipei-yonghe-1080.mp4)

一張印有車頂、擋風玻璃、車門和輪胎的平面展開圖，沿摺線合成台灣小黃。紙飛機分成幾股，在小黃前方交會。六張錯縫卡紙合為一段車道，其他機群則拼起路緣、街屋窗面、樹冠、中正橋的拱肋與新店溪水紋。斜俯視鏡頭從台北 101 跟車出發，看著紙路跨過中正橋，最後停在永和橋頭的世界豆漿大王。機翼印上梅花，街屋帶有花窗、騎樓、紅燈籠和遮雨棚。

影片長 32 秒，預先算繪成每秒 30 格的 H.264 與 AAC 影片。播放頁預設 720p，可切換原生算繪的 1080p、全螢幕或跳至指定片段。MP4 索引置於檔首，播放器只載入所選畫質。

## 路線

根據 OpenStreetMap 有向道路網，片中路線約 6.9 公里。右下角的小地圖採北朝上，呈現實際行車線。紙雕舞台壓縮了街廓長度及彎道。由信義路五段出發，經基隆路二段、和平東路、和平西路與重慶南路三段，從中正橋北端向南跨越新店溪，抵達永和路二段。可檢查[座標與授權](./data/README.md)及[原始行車線](./data/taipei.geojson)。

## 重製影片

本作依照 [Shikhar 的 Papercraft 技能](https://github.com/xikhar/papercraft/tree/30e9aaff8aa244e2237f3ea8921952dcd2e8cda8/skills/papercraft) 的卡紙切邊、鉸鏈摺面、消光紙材和斜俯視微縮攝影規範製作。紙面纖維取自套件的 paperSheet，氈音鋼琴與摺紙聲直接呼叫套件音效函式。車身展開圖和場景模型寫在 [model.py](./tools/model.py)，飛行、摺疊與各紙片的拼接位置在 [flock.py](./tools/flock.py)。先以 ImageGen 製作場景參考圖，再生成街屋立面和剪紙配景素材。建築表面和樹冠拆成相鄰印刷區，映射到各自飛入的紙片上。[prints.py](./tools/prints.py) 整理這些素材並繪製小黃和機翼印花，[film.py](./tools/film.py) 負責離線 3D 攝影、陰影、景深和封裝。上游 MIT 授權收錄在 vendor/papercraft/LICENSE。

使用支援 EGL 和桌面 OpenGL 3.3 的 Linux 環境（可用 Mesa llvmpipe）、Python 3.10 以上、Noto Serif CJK 字型和 FFmpeg。重製音軌及執行下列本機播放伺服器需 Node.js。

```sh
python3 -m pip install moderngl glcontext numpy scipy Pillow
node tools/score.mjs /tmp/paper-score.wav
ffmpeg -y -i /tmp/paper-score.wav -c:a aac -b:a 96k score.m4a
python3 tools/render.py --width 1280 --output taipei-yonghe.mp4
python3 tools/render.py --width 1920 --output taipei-yonghe-1080.mp4
npx --yes http-server@14.1.1 . -a 127.0.0.1 -p 3123 -c-1
```

本機開啟 http://127.0.0.1:3123/ 。伺服器支援 HTTP Range，可直接跳至影片中段及在同一時間點切換畫質。若要打包成不需網路的單檔，執行 `python3 tools/standalone.py`，再開啟產出的 paper-film-offline.html。
