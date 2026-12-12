# 從重慶南路到中安街

站序依[往永和方向的公車站名資料](https://github.com/yonghanz/cycu_oop_11372006/blob/9248cf44e803a61837872be49f9c48a8a72d8147/20250603/0100030400_go_stations.csv)。街口、店址與景點資訊比對 [永和旅遊條目存檔](https://github.com/Sorel-ch/LLM-guide-agent/blob/339be974b9265913dd0ee1308c838be6b5977be8/raw/wikivoyage/2026-09-01_新北_永和.md)、[中和旅遊條目存檔](https://github.com/Sorel-ch/LLM-guide-agent/blob/339be974b9265913dd0ee1308c838be6b5977be8/raw/wikivoyage/2026-09-01_新北_中和.md)和[永和區條目存檔](https://github.com/Sorel-ch/LLM-guide-agent/blob/339be974b9265913dd0ee1308c838be6b5977be8/raw/wikipedia/2026-11-03_永和區_r95380210.md)。

| 章節開始 | 場景與取材 |
| --- | --- |
| 0 秒 | 臺北重慶南路三段。先俯拍車身紙樣，再轉到街邊高度。郵局與花店是虛構街景。 |
| 9.2 秒 | 中正橋越過新店溪。橋面由一架架飛機在車前鋪開，用遠處的低橋帶出新舊橋的層次。 |
| 18.7 秒 | 永和路二段 284 號的世界豆漿大王。以紅招牌、外帶櫃與燒餅店呈現橋頭早餐文化。 |
| 22.3 秒 | 頂溪站在中和新蘆線，站碼 O04。用橘色路線條與出入口階梯辨識。 |
| 25.5 秒 | 中興街在永和路這一端接近頂溪站。韓國街以服飾和飲食商店聞名。 |
| 30.2 秒 | 樂華夜市主街在永平路。車子行經永和路端的入口，以蚵仔煎、剉冰和米糕攤代表夜市。 |
| 33.8 秒 | 銜接永貞路。站序裡永安市場（永貞路）後面即是八二三紀念公園。 |
| 38 秒 | 四號公園正式名稱為八二三紀念公園，位於中和區，東北角鄰永貞路。國立臺灣圖書館在中安街 85 號。車停在外側，鏡頭帶到館舍與綠地。 |

## 與實景對照

左上選站圖北向上，從重慶南路三段（節點 181183072）接續[原作跨橋路線](../../../data/README.md)，到世界豆漿附近（2327872204），沿永和路二段、一段到永貞路（181182526），轉中安街（1079958859），停在圖書館附近（1136958442）。沿中心線約 2,895 公尺。地圖上的車點依各幕抵達時間和分段路程內插，街道與溪流線寬為了易讀而放大。

- [中正橋](https://www.openstreetmap.org/way/1263032336)取材拱橋型式，在雙向橋面兩側立起分段紙拱與吊桿，後方留一座較低的[川端橋](https://www.openstreetmap.org/way/1498399088)。
- [世界豆漿大王](https://www.openstreetmap.org/node/2826029711)後先經過[頂溪站 2 號出口](https://www.openstreetmap.org/node/2763592450)，再往 1 號出口附近的[中興街](https://www.openstreetmap.org/way/111988043)。[樂華夜市](https://www.openstreetmap.org/way/388224261)和韓國街皆呈現路口，小車走永和路。
- [四號公園](https://www.openstreetmap.org/way/124350710)保留[國立臺灣圖書館](https://www.openstreetmap.org/way/124352121)、[前廣場](https://www.openstreetmap.org/way/1244643165)與館舍東側的[水池](https://www.openstreetmap.org/way/1042891794)。片中館舍較寬，入口階梯與樹冠放大。

三維場景採紙劇場比例，壓縮距離與彎道，店舖集中於鏡頭可見的一側。立面沿用模型圖集並加上陽台、鐵窗、冷氣、水塔和雨棚。未逐店依現場照片測繪，車道數、招牌、建築朝向和外觀是美術詮釋。路線供故事對照，未核實即時交通管制。

[地圖衍生資料](../src/map.json) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。安裝 Python 的 osmium 與 shapely，於 projects/yonghe 執行 `python scripts/map.py taiwan-latest.osm.pbf`，使用[原作指定的 2026-07-03 快照](../../../data/README.md)即可重建。

## 為何選這套工具

- Three.js 的群組轉軸、三角網格、攝影機與 WebGL 2 陰影能直接完成摺車、飛機落地與建築翻起。兩種成品沿用同一個時間函式。
- 這裡將 Forma 理解成 Autodesk Forma。它在基地與建築量體推敲時有用，這次以紙偶的關節動畫為主，沒有導入。
- Blender headless 適合日後改用 Cycles 做紙纖維散射與間接光特寫。這次採 Chromium 固定時間取樣加 FFmpeg，省去同步另一套動畫。工具比較為用途評估，沒有對三套做速度基準測試。
- 參考 [xikhar/papercraft 的技能說明](https://github.com/xikhar/papercraft/tree/30e9aaff8aa244e2237f3ea8921952dcd2e8cda8/skills/papercraft) 的分層裁切、交叉插片、霧面紙、微距、回彈與抽格檢查。專案自行實作場景與播放器，執行時不需要安裝技能包或使用生圖服務。
