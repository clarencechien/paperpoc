import { T, PI, rnd } from "./paper.js";
export function studio(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(28, 1, 0.8, 130),
    scene = new T.Scene();
  scene.background = new T.Color("#e6cfaa");
  const sun = new T.DirectionalLight("#fff0d8", 2.12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 16,
    bottom: -16,
    near: 1,
    far: 72,
  });
  sun.shadow.bias = -0.00026;
  sun.shadow.normalBias = 0.017;
  const fill = new T.DirectionalLight("#fff3e7", 0.62);
  fill.position.set(6, 4, 9);
  scene.add(
    new T.HemisphereLight("#fff9eb", "#eebbb0", 1.69),
    sun,
    sun.target,
    fill,
  );
  const rt = new T.WebGLRenderTarget(1, 1, { samples: 4 });
  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fibres = document.createElement("canvas");
  fibres.width = fibres.height = 512;
  const ctx = fibres.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 85000; i++) {
    const x = rnd() * 512,
      y = rnd() * 512;
    ctx.strokeStyle = rnd() > 0.5 ? "#ffffff62" : "#00000062";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 1 + rnd() ** 5 * 7, y + rnd() * 4 - 2);
    ctx.stroke();
  }
  const grain = new T.CanvasTexture(fibres);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  const uniform = {
    tex: { value: rt.texture },
    grain: { value: grain },
    res: { value: new T.Vector2() },
  };
  const shader = new T.ShaderMaterial({
    uniforms: uniform,
    vertexShader: `
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 varying vec2 st;
 uniform sampler2D tex,grain;
 uniform vec2 res;
 void main(){
  vec2 uv=st;
  float defocus=smoothstep(.225,.545,abs(st.y-.50));
  vec3 col=texture2D(tex,uv).rgb;
  if(defocus>.01){
    vec2 stepUV=defocus*min(res.x,res.y)*.010/res;
    for(int i=1;i<=16;i++){
     float a=float(i)*2.399963;
     col+=texture2D(tex,uv+stepUV*sqrt(float(i)/16.)*vec2(cos(a),sin(a))).rgb;
    }
    col/=17.;
  }
  float fiber=texture2D(grain,uv*res/512.).r-.5;
  float mottling=texture2D(grain,uv*res/1390.).r-.5;
  col=col*(1.005-.21*dot(uv-.5,uv-.5))+.003;
  col=pow(col,vec3(1.045));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=.065*fiber+.032*mottling;
 }`,
  });
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader));
  let reduced = false;
  function adapt() {
    if (reduced || window.offline) return;
    reduced = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    rt.samples = 0;
    rt.dispose();
    size();
  }
  function size() {
    const { clientWidth: width, clientHeight: height } = canvas;
    let ratio = Math.min(
      devicePixelRatio,
      1.75,
      Math.sqrt((reduced ? 450000 : 2400000) / (width * height)),
    );
    let w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    rt.setSize(w, h);
    uniform.res.value.set(w, h);
  }
  size();
  function draw(x, y, z, yaw, pitch, radius) {
    const d = radius * Math.max(1, 1.2 / camera.aspect),
      ang = (yaw * PI) / 180,
      tilt = (pitch * PI) / 180;
    camera.position.set(
      x + d * Math.sin(ang) * Math.cos(tilt),
      y + d * Math.sin(tilt),
      z + d * Math.cos(ang) * Math.cos(tilt),
    );
    camera.lookAt(x, y, z);
    sun.position.set(x - 16, 24, z + 11);
    sun.target.position.set(x, 0, z);
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(post, ortho);
  }
  return { scene, size, draw, adapt };
}
