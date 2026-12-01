"""Render the scored paper taxi and registered photographic theatre plates at 60 fps."""

import argparse
import math
import os
import subprocess
from pathlib import Path

import moderngl as gl
import numpy as np
from film import RouteCard
from flock import fold_pattern
from model import Mesh, V, smooth, taxi, unit
from PIL import Image, ImageDraw, ImageOps
from prints import CREAM, ROOT, Stock, car_prints, flower, font
from scenes import ART, CUTS, H, Theatre, W, map_uv, progress, taxi_pose

FPS = 60
TAU = 2 * math.pi
FULL_VERTEX = """#version 330
out vec2 screen;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
gl_Position=vec4(2.*p-1.,0.,1.);screen=vec2(p.x,1.-p.y);}"""
SPACE = """uniform vec3 camera;
const vec2 page=vec2(1672.,941.);
vec2 toScreen(vec2 p){return (p-camera.xy)*camera.z/page+.5;}
vec2 clip(vec2 p){vec2 s=toScreen(p);return vec2(2.*s.x-1.,1.-2.*s.y);}
"""
SET_FRAG = (
    """#version 330
in vec2 screen;out vec4 colour;
uniform sampler2D plate,underprint,arrival,rail;
uniform float time;uniform int foreground,scene;
"""
    + SPACE
    + """
void main(){
 vec2 xy=(screen-.5)*page/camera.z+camera.xy;
 vec2 uv=xy/page;
 float moment=texture(arrival,uv).r;
 float complete=smoothstep(moment-.045,moment+.01,time);
 vec2 sampleUV=uv;
 // Short local displacements leave the set and cut registration stable around the motion.
 if(scene==0 && xy.x<600. && xy.y<350.){
   float b=(1.-smoothstep(250.,600.,xy.x))*(1.-smoothstep(120.,350.,xy.y));
   sampleUV+=vec2(1.6*sin(time*1.5),1.1*cos(time*1.3))*b/page;
 }
 if(scene==1 && xy.y>757.-.12*xy.x){
   float b=smoothstep(0.,60.,xy.y-757.+.12*xy.x)*(1.-smoothstep(830.,937.,xy.y));
   sampleUV+=b*vec2(1.85*sin(time*1.3+xy.y*.022),.75*sin(time*1.7+xy.x*.014))/page;
 }
 if(scene==2 && xy.x>975. && xy.x<1080. && xy.y>411. && xy.y<522.){
   float b=(1.-smoothstep(9.,54.,abs(xy.x-1031.)))*(1.-smoothstep(23.,55.,abs(xy.y-466.)));
   sampleUV.x+=b*2.7*sin(time*3.1+xy.y*.044)/page.x;
 }
 vec3 print=texture(plate,sampleUV).rgb;
 if(foreground==1){float a=texture(rail,uv).r*complete;if(a<.01)discard;colour=vec4(print,a);return;}
 colour=vec4(mix(texture(underprint,uv).rgb,print,complete),1.);
}"""
)
FLIGHT_VERTEX = (
    """#version 330
in vec2 point,printUV,localUV;in vec4 style;
out vec2 reg,foldUV;out vec4 params;
"""
    + SPACE
    + """
void main(){gl_Position=vec4(clip(point),0,1);reg=printUV;foldUV=localUV;params=style;}"""
)
FLIGHT_FRAG = """#version 330
uniform sampler2D plate;uniform sampler2DArray backs;uniform int shadow;
in vec2 reg,foldUV;in vec4 params;out vec4 colour;
void main(){
 if(shadow==1){colour=vec4(.19,.13,.09,.135*params.w);return;}
 vec3 wing=texture(backs,vec3(foldUV,params.z)).rgb;
 vec3 surface=texture(plate,reg).rgb;
 float crease=abs(foldUV.y-.5);
 wing*=.94+.075*smoothstep(0.,.040,crease);
 vec3 c=mix(wing,surface,params.x)*params.y;
 float edge=min(min(foldUV.x,1.-foldUV.x),min(foldUV.y,1.-foldUV.y));
 c=mix(vec3(.87,.76,.56),c,mix(.52,1.,smoothstep(.002,.014,edge)+0.)+0.);
 colour=vec4(c,params.w);
}"""
CAB_FRAG = (
    """#version 330
uniform sampler2D vehicle;uniform vec4 pose;uniform float spin;
in vec2 screen;out vec4 colour;
"""
    + SPACE
    + """
void main(){
 vec2 xy=(screen-.5)*page/camera.z+camera.xy-pose.xy;
 vec2 ground=vec2(cos(pose.w)*xy.x+sin(pose.w)*xy.y,-sin(pose.w)*xy.x+cos(pose.w)*xy.y)/pose.z;
 float shade=exp(-pow((ground.x-.005)/.51,4.)-pow((ground.y-.001)/.042,2.))*.29+
             exp(-pow((ground.x-.015)/.44,4.)-pow((ground.y+.002)/.014,2.))*.18;
 vec2 uv=vec2(ground.x+.5,ground.y*2.+.98);
 vec4 ink=vec4(0.);
 if(all(greaterThanEqual(uv,vec2(0))) && all(lessThanEqual(uv,vec2(1)))){
   vec2 center=uv.x<.44?vec2(356./1774.,722./887.):vec2(1228./1774.,738./887.);
   vec2 radius=vec2(68./1774.,74./887.);
   vec2 local=(uv-center)/radius;
   if(length(local)<.95){float a=spin;local=mat2(cos(a),-sin(a),sin(a),cos(a))*local;uv=center+local*radius;}
   ink=texture(vehicle,uv);
 }
 float a=ink.a+shade*(1.-ink.a);if(a<.002)discard;
 colour=vec4((ink.rgb*ink.a+vec3(.17,.12,.075)*shade*(1.-ink.a))/a,a);
}"""
)
OPEN_VERTEX = """#version 330
in vec2 point,uv;in vec4 style;
out vec2 st;flat out float layer;out float lighting;
void main(){gl_Position=vec4(point.x/836.-1.,1.-point.y/470.5,style.z,1.);st=uv;layer=style.x;lighting=style.y;}"""
OPEN_FRAG = """#version 330
uniform sampler2DArray stocks;uniform int shadow;in vec2 st;flat in float layer;in float lighting;out vec4 colour;
void main(){vec4 ink=texture(stocks,vec3(st,layer));if(ink.a<.38)discard;
colour=shadow==1?vec4(1.):vec4(ink.rgb*lighting,1.);}"""


def load_texture(g, im):
    tex = g.texture(im.size, len(im.getbands()), im.tobytes())
    tex.repeat_x = tex.repeat_y = False
    tex.build_mipmaps()
    tex.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
    return tex


def texture_array(g, layers):
    data = np.asarray(layers, dtype=np.uint8)
    tex = g.texture_array(
        (data.shape[2], data.shape[1], len(data)), data.shape[3], data.tobytes()
    )
    tex.build_mipmaps()
    tex.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
    tex.repeat_x = tex.repeat_y = False
    return tex


def wings():
    paper = np.asarray(
        Image.open(ROOT / "data/paper.png").convert("L").resize((384, 384)), dtype=float
    )
    grain = (paper - paper.mean()) * 0.36
    result = []
    for i, (base, accent) in enumerate(
        [
            ("#fff2cf", "#ab4938"),
            ("#f7eaca", "#315b75"),
            ("#ffe8ad", "#cf9634"),
            ("#f3dfb3", "#60845f"),
            ("#f2e7cc", "#a34c43"),
        ]
    ):
        im = Image.new("RGB", (384, 384), base)
        d = ImageDraw.Draw(im)
        d.polygon([(0, 0), (251, 0), (0, 137)], fill=accent)
        d.polygon([(0, 384), (194, 384), (0, 273)], fill=accent)
        if i in (0, 3, 4):
            for x, y in [(35, 36), (88, 17), (29, 333), (113, 369)]:
                flower(d, x, y, 17, "#ffe7b8", accent)
        else:
            for x in range(-150, 300, 41):
                for k in (8, 16, 23):
                    d.arc((x - k, -k, x + k, k), 0, 180, fill=base, width=2)
        d.line([(3, 68), (379, 192), (3, 320)], fill="#b9a27b", width=2)
        a = np.array(im, dtype=float) + grain[:, :, None]
        result.append(np.clip(a, 0, 255).astype("u1"))
    return result


class OpeningStock(Stock):
    """Preserve type, window trim and wheel detail in the full-frame close-up."""

    def add(self, name, image):
        size = (1024, 1024)
        a = np.array(image.convert("RGBA").resize(size, Image.Resampling.LANCZOS))
        grain = np.repeat(np.repeat(self.fibre, 2, axis=0), 2, axis=1)
        a[:, :, :3] = np.clip(a[:, :, :3] * (1 + grain[:, :, None]), 0, 255).astype(
            "u1"
        )
        self.names[name] = len(self.layers)
        self.layers.append(a)


def cab_stock():
    st = OpeningStock()
    car_prints(st)
    cab = Image.open(ART / "cab.webp").convert("RGBA")
    # Rectify the photographed side of the miniature onto both door panels of its die-cut net.
    # Map the scored roof edge and the two bumper corners independently. The
    # photographed wheels and windows must meet the same hinges as the printed net.
    original = st.layers[st["sideR"]]
    alpha = original[:, :, 3].copy()
    v, u = np.mgrid[0:1024, 0:1024] / 1023
    mx = -1.72 + u * 3.60
    sx = np.interp(
        mx, [-1.72, -1.16, -0.67, 0.58, 1.16, 1.88], [32, 244, 432, 962, 1103, 1398]
    )
    ylines = [168 + 0.025 * sx, 400 + 0.034 * sx, 703 + 0.043 * sx, 849 + 0.026 * sx]
    sy = np.empty_like(sx)
    for j, (lo, hi) in enumerate(zip([0, 0.565, 1.02], [0.565, 1.02, 1.29])):
        t = (v * 1.29 - lo) / (hi - lo)
        band = (v * 1.29 >= lo - 1e-8) & (v * 1.29 <= hi + 1e-8)
        sy[band] = (ylines[j] * (1 - t) + ylines[j + 1] * t)[band]
    from scipy.ndimage import map_coordinates

    pixels = np.asarray(cab)
    sampled = np.stack(
        [map_coordinates(pixels[:, :, c], [sy, sx], order=1) for c in range(4)], axis=-1
    )
    opacity = sampled[:, :, 3:4] / 255
    rgb = sampled[:, :, :3] * opacity + np.array([231, 173, 66]) * (1 - opacity)
    # Lift each photographic wheel out of its original print position before
    # registering it on the wheel circle in the flat side panel.
    plain = pixels[(566 + (v * 63).astype(int)), (461 + (u * 143).astype(int)), :3]
    for cx, cy in [(356, 722), (1228, 738)]:
        distance = ((sx - cx) / 149) ** 2 + ((sy - cy) / 154) ** 2
        wheel_cut = np.clip((1.06 - distance) * 12, 0, 1)[:, :, None]
        rgb = rgb * (1 - wheel_cut) + plain * wheel_cut
    for model_x, cx, cy in [(-1.12, 356, 722), (1.15, 1228, 738)]:
        du = (mx - model_x) / (79 / 959 * 3.6)
        dv = (v * 1.29 - 0.982) / (79 / 343 * 1.29)
        inside = du**2 + dv**2 < 0.97
        image_x = cx + du[inside] * 119
        image_y = cy + dv[inside] * 127
        rgb[inside] = np.stack(
            [
                map_coordinates(pixels[:, :, c], [image_y, image_x], order=1)
                for c in range(3)
            ],
            axis=-1,
        )
    face = Image.fromarray(np.dstack([rgb.astype("uint8"), alpha]))
    st.add("sideR", face)
    st.add("sideL", ImageOps.mirror(face))

    def register(name, points):
        im = cab.transform(
            (1024, 1024),
            Image.Transform.QUAD,
            tuple(v for p in points for v in p),
            Image.Resampling.BICUBIC,
        )
        st.add(name, im)

    register("glass", [(1158, 184), (997, 212), (1106, 410), (1331, 365)])
    register("rear_glass", [(1110, 214), (1024, 230), (1114, 365), (1203, 339)])
    register("hood", [(1351, 378), (1113, 434), (1398, 488), (1696, 447)])
    register("bumper", [(1400, 507), (1371, 676), (1733, 629), (1708, 468)])
    register("cab", [(757, 45), (765, 130), (966, 113), (926, 34)])
    return st


def worktop():
    ref = Image.open(ART / "xinyi.jpg")
    # Neutralize the sky stock into a broad cream work sheet with continuous paper fibre.
    fiber = np.asarray(
        Image.open(ROOT / "data/paper.png").convert("L").resize((W, H)), dtype=float
    )
    rng = np.random.default_rng(101)
    y, x = np.mgrid[:H, :W]
    shade = (
        10 * (1 - x / W)
        - 8 * y / H
        + (fiber - fiber.mean()) * 0.41
        + rng.normal(0, 1.15, fiber.shape)
    )
    im = Image.fromarray(
        np.clip(np.array([235, 214, 172]) + shade[:, :, None], 0, 255).astype("u1")
    )
    d = ImageDraw.Draw(im)
    for i in range(0, W, 32):
        d.line((i, 0, i, H), fill="#decaab", width=1)
    for j in range(0, H, 32):
        d.line((0, j, W, j), fill="#decaab", width=1)
    d.rectangle((61, 60, 72, 178), fill="#a84935")
    d.text((93, 46), "紙上歸途", font=font(64), fill="#344e4b")
    d.text((95, 137), "台北 101 經中正橋到永和", font=font(25), fill="#695941")
    for xx, yy, w, h in [(66, 209, 63, 2), (138, 209, 21, 2), (166, 209, 8, 2)]:
        d.rectangle((xx, yy, xx + w, yy + h), fill="#a84935")
    # A small printed scene proof lies on the corner of the cutting table.
    proof = ref.resize((273, 154), Image.Resampling.LANCZOS)
    photo = Image.new("RGB", (291, 176), "#fff0ce")
    photo.paste(proof, (9, 8))
    photo = photo.convert("RGBA").rotate(-9, Image.Resampling.BICUBIC, expand=True)
    sh = Image.new("RGBA", photo.size, (89, 60, 38, 0))
    sh.putalpha(photo.getchannel("A").point(lambda p: p * 62 // 255))
    im.paste(sh, (1396, -37), sh)
    im.paste(photo, (1392, -44), photo)
    for i in range(3):
        flower(d, 78 + i * 34, 878, 14, "#a95740", "#ebd4a8")
    return im


class Renderer:
    def __init__(self, width):
        self.size = (width, width * 9 // 16)
        self.g = g = gl.create_standalone_context(backend="egl")
        self.target = g.simple_framebuffer(self.size, components=3, samples=2)
        self.readback = g.simple_framebuffer(self.size, components=3)
        self.back = g.program(vertex_shader=FULL_VERTEX, fragment_shader=SET_FRAG)
        self.full = g.vertex_array(self.back, [])
        self.car = g.program(vertex_shader=FULL_VERTEX, fragment_shader=CAB_FRAG)
        self.car_quad = g.vertex_array(self.car, [])
        self.flight = g.program(
            vertex_shader=FLIGHT_VERTEX, fragment_shader=FLIGHT_FRAG
        )
        self.flybuf = g.buffer(reserve=3 * 1024 * 1024, dynamic=True)
        self.flyvao = g.vertex_array(
            self.flight,
            [(self.flybuf, "2f 2f 2f 4f", "point", "printUV", "localUV", "style")],
        )
        self.open = g.program(vertex_shader=OPEN_VERTEX, fragment_shader=OPEN_FRAG)
        self.openbuf = g.buffer(reserve=128 * 1024, dynamic=True)
        self.openvao = g.vertex_array(
            self.open, [(self.openbuf, "2f 2f 4f", "point", "uv", "style")]
        )
        for i, n in enumerate(["plate", "underprint", "arrival", "rail"]):
            self.back[n].value = i
        self.flight["plate"].value = 0
        self.flight["backs"].value = 4
        self.car["vehicle"].value = 5
        self.open["stocks"].value = 6
        self.darts = texture_array(g, wings())
        self.cabtex = load_texture(g, Image.open(ART / "cab.webp").convert("RGBA"))
        self.flat, self.folds = fold_pattern()
        self.fold_uv = self.flat[:, :, [0, 2]] + 0.5
        self.theatres = [Theatre(i) for i in range(3)]
        self.sets = [
            self.textures(s.plate, s.proof, s.arrival, s.rail) for s in self.theatres
        ]
        im = worktop()
        self.mat = self.textures(
            im, im, np.full((1, 1), -1, "f4"), Image.new("L", (1, 1))
        )
        self.stock = cab_stock()
        tmp = Mesh(self.stock)
        taxi(tmp, 0, 0, 0, 7.1)
        self.stocktex = texture_array(g, self.stock.layers)
        self.shade_tex = g.texture((640, 360), 1)
        self.shade_tex.filter = (gl.LINEAR, gl.LINEAR)
        self.shade_fb = g.framebuffer(color_attachments=[self.shade_tex])
        shade_frag = """#version 330
        in vec2 screen;out vec4 colour;uniform sampler2D silhouette;
        void main(){
            float alpha=0.;vec2 uv=vec2(screen.x,1.-screen.y);
            for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
                float w=exp(-.37*float(i*i+j*j));
                alpha+=w*texture(silhouette,uv+vec2(i,j)*vec2(.0019,.0032)).r;
            }
            colour=vec4(.24,.16,.085,.30*alpha/8.06);
        }"""
        self.shade = g.program(vertex_shader=FULL_VERTEX, fragment_shader=shade_frag)
        self.shade["silhouette"].value = 7
        self.shade_quad = g.vertex_array(self.shade, [])
        self.map = RouteCard(1280)
        g.blend_func = gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA

    def textures(self, plate, proof, arrival, rail):
        g = self.g
        times = g.texture(
            (arrival.shape[1], arrival.shape[0]),
            1,
            arrival.astype("f4").tobytes(),
            dtype="f4",
        )
        times.filter = (gl.NEAREST, gl.NEAREST)
        times.repeat_x = times.repeat_y = False
        return [
            load_texture(g, plate),
            load_texture(g, proof),
            times,
            load_texture(g, rail),
        ]

    def opening(self, t):
        g = self.g
        for i, texture in enumerate(self.mat):
            texture.use(i)
        self.back["time"].value = t
        self.back["scene"].value = -1
        self.back["foreground"].value = 0
        self.back["camera"].value = (W / 2, H / 2, 1.0)
        self.full.render(vertices=3)
        m = Mesh(self.stock)
        taxi(m, 0, 0, 0, t * 1.26, rear_glass="rear_glass")
        rows = m.data()
        pitch = math.radians(64 - 39 * smooth(0.45, 5.25, t))
        az = math.radians(22 + 6 * smooth(0.7, 5.0, t))
        eye = V(
            math.sin(az) * math.cos(pitch),
            math.sin(pitch),
            math.cos(az) * math.cos(pitch),
        )
        right = V(math.cos(az), 0, -math.sin(az))
        up = np.cross(eye, right)
        size = 178 + 31 * smooth(0.6, 5.7, t)
        pos = rows[:, :3]
        normal = rows[:, 3:6]
        values = np.zeros((len(rows), 8), "f4")
        values[:, 2:4] = rows[:, 6:8]
        facing = (normal @ eye) > 0
        values[:, 4] = np.where(facing, rows[:, 8], rows[:, 9])
        n = normal * np.where(facing[:, None], 1, -1)
        values[:, 5] = 0.88 + 0.15 * np.maximum(0, n @ unit(V(-0.6, 1, 0.35)))
        self.stocktex.use(6)
        centre = V(859, 493 + 92 * smooth(0.8, 5.6, t), 0)

        def render(p, shadow):
            values[:, 0] = centre[0] + p @ right * size
            values[:, 1] = centre[1] - p @ up * size
            values[:, 6] = -p @ eye / 15
            self.openbuf.write(values.tobytes())
            self.open["shadow"].value = shadow
            self.openvao.render(vertices=len(rows))

        shadow = pos.copy()
        shadow[:, 0] += 0.25 * pos[:, 1]
        shadow[:, 2] += 0.30 * pos[:, 1]
        shadow[:, 1] = 0
        self.shade_fb.use()
        self.shade_fb.clear()
        render(shadow, 1)
        self.target.use()
        self.shade_tex.use(7)
        g.enable(gl.BLEND)
        self.shade_quad.render(vertices=3)
        g.disable(gl.BLEND)
        g.enable(gl.DEPTH_TEST)
        render(pos, 0)
        g.disable(gl.DEPTH_TEST)

    def flight_mesh(self, stage, t):
        tris = []
        shadows = []
        for idx, p in enumerate(stage.parts):
            if not p.finish - p.span < t < p.finish:
                continue
            age = progress(t, p.finish - p.span, p.finish)
            openfrac = smooth(0.54, 0.983, age)
            frame = openfrac * (len(self.folds) - 1)
            base = int(frame)
            mix = frame - base
            folded = (
                self.folds[base] * (1 - mix)
                + self.folds[min(base + 1, len(self.folds) - 1)] * mix
            )
            target = p.quad.mean(axis=0)
            phase = p.phase
            co = p.cohort
            # Bezier paths have a shared current for each flock; individuals offset their
            # start, bank and flare. The velocity goes to zero at the registered end.
            sx = [-321, 280, -160, 285][co] + phase * 130
            sy = -210 - 72 * co - 38 * phase
            p0 = target + [sx, sy]
            p1 = p0 + [135 + 100 * phase, -52 + 22 * co]
            p2 = target + [[-122, 90, -100, 105][co], -80 - 32 * phase]
            a = 1 - age
            center = (
                a**3 * p0
                + 3 * a * a * age * p1
                + 3 * a * age * age * p2
                + age**3 * target
            )
            vel = (
                3 * a * a * (p1 - p0)
                + 6 * a * age * (p2 - p1)
                + 3 * age**2 * (target - p2)
            )
            angle = math.atan2(vel[1], vel[0])
            fwd = np.array([math.cos(angle), math.sin(angle)])
            wing = np.array([-fwd[1], fwd[0]]) * (
                0.61 + 0.21 * math.sin(age * 4 + phase)
            )
            side = 1 if co % 2 == 0 else -1
            span = (68 + 32 * math.sin(idx * 11.4) ** 2) * (1 + 0.18 * phase)
            if p.role in ("road", "arch"):
                span *= 1.16
            airborne = (
                folded[:, :, 0, None] * fwd + folded[:, :, 2, None] * wing * side
            ) * span
            airborne[:, :, 1] -= folded[:, :, 1] * span * 0.72
            dest = map_uv(p.quad, self.fold_uv) - target
            axis_x = (p.quad[1] - p.quad[0] + p.quad[2] - p.quad[3]) * 0.5
            axis_z = (p.quad[3] - p.quad[0] + p.quad[2] - p.quad[1]) * 0.5
            dest += (folded[:, :, 0, None] - self.flat[:, :, 0, None]) * axis_x + (
                folded[:, :, 2, None] - self.flat[:, :, 2, None]
            ) * axis_z
            dest[:, :, 1] -= folded[:, :, 1] * span * 0.65
            align = smooth(0.67, 0.996, age)
            pos = center + airborne * (1 - align) + dest * align
            norm = np.cross(folded[:, 1] - folded[:, 0], folded[:, 2] - folded[:, 0])
            norm /= np.maximum(1e-8, np.linalg.norm(norm, axis=1)[:, None])
            light = 0.79 + 0.21 * np.abs(norm @ unit(V(-0.53, 1, 0.42)))
            light = light * (1 - openfrac) + openfrac
            data = np.empty((len(pos), 3, 10), "f4")
            data[:, :, :2] = pos
            data[:, :, 2:4] = map_uv(p.quad, self.fold_uv) / [W, H]
            data[:, :, 4:6] = self.fold_uv
            data[:, :, 6] = smooth(0.22, 0.94, openfrac)
            data[:, :, 7] = light[:, None]
            data[:, :, 8] = p.ink
            data[:, :, 9] = smooth(0, 0.105, age)
            tris.append(data)
            cast = data.copy()
            cast[:, :, 0] += 8 + 31 * (1 - align)
            cast[:, :, 1] += 5 + 42 * (1 - align)
            cast[:, :, 9] *= 0.65 + 0.35 * align
            shadows.append(cast)
        if not tris:
            return
        for layer, shadow in [(shadows, 1), (tris, 0)]:
            arr = np.concatenate(layer).reshape(-1, 10)
            self.flybuf.write(arr.tobytes())
            self.flight["shadow"].value = shadow
            self.flyvao.render(vertices=len(arr))

    def map_card(self, img, scene, t):
        # Keep the road and the car unobstructed. The actual OSM trace is north-up.
        if scene == 0:
            f = 0.85 * progress(t, CUTS[0], CUTS[1])
        elif scene == 1:
            f = 0.85 + 0.14 * progress(t, CUTS[1], CUTS[2])
        else:
            f = 0.99 + 0.01 * progress(t, CUTS[2], 31.28)
        card = self.map.base.copy()
        d = ImageDraw.Draw(card)
        i = min(len(self.map.route) - 1, int(np.searchsorted(self.map.cum, f)))
        a = np.array(self.map.route[max(0, i - 1)])
        b = np.array(self.map.route[i])
        u = (f - self.map.cum[max(0, i - 1)]) / max(
            1e-8, self.map.cum[i] - self.map.cum[max(0, i - 1)]
        )
        pt = tuple(a + (b - a) * u)
        points = self.map.route[:i] + [pt]
        if len(points) > 1:
            d.line(points, fill="#ad4331", width=3)
        x, y = pt
        d.ellipse((x - 3, y - 3, x + 3, y + 3), fill="#ac382c", outline=CREAM, width=1)
        target = max(1, round(img.width * 0.132))
        ratio = target / card.width
        card = card.resize(
            (target, round(card.height * ratio)), Image.Resampling.LANCZOS
        )
        margin = round(img.width * 0.015)
        img.paste(card, (margin, margin))

    def frame(self, t):
        g = self.g
        self.target.use()
        self.target.clear(0.8, 0.75, 0.67, depth=1)
        g.disable(gl.DEPTH_TEST | gl.BLEND)
        if t < CUTS[0]:
            self.opening(t)
            sc = -1
        else:
            sc = 0 if t < CUTS[1] else 1 if t < CUTS[2] else 2
            stage = self.theatres[sc]
            for i, texture in enumerate(self.sets[sc]):
                texture.use(i)
            self.darts.use(4)
            self.cabtex.use(5)
            # A locked rostrum preserves the photographed fibres during interframe
            # coding. Motion is local to the dart meshes, taxi, water, branches and steam.
            cam = (W / 2, H / 2 + (6 if sc == 2 else 0), 1.018)
            for program in [self.back, self.flight, self.car]:
                program["camera"].value = cam
            self.back["time"].value = t
            self.back["scene"].value = sc
            self.back["foreground"].value = 0
            self.full.render(vertices=3)
            g.enable(gl.BLEND)
            px, py, width, angle = taxi_pose(sc, t)
            self.car["pose"].value = (px, py + 0.42 * math.sin(px * 0.05), width, angle)
            self.car["spin"].value = -px / (width * 0.074)
            self.car_quad.render(vertices=3)
            if sc == 1:
                self.back["foreground"].value = 1
                self.full.render(vertices=3)
            self.flight_mesh(stage, t)
            g.disable(gl.BLEND)
        g.copy_framebuffer(self.readback, self.target)
        im = Image.frombytes(
            "RGB", self.size, self.readback.read(components=3, alignment=1)
        ).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        if sc >= 0:
            self.map_card(im, sc, t)
        return im


def encode(renderer, outputs, keyframes="6.3,15.2,25.6"):
    w, h = renderer.size
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{w}x{h}",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-i",
        str(ROOT / "score.m4a"),
        "-filter_complex_threads",
        "2",
    ]
    if len(outputs) > 1:
        cmd += [
            "-filter_complex",
            "[0:v]split[hd][low];[low]scale=1280:720:flags=lanczos[sd]",
        ]
    for label, path in outputs:
        small = label == "sd"
        cmd += [
            "-map",
            f"[{label}]" if len(outputs) > 1 else "0:v",
            "-map",
            "1:a",
            "-c:v",
            "libx264",
            "-threads",
            "3",
            "-preset",
            "slow",
            "-crf",
            "17",
            "-maxrate",
            "2200k" if small else "2800k",
            "-bufsize",
            "3400k" if small else "4800k",
            "-pix_fmt",
            "yuv420p",
            "-g",
            "240",
            "-force_key_frames",
            keyframes,
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            str(path),
        ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as process:
        for i in range(32 * FPS):
            process.stdin.write(renderer.frame(i / FPS).tobytes())
            if i % 240 == 0:
                print(f"{i}/{32 * FPS}", flush=True)
        process.stdin.close()
        if process.wait():
            raise RuntimeError("Film encode failed")


def encode_light(folder, keyframes="6.3,15.2,25.6"):
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-i",
            str(folder / "taipei-yonghe-1080.mp4"),
            "-vf",
            "fps=30,scale=960:540:flags=lanczos",
            "-c:v",
            "libx264",
            "-threads",
            "2",
            "-preset",
            "slow",
            "-crf",
            "22",
            "-maxrate",
            "575k",
            "-bufsize",
            "650k",
            "-profile:v",
            "baseline",
            "-pix_fmt",
            "yuv420p",
            "-g",
            "120",
            "-force_key_frames",
            keyframes,
            "-c:a",
            "copy",
            "-movflags",
            "+faststart",
            str(folder / "taipei-yonghe-540.mp4"),
        ],
        check=True,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--width", type=int, default=1920, choices=[640, 960, 1280, 1920]
    )
    parser.add_argument("--output", type=Path)
    parser.add_argument(
        "--editions",
        "--both",
        dest="both",
        type=Path,
        help="Write both 60 fps encodes and a lower-bandwidth 30 fps version",
    )
    parser.add_argument("--stills", type=Path)
    args = parser.parse_args()
    os.environ.setdefault("LP_NUM_THREADS", "3")
    renderer = Renderer(args.width)
    if args.stills:
        args.stills.mkdir(exist_ok=True, parents=True)
        for t in (0.3, 2.8, 5.8, 7.15, 9.15, 12.7, 16.5, 18.8, 21.4, 26.6, 28.8, 31.6):
            renderer.frame(t).save(args.stills / f"{t:05.2f}.jpg", quality=94)
    elif args.both:
        if args.width != 1920:
            parser.error("--both needs a 1920-wide master")
        args.both.mkdir(exist_ok=True, parents=True)
        encode(
            renderer,
            [
                ("hd", args.both / "taipei-yonghe-1080.mp4"),
                ("sd", args.both / "taipei-yonghe.mp4"),
            ],
        )
        encode_light(args.both)
    else:
        path = args.output or ROOT / (
            "taipei-yonghe-1080.mp4" if args.width == 1920 else "taipei-yonghe.mp4"
        )
        encode(renderer, [("sd" if args.width <= 1280 else "hd", path)])


if __name__ == "__main__":
    main()
