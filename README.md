# 紙上歸途

一輛黃色紙雕計程車從台北 101 腳下出發，經福和橋跨過新店溪，停在永和巷口的豆漿店前。24 秒的微縮場景將街廓、橋長和行車時間按敘事比例縮短。

## 觀看

直接播放 [720p 影片](taipei-yonghe.mp4)，內含原創氈音鋼琴配樂及紙張翻折聲。

下載 [單檔互動版](taipei-yonghe.html)，用支援 WebGL 2 的瀏覽器開啟即可離線觀看。按「播放」開始，或拖曳進度列查看單格畫面。

開發時也可在專案目錄執行以下指令，再開啟 http://localhost:3123 。

```sh
python -m http.server 3123 --bind 127.0.0.1
```

## 重製

`scene.js` 建構八節塔身、橋面與橋墩、河岸、街屋、車輛和豆漿店。地標、紙張纖維、中文招牌和招牌上的字均由程式產生。若要修改配樂，可用 Node.js 和 FFmpeg 重新產生音軌。

```sh
node tools/score.mjs score.wav
ffmpeg -y -i score.wav -c:a aac -b:a 112k score.m4a
```

啟動上述本機伺服器後，可在另一個終端機執行 `python tools/render.py`，以 1280 × 720、24 fps 重新輸出 MP4。需要 Python 的 playwright 套件、Chromium 和 FFmpeg。

安裝 esbuild 命令列工具後，可執行 `python tools/standalone.py` 將修改後的場景與配樂重新打包成單檔 HTML。

## 紙雕工具

採用 [Shikhar 的 Papercraft](https://github.com/xikhar/papercraft/tree/30e9aaff8aa244e2237f3ea8921952dcd2e8cda8)，使用其程序紙紋、行車速度曲線、攝影機運動、氈音鋼琴與翻紙聲合成器。3D 算繪採用 Three.js r180。兩套工具均依 MIT 授權使用，授權文字隨附於 vendor 目錄。
