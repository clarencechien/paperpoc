"""Rebuild the offline map with the same Taiwan OSM extract as tools/map_data.py."""
import json
import sys
from pathlib import Path

import osmium
from shapely.geometry import LineString, Polygon, box, shape
from shapely.affinity import affine_transform

base = Path(__file__).resolve().parents[1]
source = json.loads((base / "../../data/taipei.geojson").read_text())
layers = {f["properties"]["kind"]: f["geometry"] for f in source["features"]}
# Continue from the end of the original film, south via Yonghe Rd, then
# east on Yongzhen Rd and southwest to the library on Zhong'an St.
steps = [
    (24006851, 474767850), (324482431, 1274221436), (324535562, 1274221314),
    (1463608566, 2679081921), (262312356, 2679784425), (262312355, 1384313170),
    (244450515, 253559609), (302320506, 181182526), (25717054, 1079958859),
    (93158985, 1136958442)
]
features = {124350710: "park", 124352121: "library", 1042891794: "pond"}
wanted = set(features) | {i for i, _ in steps}
ways = {}
streets = []
bounds = box(121.507, 24.998, 121.521, 25.027)
if sys.argv[1].endswith(".json"):
    records = json.loads(Path(sys.argv[1]).read_text())
else:
    stream = (osmium.FileProcessor(sys.argv[1]).with_locations("sparse_mem_array")
              .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)))
    records = ((w.id, dict(w.tags), [(p.ref, p.lon, p.lat) for p in w.nodes])
               for w in stream if w.nodes and w.nodes[0].location.valid()
               and 121.505 < w.nodes[0].lon < 121.528 and 24.996 < w.nodes[0].lat < 25.032)
for i, tags, pts in records:
    if i in wanted:
        ways[i] = pts
    if tags.get("highway") in ("primary", "secondary", "tertiary", "trunk", "residential"):
        road = LineString([(x, y) for n, x, y in pts]).intersection(bounds)
        if not road.is_empty:
            streets.extend(getattr(road, "geoms", [road]))

pts = layers["route"]["coordinates"]
path = pts[pts.index([121.5163155,25.0256934]):]
node = 2327872204
for way, end in steps:
    segment = ways[way]
    ids = [n for n, _, _ in segment]
    first, last = ids.index(node), ids.index(end)
    assert list(segment[first][1:]) == path[-1]
    direction = 1 if first < last else -1
    for j in range(first+direction, last+direction, direction):
        path.append(list(segment[j][1:]))
    node = end

# North up, locally metric. SVG coordinates rounded to 1/10 unit.
def project(g):
    return affine_transform(g, [10090, 0, 0, -11100, -121.507*10090, 25.027*11100])

def points(g, tol=0.23):
    line = project(g).simplify(tol)
    return [[round(x, 1), round(y, 1)] for x,y in line.coords]

def svg(lines):
    return "".join("M"+" ".join(f"{x},{y}" for x,y in p) for p in lines if len(p)>1)

route = project(LineString(path))
print("Route length in metres:", round(10*route.length))
river = shape(layers["river"]).intersection(bounds)
data = {"credit":"© OpenStreetMap contributors, ODbL 1.0", "route":points(LineString(path)),
        "streets":svg(points(g,.6) for g in streets if g.geom_type=="LineString" and g.length>.0003),
        "river":svg(points(g) for g in getattr(river, "geoms", [river]))}
for i, name in features.items():
    data[name] = svg([points(Polygon([p[1:] for p in ways[i]]).exterior,.12)])
(base / "src/map.json").write_text(json.dumps(data, separators=(",",":"))+"\n")
