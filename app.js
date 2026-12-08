/* photographes by KDL: viewfinder hero; match-day walk after Altura (HorizonX),
   highlight ring with camera push-in after Meridian Runway (HorizonX). */
{
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pad = (n) => String(n).padStart(2, "0");
const H = "Handball", F = "Fussball";

/* ---------------- hero: viewfinder. AF hunts, locks on the player, shutter fires ---------------- */
const hero = document.getElementById("top");
const vf = document.getElementById("vf"), vfImg = document.getElementById("vf-img"), af = document.getElementById("af");
const amb = document.getElementById("amb"), strip = document.getElementById("strip");
const vfCap = document.getElementById("vf-cap"), vfCount = document.getElementById("vf-count");
// x, y: centre of the player's head in %; s: AF box width in %
const shots = [
  { src: "img/h04-l.jpg", th: "h04", t: "Sprungwurf", x: 51, y: 31, s: 11 },
  { src: "img/f07-l.jpg", th: "f07", t: "Fallrückzieher", x: 67, y: 27, s: 12 },
  { src: "img/h01-l.jpg", th: "h01", t: "Ein Lächeln", x: 56, y: 22, s: 12 },
  { src: "img/n06-l.jpg", th: "n06", t: "Unter Flutlicht", x: 62, y: 37, s: 10 },
  { src: "img/h03-l.jpg", th: "h03", t: "Im Clinch", x: 60, y: 27, s: 12 },
  { src: "img/f02-l.jpg", th: "f02", t: "Volley im Nebel", x: 56, y: 27, s: 11 }
];
vfImg.innerHTML = shots.map((s, i) => `<img src="${s.src}" alt="${s.t}" ${i ? 'hidden loading="lazy"' : ""} decoding="async">`).join("");
amb.innerHTML = shots.map((s) => `<img src="img/${s.th}.jpg" alt="" loading="lazy">`).join("");
strip.innerHTML = shots.map((s, i) => `<button type="button" data-i="${i}" aria-label="Bild ${i + 1}: ${s.t}"><img src="img/${s.th}.jpg" alt=""></button>`).join("");
const vImgs = [...vfImg.children], aImgs = [...amb.children], sBtns = [...strip.children];
let shot = -1, vfTimers = [], vfVisible = true;
const later = (fn, ms) => vfTimers.push(setTimeout(fn, ms));
const clearVf = () => { vfTimers.forEach(clearTimeout); vfTimers = []; };

function show(i) {
  shot = mod6(i);
  const s = shots[shot];
  vImgs.forEach((im, j) => { im.hidden = j !== shot; if (j === shot) im.loading = "eager"; });
  aImgs.forEach((im, j) => im.classList.toggle("on", j === shot));
  sBtns.forEach((b, j) => b.classList.toggle("on", j === shot));
  vfCap.textContent = s.t.toUpperCase();
  vfCount.textContent = `${pad(shot + 1)} / ${pad(shots.length)}`;
  // load the next frame early so the shutter never waits
  vImgs[mod6(shot + 1)].loading = "eager";
}
const mod6 = (i) => ((i % shots.length) + shots.length) % shots.length;

// the frame is wider than the 2:3 photos: crop so the subject sits in the upper third,
// then map the AF point from photo coordinates into frame coordinates
function frame(s, im) {
  const W = vf.clientWidth, H = vf.clientHeight, ar = (im.naturalWidth / im.naturalHeight) || 2 / 3;
  let x = s.x, y = s.y, sz = s.s;
  if (W && H && W / H > ar) {
    const ih = W / ar, o = ih - H, p = Math.min(1, Math.max(0, (s.y / 100 * ih - .38 * H) / o));
    im.style.objectPosition = `50% ${(p * 100).toFixed(1)}%`;
    y = (s.y / 100 * ih - o * p) / H * 100;
  } else if (W && H) {
    const iw = H * ar, o = iw - W, p = Math.min(1, Math.max(0, (s.x / 100 * iw - .5 * W) / o));
    im.style.objectPosition = `${(p * 100).toFixed(1)}% 50%`;
    x = (s.x / 100 * iw - o * p) / W * 100; sz = s.s * iw / W;
  }
  return { x, y, s: sz };
}
const setAf = (x, y, sz) => { af.style.setProperty("--x", x + "%"); af.style.setProperty("--y", y + "%"); af.style.setProperty("--s", sz + "%"); };

// one cycle: AF hunts from a nearby point, locks on the face, the frame settles (no blur)
function focus(auto) {
  const im = vImgs[shot], f = frame(shots[shot], im);
  clearVf();
  if (reduced.matches) { setAf(f.x, f.y, f.s); vf.className = "vf locked"; im.style.setProperty("--fe", "1"); im.style.setProperty("--fs", "1"); return; }
  vf.className = "vf search";
  im.style.setProperty("--fe", ".86"); im.style.setProperty("--fs", "1.03");
  setAf(clamp(f.x + (Math.random() * 40 - 20), 22, 78), clamp(f.y + 18 + Math.random() * 20, 20, 75), f.s * 1.6);
  later(() => setAf(f.x, f.y, f.s), 380);
  later(() => { vf.className = "vf locked"; im.style.setProperty("--fe", "1"); im.style.setProperty("--fs", "1"); }, 1150);
  if (auto) later(() => fire(true), 3900);
}
// focal-plane shutter: curtains close, the frame changes, curtains open, a short flash
function fire(auto) {
  clearVf();
  if (reduced.matches) { show(shot + 1); focus(false); return; }
  vf.classList.add("shut");
  later(() => {
    show(shot + 1);
    vImgs[shot].style.setProperty("--fe", ".86"); vImgs[shot].style.setProperty("--fs", "1.03");
    vf.classList.remove("shut"); vf.classList.add("fired");
    later(() => focus(auto && vfVisible), 160);
  }, 120);
}
addEventListener("resize", () => { if (shot >= 0) { const f = frame(shots[shot], vImgs[shot]); setAf(f.x, f.y, f.s); } });
const vfPlaying = () => vfVisible && !document.hidden && !reduced.matches;
strip.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; show(+b.dataset.i); focus(vfPlaying()); });
document.getElementById("shoot").addEventListener("click", () => fire(vfPlaying()));
const vfIO = new IntersectionObserver((en) => {
  const was = vfVisible; vfVisible = en[0].isIntersecting;
  if (vfVisible && !was && shot >= 0) focus(vfPlaying()); else if (!vfVisible) clearVf();
}, { threshold: 0.3 });
vfIO.observe(vf);
document.addEventListener("visibilitychange", () => { if (document.hidden) clearVf(); else if (vfVisible) focus(vfPlaying()); });
show(0);
const fontsReady = document.fonts ? document.fonts.load('800 100px "Barlow Condensed"').catch(() => {}) : Promise.resolve();
const firstImg = vImgs[0];
Promise.race([Promise.all([fontsReady, firstImg.decode().catch(() => {})]), new Promise((r) => setTimeout(r, 1800))])
  .then(() => requestAnimationFrame(() => { root.classList.add("ready"); later(() => focus(vfPlaying()), 500); }));

/* ---------------- match-day walk: scroll drives the camera ---------------- */
const stops = [
  { f: "h07", e: "Ein Spieltag", t: "In der Halle", s: "Ein Abend beim STV Willisau, Bild für Bild. Scrollen und mitgehen.", intro: true },
  { f: "h06", e: "01 / Anwurf", t: "Bereit", s: "Ball in beiden Händen, der Blick sucht die Lücke." },
  { f: "h03", e: "02 / Angriff", t: "Im Clinch", s: "Zwei Verteidiger, ein Weg nach vorn." },
  { f: "h04", e: "03 / Abschluss", t: "Der Sprungwurf", s: "Hoch über allen, der Ball schon in der Wurfhand." },
  { f: "hb8", e: "04 / Treffer", t: "Abklatschen", s: "Nach dem Tor zählt jede Hand." },
  { f: "h08", e: "05 / Die Bank", t: "Alle stehen", s: "Wenn es zählt, hält es niemanden mehr auf der Bank." },
  { f: "h01", e: "06 / Durchatmen", t: "Ein Lächeln", s: "Kurz Luft holen, dann wieder rein." },
  { f: "h02", e: "07 / Schluss", t: "Bis zum letzten Pfiff", s: "Handball, Fussball und jede andere Sportart: mehr Bilder in der Galerie.", end: true }
];
const ROOMS = stops.length - 1;
const tour = document.getElementById("spieltag");
const sticky = tour.querySelector(".t-sticky");
const tBack = document.getElementById("tback"), tFrame = document.getElementById("tframe");
const tBeats = document.getElementById("tbeats"), tBar = document.getElementById("tbar"), tCount = document.getElementById("tcount");
tBack.innerHTML = stops.map((s) => `<img src="img/${s.f}.jpg" alt="" loading="lazy" decoding="async">`).join("");
tFrame.innerHTML = stops.map((s) => `<img src="img/${s.f}-l.jpg" alt="" loading="lazy" decoding="async">`).join("");
tBeats.innerHTML = stops.map((s, i) => `<li class="beat" data-at="${i}">
  <p class="mono">${s.e}</p><h2>${s.t}</h2><p>${s.s}</p>
  ${s.intro ? '<span class="cue"><i></i>Scrollen</span>' : ""}
  ${s.end ? '<a class="btn acc" href="#galerie">Zur Galerie</a>' : ""}</li>`).join("");
const backs = [...tBack.children], frames = [...tFrame.children], beats = [...tBeats.children];

const roomFromScroll = () => {
  const r = tour.getBoundingClientRect();
  const run = r.height - sticky.clientHeight;
  return clamp(-r.top / run, 0, 1) * ROOMS;
};
// linger on each photo so the caption has time to read (from Altura's tour.js)
const ease = (t) => { const k = Math.floor(clamp(t, 0, ROOMS - 1e-6)); const u = t - k; return k + u - (Math.sin(2 * Math.PI * u) / (2 * Math.PI)) * 0.85; };

let target = roomFromScroll(), current = target, raf = 0, last = 0, shown = -1;
const drawTour = () => {
  const t = reduced.matches ? Math.round(current) : ease(current);
  frames.forEach((img, i) => {
    const d = t - i, ad = Math.abs(d);
    const o = reduced.matches ? (ad < 0.5 ? 1 : 0) : 1 - smooth(0.12, 0.88, ad);
    const st = img.style, bs = backs[i].style;
    if (o <= 0.001) { st.setProperty("--v", "hidden"); bs.setProperty("--v", "hidden"); return; }
    st.setProperty("--v", "visible"); bs.setProperty("--v", "visible");
    st.setProperty("--o", o.toFixed(3)); bs.setProperty("--o", o.toFixed(3));
    if (reduced.matches) return;
    const s = d < 0 ? 1 - 0.14 * Math.min(ad, 1) : 1 + 0.28 * Math.min(d, 1);
    st.setProperty("--s", s.toFixed(4));
    st.setProperty("--y", d < 0 ? (6 * Math.min(ad, 1)).toFixed(2) + "%" : "0%");
    st.setProperty("--b", d > 0 ? (10 * Math.min(d, 1)).toFixed(1) + "px" : "0px");
    st.zIndex = d > 0 ? 3 : 2;
  });
  beats.forEach((b) => {
    const at = +b.dataset.at, d = Math.abs(current - at);
    const o = reduced.matches ? (d < 0.5 ? 1 : 0) : 1 - smooth(0.16, 0.42, d);
    const dir = current < at ? 1 : -1;
    b.style.setProperty("--o", o.toFixed(3));
    b.style.setProperty("--b", reduced.matches ? "0px" : ((1 - o) * 12).toFixed(1) + "px");
    b.style.setProperty("--y", reduced.matches ? "0px" : (dir * (1 - o) * 18).toFixed(1) + "px");
    b.classList.toggle("is-on", o > 0.6);
  });
  tBar.style.setProperty("--p", (current / ROOMS).toFixed(4));
  const n = Math.round(current);
  if (n !== shown) { shown = n; tCount.textContent = `${pad(n + 1)} / ${pad(stops.length)}`; }
};
const tick = (now) => {
  raf = 0;
  const dt = Math.min(now - (last || now - 16), 64); last = now;
  const diff = target - current;
  current = reduced.matches || Math.abs(diff) < 0.0008 ? target : current + diff * (1 - Math.exp(-dt / 70));
  drawTour();
  if (current !== target) schedule(); else last = 0;
};
const schedule = () => { if (!raf) raf = requestAnimationFrame(tick); };

addEventListener("scroll", () => { target = roomFromScroll(); schedule(); }, { passive: true });
addEventListener("resize", () => { target = roomFromScroll(); schedule(); });
drawTour();

/* ---------------- highlight ring with camera push-in ---------------- */
const ring = [
  { f: "f02", t: "Volley im Nebel", s: "Training auf dem Kunstrasen, der Ball kommt von oben.", p: [[56, 27, "Der Blick", "Die Augen bleiben am Ball, bis zum Kontakt."], [68, 38, "Der Ball", "Getroffen mitten in der Luft."], [66, 43, "Der Schuh", "Volle Streckung, beide Füsse über dem Rasen."]] },
  { f: "f04", t: "Balance", s: "Der Ball liegt still, der Spieler auch.", p: [[44, 38, "Der Ball", "Auf dem Kopf balanciert, kein Wackeln."], [41, 51, "Die Ruhe", "Nackenwärmer hoch, Kinn runter."], [14, 87, "Der Handschuh", "Kalte Finger, ruhige Hände."]] },
  { f: "f09", t: "Schuss im Fallen", s: "Nebel, Kälte und trotzdem voller Einsatz.", p: [[67, 51, "Der Ball", "Kurz vor dem Abflug."], [57, 33, "Die Mütze", "Training bei Nebel und Minusgraden."], [74, 42, "Die Hand", "Balance in der Streckung."]] },
  { f: "n03", t: "Unter Flutlicht", s: "Ganz nah dran: Schuhe, Ball und Rasen.", p: [[80, 58, "Der Schuh", "Neon unter dem Flutlicht."], [75, 68, "Der Ball", "Fest unter der Sohle."], [27, 70, "Der Stand", "Das Standbein, voll im Licht."]] },
  { f: "n05", t: "Die Annahme", s: "Abends auf dem Platz, der Ball springt hoch.", p: [[42, 46, "Der Ball", "Mit dem Körper abgedeckt."], [22, 41, "Der Fuss", "Hoch gezogen, bereit zur Annahme."], [80, 29, "Der Arm", "Ausgestreckt für die Balance."]] },
  { f: "f06", t: "Das Porträt", s: "Kein Spielzug, nur der Spieler selbst.", p: [[49, 41, "Der Blick", "Direkt in die Kamera."], [53, 57, "Das Trikot", "Ein Lieblingstrikot fürs Training."], [35, 86, "Die Handschuhe", "Bereit für die Kälte."]] }
];
const N = ring.length, SPEED = 5200;
const rw = document.getElementById("rw"), stage = document.getElementById("rw-stage");
const rwData = document.getElementById("rw-data"), ticksEl = document.getElementById("rw-ticks");
const playBtn = document.getElementById("rw-play");
rw.style.setProperty("--speed", SPEED + "ms");
ticksEl.style.setProperty("--n", N);
stage.insertAdjacentHTML("beforeend", ring.map((r, i) => `<button class="rw-card" type="button" data-i="${i}" aria-label="${r.t}"><img src="img/${r.f}.jpg" alt="${r.t}" draggable="false"><span class="open"><span>${r.t}</span><b>Ansehen +</b></span></button>`).join(""));
const cards = [...stage.querySelectorAll(".rw-card")];
const mod = (i) => ((i % N) + N) % N;

let cur = 0, goal = 0, rraf = 0, rlast = 0, front = -1;
let userPaused = reduced.matches, hover = false, visible = false, dragging = false, timer = 0;
const place = () => {
  const W = stage.clientWidth, R = Math.min(W * (W < 600 ? 0.42 : 0.34), 470);
  cards.forEach((el, i) => {
    let a = mod(i - cur); if (a > N / 2) a -= N;
    const ang = (a * 2 * Math.PI) / N, c = Math.cos(ang), k = (c + 1) / 2, aa = Math.abs(a);
    const sc = 0.46 + 0.54 * Math.pow(k, 1.3);
    const blur = aa <= 1 ? 1.8 * aa : Math.min(1.8 + (aa - 1) * 2, 6.5);  // soft beside the front, stronger behind
    el.style.transform = `translate3d(calc(-50% + ${(Math.sin(ang) * R).toFixed(1)}px),0,0) scale(${sc.toFixed(4)})`;
    el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(1)}px) brightness(${(0.55 + 0.45 * k).toFixed(2)})` : "";
    el.style.opacity = (0.3 + 0.7 * k).toFixed(3);
    el.style.zIndex = String(Math.round(k * 100));
  });
  const f = mod(Math.round(cur));
  if (f !== front) {
    front = f;
    cards.forEach((el, i) => { el.classList.toggle("front", i === f); el.tabIndex = i === f ? 0 : -1; });
    rwData.innerHTML = `BILD <b>${pad(f + 1)}</b> / ${pad(N)}<br>${ring[f].t.toUpperCase()}`;
    ticksEl.innerHTML = ring.map((r, i) => `<li><button type="button" data-i="${i}" class="${i === f ? "on" : ""}" aria-label="Bild ${i + 1}: ${r.t}">${pad(i + 1)}</button></li>`).join("");
  }
};
const rtick = (now) => {
  rraf = 0;
  const dt = Math.min(now - (rlast || now - 16), 64); rlast = now;
  const diff = goal - cur;
  cur = reduced.matches || Math.abs(diff) < 0.001 ? goal : cur + diff * (1 - Math.exp(-dt / 190));
  place();
  if (cur !== goal || dragging) rsched(); else rlast = 0;
};
const rsched = () => { if (!rraf) rraf = requestAnimationFrame(rtick); };
const go = (n) => { goal = Math.round(n); rsched(); restart(); };
const toIndex = (i) => { let d = mod(i - Math.round(goal)); if (d > N / 2) d -= N; go(Math.round(goal) + d); };
const playing = () => !userPaused && !hover && visible && !dragging && !document.hidden && !look.open;
function restart() {
  clearTimeout(timer);
  rw.classList.toggle("playing", playing());
  if (playing()) timer = setTimeout(() => go(goal + 1), SPEED);
  // restart the tick fill animation
  const on = ticksEl.querySelector(".on"); if (on) { on.classList.remove("on"); void on.offsetWidth; on.classList.add("on"); }
}
const setPlayBtn = () => { playBtn.textContent = userPaused ? "▶" : "❚❚"; playBtn.setAttribute("aria-label", userPaused ? "Automatik starten" : "Automatik pausieren"); };
playBtn.addEventListener("click", () => { userPaused = !userPaused; setPlayBtn(); restart(); });
document.getElementById("rw-prev").addEventListener("click", () => go(goal - 1));
document.getElementById("rw-next").addEventListener("click", () => go(goal + 1));
ticksEl.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) toIndex(+b.dataset.i); });
stage.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { go(goal - 1); e.preventDefault(); } if (e.key === "ArrowRight") { go(goal + 1); e.preventDefault(); } });
stage.addEventListener("mouseenter", () => { hover = true; restart(); });
stage.addEventListener("mouseleave", () => { hover = false; restart(); });
document.addEventListener("visibilitychange", restart);
const rwIO = new IntersectionObserver((en) => { visible = en[0].isIntersecting; restart(); }, { threshold: 0.35 });
rwIO.observe(stage);

let sx = 0, sGoal = 0, moved = 0;
stage.addEventListener("pointerdown", (e) => { if (e.button) return; dragging = true; moved = 0; sx = e.clientX; sGoal = cur; stage.classList.add("drag"); restart(); });
addEventListener("pointermove", (e) => {
  if (!dragging) return;
  moved = Math.max(moved, Math.abs(e.clientX - sx));
  if (moved > 6) { goal = cur = sGoal - (e.clientX - sx) / (stage.clientWidth * 0.3); place(); }
});
addEventListener("pointerup", () => { if (!dragging) return; dragging = false; stage.classList.remove("drag"); go(Math.round(cur)); });
stage.addEventListener("click", (e) => {
  const c = e.target.closest(".rw-card"); if (!c || moved > 6) return;
  const i = +c.dataset.i;
  if (i === front) openLook(i); else toIndex(i);
});
setPlayBtn(); place();

/* look view: the tapped pin pulls the camera in (after Meridian's camera add-on) */
const look = document.getElementById("look"), pic = document.getElementById("lv-pic"), cam = document.getElementById("cam");
const lvImg = document.getElementById("lv-img"), lvList = document.getElementById("lv-list");
let li = 0, zoomed = -1;
function openLook(i) {
  li = mod(i); zoomed = -1;
  const r = ring[li];
  cam.style.transform = ""; cam.style.setProperty("--pz", 1);
  lvImg.src = `img/${r.f}-l.jpg`; lvImg.alt = r.t;
  document.getElementById("lv-num").textContent = `BILD ${pad(li + 1)} / ${pad(N)}`;
  document.getElementById("lv-title").textContent = r.t;
  cam.querySelectorAll(".pin").forEach((p) => p.remove());
  cam.insertAdjacentHTML("beforeend", r.p.map((p, j) => `<button class="pin" type="button" data-j="${j}" style="left:${p[0]}%;top:${p[1]}%;--pi:${j}" aria-label="${p[2]} heranzoomen">${j + 1}</button>`).join(""));
  lvList.innerHTML = r.p.map((p, j) => `<li><button type="button" data-j="${j}"><i>${j + 1}</i><span><b>${p[2]}</b><span>${p[3]}</span></span></button></li>`).join("");
  pic.classList.remove("lv-open"); void pic.offsetWidth; pic.classList.add("lv-open");
  if (!look.open) { if (look.showModal) look.showModal(); else look.setAttribute("open", ""); }
  restart();
}
function zoomTo(j) {
  if (j === zoomed || j < 0) { zoomed = -1; cam.style.transform = ""; cam.style.setProperty("--pz", 1); mark(); return; }
  zoomed = j;
  const p = ring[li].p[j], W = pic.clientWidth, Hh = pic.clientHeight, z = innerWidth < 750 ? 2 : 2.3;
  const tx = clamp(W / 2 - z * (p[0] / 100) * W, W - z * W, 0);
  const ty = clamp(Hh / 2 - z * (p[1] / 100) * Hh, Hh - z * Hh, 0);
  cam.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${z})`;
  cam.style.setProperty("--pz", (1 / z).toFixed(3));
  mark();
}
function mark() {
  cam.querySelectorAll(".pin").forEach((p) => p.classList.toggle("on", +p.dataset.j === zoomed));
  lvList.querySelectorAll("button").forEach((b) => b.classList.toggle("on", +b.dataset.j === zoomed));
}
pic.addEventListener("click", (e) => { const p = e.target.closest(".pin"); zoomTo(p ? +p.dataset.j : -1); });
lvList.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) zoomTo(+b.dataset.j); });
document.getElementById("lv-close").addEventListener("click", () => look.close());
document.getElementById("lv-prev").addEventListener("click", () => { toIndex(li - 1); openLook(li - 1); });
document.getElementById("lv-next").addEventListener("click", () => { toIndex(li + 1); openLook(li + 1); });
look.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { toIndex(li - 1); openLook(li - 1); } if (e.key === "ArrowRight") { toIndex(li + 1); openLook(li + 1); } });
look.addEventListener("close", restart);

/* ---------------- gallery ---------------- */
// a: grid-area on the six-column bento (row/col/row/col); p: where the player is, for the crop
const photos = [
  { f: "h04", c: H, a: "Sprungwurf über allen", g: "1/1/5/4", p: "40% 35%", m: "m2" },
  { f: "f01", c: F, a: "Zwei im Nebel", g: "1/4/3/7", p: "50% 45%", m: "mw" },
  { f: "h01", c: H, a: "Ein Lächeln nach dem Treffer", g: "3/4/5/5", p: "56% 30%" },
  { f: "f07", c: F, a: "Fallrückzieher im Training", g: "3/5/5/7", p: "55% 30%" },
  { f: "h03", c: H, a: "Im Clinch mit der Abwehr", g: "5/1/7/3", p: "55% 32%" },
  { f: "n03", c: F, a: "Ball unter der Sohle", g: "5/3/9/5", p: "55% 62%" },
  { f: "f02", c: F, a: "Volley im Nebel", g: "5/5/7/7", p: "58% 34%" },
  { f: "hb8", c: H, a: "Abklatschen nach dem Treffer", g: "7/1/9/3", p: "52% 28%" },
  { f: "n01", c: F, a: "Atemwolke unter Flutlicht", g: "7/5/9/7", p: "45% 56%" },
  { f: "f06", c: F, a: "Porträt im Nebel", g: "9/1/13/3", p: "50% 45%", m: "m2" },
  { f: "h06", c: H, a: "Bereit zum Wurf", g: "9/3/11/5", p: "47% 35%" },
  { f: "n06", c: F, a: "Sprung zum Ball", g: "9/5/11/7", p: "58% 50%" },
  { f: "f04", c: F, a: "Ball auf dem Kopf", g: "11/3/13/4", p: "42% 45%" },
  { f: "h02", c: H, a: "Die Nummer 13 in Schwarzweiss", g: "11/4/13/5", p: "50% 40%" },
  { f: "hb6", c: H, a: "Sprungwurf über die Abwehr", g: "11/5/13/7", p: "45% 22%" },
  { f: "n04", c: F, a: "Der Ball über dem Kopf", g: "13/1/15/3", p: "50% 30%" },
  { f: "h08", c: H, a: "Die Bank jubelt", g: "13/3/17/7", p: "50% 45%", m: "mw" },
  { f: "f09", c: F, a: "Schuss im Fallen", g: "15/1/17/3", p: "60% 45%" },
  { f: "n05", c: F, a: "Annahme am Abend", g: "17/1/21/3", p: "45% 42%", m: "m2" },
  { f: "h05", c: H, a: "Hinter dem Netz", g: "17/3/19/5", p: "58% 42%" },
  { f: "f03", c: F, a: "Fuss auf dem Ball", g: "17/5/19/7", p: "45% 55%" },
  { f: "hb2", c: H, a: "Durchbruch gegen die Nummer 46", g: "19/3/21/5", p: "55% 32%" },
  { f: "f08", c: F, a: "Der Schuss", g: "19/5/21/7", p: "50% 45%" },
  { f: "h07", c: H, a: "Stirnband und Konzentration", g: "21/1/23/3", p: "45% 40%" },
  { f: "n02", c: F, a: "Flutlicht und Kunstrasen", g: "21/3/23/5", p: "40% 55%" },
  { f: "f05", c: F, a: "Sprung in den Schuss", g: "21/5/23/7", p: "50% 45%" },
  { f: "hb5", c: H, a: "Kurze Pause am Spielfeldrand", g: "23/1/25/4", p: "55% 45%", m: "mw" },
  { f: "fb1", c: F, a: "Platzwahl mit dem Schiedsrichter", g: "23/4/25/7", p: "55% 25%", m: "mw" }
];
const cats = ["Alle", H, F];
let active = "Alle", list = photos, gi = 0;
const fEl = document.getElementById("filters"), gEl = document.getElementById("grid");
// tiles open like a shutter as they enter the screen, a few at a time
const tileIO = new IntersectionObserver((en) => {
  en.filter((e) => e.isIntersecting).forEach((e, k) => {
    const el = e.target, d = Math.min(k, 6) * 80;
    el.style.setProperty("--d", d + "ms"); el.classList.add("in"); tileIO.unobserve(el);
    setTimeout(() => el.style.setProperty("--d", "0ms"), 1500 + d);
  });
}, { rootMargin: "0px 0px -8% 0px" });
const render = () => {
  fEl.innerHTML = cats.map((c) => `<button class="chip" type="button" aria-pressed="${c === active}" data-c="${c}">${c}<small>${c === "Alle" ? photos.length : photos.filter((p) => p.c === c).length}</small></button>`).join("");
  list = photos.filter((p) => active === "Alle" || p.c === active);
  gEl.className = "grid " + (active === "Alle" ? "bento" : "plain");
  gEl.innerHTML = list.map((p, i) => `<button class="shot ${p.m || ""}" type="button" data-i="${i}" style="--a:${p.g};--p:${p.p}" aria-label="${p.a} vergrössern"><img src="img/${p.f}.jpg" alt="${p.a}" loading="lazy"><span class="cap"><b>${p.a}</b><small>${p.c}</small></span></button>`).join("");
  gEl.querySelectorAll(".shot").forEach((el) => tileIO.observe(el));
};
fEl.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || b.dataset.c === active) return;
  active = b.dataset.c;
  if (reduced.matches) { render(); return; }
  gEl.classList.add("out");
  setTimeout(render, 230);
});
render();

/* reveal for the sections below the gallery */
const rvIO = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rvIO.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll(".rv").forEach((el) => rvIO.observe(el));

/* the quote lights up word by word as it scrolls through the screen */
const quote = document.getElementById("quote"), qp = quote && quote.querySelector("blockquote p");
if (qp) {
qp.innerHTML = qp.textContent.split(" ").map((w) => `<span class="w${/Kopf|Auge|Herz/.test(w) ? " acc" : ""}">${w}</span>`).join(" ");
const words = [...qp.querySelectorAll(".w")];
let qRaf = 0;
const lightQuote = () => {
  qRaf = 0;
  if (reduced.matches) { words.forEach((w) => w.classList.add("lit")); return; }
  const r = qp.getBoundingClientRect(), vh = innerHeight;
  const t = clamp((vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.35 + r.height * 0.4), 0, 1);
  const n = Math.round(t * words.length);
  words.forEach((w, i) => w.classList.toggle("lit", i < n));
};
addEventListener("scroll", () => { if (!qRaf) qRaf = requestAnimationFrame(lightQuote); }, { passive: true });
lightQuote();
}

const lb = document.getElementById("lb"), lbImg = document.getElementById("lbimg");
const showLb = (i) => { gi = mod2(i); const p = list[gi]; lbImg.src = `img/${p.f}.jpg`; lbImg.alt = p.a; document.getElementById("cap").textContent = `${p.c} · ${p.a}`; document.getElementById("pos").textContent = `${gi + 1} / ${list.length}`; };
const mod2 = (i) => ((i % list.length) + list.length) % list.length;
gEl.addEventListener("click", (e) => { const b = e.target.closest(".shot"); if (!b) return; showLb(+b.dataset.i); if (lb.showModal) lb.showModal(); else lb.setAttribute("open", ""); });
window.kdlPhotos = photos;
window.kdlOpen = (f) => {
  if (active !== "Alle") { active = "Alle"; render(); }
  list = photos; showLb(photos.findIndex((p) => p.f === f));
  if (lb.showModal) lb.showModal(); else lb.setAttribute("open", "");
};
document.getElementById("prev").addEventListener("click", () => showLb(gi - 1));
document.getElementById("next").addEventListener("click", () => showLb(gi + 1));
document.getElementById("close").addEventListener("click", () => lb.close());
lb.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") showLb(gi - 1); if (e.key === "ArrowRight") showLb(gi + 1); });
let tx0 = null;
lb.addEventListener("touchstart", (e) => { tx0 = e.touches[0].clientX; }, { passive: true });
lb.addEventListener("touchend", (e) => { if (tx0 === null) return; const d = e.changedTouches[0].clientX - tx0; if (Math.abs(d) > 50) showLb(gi + (d < 0 ? 1 : -1)); tx0 = null; });

/* ---------------- contact ---------------- */
const form = document.getElementById("form"), note = document.getElementById("note");
// Web3Forms access key (sent to kaspar.lutz@bluewin.ch by web3forms.com). Empty: open the mail app instead.
const W3F_KEY = "";
const MAIL_TO = "kaspar.lutz@bluewin.ch";
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (id) => document.getElementById(id).value.trim();
  const btn = form.querySelector("button[type=submit]");
  const bad = (t) => { note.className = "note err"; note.textContent = t; };
  if (!v("f-name") || !v("f-msg")) return bad("Bitte Name und Nachricht ausfüllen.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("f-mail"))) return bad("Bitte eine gültige E-Mail-Adresse angeben, damit Kaspar antworten kann.");
  if (v("f-honey")) return;
  const subject = `Anfrage Sportfotografie: ${v("f-name")} (${v("f-sport")})`;
  const fields = { Name: v("f-name"), "E-Mail": v("f-mail"), Sportart: v("f-sport"), Datum: v("f-date") || "offen", Ort: v("f-place") || "offen", Nachricht: v("f-msg") };
  const viaMailApp = (msg) => {
    const body = Object.entries(fields).map(([k, x]) => k === "Nachricht" ? `\n${x}` : `${k}: ${x}`).join("\n");
    location.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    note.className = "note ok";
    note.innerHTML = `${msg} Falls sich nichts öffnet: <a href="mailto:${MAIL_TO}">${MAIL_TO}</a>`;
  };
  if (!W3F_KEY) return viaMailApp("Dein E-Mail-Programm öffnet sich mit der fertigen Anfrage. Nur noch auf Senden tippen.");
  btn.disabled = true; note.className = "note"; note.textContent = "Wird gesendet …";
  try {
    const r = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: W3F_KEY, subject, from_name: "photographes by KDL Website", replyto: v("f-mail"), botcheck: "", ...fields })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.success) throw new Error(d.message || r.status);
    form.reset(); note.className = "note ok"; note.textContent = "Danke! Deine Anfrage ist bei Kaspar angekommen.";
  } catch (err) {
    viaMailApp("Direktes Senden hat nicht geklappt. Dein E-Mail-Programm öffnet sich mit der fertigen Anfrage.");
  } finally { btn.disabled = false; }
});

}
