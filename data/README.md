# 車行路線與地圖紙

taipei.geojson 是取自台灣 OpenStreetMap 快照的衍生資料庫，依 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。地圖及路網 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。

資料來自 [Geofabrik 台灣擷取檔鏡像](https://huggingface.co/datasets/NoeFlandre/osm-geofabrik-raw-pbf-extracts/blob/9424ac4df21cc9c14566d1f0ab3a92d17699cf33/taiwan-latest.osm.pbf)，PBF 標頭記載上游時間為 2026-07-03 20:21:04 UTC。

第一筆 LineString 是行車線，properties 內含經過的 OSM way IDs、道路名稱及長度。擷取時以可通行汽車的有向道路建立路網，計入單行方向、經過單一 via node 的轉向限制及道路等級。起點在 101 旁的信義路五段西行車道（node 5261967816），指定經過中正橋北端（2517659051），終點是世界豆漿大王附近的永和路二段南行車道（2327872204）。片中地圖保持北向上，依累積路程描線。街景與橋梁特寫採剪紙舞台比例。本片呈現固定路線，未納入即時施工、車流和時段管制。

其餘圖徵為簡化的街路、大安森林公園輪廓及新店溪中心線。紙本視覺放大了河道和街路的線寬。新橋造型參考[新北市政府中正橋改建工程](https://www.contcg.ntpc.gov.tw/page/case/show.aspx?kind=11&num=213&page=1)，終點位置以[店家公布地址](https://www.soymilk.com.tw/contact)交叉確認。

paper.png 為 Papercraft 的 paperSheet 程序生成之纖維紋理。

安裝 Python 套件 osmium 及 shapely，從上述快照執行 `python tools/map_data.py taiwan-latest.osm.pbf` 可重新產生 GeoJSON。
