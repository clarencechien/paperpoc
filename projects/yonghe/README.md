# 紙雕遊永和

[在 GitHub Pages 播放](https://clarencechien.github.io/paperpoc/yonghe/) · [近看紙雕](https://clarencechien.github.io/paperpoc/yonghe/#car) · [影片版](../../yonghe/film.mp4) · [回到《紙上歸途》](https://clarencechien.github.io/paperpoc/)

![小郵車和紙飛機經過中正橋](docs/postcard.jpg)

一張平攤的朱紅色紙樣，先立起車門，再闔上車頂。小郵車沿著紙飛機鋪出的路穿過新店溪，跟著街角的豆漿店、捷運站與夜市招牌，抵達四號公園。全長 44 秒，使用 Three.js、Canvas 印字、Web Audio 和程式生成的幾何。

![飛機攤成車道、豆漿店牆面及招牌的連續畫格](docs/unfold.jpg)

把播放進度拉到 5 至 6 秒，跟著機頭的紅色邊條，能看到同一張紙上的白箭頭轉回朝上。16 至 20 秒看世界豆漿大王，先是店內和側牆，再來是樓上窗面、屋頂和招牌。

## 近看紙雕

![郵車、摺紙車道與豆漿店的模型展示](docs/bench.jpg)

播放時按右上方「近看紙雕」，或直接開啟 [模型展示](https://clarencechien.github.io/paperpoc/yonghe/#car)。左右拖曳旋轉，上下拖曳改變俯角，也可按方向鍵。從上方選模型，下方按鈕可跳到兩端，滑桿可停在中間。按 Esc 或「回到旅程」接著看。

- **郵車**　從紙樣摺到立體，約一半時能從車頂看見方向盤、儀表板與兩排座椅。
- **紙飛機**　往左推，機翼逐次打開，露出柏油與白色箭頭。

## 四個街角

![世界豆漿大王、頂溪站、樂華夜市、國立臺灣圖書館的近看畫面](docs/landmarks.jpg)

播放到這四幕時按「近看紙雕」，會直接打開當前地標。選模型時網址會跟著換，在 GitHub Pages 複製網址就能分享該棟。拖動下方滑桿看細節，按「入口實景」等連結在新分頁對照照片。另見[照片來源與建模取捨](docs/route.md#四棟紙屋的實景參考)。

| 直達模型 | 開始時間 | 可以找找看 |
| --- | --- | --- |
| [世界豆漿大王](https://clarencechien.github.io/paperpoc/yonghe/#soy) | 18.7 秒 | 蒸籠右邊有一面小木匾，從右往左讀。雙門兩側各有 21 個放碗盤的小格。 |
| [頂溪站](https://clarencechien.github.io/paperpoc/yonghe/#dingxi) | 22.3 秒 | 1 號出口有橘色橫帶、扶手和五階有止滑條的臺階。 |
| [樂華夜市](https://clarencechien.github.io/paperpoc/yonghe/#lehua) | 30.2 秒 | 轉過牌樓側面，看燈籠、攤位和招牌後面的小街。 |
| [國立臺灣圖書館](https://clarencechien.github.io/paperpoc/yonghe/#library) | 38 秒 | 從側面看雨棚上翹的弧線，沿著綠窗往右能數出十一個紅磚拱。 |

## 播放和編輯

下載單檔 HTML 後，用支援 WebGL 2 的瀏覽器開啟，點「開始旅程」。點左上角地名展開路線圖和選站清單，點畫面或按空白鍵暫停，左右鍵前後跳三秒。按 1× 切到半速（配樂也跟著放慢），拖曳底部時間軸可逐步檢查摺痕。低效能裝置可看 MP4。

從原始碼啟動需要 Node.js 22.12 以上與 npm。請保留儲存庫根目錄的 data 資料夾，建置會讀取原作的紙紋與圖集。

```sh
cd projects/yonghe
npm ci
npm run dev
npm run build
```

開發模式有即時重載。建置結果是 `dist/index.html`，已內嵌腳本和樣式，播放時不用網路。電腦需有繁體中文字型，測試環境使用 Noto CJK。

| 要改的內容 | 檔案 | 做法 |
| --- | --- | --- |
| 地標、車速、路形 | src/route.js | chapters 設定秒數和兩行地名，distance 回傳行車位置，track 決定道路中心 |
| 車子 | src/car.js | 每個面板有自己的轉軸，可換色、改車窗輪廓或調動作起始時間 |
| 飛機與鋪路 | src/crease.js、src/flight.js | pattern 裁出摺線與 UV，sheet 更新同一張紙的位置，roadTime 排定兩側車道的落點和時間 |
| 商店與公園 | src/city.js、src/landscape.js | building 排定立面、側牆、屋頂與招牌的飛行。hinge 安裝騎樓、陽台與櫃台。遠景和樹木用 pop |
| 四棟地標 | src/landmarks.js | breakfast、metro、gateway、library 建立門面零件，招牌印刷另由飛機攤開 |
| 街角裝飾 | src/street.js | 行人、紅綠郵筒、店內陳列、花窗與號誌 |
| 旋轉展示 | src/bench.js | 調整近看視角與照片連結，模型由 city.js 的 exhibit 共用街景零件 |
| 印刷與地圖 | src/prints.js、src/map.js | 調整店面圖集裁切、柏油標線與路線定位。地圖由 scripts/map.py 重建 |
| 用紙、燈光、鏡頭 | src/paper.js、src/lens.js、src/main.js | 色票、裁切、印字、紙紋與景深分開調整。draw 接收焦點、方位、俯角和距離 |
| 聲音、控制介面 | src/music.js、src/player.js、src/style.css | 樂句與紙聲共用固定取樣，播放列取用 chapters，修改片長時一併調整樂句 |

例如，要在市場旁增加一個攤位，可在 city 函式內先挪出地面，選定 x 座標，再放入以下呼叫。車速固定的路段，車子到達時間約為 4.5 加上 x 除以 2.5 秒。住宅和商家會提前展開。

```js
const x = 71.8
block(x, track(x) - 3.85, 3.2, '古早味豆花', turq, '豆花', 3)
```

這個範例會佔用原本鹽酥雞店的位置，請替換那筆資料或把攤位移至空地。延長路程時同步調整距離函式、路片範圍、遠景與片長。每格由絕對秒數計算，倒轉或跳站不用先跑前一段。

## 驗證與輸出

另需 Chromium、繁體中文字型與含 libx264、AAC 的 FFmpeg。預設瀏覽器位置為 Linux 的 /usr/bin/chromium，可用 CHROME 指定。先建置，再執行測試或輸出。

```sh
npm run build
npm test
npm run test:bench
npm run movie
# 調高輸出解析度和幀率
W=1920 H=1080 FPS=24 npm run movie
```

測試會檢查摺線接合、三角形邊長、正面印刷定位、倒帶前後的網格、車速連續、路線定位、網頁控制、換站與重播，並將橫直構圖與抽格存入 frames。輸出預設為 960 × 540、15 fps，保留紙偶逐格動畫的節奏。Yonghe.mp4 是無聲中間檔，Paper-Yonghe.mp4 是混音成片。匯出程式會覆寫同名檔案。只換音樂可執行 `node scripts/soundtrack.mjs`。

[沿途考據與工具選擇](docs/route.md) · [美術設定](ART.md)

## 更新 GitHub Pages

從這個目錄執行 `npm run pages`，會將網頁直接建置到儲存庫的 `yonghe/index.html`，保留同層的影片，並加上回首頁和 MP4 的相對連結。執行 `npm run test:pages` 可在本機模擬子路徑，驗證兩頁導覽、動畫啟動與不支援 WebGL 時的影片連結。一般的 `npm run build` 仍會產生可獨立播放的離線版。不要直接把開發用的 index.html 當成發布檔。

如有重製成片，將含 H.264 畫面與 AAC 配樂的檔案複製到發布位置。

```sh
cp Paper-Yonghe.mp4 ../../yonghe/film.mp4
```

發布位置是 gh-pages 分支根目錄。將原始碼與建置結果一起提交至 main，確認 gh-pages 可以快轉後同步更新。既有《紙上歸途》使用根目錄的 index.html，兩部作品有各自的路徑。
