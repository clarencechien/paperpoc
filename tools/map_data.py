"""Extract the print layers and connected southbound car route from OSM."""

import osmium, json
from pathlib import Path
import argparse

parser = argparse.ArgumentParser(
    description="Rebuild the curated Zhongzheng Bridge map from the July 2026 Taiwan OSM PBF."
)
parser.add_argument("pbf", type=Path)
p = parser.parse_args().pbf
ways = []
proc = (
    osmium.FileProcessor(p)
    .with_locations("sparse_mem_array")
    .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
    .with_filter(
        osmium.filter.KeyFilter(
            "highway", "natural", "leisure", "waterway", "landuse", "bridge", "water"
        )
    )
)
for w in proc:
    if len(w.nodes) < 2:
        continue
    n = w.nodes[0]
    if not n.location.valid():
        continue
    if not (121.485 < n.lon < 121.585 and 25.0 < n.lat < 25.054):
        continue
    ways.append(
        [
            w.id,
            dict(w.tags),
            [
                (n.ref, round(n.lon, 7), round(n.lat, 7))
                for n in w.nodes
                if n.location.valid()
            ],
        ]
    )
ids = {w[0] for w in ways}
rels = []
for r in osmium.FileProcessor(p, osmium.osm.RELATION).with_filter(
    osmium.filter.KeyFilter("restriction", "water", "waterway")
):
    members = [(m.type, m.ref, m.role) for m in r.members]
    if any(i in ids for k, i, role in members if k == "w"):
        rels.append([r.id, dict(r.tags), members])
import json, heapq, math, itertools
from collections import defaultdict
from shapely.geometry import LineString, box

w, r = ways, rels
ways = {i: t for i, t, pts in w}
nodes = {}
edges = defaultdict(list)
no = defaultdict(set)
only = defaultdict(set)
for rid, t, mem in r:
    kind = t.get("restriction:motorcar") or t.get("restriction", "")
    if not kind or "motorcar" in t.get("except", ""):
        continue
    fr = [i for k, i, role in mem if role == "from"]
    via = [i for k, i, role in mem if role == "via" and k == "n"]
    to = [i for k, i, role in mem if role == "to"]
    for f, v in itertools.product(fr, via):
        (only if kind.startswith("only_") else no)[v, f].update(to)
speeds = {
    "primary": 40,
    "secondary": 38,
    "tertiary": 32,
    "primary_link": 28,
    "secondary_link": 28,
    "tertiary_link": 25,
    "trunk": 45,
    "trunk_link": 30,
    "residential": 17,
    "unclassified": 17,
}
for i, t, pts in w:
    hw = t.get("highway")
    if (
        hw not in speeds
        or t.get("motorcar", t.get("motor_vehicle", t.get("vehicle", t.get("access"))))
        in ("no", "private", "bus", "delivery", "destination")
        or t.get("busway") == "lane"
        and t.get("motor_vehicle") == "no"
    ):
        continue
    for a, b in zip(pts, pts[1:]):
        n, x, y = a
        m, X, Y = b
        nodes[n] = (x, y)
        nodes[m] = (X, Y)
        l = math.hypot((X - x) * 100900, (Y - y) * 111000)
        cost = l / (speeds[hw] / 3.6)
        one = t.get("oneway", "yes" if t.get("junction") == "roundabout" else "no")
        if one != "-1":
            edges[n].append((m, i, cost, l))
        if one not in ["yes", "1", "true"]:
            edges[m].append((n, i, cost, l))


def solve(a, b, last=0):
    start = (a, last)
    best = {start: 0}
    queue = [(0, start)]
    prev = {}
    while queue:
        d, state = heapq.heappop(queue)
        n, f = state
        if d != best[state]:
            continue
        if n == b:
            break
        for m, i, cost, l in edges[n]:
            if i in no[n, f] or only[n, f] and i not in only[n, f]:
                continue
            v = (m, i)
            v_cost = (
                d
                + cost
                + (5 if ways.get(f, {}).get("name") != ways[i].get("name") else 0)
            )
            if v_cost < best.get(v, 1e12):
                best[v] = v_cost
                prev[v] = (state, l)
                heapq.heappush(queue, (v_cost, v))
    else:
        raise RuntimeError("unconnected")
    route = []
    while state != start:
        parent, l = prev[state]
        route.append((state[0], state[1], l))
        state = parent
    return route[::-1]


start = 5261967816
north = 2517659051
path = solve(start, north)
path += solve(north, 2327872204, path[-1][1])
names = [k for k, g in itertools.groupby(ways[i].get("name", "") for n, i, l in path)]
print(names, round(sum(l for n, i, l in path)), len(path))
features = []


def feat(kind, coords, typ="LineString", **prop):
    features.append(
        dict(
            type="Feature",
            properties=dict(kind=kind, **prop),
            geometry=dict(type=typ, coordinates=coords),
        )
    )


feat(
    "route",
    [nodes[start]] + [nodes[n] for n, i, l in path],
    streets=names,
    metres=round(sum(l for n, i, l in path)),
    way_ids=list(dict.fromkeys(i for n, i, l in path)),
)
bounds = box(121.504, 25.0075, 121.5755, 25.044)
for i, t, pts in w:
    h = t.get("highway", "")
    name = t.get("name", "")
    if i == 106484951:
        kind = "river"
    elif name == "大安森林公園" and t.get("leisure") == "park":
        kind = "park"
    elif h in ("primary", "secondary", "tertiary", "trunk") and name:
        kind = "street"
    elif h == "residential" and name:
        kind = "lane"
    else:
        continue
    geom = LineString([p[1:] for p in pts]).intersection(bounds).simplify(0.000045)
    for g in getattr(geom, "geoms", [geom]):
        if g.geom_type == "LineString" and not g.is_empty:
            feat(kind, [[round(x, 6), round(y, 6)] for x, y in g.coords], osm_id=i)
data = dict(
    type="FeatureCollection",
    attribution="© OpenStreetMap contributors · ODbL 1.0",
    snapshot="2026-07-03T20:21:04Z",
    features=features,
)
(Path(__file__).resolve().parents[1] / "data" / "taipei.geojson").write_text(
    json.dumps(data, separators=(",", ":"), ensure_ascii=False)
)
