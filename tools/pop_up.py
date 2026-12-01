"""Photographic card stock, registered pencil drawings and articulated 3-D paper spreads."""

import argparse
import math
import os
from pathlib import Path

import moderngl as gl
import numpy as np
from film import RouteCard, mat, view
from flock import fold_pattern
from model import Mesh, V, smooth, taxi
from paper_city import Paper, Spread, bridge, street
from PIL import Image, ImageDraw, ImageFilter
from prints import ROOT
from scipy.ndimage import gaussian_filter, map_coordinates
from storybook import encode, encode_light

CUTS = (0.0, 11.8, 22.8, 32.0)
KEYFRAMES = "1.15,4.5,11.8,22.8"
WORLD_VERT = """#version 330
in vec3 pos,normal; in vec2 uv,localuv; in vec4 style;
uniform mat4 vp,light,registration;
out vec3 world,N;out vec2 tex,local;out vec4 shade,ref,ink;
void main(){world=pos;N=normal;tex=uv;local=localuv;ink=style;
shade=light*vec4(pos,1.);ref=registration*vec4(pos,1.);gl_Position=vp*vec4(pos,1.);}"""
WORLD_FRAG = """#version 330
in vec3 world,N;in vec2 tex,local;in vec4 shade,ref,ink;
uniform sampler2DArray stock;uniform sampler2D shadow,pencil,arrival;uniform float time;
uniform vec3 eye;uniform vec2 paperSize;uniform int proof;
out vec4 color;
float occlusion(){
 vec3 p=shade.xyz/shade.w*.5+.5;
 if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 0.;
 vec2 px=1./vec2(textureSize(shadow,0));float a=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
 a+=float(texture(shadow,p.xy+px*vec2(i,j)*1.45).r<p.z-.00085);}
 return a/9.;
}
void main(){
 vec4 c;bool floorSheet=ink.x<-.5;
 if(floorSheet){
   vec2 p=ref.xy/ref.w*.5+.5;
   float mark=1.;
   if(proof==0&&min(p.x,p.y)>0.&&max(p.x,p.y)<1.){
     float at=texture(arrival,p).r*16.;
     float covered=smoothstep(at-.12,at+.46,time)*step(.08,at);
     mark=mix(texture(pencil,p).r,1.,max(covered,smoothstep(5.4,8.,time)*.99));
   }
   float noise=texture(stock,vec3(fract(world.xz*.107),paperSize.x)).r-.5;
   vec2 grid=abs(fract(world.xz*.58)-.5);
   float ruled=1.-smoothstep(.002,.011,min(grid.x,grid.y));
   vec3 paper=vec3(.963,.951,.916)+noise*.038-ruled*.023;
   c=vec4(mix(vec3(.22,.215,.205),paper,mark),1.);
 }else{
   vec4 paint=texture(stock,vec3(tex,ink.x));
   vec4 wing=texture(stock,vec3(local,ink.y));
   c=mix(wing,paint,ink.z);
   if(c.a<.50)discard;
   if(proof==2){color=vec4(vec3(ink.w/16.),1.);return;}
   if(ink.w>1.5)c.rgb=vec3(.71,.57,.39);
   else if(ink.w>.5){
     float e=min(min(local.x,1.-local.x),min(local.y,1.-local.y));
     c.rgb=mix(c.rgb*.78+vec3(.135,.111,.077),c.rgb,smoothstep(.001,.013,e));
   }
 }
 if(proof==2){color=vec4(0.,0.,0.,1.);return;}
 vec3 n=normalize(N);if(dot(n,eye-world)<0.)n=-n;
 float key=max(0.,dot(n,normalize(vec3(-.70,1.,.62))));
 float occ=proof==1?0.:occlusion();
 vec3 lightCol=floorSheet?vec3(1.):vec3(.73,.74,.74)+vec3(.34,.31,.27)*key;
 c.rgb*=lightCol*mix(vec3(1.),vec3(.72,.69,.67),occ);
 color=vec4(c.rgb,1.);
}"""
CAST_VERT = """#version 330
in vec3 pos;in vec2 uv;in vec4 style;uniform mat4 light;
out vec2 tex;out vec4 ink;
void main(){tex=uv;ink=style;gl_Position=light*vec4(pos,1.);}"""
CAST_FRAG = """#version 330
uniform sampler2DArray stock;in vec2 tex;in vec4 ink;
void main(){if(ink.z>.88&&texture(stock,vec3(tex,ink.x)).a<.5)discard;}"""


def ortho(width, aspect):
    return np.diag([2 / width, 2 * aspect / width, -2 / 90, 1.0]) + np.array(
        [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, -1.0], [0, 0, 0, 0]]
    )


def shot(stage, t, reference=False):
    # An orthographic macro lens keeps folds measurable as the viewpoint circles the model.
    if stage == 0:
        center = V(-0.9, 5.45, -2.0)
        start, end = 15, 28
        pitch = 28
        width = 29.2
    elif stage == 1:
        center = V(-0.1, 1.38, -0.95)
        start, end = -24, -39
        pitch = 28
        width = 23.6
    else:
        center = V(0.45, 1.66, -2.35)
        start, end = 26, 10
        pitch = 30
        width = 22.4
    u = 0 if reference else smooth(1.0, 9.7, t)
    az = math.radians(start + (end - start) * u)
    el = math.radians(pitch + u * (3 if stage != 2 else -4))
    if not reference:
        if stage == 0:
            center += V(0.85 * u, -0.10 * u, 0.20 * u)
            if 1.15 <= t < 4.5:
                v = smooth(1.15, 4.5, t)
                center = V(-7.55, 0.45 + 0.15 * v, 0.43)
                width = 7.55 + 0.70 * v
                el = math.radians(51 - 21 * v)
                az = math.radians(13 + 14 * v)
        if stage == 2:
            width -= 4.3 * smooth(5.1, 9.0, t)
            center += V(1.65 * u, -0.21 * u, 0.35 * u)
    if reference:
        width *= 1.43
    eye = center + 39 * V(
        math.cos(el) * math.sin(az), math.sin(el), math.cos(el) * math.cos(az)
    )
    return eye, ortho(width, 16 / 9) @ view(eye, center)


def ease(a, b, x):
    u = np.clip((x - a) / np.maximum(0.0001, b - a), 0, 1)
    return u * u * (3 - 2 * u)


class Flights:
    def __init__(self, spread, stock):
        pcs = spread.pieces
        self.pcs = pcs
        self.n = len(pcs)
        self.flat, poses = fold_pattern()
        self.poses = poses.reshape(73, -1, 3)
        self.flat = self.flat.reshape(-1, 3)
        self.uv = self.flat[:, [0, 2]] + 0.5
        self.q = np.array([p.q for p in pcs])
        q = self.q
        self.ux = (q[:, 1] - q[:, 0] + q[:, 2] - q[:, 3]) * 0.5
        self.vz = (q[:, 3] - q[:, 0] + q[:, 2] - q[:, 1]) * 0.5
        self.axis = self.ux / np.linalg.norm(self.ux, axis=1)[:, None]
        n = np.cross(self.vz, self.ux)
        self.norm = n / np.maximum(1e-8, np.linalg.norm(n, axis=1)[:, None])
        u, v = self.uv.T
        self.rest = (
            ((1 - u) * (1 - v))[None, :, None] * q[:, 0, None]
            + (u * (1 - v))[None, :, None] * q[:, 1, None]
            + (u * v)[None, :, None] * q[:, 2, None]
            + ((1 - u) * v)[None, :, None] * q[:, 3, None]
        )
        self.rest += (
            self.norm[:, None]
            * np.array([p.ridge for p in pcs])[:, None, None]
            * (1 - 2 * abs(v - 0.5))[None, :, None]
        )
        self.pivot = (q[:, 3] + q[:, 2]) * 0.5
        self.angle = np.array(
            [
                math.asin(np.clip(-z[1] / np.linalg.norm(z), -1, 1)) if p.hinge else 0
                for p, z in zip(pcs, self.vz)
            ]
        )
        self.center = q.mean(1)
        rng = spread.rng
        self.at = np.array([p.at for p in pcs])
        self.start = np.maximum(0.64, self.at - rng.uniform(1.55, 2.42, self.n))
        self.bank = rng.uniform(-0.56, 0.66, self.n)
        self.phase = rng.uniform(0, math.tau, self.n)
        self.paint = np.array([stock[p.ink] for p in pcs])
        self.wing = np.array(
            [stock[f"glider{i % 6}"] for i in rng.integers(0, 6, self.n)]
        )
        self.corner = [
            np.argmin(np.sum((self.uv - [u, v]) ** 2, axis=1))
            for u, v in [(0, 0), (1, 0), (1, 1), (0, 1)]
        ]
        self.opaque = np.array([p.role != "tree" for p in pcs])
        self.uvs = np.array([p.uv for p in pcs])
        self.stock = stock
        fixed = self.geometry(np.arange(self.n), self.rest, np.ones(self.n))
        self.fixed = fixed

    def geometry(self, ix, pos, printmix):
        n = len(ix)
        nv = len(self.flat)
        triangles = pos.reshape(n, -1, 3, 3)
        normal = np.cross(
            triangles[:, :, 1] - triangles[:, :, 0],
            triangles[:, :, 2] - triangles[:, :, 0],
        )
        normal /= np.maximum(1e-8, np.linalg.norm(normal, axis=2)[:, :, None])
        rows = np.empty((n, nv + 24, 14), dtype="f4")
        f = rows[:, :nv]
        f[:, :, :3] = pos
        f[:, :, 3:6] = np.repeat(normal, 3, axis=1)
        rect = self.uvs[ix]
        f[:, :, 6:8] = rect[:, None, :2] + self.uv * (
            rect[:, None, 2:] - rect[:, None, :2]
        )
        f[:, :, 8:10] = self.uv
        f[:, :, 10] = self.paint[ix, None]
        f[:, :, 11] = self.wing[ix, None]
        f[:, :, 12] = printmix[:, None]
        f[:, :, 13] = 1
        # Separate cut edge faces track the four corners throughout flight and folding.
        edges = rows[:, nv:].reshape(n, 4, 6, 14)
        edges[:] = f[:, self.corner, None, :]
        corners = pos[:, self.corner]
        nxt = np.roll(corners, -1, axis=1)
        off = (
            self.norm[ix, None, :] * (0.028 * self.opaque[ix] * printmix)[:, None, None]
        )
        edges[:, :, [0, 3], :3] = corners[:, :, None]
        edges[:, :, 1, :3] = nxt
        edges[:, :, [2, 4], :3] = (nxt - off)[:, :, None]
        edges[:, :, 5, :3] = corners - off
        edges[:, :, :, 13] = 2
        return rows

    def pieces(self, t):
        landed = t >= self.at
        ix = np.flatnonzero((t >= self.start) & ~landed)
        if not ix.size:
            return self.fixed[landed].reshape(-1, 14)
        u = np.clip((t - self.start[ix]) / (self.at[ix] - self.start[ix]), 0, 1)
        spread = ease(0.32, 0.77, u)
        f = spread * 72
        k = f.astype(int)
        pose = (
            self.poses[k] * (1 - f + k)[:, None, None]
            + self.poses[np.minimum(k + 1, 72)] * (f - k)[:, None, None]
        )
        angle = self.angle[ix] * (1 - ease(0.70, 1.0, u))
        axis = self.axis[ix, None]
        pivot = self.pivot[ix, None]
        rel = self.rest[ix] - pivot
        co = np.cos(angle)[:, None, None]
        si = np.sin(angle)[:, None, None]
        dock = (
            pivot
            + rel * co
            + np.cross(axis, rel) * si
            + axis * np.sum(axis * rel, axis=2, keepdims=True) * (1 - co)
        )
        center = np.mean(dock[:, self.corner], axis=1)
        p = self.phase[ix]
        bank = self.bank[ix] + 0.42 * np.sin(p + 4 * u)
        # The flight direction follows a banked arc from outside the page.
        w = 1 - ease(0, 0.80, u)
        dx = np.where(np.cos(p) > 0, 1.0, -1.0) * (9 + 3 * np.sin(p))
        dz = 5 * np.sin(p) + 1.1
        offset = np.stack(
            [
                dx * w + 2.5 * np.sin(2.3 * u + p) * w,
                (7.6 + 2 * np.sin(p)) * w + 1.9 * np.sin(np.pi * w),
                dz * w + 2 * np.sin(4 * u + p) * w,
            ],
            axis=1,
        )
        forward = np.column_stack([-dx, -3.1 + np.sin(p + u * 4), -dz])
        forward /= np.linalg.norm(forward, axis=1)[:, None]
        side = np.cross(forward, [0, 1, 0])
        side /= np.linalg.norm(side, axis=1)[:, None]
        up = np.cross(side, forward)
        sn = np.sin(bank)[:, None]
        cs = np.cos(bank)[:, None]
        frame = np.stack([forward, up * cs - side * sn, side * cs + up * sn], axis=1)
        # Interpolate oriented crease geometry into the actual target sheet, never a sprite.
        span = np.clip(
            np.sqrt(
                np.linalg.norm(self.ux[ix], axis=1)
                * np.linalg.norm(self.vz[ix], axis=1)
            ),
            1.45,
            2.15,
        )
        flying = np.einsum("nvc,ncd->nvd", pose, frame) * span[:, None, None]
        reg = ease(0.36, 0.80, u)[:, None, None]
        pos = (
            center[:, None]
            + offset[:, None]
            + flying * (1 - reg)
            + (dock - center[:, None]) * reg
        )
        dyn = self.geometry(ix, pos, ease(0.42, 0.83, u))
        return np.concatenate((self.fixed[landed], dyn)).reshape(-1, 14)


class Theatre:
    def __init__(self, width):
        self.size = (width, width * 9 // 16)
        self.g = g = gl.create_standalone_context(backend="egl")
        self.paint = g.program(vertex_shader=WORLD_VERT, fragment_shader=WORLD_FRAG)
        self.cast = g.program(vertex_shader=CAST_VERT, fragment_shader=CAST_FRAG)
        self.stock = st = Paper()
        self.stages = [Flights(s, st) for s in (street(), bridge(), street(True))]
        mesh = Mesh(st)
        taxi(mesh, 0, 0, 0, 7, rear_glass="rear_glass")
        self.taxi_fixed = mesh.data()
        # The close-up starts with planes docking onto the actual registered die-cut taxi net.
        mesh = Mesh(st)
        taxi(mesh, 0, 0, 0, 0, rear_glass="rear_glass")
        stock_names = {v: k for k, v in st.names.items()}
        net = Spread(291)
        for i, face in enumerate(mesh.data().reshape(-1, 6, 10)):
            q = face[[0, 1, 2, 5], :3] * 0.77 + [-7.55, 0.006, 0.73]
            if np.linalg.norm(np.cross(q[1] - q[0], q[3] - q[0])) < 0.00001:
                continue
            net.panel(
                q,
                stock_names[round(face[0, 8])],
                1.02 + 0.047 * i,
                "taxi net",
                hinge=False,
            )
        self.net = Flights(net, st)

        paper = st["bone"]
        grain = st["plaster"]
        arr = np.stack(st.layers)
        self.paper = g.texture_array(
            (arr.shape[2], arr.shape[1], len(arr)), 4, arr.tobytes()
        )
        self.paper.build_mipmaps()
        self.paper.anisotropy = 8
        self.paper.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
        self.paper.repeat_x = False
        self.paper.repeat_y = False
        self.paint["paperSize"].value = (grain, paper)
        self.paint["stock"].value = 0
        self.cast["stock"].value = 0
        self.paint["arrival"].value = 3
        self.paint["shadow"].value = 1
        self.paint["pencil"].value = 2
        self.dep = g.depth_texture((1536, 1536))
        self.dep.compare_func = ""
        self.dep.repeat_x = False
        self.dep.repeat_y = False
        self.shadow = g.framebuffer(depth_attachment=self.dep)
        self.buf = g.buffer(reserve=8 * 1024 * 1024, dynamic=True)
        fmt = "3f 3f 2f 2f 4f"
        self.obj = g.vertex_array(
            self.paint, [(self.buf, fmt, "pos", "normal", "uv", "localuv", "style")]
        )
        self.caster = g.vertex_array(
            self.cast, [(self.buf, "3f 12x 2f 8x 4f", "pos", "uv", "style")]
        )
        sheet = np.zeros((6, 14), dtype="f4")
        sheet[:, :3] = [
            (-75, 0, -75),
            (-75, 0, 75),
            (75, 0, 75),
            (-75, 0, -75),
            (75, 0, 75),
            (75, 0, -75),
        ]
        sheet[:, 4] = 1
        sheet[:, 10] = -1
        self.ground = g.vertex_array(
            self.paint,
            [
                (
                    g.buffer(sheet.tobytes()),
                    fmt,
                    "pos",
                    "normal",
                    "uv",
                    "localuv",
                    "style",
                )
            ],
        )
        self.ref = [shot(i, 0, True)[1] for i in range(3)]
        self.light = ortho(39, 1) @ view(V(-20, 31, 19), V(0, 0, -2))
        self.paint["proof"].value = 1
        self.msaa = g.simple_framebuffer(self.size, 3, samples=2)
        self.read = g.simple_framebuffer(self.size, 3)
        self.plans = []
        self.arrivals = []
        proof = g.simple_framebuffer((1792, 1008), 3)
        blank = g.texture((1, 1), 1, b"\xff")
        blank.use(2)
        blank.use(3)
        self.dep.use(1)
        self.paper.use(0)
        g.enable(gl.DEPTH_TEST)
        for j, stage in enumerate(self.stages):
            self.paint["proof"].value = 1
            geometry = (
                stage.fixed if j else np.concatenate([stage.fixed, self.net.fixed])
            )
            im = self.draw(geometry.reshape(-1, 14), j, 0, proof, True)
            plate = self.drawing(im, j)
            tex = g.texture(plate.size, 1, plate.tobytes())
            tex.build_mipmaps()
            tex.filter = (gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR)
            tex.repeat_x = False
            tex.repeat_y = False
            self.plans.append(tex)
            self.paint["proof"].value = 2
            timed = geometry.copy()
            timed[:, :, 13] = (stage.at if j else np.r_[stage.at, self.net.at])[:, None]
            reveal = (
                self.draw(timed.reshape(-1, 14), j, 0, proof, True)
                .convert("L")
                .filter(ImageFilter.MaxFilter(5))
            )
            reveal = reveal.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            data = g.texture(reveal.size, 1, reveal.tobytes())
            data.filter = (gl.LINEAR, gl.LINEAR)
            self.arrivals.append(data)
        proof.release()
        blank.release()
        self.card = RouteCard(width)
        self.paint["proof"].value = 0

    def drawing(self, im, stage):
        # Pull graphite strokes from the final assembled geometry at its registration angle.
        # The resulting ink is actually printed on the horizontal page beneath the model.
        a = np.asarray(im.convert("L"), float) / 255
        yy, xx = np.mgrid[: a.shape[0], : a.shape[1]]
        warp = [
            yy + 0.43 * np.sin(xx * 0.025) + 0.30 * np.sin(yy * 0.034),
            xx + 0.48 * np.sin(yy * 0.039),
        ]
        b = gaussian_filter(map_coordinates(a, warp, order=1), 1)
        gy, gx = np.gradient(b)
        strength = np.hypot(gx, gy)
        from scipy.ndimage import maximum_filter

        edge = np.clip(maximum_filter(strength, 2) * 5.8, 0, 0.83)
        grain = np.random.default_rng(117 + stage).normal(0, 0.08, b.shape)
        echo = map_coordinates(
            edge,
            [yy + 1.5 * np.sin(xx * 0.012) + 1.2, xx + 1.45 * np.sin(yy * 0.017) - 1.2],
            order=1,
        )
        edge = np.clip(edge * (0.92 + grain) + echo * 0.16, 0, 0.86)
        hatch = (
            np.maximum(0, np.cos(0.89 * xx + 1.1 * yy + 1.5 * np.sin(yy * 0.022))) ** 6
        )
        ink = np.clip(
            1 - edge - np.maximum(0, 0.80 - b) * (0.13 + 0.41 * hatch), 0.13, 1
        )
        plate = Image.fromarray(np.uint8(ink * 255))
        d = ImageDraw.Draw(plate)
        x = 218
        y = 845
        d.line((x, y, x + 184, y), fill=136, width=1)
        for k in range(13):
            d.line(
                (x + k * 15, y, x + k * 15, y + (9 if k % 3 == 0 else 4)),
                fill=147,
                width=1,
            )
        return plate.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    def draw(self, data, stage, t, fb, proof=False):
        g = self.g
        g.enable(gl.DEPTH_TEST)
        self.paper.use(0)
        sz = len(data)
        if sz:
            self.buf.write(data.tobytes())
        eye, vp = shot(stage, t, proof)
        if not proof:
            self.shadow.use()
            self.shadow.clear(depth=1)
            mat(self.cast, "light", self.light)
            if sz:
                self.caster.render(vertices=sz)
            self.plans[stage].use(2)
            self.arrivals[stage].use(3)
        self.dep.use(1)
        fb.use()
        fb.clear(0.99, 0.98, 0.96, depth=1)
        self.paint["time"].value = t
        mat(self.paint, "light", self.light)
        mat(self.paint, "vp", vp)
        mat(self.paint, "registration", self.ref[stage])
        self.paint["eye"].value = tuple(eye)
        self.ground.render()
        if sz:
            self.obj.render(vertices=sz)
        if not proof:
            g.copy_framebuffer(self.read, fb)
            fb = self.read
        return Image.frombytes(
            "RGB", fb.size, fb.read(components=3, alignment=1)
        ).transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    def car(self, j, t):
        if j == 0:
            x = -7.55 + 16.3 * smooth(5.05, 11.78, t)
            y = 0.143
            scale = 0.77
            if t < self.net.at.max():
                return self.net.pieces(t)
            if t < 5.2:
                m = Mesh(self.stock)
                taxi(m, 0, 0, 0, max(0, t - 1.23) * 1.77, rear_glass="rear_glass")
                source = m.data()
            else:
                source = self.taxi_fixed
            y = 0.006 + (y - 0.006) * smooth(2.75, 3.65, t)
        else:
            if t < (4.44 if j == 1 else 3.63):
                return None
            x = -16.0 + (32.3 if j == 1 else 18.85) * smooth(
                4.42 if j == 1 else 3.60, 10.93 if j == 1 else 8.72, t
            )
            y = (
                (1.745 - 1.545 * np.clip((abs(x) - 10.8) / 8.0, 0, 1))
                if j == 1
                else 0.148
            )
            scale = 0.77
            source = self.taxi_fixed
        a = np.zeros((len(source), 14), "f4")
        a[:, :3] = source[:, :3] * scale + [x, y, 0.73]
        a[:, 3:8] = source[:, 3:8]
        a[:, 8:10] = source[:, 6:8]
        a[:, 10:12] = source[:, 8:10]
        a[:, 12] = 1
        return a

    def frame(self, time):
        stage = int(time >= CUTS[1]) + int(time >= CUTS[2])
        t = time - CUTS[stage]
        data = self.stages[stage].pieces(t)
        cab = self.car(stage, t)
        if cab is not None:
            data = np.vstack((data, cab))
        im = self.draw(data, stage, t, self.msaa)
        if stage == 0 and 1.15 <= t < 4.5:
            return im
        if t > 1.7:
            progress = [
                21.5 * smooth(5.05, 11.8, t),
                21.5 + 11.65 * smooth(4.42, 10.93, t),
                33.15 + 9.85 * smooth(3.6, 8.72, t),
            ][stage]
            self.card.draw(im, progress)
        return im


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--width", type=int, default=1920, choices=(640, 960, 1280, 1920)
    )
    parser.add_argument("--stills", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--editions", "--both", dest="editions", type=Path)
    args = parser.parse_args()
    os.environ.setdefault("LP_NUM_THREADS", "3")
    r = Theatre(args.width)
    if args.stills:
        args.stills.mkdir(parents=True, exist_ok=True)
        for t in (
            0.0,
            0.98,
            2.6,
            4.49,
            4.6,
            5.85,
            8.4,
            10.0,
            11.8,
            14.2,
            15.8,
            18.5,
            21.3,
            22.8,
            25.9,
            29.9,
            31.7,
        ):
            r.frame(t).save(args.stills / f"{t:05.2f}.jpg", quality=94)
    elif args.editions:
        if args.width != 1920:
            parser.error("--editions requires a 1920-wide source")
        args.editions.mkdir(parents=True, exist_ok=True)
        encode(
            r,
            [
                ("hd", args.editions / "taipei-yonghe-1080.mp4"),
                ("sd", args.editions / "taipei-yonghe.mp4"),
            ],
            KEYFRAMES,
        )
        encode_light(args.editions, KEYFRAMES)
    else:
        path = args.output or ROOT / (
            "taipei-yonghe-1080.mp4" if args.width == 1920 else "taipei-yonghe.mp4"
        )
        encode(r, [("sd" if args.width <= 1280 else "hd", path)], KEYFRAMES)


if __name__ == "__main__":
    main()
