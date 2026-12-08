/* "Die Halle": a camera iris opens in a black wall, the hall lights flicker on one after
   another, the camera flies through the aperture (overexposed for a moment, then the eye
   adapts) and walks past the seven best moments, each under its own spotlight.
   Light does the work: bloom, an anamorphic streak, scroll-driven exposure, grain and
   vignette come from a small post chain written for three.js r128. */
{
const sec = document.getElementById("halle");
const sticky = sec.querySelector(".h-sticky");
const canvas = document.getElementById("hall-c");
const intro = document.getElementById("h-intro"), cap = document.getElementById("h-cap");
const capNum = document.getElementById("h-num"), capTitle = document.getElementById("h-title");
const endEl = document.getElementById("h-end"), loadEl = document.getElementById("h-load"), bar = document.getElementById("h-bar");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const pad = (n) => String(n).padStart(2, "0");
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

// the best moments, in walking order: [gallery file, full-size file]
const BEST = [
  ["h04", "h04-l"], ["f07", "f07-l"], ["h08", "h08-l"], ["n06", "n06-l"],
  ["h01", "h01-l"], ["f04", "f04-l"], ["h03", "h03-l"]
];

const progress = () => {
  const r = sec.getBoundingClientRect();
  return clamp(-r.top / (r.height - sticky.clientHeight), 0, 1);
};
function fail(msg) { loadEl.textContent = msg; loadEl.hidden = false; intro.style.opacity = 0; }
function loadThree() {
  return new Promise((res, rej) => {
    if (window.THREE) return res();
    const s = document.createElement("script");
    s.src = THREE_URL; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
}
function tex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const radial = (stops) => (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, h);
};

function build() {
  const all = window.kdlPhotos || [];
  const photos = BEST.map(([f, big]) => Object.assign({ big }, all.find((p) => p.f === f) || { f, c: "", a: "" }));
  const N = photos.length;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" }); }
  catch (e) { fail("3D wird auf diesem Gerät nicht unterstützt."); return; }
  const DPR = Math.min(devicePixelRatio || 1, 1.6);
  renderer.setPixelRatio(DPR);
  const BG = 0x050607;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.032);
  const cam = new THREE.PerspectiveCamera(58, 1, 0.1, 140);

  const W = 4.6, H = 6.2, EY = 1.65;        // half width, height, eye height
  const LZ = 3.5, LY = 2.5, LR = 1.95;       // lens wall, lens centre height, iris radius
  const SP = 8.5, Z0 = -5.5, END = Z0 - (N - 1) * SP - 15;
  const START = 13, STOP = END + 7.5, LEN = START - END + 6, MIDZ = (START + END) / 2;
  const basic = (o) => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide }, o));
  const glow = (o) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, o));
  const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  const world = new THREE.Group(); scene.add(world);

  /* ---------- architecture: dark concrete and lines of light ---------- */
  const wallTex = tex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#24272d"); gr.addColorStop(.35, "#15171b"); gr.addColorStop(1, "#0b0c0e");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const id = g.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 9; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(id, 0, 0);
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, 2, h);
    g.fillStyle = "rgba(255,255,255,.04)"; g.fillRect(2, 0, 1, h);
  });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(LEN / 3.2, 1);
  [-W, W].forEach((x) => {
    const w = plane(LEN, H, basic({ map: wallTex })); w.rotation.y = Math.PI / 2; w.position.set(x, H / 2, MIDZ); world.add(w);
  });
  const ceil = plane(W * 2, LEN, basic({ color: 0x08090b })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, MIDZ); world.add(ceil);

  // light segments that switch on one after another (k = order)
  const segs = [];
  for (let z = LZ - 0.6, k = 0; z > END + 1; z -= 4.2, k++) {
    [-1.7, 1.7].forEach((x) => {
      const m = basic({ color: 0xffffff, transparent: true, opacity: 0 });
      const s = plane(0.07, 3.8, m); s.rotation.x = Math.PI / 2; s.position.set(x, H - 0.02, z - 1.9); world.add(s);
      segs.push({ m, k, max: 1 });
    });
    [-W + 0.02, W - 0.02].forEach((x) => { // cove light where wall meets floor
      const m = basic({ color: 0x4f86ff, transparent: true, opacity: 0 });
      const s = plane(3.8, 0.035, m); s.rotation.y = Math.PI / 2; s.position.set(x, 0.03, z - 1.9); world.add(s);
      segs.push({ m, k, max: .8 });
    });
  }
  const finGlow = tex(64, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, "rgba(255,226,200,0)"); r.addColorStop(.5, "rgba(255,226,200,.35)"); r.addColorStop(1, "rgba(255,226,200,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  for (let i = 0; i <= N; i++) { // vertical light fins between the photos
    const z = Z0 + SP / 2 - i * SP, k = Math.round((LZ - z) / 4.2);
    [-W + 0.02, W - 0.02].forEach((x) => {
      const m = basic({ color: 0xffe9d6, transparent: true, opacity: 0 });
      const f = plane(0.045, H, m); f.rotation.y = Math.PI / 2; f.position.set(x, H / 2, z); world.add(f);
      const gm = glow({ map: finGlow, opacity: 0 });
      const gl = plane(1.6, H, gm); gl.rotation.y = Math.PI / 2; gl.position.set(x * 0.998, H / 2, z); world.add(gl);
      segs.push({ m, k, max: .85 }, { m: gm, k, max: .6 });
    });
  }

  /* ---------- the lens wall: a camera iris that opens ---------- */
  const shape = new THREE.Shape();
  shape.moveTo(-W, 0); shape.lineTo(W, 0); shape.lineTo(W, H); shape.lineTo(-W, H); shape.lineTo(-W, 0);
  const hole = new THREE.Path(); hole.absarc(0, LY, LR, 0, Math.PI * 2, true); shape.holes.push(hole);
  const lwGeo = new THREE.ShapeGeometry(shape, 64);
  { const uv = lwGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.2, uv.getY(i) / H); }
  const lwTex = wallTex.clone(); lwTex.needsUpdate = true; lwTex.repeat.set(1, 1);
  const lensWall = new THREE.Mesh(lwGeo, basic({ map: lwTex })); lensWall.position.z = LZ; world.add(lensWall);

  const IS = 1024, ir = document.createElement("canvas"); ir.width = ir.height = IS;
  const ig = ir.getContext("2d");
  const irisTex = new THREE.CanvasTexture(ir); irisTex.anisotropy = 4;
  const ring = tex(IS, IS, (g, w) => { // lens barrel with markings, drawn once
    const c = w / 2;
    g.translate(c, c);
    const rg = g.createRadialGradient(0, 0, c * .8, 0, 0, c);
    rg.addColorStop(0, "#0b0c0e"); rg.addColorStop(.35, "#1d2025"); rg.addColorStop(.7, "#0e1013"); rg.addColorStop(.94, "#2c3036"); rg.addColorStop(1, "#050607");
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, c, 0, Math.PI * 2); g.arc(0, 0, c * .8, 0, Math.PI * 2, true); g.fill();
    g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = 2;
    for (let a = 0; a < 360; a += 1.5) { const t = a * Math.PI / 180; g.beginPath(); g.moveTo(Math.cos(t) * c * .955, Math.sin(t) * c * .955); g.lineTo(Math.cos(t) * c * .99, Math.sin(t) * c * .99); g.stroke(); }
    g.strokeStyle = "#00ba00"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, c * .935, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(243,242,239,.85)"; g.font = '500 22px "IBM Plex Mono", monospace'; g.textBaseline = "middle"; g.textAlign = "center";
    const txt = "PHOTOGRAPHES BY KDL  ·  SPORT  ·  1:2.8  ·  70–200 mm  ·  WILLISAU  ·  ";
    const chars = [...(txt + txt)], step = (Math.PI * 2) / chars.length;
    chars.forEach((ch, i) => { g.save(); g.rotate(i * step - Math.PI / 2); g.translate(0, -c * .87); g.fillText(ch, 0, 0); g.restore(); });
  }).image;
  const BL = 9;
  let lastOpen = -1;
  const drawIris = (open) => {
    if (Math.abs(open - lastOpen) < 0.0015) return; lastOpen = open;
    const c = IS / 2, R = c * .8, r = R * (0.015 + open * 0.985), rot = 1.3 * (1 - open);
    ig.clearRect(0, 0, IS, IS);
    ig.drawImage(ring, 0, 0);
    if (open < 0.995) {
      ig.save(); ig.translate(c, c);
      ig.beginPath(); ig.arc(0, 0, R + 1, 0, Math.PI * 2); ig.clip();
      const A = (i) => i * Math.PI * 2 / BL + rot, T = (i) => [-Math.sin(A(i)), Math.cos(A(i))];
      const V = []; // corners of the opening, where tangent line i meets line i+1
      for (let i = 0; i < BL; i++) {
        const a = A(i), b = A(i + 1), det = Math.sin(b - a);
        V.push([r * (Math.sin(b) - Math.sin(a)) / det, r * (Math.cos(a) - Math.cos(b)) / det]);
      }
      const far = R * 3;
      for (let i = 0; i < BL; i++) { // one blade face between two edge lines
        const p = V[i], q = V[(i + 1) % BL], t1 = T(i), t2 = T(i + 1);
        ig.beginPath(); ig.moveTo(p[0], p[1]); ig.lineTo(p[0] + t1[0] * far, p[1] + t1[1] * far);
        ig.lineTo(q[0] + t2[0] * far, q[1] + t2[1] * far); ig.lineTo(q[0], q[1]); ig.closePath();
        const lit = 0.5 + 0.5 * Math.cos(Math.atan2(p[1] + q[1], p[0] + q[0]) + 2.3);
        const gr = ig.createLinearGradient(p[0], p[1], p[0] + t1[0] * R, p[1] + t1[1] * R);
        const l1 = Math.round(20 + lit * 38), l2 = Math.round(8 + lit * 12);
        gr.addColorStop(0, `rgb(${l1},${l1 + 2},${l1 + 6})`); gr.addColorStop(1, `rgb(${l2},${l2 + 1},${l2 + 3})`);
        ig.fillStyle = gr; ig.fill();
      }
      for (let i = 0; i < BL; i++) { // blade edges catch the light
        const p = V[(i + BL - 1) % BL], t = T(i);
        ig.strokeStyle = `rgba(255,238,220,${0.12 + 0.3 * (0.5 + 0.5 * Math.cos(A(i) - 0.9))})`;
        ig.lineWidth = 2; ig.beginPath(); ig.moveTo(p[0], p[1]); ig.lineTo(p[0] + t[0] * far, p[1] + t[1] * far); ig.stroke();
      }
      ig.globalCompositeOperation = "destination-out";
      ig.beginPath(); V.forEach((v, i) => (i ? ig.lineTo(v[0], v[1]) : ig.moveTo(v[0], v[1]))); ig.closePath(); ig.fill();
      ig.globalCompositeOperation = "source-over";
      ig.restore();
    }
    irisTex.needsUpdate = true;
  };
  const iris = plane(LR * 2 / 0.8, LR * 2 / 0.8, basic({ map: irisTex, transparent: true, alphaTest: 0.03 }));
  iris.position.set(0, LY, LZ + 0.01); world.add(iris);
  const burst = plane(LR * 3.4, LR * 3.4, glow({ map: tex(256, 256, radial([[0, "rgba(255,248,240,1)"], [.25, "rgba(255,236,215,.55)"], [1, "rgba(255,220,190,0)"]])), opacity: 0 }));
  burst.position.set(0, LY, LZ - 0.25); world.add(burst);
  const wash = plane(W * 2, H, glow({ map: tex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 1.1); r.addColorStop(0, "rgba(255,225,200,.24)"); r.addColorStop(1, "rgba(255,225,200,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); }) }));
  wash.position.set(0, H / 2, LZ + 0.02); world.add(wash);
  const rimArc = plane(LR * 2.5, LR * 2.5, glow({ map: tex(512, 512, (g, w) => { g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, w / 2.5 - 1, -2.7, -0.5); g.stroke(); }), opacity: .5 }));
  rimArc.position.set(0, LY, LZ + 0.03); world.add(rimArc);

  /* ---------- volumetric light: a soft cone whose edges fall off ---------- */
  const coneMat = (color) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uS: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uS; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float e = abs(dot(normalize(vN), normalize(vV)));
        float a = pow(e, 2.2) * pow(vUv.y, 1.5) * smoothstep(0.0, 0.3, vUv.y) * exp(-length(vV) * 0.035);
        gl_FragColor = vec4(uC * a * uS, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  const cone = (apex, target, rBase, mat) => {
    const dir = new THREE.Vector3().subVectors(target, apex), len = dir.length();
    const g = new THREE.CylinderGeometry(0.05, rBase, len, 48, 1, true); g.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(g, mat); m.position.copy(apex);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    return m;
  };
  const beamMat = coneMat(0xfff1e2);
  world.add(cone(new THREE.Vector3(0, LY, LZ - 5), new THREE.Vector3(0, LY - 0.4, START + 2), 4.4, beamMat));

  /* ---------- the seven moments ---------- */
  const loader = new THREE.TextureLoader();
  const sweepTex = tex(512, 64, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(.46, "rgba(255,255,255,0)"); r.addColorStop(.5, "rgba(255,255,255,.5)"); r.addColorStop(.54, "rgba(255,255,255,0)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const haloTex = tex(256, 256, (g, w, h) => { g.filter = "blur(26px)"; g.fillStyle = "rgba(255,232,210,.9)"; g.fillRect(w * .27, h * .25, w * .46, h * .5); });
  const poolTex = tex(256, 256, radial([[0, "rgba(255,236,215,.75)"], [.45, "rgba(255,226,200,.22)"], [1, "rgba(255,220,190,0)"]]));
  const PH = 3.2, PW = PH * 2 / 3;
  let loaded = 0;
  const picks = [];
  const items = photos.map((p, i) => {
    const side = i % 2 ? 1 : -1, z = Z0 - i * SP;
    const grp = new THREE.Group();
    grp.position.set(side * 2.55, 2.15, z); grp.rotation.y = -side * 0.5;
    const picM = new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pic = plane(PW, PH, picM); pic.userData.i = i; pic.position.z = 0.03;
    loader.load(`img/${p.big}.jpg`, (t) => {
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      picM.map = t; picM.needsUpdate = true;
      loaded++; loadEl.textContent = `Halle wird geladen … ${Math.round(loaded / N * 100)} %`; if (loaded === N) loadEl.hidden = true;
    });
    const bezel = plane(PW + 0.1, PH + 0.1, basic({ color: 0x0c0d10 }));
    const rimM = basic({ color: 0x404348 }); const rim = plane(PW + 0.125, PH + 0.125, rimM); rim.position.z = -0.004;
    const tag = plane(0.55, 0.028, basic({ color: 0x00ba00 })); tag.position.set(-PW / 2 + 0.275, -PH / 2 - 0.2, 0.03);
    const haloM = glow({ map: haloTex, opacity: 0 }); const halo = plane(PW * 2.3, PH * 2, haloM); halo.position.z = -0.25;
    const sw = sweepTex.clone(); sw.needsUpdate = true;
    const sweepM = glow({ map: sw, opacity: 0 }); const sweep = plane(PW, PH, sweepM); sweep.position.z = 0.04;
    grp.add(halo, rim, bezel, pic, sweep, tag);
    world.add(grp);
    const sMat = coneMat(0xffeedd);
    world.add(cone(new THREE.Vector3(side * 0.6, H - 0.05, z + 1.0), new THREE.Vector3(side * 2.45, 2.0, z), 1.9, sMat));
    const lampM = basic({ color: 0xffffff, transparent: true, opacity: 0 });
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), lampM); lamp.rotation.x = Math.PI / 2; lamp.position.set(side * 0.6, H - 0.06, z + 1.0); world.add(lamp);
    const poolM = glow({ map: poolTex, opacity: 0 });
    const pool = plane(4.4, 3.2, poolM); pool.rotation.x = -Math.PI / 2; pool.position.set(side * 2.0, 0.012, z + 0.6); scene.add(pool);
    picks.push(pic);
    return { grp, picM, side, z, sMat, lampM, poolM, haloM, sweepM, sw, rimM, on: -1, hover: 0 };
  });

  /* ---------- end wall: the name in light ---------- */
  const endTex = tex(2048, 1024, (g, w) => {
    g.fillStyle = "#070809"; g.fillRect(0, 0, w, 1024);
    g.textAlign = "center";
    g.fillStyle = "#a3a6ab"; g.font = '500 44px "IBM Plex Mono", monospace'; g.fillText("PHOTOGRAPHES BY", w / 2, 300);
    g.font = '800 420px "Barlow Condensed", sans-serif';
    const kw = g.measureText("KDL").width;
    g.shadowColor = "rgba(255,255,255,.6)"; g.shadowBlur = 40;
    g.fillStyle = "#ffffff"; g.fillText("KDL", w / 2 - 40, 680);
    g.shadowColor = "rgba(0,186,0,.9)"; g.fillStyle = "#1fd41f"; g.fillText(".", w / 2 - 40 + kw / 2 + 50, 680);
    g.shadowBlur = 0; g.fillStyle = "#7d8187"; g.font = '500 36px "IBM Plex Mono", monospace'; g.fillText("SPORTFOTOGRAFIE · JEDE SPORTART", w / 2, 790);
  });
  const endWall = plane(W * 2, W, basic({ map: endTex })); endWall.position.set(0, 3.0, END); world.add(endWall);
  const endBack = plane(W * 2, H, basic({ color: 0x070809 })); endBack.position.set(0, H / 2, END - 0.3); world.add(endBack);

  /* ---------- the same world, mirrored under a polished floor ---------- */
  const mirror = world.clone(); mirror.scale.y = -1;
  mirror.traverse((o) => { o.renderOrder = -10; });
  scene.add(mirror);
  const noise = tex(256, 256, (g, w, h) => { const id = g.createImageData(w, h); for (let i = 0; i < id.data.length; i += 4) { const v = 200 + Math.random() * 55; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); });
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.repeat.set(6, LEN / 1.6);
  const floor = plane(W * 2, LEN, new THREE.MeshBasicMaterial({ color: 0x0a0b0d, alphaMap: noise, transparent: true, opacity: .84, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, MIDZ); floor.renderOrder = -5; scene.add(floor);
  items.forEach((it) => { it.poolM.userData.pool = true; });
  scene.children.forEach((o) => { if (o.material && o.material.userData.pool) o.renderOrder = -4; });
  // inlaid green line that draws itself ahead of you
  const inBase = plane(0.04, LEN, basic({ color: 0x00ba00, transparent: true, opacity: .14 }));
  inBase.rotation.x = -Math.PI / 2; inBase.position.set(0, 0.011, MIDZ); inBase.renderOrder = -4; scene.add(inBase);
  const inG = new THREE.PlaneGeometry(0.045, 1); inG.translate(0, 0.5, 0);
  const inlay = new THREE.Mesh(inG, basic({ color: 0x1fd41f })); inlay.rotation.x = -Math.PI / 2; inlay.position.set(0, 0.013, LZ); scene.add(inlay);

  /* dust in the light */
  const DN = 900, pos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) { pos[i * 3] = (Math.random() - .5) * W * 2; pos[i * 3 + 1] = Math.random() * H; pos[i * 3 + 2] = START - Math.random() * (START - END); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: tex(32, 32, radial([[0, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]])), color: 0xffe2cc, size: 0.035, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(dust);

  /* ---------- post: bloom, anamorphic streak, exposure, grain, vignette ---------- */
  const rtOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false };
  const msaa = renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget;
  const rtS = msaa ? new THREE.WebGLMultisampleRenderTarget(4, 4, { format: THREE.RGBAFormat, stencilBuffer: true }) : new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGBAFormat, stencilBuffer: true });
  // stencil forces a 24-bit depth buffer: with 16 bits the far photos z-fight with their frames
  if (msaa) rtS.samples = 4;
  const rt = () => new THREE.WebGLRenderTarget(4, 4, rtOpt);
  const qA = rt(), qB = rt(), eA = rt(), eB = rt(), sA = rt(), sB = rt();
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; fsScene.add(quad);
  const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const brightM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.8 } }, vertexShader: VS,
    fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv;
      void main(){ vec3 c = (texture2D(t, vUv - px).rgb + texture2D(t, vUv + px * vec2(1.,-1.)).rgb + texture2D(t, vUv + px * vec2(-1.,1.)).rgb + texture2D(t, vUv + px).rgb) * .25;
        float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th + .18, l), 1.0); }` });
  const blurM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS,
    fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb * .2270;
        c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .3162;
        c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703;
        gl_FragColor = vec4(c, 1.0); }` });
  const compM = new THREE.ShaderMaterial({
    uniforms: { tS: { value: null }, tB: { value: null }, tE: { value: null }, tL: { value: null }, exposure: { value: 1 }, flash: { value: 0 }, time: { value: 0 }, ca: { value: 0 }, grain: { value: .04 }, asp: { value: 1 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tS, tB, tE, tL; uniform float exposure, flash, time, ca, grain, asp; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - .5; vec2 o = d * ca;
        vec3 c = vec3(texture2D(tS, vUv + o).r, texture2D(tS, vUv).g, texture2D(tS, vUv - o).b);
        c += texture2D(tB, vUv).rgb * .7 + texture2D(tE, vUv).rgb * 1.1 + texture2D(tL, vUv).rgb * vec3(.55, .7, 1.0) * 1.3;
        c *= exposure;
        c = mix(c, vec3(1.0, .985, .965), flash);
        float v = length(d * vec2(min(asp, 1.8), 1.0));
        c *= mix(1.0, smoothstep(1.0, .3, v), .75);
        c += (h(vUv * 917.0 + time) - .5) * grain;
        gl_FragColor = vec4(c, 1.0); }` });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };
  const blurTo = (src, dst, dx, dy) => { blurM.uniforms.t.value = src.texture; blurM.uniforms.d.value.set(dx, dy); pass(blurM, dst); };
  let S0 = 9.5, usePost = true, qw = 1, qh = 1, ew = 1, eh = 1;

  const resize = () => {
    const w = sticky.clientWidth, h = sticky.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.userData.base = w < 700 ? 74 : 58;
    cam.updateProjectionMatrix();
    S0 = LZ + (w / h < 0.8 ? 9.5 : 6); // step back on portrait screens so the whole lens fits
    const pw = Math.round(w * DPR), ph = Math.round(h * DPR);
    rtS.setSize(pw, ph);
    qw = Math.max(1, pw >> 2); qh = Math.max(1, ph >> 2); ew = Math.max(1, pw >> 3); eh = Math.max(1, ph >> 3);
    [qA, qB, sA, sB].forEach((r) => r.setSize(qw, qh)); [eA, eB].forEach((r) => r.setSize(ew, eh));
    compM.uniforms.asp.value = w / h;
    brightM.uniforms.px.value.set(1 / pw, 1 / ph);
    const nx = w < 700 ? 2.1 : 2.55; // photos come closer to the middle on narrow screens
    items.forEach((it) => { it.grp.position.x = it.side * nx; });
  };
  const ro = new ResizeObserver(resize); ro.observe(sticky); resize();

  /* look around with the pointer, tap a photo to open it */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let lookX = 0, lookY = 0, hoverI = -1;
  const hit = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const h = ray.intersectObjects(picks)[0];
    return h && h.distance < 16 ? h.object.userData.i : -1;
  };
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    if (e.pointerType === "mouse") { lookX = ((e.clientX - r.left) / r.width - .5) * 2; lookY = ((e.clientY - r.top) / r.height - .5) * 2; }
    hoverI = hit(e); canvas.style.cursor = hoverI >= 0 ? "pointer" : "";
  });
  canvas.addEventListener("pointerleave", () => { lookX = lookY = 0; hoverI = -1; });
  let downAt = null;
  canvas.addEventListener("pointerdown", (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    const i = hit(e); if (i >= 0 && window.kdlOpen) window.kdlOpen(photos[i].f);
  });

  /* scroll to camera: wait at the lens while it opens, fly through, then walk */
  const OPEN_A = 0.012, OPEN_B = 0.1, THRU = 0.15;
  const camAt = (p) => {
    if (p < OPEN_B) return lerp(S0, S0 - 2.4, smooth(0, OPEN_B, p));
    if (p < THRU) return lerp(S0 - 2.4, LZ - 3.4, smooth(OPEN_B, THRU, p));
    return lerp(LZ - 3.4, STOP, (p - THRU) / (1 - THRU));
  };
  // hall lights do not just appear: they flicker on
  const FLICK = [[0, 1], [.06, .12], [.12, .9], [.17, .25], [.24, 1]];
  const flick = (t) => { if (t < 0) return 0; if (reduced.matches) return 1; let v = 0; for (const [a, b] of FLICK) if (t >= a) v = b; return v; };

  let running = false, last = 0, camZ = 9.5, vel = 0, yaw = 0, pitch = 0, shownCap = -2, lit = -1, clock = 0;
  const frame = (now) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 0.05); last = now; clock += dt;
    const still = reduced.matches ? 0 : 1;
    const p = progress();
    const open = smooth(OPEN_A, OPEN_B, p);
    drawIris(open);

    const prevZ = camZ, targetZ = camAt(p);
    camZ = still ? camZ + (targetZ - camZ) * (1 - Math.exp(-dt * 5.5)) : targetZ;
    vel = vel * 0.85 + ((prevZ - camZ) / Math.max(dt, 0.001)) * 0.15;

    // the hall lights flicker on, one after another, once the iris is half open
    if (open > 0.45 && lit < 0) lit = clock;
    if (open < 0.02) { lit = -1; items.forEach((it) => { it.on = -1; }); }
    const tl = lit < 0 ? -1 : clock - lit;
    segs.forEach((s) => { s.m.opacity = s.max * flick(tl - s.k * 0.085); });
    burst.material.opacity = open * (0.6 + 0.4 * smooth(LZ + 4, LZ + 0.2, camZ)) * smooth(LZ - 2.5, LZ + 0.5, camZ);
    beamMat.uniforms.uS.value = open * 0.5 * smooth(LZ - 0.5, LZ + 1.5, camZ);
    wash.material.opacity = 1 - open * 0.6;

    // exposure: the light hits you as you pass the lens, then the eye adapts
    const dl = camZ - LZ;
    let exposure = 1, flash = 0;
    if (still) {
      flash = Math.exp(-(((dl + 0.2) / 0.55) ** 2)) * 0.8;
      exposure = dl > 0 ? 1 + Math.exp(-dl / 0.9) * 0.7 * open : 1 + Math.exp(dl / 2.6) * 0.75;
    }
    compM.uniforms.exposure.value = exposure; compM.uniforms.flash.value = flash;

    // photos: spotlight flickers on as you come near, the picture develops, a sheen passes
    let want = 0, best = -1, bd = 1e9;
    items.forEach((it, i) => {
      const d = camZ - it.z;
      if (it.on < 0 && tl >= 0 && d < 30) it.on = clock + (camZ > LZ ? 0.45 + i * 0.12 : 0);
      const L = it.on < 0 ? 0 : flick(clock - it.on);
      const dev = smooth(26, 8, d) * L;
      it.hover += ((i === hoverI ? 1 : 0) - it.hover) * 0.12;
      const e = 0.05 + 0.85 * dev + 0.07 * it.hover;
      it.picM.color.setRGB(e, e, e);
      it.sMat.uniforms.uS.value = L * (0.36 + 0.14 * it.hover);
      it.lampM.opacity = L; it.poolM.opacity = L * 0.7; it.haloM.opacity = L * (0.2 + 0.38 * dev);
      it.rimM.color.setScalar(0.15 + 0.4 * L);
      const sw = clamp((d - 3) / 9, -0.2, 1.2);
      it.sw.offset.x = 0.5 - sw; it.sweepM.opacity = L * smooth(-0.2, 0.15, sw) * smooth(1.2, 0.85, sw) * 0.75;
      const s = 1 + 0.04 * it.hover; it.grp.scale.set(s, s, 1);
      const near = Math.exp(-(((d - 3.4) / 3.6) ** 2));
      want += it.side * -0.4 * near;
      if (Math.abs(d - 3.4) < bd) { bd = Math.abs(d - 3.4); best = i; }
    });
    if (!still) want *= 0.4;
    yaw += (want - lookX * 0.22 - yaw) * (1 - Math.exp(-dt * 3.5));
    const lift = smooth(LZ - 1, LZ + 4, camZ) * 0.1; // look up at the lens while outside
    pitch += (-lookY * 0.1 + 0.02 + lift - pitch) * (1 - Math.exp(-dt * 3.5));
    cam.position.set(Math.sin(camZ * 0.31) * 0.08 * still, EY + Math.sin(camZ * 1.05) * 0.02 * still, camZ);
    cam.rotation.set(pitch, yaw, Math.sin(camZ * 0.23) * 0.008 * still, "YXZ");
    const fov = cam.userData.base + Math.min(Math.abs(vel) * 0.7, 14) * still;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * 0.2; cam.updateProjectionMatrix(); }
    inlay.scale.y = Math.max(0.001, LZ - clamp(camZ - 10, END + 0.5, LZ));
    inlay.visible = camZ < LZ + 0.5;
    if (still) { dust.rotation.y = Math.sin(now / 9000) * 0.02; dust.position.y = Math.sin(now / 3000) * 0.06; }

    if (usePost) {
      try {
        renderer.setRenderTarget(rtS); renderer.render(scene, cam);
        brightM.uniforms.t.value = rtS.texture; pass(brightM, qA);
        blurTo(qA, qB, 1 / qw, 0); blurTo(qB, qA, 0, 1 / qh);                       // tight glow
        blurTo(qA, eA, 0, 0);
        blurTo(eA, eB, 1.4 / ew, 0); blurTo(eB, eA, 0, 1.4 / eh);
        blurTo(eA, eB, 2.8 / ew, 0); blurTo(eB, eA, 0, 2.8 / eh);                    // wide glow
        blurTo(qA, sA, 3 / qw, 0); blurTo(sA, sB, 9 / qw, 0); blurTo(sB, sA, 24 / qw, 0); // anamorphic streak
        const u = compM.uniforms;
        u.tS.value = rtS.texture; u.tB.value = qA.texture; u.tE.value = eA.texture; u.tL.value = sA.texture;
        u.time.value = still ? (now % 10000) / 1000 : 0;
        u.ca.value = 0.0015 + still * Math.min(Math.abs(vel) * 0.0009, 0.012);
        pass(compM, null);
      } catch (e) { usePost = false; console.error(e); }
    } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }

    // overlays
    intro.style.opacity = String(1 - smooth(0.003, 0.03, p));
    endEl.classList.toggle("on", p > 0.97);
    bar.style.setProperty("--p", p.toFixed(4));
    const showI = bd < 3.6 && p > THRU && p < 0.97 ? best : -1;
    if (showI !== shownCap) {
      shownCap = showI;
      cap.classList.toggle("on", showI >= 0);
      if (showI >= 0) { capNum.textContent = `${pad(showI + 1)} / ${pad(N)} · ${photos[showI].c}`; capTitle.textContent = photos[showI].a; }
    }
  };
  const io = new IntersectionObserver((en) => {
    const vis = en[0].isIntersecting;
    if (vis && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    else if (!vis) running = false;
  });
  io.observe(sec);
}

// load three.js only when the hall comes near
const nearIO = new IntersectionObserver((en) => {
  if (!en[0].isIntersecting) return;
  nearIO.disconnect();
  const fonts = document.fonts ? Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('500 30px "IBM Plex Mono"')]).catch(() => {}) : Promise.resolve();
  loadThree().then(() => fonts).then(build).catch((e) => { console.error(e); fail("Die 3D-Halle konnte nicht geladen werden."); });
}, { rootMargin: "120% 0px" });
nearIO.observe(sec);
}
