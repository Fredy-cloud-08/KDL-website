/* photographes by KDL: "Über mich". The window opens, the lens focuses, the quote lights up word by word. */
{
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const root = document.documentElement;

// open the window once the portrait is ready
const pic = document.querySelector(".lens-pic img");
Promise.race([pic.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))])
  .then(() => requestAnimationFrame(() => root.classList.add("ready")));

// the window leans a little toward the pointer
const win = document.getElementById("win");
if (matchMedia("(hover:hover)").matches) {
  let raf = 0, mx = 0, my = 0;
  addEventListener("pointermove", (e) => {
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
    if (!raf && !reduced.matches) raf = requestAnimationFrame(() => {
      raf = 0;
      win.style.setProperty("--rx", (-my * 3).toFixed(2) + "deg");
      win.style.setProperty("--ry", (mx * 4).toFixed(2) + "deg");
    });
  }, { passive: true });
}

// ticker: a second copy makes the loop seamless
const tk = document.querySelector(".ticker-in");
if (tk) tk.insertAdjacentHTML("beforeend", tk.innerHTML.replace(/<span>/g, '<span aria-hidden="true">'));

// reveal
const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll(".rv").forEach((el) => io.observe(el));

// quote, word by word
const qp = document.querySelector("#quote blockquote p");
if (qp) {
  qp.innerHTML = qp.textContent.split(" ").map((w) => `<span class="w${/Kopf|Auge|Herz/.test(w) ? " acc" : ""}">${w}</span>`).join(" ");
  const words = [...qp.querySelectorAll(".w")];
  let q = 0;
  const light = () => {
    q = 0;
    if (reduced.matches) { words.forEach((w) => w.classList.add("lit")); return; }
    const r = qp.getBoundingClientRect(), vh = innerHeight;
    const t = clamp((vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.35 + r.height * 0.4), 0, 1);
    const n = Math.round(t * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < n));
  };
  addEventListener("scroll", () => { if (!q) q = requestAnimationFrame(light); }, { passive: true });
  light();
}
}
