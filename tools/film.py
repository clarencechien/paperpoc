"""Offline perspective rendering of a folded-card taxi and a flock that assembles the landscape."""

import argparse
import json
import math
import os
import subprocess
from pathlib import Path

import moderngl
import numpy as np
from flock import Flock, curve, shopfronts
from model import (
    Mesh,
    V,
    car_x,
    scenery,
    smooth,
    taxi,
    tile_y,
    unit,
)
from PIL import Image, ImageDraw
from prints import CREAM, INK, RED, ROOT, font, make_stock


def view(eye, target):
    forward = unit(target - eye)
    right = unit(np.cross(forward, V(0, 1, 0)))
    up = np.cross(right, forward)
    matrix = np.eye(4)
    matrix[:3, :3] = [right, up, -forward]
    matrix[:3, 3] = -matrix[:3, :3] @ eye
    return matrix


def perspective(aspect, radians):
    f = 1 / math.tan(radians / 2)
    return np.array(
        [[f / aspect, 0, 0, 0], [0, f, 0, 0], [0, 0, -1.012, -1.2072], [0, 0, -1, 0]]
    )


def camera(t):
    opening = smooth(1.05, 6.7, t)
    wide = smooth(6.4, 9.1, t)
    follow = smooth(10, 13.4, t)
    end = smooth(27.1, 30.9, t)
    bridge = smooth(17.2, 21.8, t) - smooth(24.6, 28, t)
    x = car_x(t)
    target = V(
        x + 0.13 + wide * 1.6 + follow * 1.15 - end * 2.55,
        tile_y(x) + 0.19 + opening * 0.47 + wide * 4.35 - follow * 3.37 - end * 0.36,
        0.95 - wide * 1.25 - end * 1.25,
    )
    target[2] += curve(target[0])
    pitch = math.radians(55 - opening * 24 - wide * 5 + bridge * 9)
    closeup = smooth(11.0, 14.0, t) - smooth(17.6, 20, t)
    pitch -= math.radians(5.5) * closeup + math.radians(12) * bridge
    az = math.radians(
        20 + opening * 11 - follow * 8 - bridge * 72 + end * 12 + closeup * 16
    )
    target[1] += 0.45 * closeup + 0.87 * bridge
    frame = (
        10.0 - opening * 0.75 + wide * 18.0 - follow * 9.9 + bridge * 3.0 - end * 3.7
    )
    fov = math.radians(28)
    distance = frame / (2 * math.tan(fov / 2) * 16 / 9)
    eye = target + distance * V(
        math.sin(az) * math.cos(pitch), math.sin(pitch), math.cos(az) * math.cos(pitch)
    )
    return eye, target, perspective(16 / 9, fov) @ view(eye, target)


VERTEX = """#version 330
in vec3 pos, normal;
in vec2 uv, localUV;
in float front, back;
uniform mat4 vp, light;
out vec3 p,n;
out vec2 texcoord, sheetUV;
flat out vec2 layers;
out vec4 shadowCoord;
float bend(float x){return 1.65*sin(.187*x)-.68*sin(.326*x);}
float slope(float x){return .30855*cos(.187*x)-.22168*cos(.326*x);}
vec3 warped(vec3 a){return vec3(a.x,a.y,a.z+bend(a.x));}
void main(){
    p=warped(pos); n=normalize(vec3(normal.x-slope(pos.x)*normal.z,normal.yz)); texcoord=uv; sheetUV=localUV; layers=vec2(front,back);
    shadowCoord=light*vec4(p,1.0);
    gl_Position=vp*vec4(p,1.0);
}"""
FRAGMENT = """#version 330
uniform sampler2DArray stock;
uniform sampler2D shadows;
uniform vec3 eye, sunlight;
uniform vec2 asphalt;
in vec3 p,n;
in vec2 texcoord, sheetUV;
flat in vec2 layers;
in vec4 shadowCoord;
out vec4 colour;
void main(){
    float facing=dot(n,eye-p);
    vec3 norm=facing>=0.0?n:-n;
    vec4 ink=texture(stock,vec3(facing>=0.?texcoord:sheetUV,facing>=0.0?layers.x:layers.y));
    if(facing>=0. && (layers.x==asphalt.x||layers.x==asphalt.y)){
        float edge=min(min(sheetUV.x,1.-sheetUV.x),min(sheetUV.y,1.-sheetUV.y));
        ink.rgb=mix(vec3(.77,.71,.53),ink.rgb,smoothstep(.002,.010,edge));
        float crease=abs(abs(sheetUV.y-.5)-.50*(1.-sheetUV.x));
        ink.rgb+=.028*(1.-smoothstep(.002,.014,crease));
    }
    if(ink.a<0.48)discard;
    vec3 coord=shadowCoord.xyz/shadowCoord.w*.5+.5;
    float visible=0.0;
    vec2 delta=1.55/vec2(textureSize(shadows,0));
    float bias=.00047+.0011*(1.-abs(dot(norm,sunlight)));
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
        visible+=step(coord.z-bias,texture(shadows,coord.xy+vec2(i,j)*delta).r)/9.;
    if(any(lessThan(coord,vec3(0))) || any(greaterThan(coord,vec3(1))))visible=1.;
    float diffuse=max(0.,dot(norm,sunlight));
    vec3 tone=vec3(.72,.73,.72)+vec3(.40,.355,.28)*diffuse;
    tone*=mix(vec3(.72,.76,.73),vec3(1),visible);
    colour=vec4(ink.rgb*tone,1.);
}"""
DEPTH_VERT = """#version 330
in vec3 pos;
in vec2 uv;
in float front;
uniform mat4 light;
out vec2 tc; flat out float layer;
float bend(float x){return 1.65*sin(.187*x)-.68*sin(.326*x);}
float slope(float x){return .30855*cos(.187*x)-.22168*cos(.326*x);}
vec3 warped(vec3 a){return vec3(a.x,a.y,a.z+bend(a.x));}
void main(){tc=uv;layer=front;gl_Position=light*vec4(warped(pos),1);}"""
DEPTH_FRAG = """#version 330
uniform sampler2DArray stock;
in vec2 tc;flat in float layer;
void main(){if(texture(stock,vec3(tc,layer)).a<.48) discard;}"""


def mat(program, name, value):
    program[name].write(np.asarray(value, dtype="f4").T.tobytes())


class RouteCard:
    """North-up route printed from the repository's OSM snapshot."""

    def __init__(self, width):
        self.s = width / 1280
        w, h = 231, 123
        features = json.loads((ROOT / "data/taipei.geojson").read_text())["features"]
        route = np.array(features[0]["geometry"]["coordinates"])
        self.cos = math.cos(math.radians(route[:, 1].mean()))
        self.extent = route.min(axis=0), route.max(axis=0)
        mi, ma = self.extent
        self.scale = min(
            (w - 30) / ((ma[0] - mi[0]) * self.cos), (h - 34) / (ma[1] - mi[1])
        )

        def project(lon, lat):
            return (
                (w / 2 + (lon - (mi[0] + ma[0]) / 2) * self.cos * self.scale),
                (h / 2 - 7 - (lat - (mi[1] + ma[1]) / 2) * self.scale),
            )

        self.route = [project(*p) for p in route]
        self.cum = np.r_[
            0, np.cumsum(np.linalg.norm(np.diff(self.route, axis=0), axis=1))
        ]
        self.cum /= self.cum[-1]
        self.w, self.h = w, h
        im = Image.new("RGB", (w, h), "#f1e6c8")
        d = ImageDraw.Draw(im)
        for f in features[1:]:
            kind = f["properties"]["kind"]
            g = f["geometry"]
            lines = (
                g["coordinates"]
                if g["type"] in ("Polygon", "MultiLineString")
                else [g["coordinates"]]
            )
            for line in lines:
                points = [project(*p) for p in line]
                if kind == "park":
                    d.polygon(points, fill="#bbc7a7")
                else:
                    d.line(
                        points,
                        fill={
                            "river": "#8fb9b2",
                            "street": "#d5c5a4",
                            "lane": "#e4d6b9",
                        }[kind],
                        width=6 if kind == "river" else 1,
                    )
        d.line(self.route, fill="#96795f", width=2)
        d.rectangle((0, h - 18, w, h), fill="#e8dcbb")
        d.text((6, h - 17), "© OpenStreetMap contributors", font=font(10), fill=INK)
        d.text((w - 5, h - 17), "北 ↑", font=font(10), fill=INK, anchor="ra")
        d.rectangle((0, 0, w - 1, h - 1), outline="#9a8d70", width=1)
        self.base = im

    def draw(self, img, x):
        f = np.interp(x, [0, 21.5, 33.15, 43], [0, 0.865, 0.993, 1])
        i = min(len(self.route) - 1, int(np.searchsorted(self.cum, f)))
        pts = self.route[:i]
        x1, y1 = self.route[max(0, i - 1)]
        x2, y2 = self.route[i]
        blend = (f - self.cum[max(0, i - 1)]) / max(
            1e-8, self.cum[i] - self.cum[max(0, i - 1)]
        )
        px, py = x1 + (x2 - x1) * blend, y1 + (y2 - y1) * blend
        im = self.base.copy()
        d = ImageDraw.Draw(im)
        if pts:
            d.line(pts + [(px, py)], fill=RED, width=3)
        d.ellipse(
            (px - 3.4, py - 3.4, px + 3.4, py + 3.4), fill=RED, outline=CREAM, width=1
        )
        im = im.resize(
            (round(self.w * self.s), round(self.h * self.s)), Image.Resampling.LANCZOS
        )
        img.paste(
            im,
            (
                img.width - im.width - round(22 * self.s),
                img.height - im.height - round(20 * self.s),
            ),
        )


class Studio:
    def __init__(self, width):
        self.size = (width, width * 9 // 16)
        self.card = RouteCard(width)
        self.g = moderngl.create_standalone_context(backend="egl")
        g = self.g
        self.paint = g.program(vertex_shader=VERTEX, fragment_shader=FRAGMENT)
        self.cast = g.program(vertex_shader=DEPTH_VERT, fragment_shader=DEPTH_FRAG)
        self.sun = unit(V(-0.89, 0.93, 0.50))
        self.paint["sunlight"].value = tuple(self.sun)
        self.paint["stock"].value = 0
        self.paint["shadows"].value = 1
        self.cast["stock"].value = 0
        self.stock = make_stock()
        static = Mesh(self.stock)
        scenery(static)
        self.flock = Flock(self.stock)
        for a, b, w in self.flock.trunks:
            static.beam(a, b, w, w * 0.86, "bark")
        for x, z, w, h, _, _ in shopfronts():
            static.box(x, 0, z - 1.28, w - 0.04, h, 2.48, "#a78c70", side="brick")
            static.box(x, h, z - 1.23, w + 0.12, 0.10, 2.56, "bone")
        self.dynamic(11.0)
        array = np.stack(self.stock.layers)
        self.textures = g.texture_array(
            (array.shape[2], array.shape[1], array.shape[0]), 4, array.tobytes()
        )
        self.textures.build_mipmaps()
        self.textures.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
        self.textures.repeat_x = False
        self.textures.repeat_y = False
        self.paint["asphalt"].value = (self.stock["pavement"], self.stock["crossing"])
        fixed = static.data()
        self.fixed = g.buffer(np.column_stack((fixed, fixed[:, 6:8])).tobytes())
        self.moving = g.buffer(reserve=3 * 1024 * 1024, dynamic=True)
        self.arr = []
        for buf in [self.fixed, self.moving]:
            self.arr.append(
                (
                    g.vertex_array(
                        self.paint,
                        [
                            (
                                buf,
                                "3f 3f 2f 1f 1f 2f",
                                "pos",
                                "normal",
                                "uv",
                                "front",
                                "back",
                                "localUV",
                            )
                        ],
                    ),
                    g.vertex_array(
                        self.cast, [(buf, "3f 12x 2f 1f 12x", "pos", "uv", "front")]
                    ),
                )
            )
        self.depth = g.depth_texture((1536, 1536))
        self.depth.compare_func = ""
        self.depth.filter = (moderngl.NEAREST, moderngl.NEAREST)
        self.depth.repeat_x = False
        self.depth.repeat_y = False
        self.shadow = g.framebuffer(depth_attachment=self.depth)
        self.msaa = g.simple_framebuffer(self.size, components=3, samples=2)
        self.focus_texture = g.texture(self.size, 3)
        self.focus_texture.filter = (moderngl.LINEAR, moderngl.LINEAR)
        self.focus_texture.repeat_x = False
        self.focus_texture.repeat_y = False
        self.resolve = g.framebuffer(color_attachments=[self.focus_texture])
        self.fb = g.simple_framebuffer(self.size, components=3)
        lens = g.program(
            vertex_shader="""#version 330
            out vec2 uv;
            void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
            uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}""",
            fragment_shader="""#version 330
            uniform sampler2D source; uniform float aperture;
            in vec2 uv;out vec4 colour;
            void main(){
                vec2 px=1./vec2(textureSize(source,0));
                float r=aperture*pow(smoothstep(.16,.55,abs(uv.y-.48)),1.7)*.0034/px.x;
                vec3 c=texture(source,uv).rgb*.20;
                for(int j=0;j<8;j++){float a=float(j)*.785398;
                    c+=.10*texture(source,uv+px*r*vec2(cos(a),sin(a))).rgb;}
                colour=vec4(c,1);
            }""",
        )
        lens["source"].value = 2
        self.lens = lens
        self.quad = g.vertex_array(lens, [])
        self.labels = []
        for label in [
            "台北 101　・　紙車展開圖",
            "台北　・　紙翼拼城",
            "中正橋　・　跨越新店溪",
            "永和　・　世界豆漿大王",
        ]:
            s = width / 1280
            f = font(round(19 * s))
            bbox = f.getbbox(label)
            w = bbox[2] + round(30 * s)
            h = round(38 * s)
            badge = Image.new("RGB", (w, h), "#f4e9ca")
            d = ImageDraw.Draw(badge)
            d.rectangle((0, 0, round(5 * s), h), fill=RED)
            d.text((round(16 * s), h / 2 - s), label, font=f, fill=INK, anchor="lm")
            self.labels.append(badge)

    def dynamic(self, t):
        m = Mesh(self.stock)
        x = car_x(t)
        rear = tile_y(x - 1.12)
        front = tile_y(x + 1.15)
        taxi(m, x, rear + (front - rear) * 1.12 / 2.27 + 0.045, 1.03, t)
        cab = m.data()
        pitch = math.atan2(front - rear, 2.27)
        cs, sn = math.cos(pitch), math.sin(pitch)
        basis = np.array([[cs, -sn], [sn, cs]])
        pivot = np.array([x, (rear + front) * 0.5 + 0.045])
        cab[:, :2] = (cab[:, :2] - pivot) @ basis.T + pivot
        cab[:, 3:5] = cab[:, 3:5] @ basis.T
        cab = np.column_stack((cab, cab[:, 6:8]))
        return np.concatenate([cab, *self.flock.frame(t)])

    def frame(self, t):
        g = self.g
        data = self.dynamic(t)
        self.moving.write(data.tobytes())
        eye, target, vp = camera(t)
        centre = V(target[0], 1.2, -0.4)
        light_view = view(centre + 36 * self.sun, centre)
        lproj = np.diag([1 / 21, 1 / 20, -2 / 76, 1])
        lproj[2, 3] = -1
        light = lproj @ light_view
        self.textures.use(0)
        g.enable(moderngl.DEPTH_TEST)
        self.shadow.use()
        self.shadow.clear(depth=1)
        mat(self.cast, "light", light)
        for j, (_, a) in enumerate(self.arr):
            a.render(vertices=len(data) if j else -1)
        self.msaa.use()
        self.msaa.clear(0.87, 0.84, 0.74, depth=1)
        self.depth.use(1)
        mat(self.paint, "vp", vp)
        mat(self.paint, "light", light)
        self.paint["eye"].value = tuple(eye)
        for j, (a, _) in enumerate(self.arr):
            a.render(vertices=len(data) if j else -1)
        g.copy_framebuffer(self.resolve, self.msaa)
        self.fb.use()
        g.disable(moderngl.DEPTH_TEST)
        self.lens["aperture"].value = (
            0.40 + 0.55 * smooth(6.5, 9.2, t) - 0.59 * smooth(26, 30, t)
        )
        self.focus_texture.use(2)
        self.quad.render(vertices=3)
        im = Image.frombytes(
            "RGB", self.size, self.fb.read(components=3, alignment=1)
        ).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        label = self.labels[
            0 if t < 6.9 else 1 if car_x(t) < 21.5 else 2 if car_x(t) < 33.15 else 3
        ]
        pad = round(self.size[0] * 0.017)
        im.paste(label, (pad, pad))
        if t >= 10:
            self.card.draw(im, car_x(t))
        return im


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--width", choices=[640, 960, 1280, 1920], type=int, default=1280
    )
    parser.add_argument("--output", type=Path, default=ROOT / "taipei-yonghe.mp4")
    parser.add_argument("--stills", type=Path)
    args = parser.parse_args()
    os.environ.setdefault("LP_NUM_THREADS", "4")
    studio = Studio(args.width)
    if args.stills:
        args.stills.mkdir(exist_ok=True, parents=True)
        for t in [0.25, 2.8, 4.55, 6.8, 7.75, 8.83, 9.5, 12.5, 17.8, 22.5, 27.4, 31]:
            studio.frame(t).save(args.stills / f"{t:05.2f}.jpg", quality=93)
        return
    w, h = studio.size
    cap = "3000k" if w == 1920 else "1750k"
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pixel_format",
        "rgb24",
        "-video_size",
        f"{w}x{h}",
        "-framerate",
        "30",
        "-i",
        "pipe:0",
        "-i",
        str(ROOT / "score.m4a"),
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-maxrate",
        cap,
        "-bufsize",
        str(2 * int(cap[:-1])) + "k",
        "-pix_fmt",
        "yuv420p",
        "-g",
        "60",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
        str(args.output),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for frame in range(960):
            proc.stdin.write(studio.frame(frame / 30).tobytes())
            if frame % 120 == 0:
                print(f"{frame}/960", flush=True)
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("FFmpeg could not encode the film")


if __name__ == "__main__":
    main()
