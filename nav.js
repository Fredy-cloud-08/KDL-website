// Navigation: sliding marker on the current section, scroll progress, hide on scroll down, sheet menu on small screens.
(() => {
  const nav = document.querySelector(".gnav");
  if (!nav) return;
  const list = nav.querySelector(".nav-links"), ind = nav.querySelector(".nav-ind");
  const links = [...nav.querySelectorAll(".nav-links a")];
  const prog = nav.querySelector(".nav-prog");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // marker
  let current = links.find((a) => a.getAttribute("aria-current") === "page") || null;
  const moveTo = (a, hover) => {
    if (!a || !list.offsetParent) { ind.classList.remove("show"); return; }
    ind.style.setProperty("--ix", a.parentElement.offsetLeft + "px");
    ind.style.width = a.offsetWidth + "px";
    ind.style.setProperty("--io", hover && a !== current ? 0 : 1);
    ind.classList.add("show");
  };
  const rest = () => (current ? moveTo(current) : ind.classList.remove("show"));
  links.forEach((a) => {
    a.addEventListener("mouseenter", () => moveTo(a, true));
    a.addEventListener("focus", () => moveTo(a, true));
  });
  list.addEventListener("mouseleave", rest);
  list.addEventListener("focusout", (e) => { if (!list.contains(e.relatedTarget)) rest(); });

  // scroll spy (only for links to sections on this page)
  const spied = links.map((a) => [a, a.hash && a.pathname === location.pathname ? document.querySelector(a.hash) : null]).filter(([, s]) => s);
  const spy = () => {
    if (!spied.length) return;
    const line = innerHeight * 0.35;
    let hit = null;
    for (const [a, s] of spied) { const r = s.getBoundingClientRect(); if (r.top <= line && r.bottom > line) hit = a; }
    if (hit !== current) {
      links.forEach((a) => a.classList.toggle("on", a === hit));
      current = hit; if (!list.matches(":hover")) rest();
    }
  };

  // progress + tuck
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    const dy = scrollY - lastY;
    if (!sheetOpen && !reduced.matches) {
      if (dy > 6 && scrollY > 320) nav.classList.add("tuck");
      else if (dy < -6 || scrollY < 120) nav.classList.remove("tuck");
    }
    if (Math.abs(dy) > 6) lastY = scrollY;
    spy();
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", () => { onScroll(); rest(); });
  nav.addEventListener("focusin", () => nav.classList.remove("tuck"));

  // sheet menu
  const btn = nav.querySelector(".nav-menu"), sheet = document.getElementById("nav-sheet");
  let sheetOpen = false;
  if (sheet) [...sheet.querySelectorAll("li")].forEach((li, i) => li.style.setProperty("--i", i));
  if (sheet && location.pathname.endsWith("ueber.html")) sheet.querySelector('a[href="ueber.html"]')?.setAttribute("aria-current", "page");
  const setSheet = (open) => {
    sheetOpen = open;
    btn.setAttribute("aria-expanded", open);
    btn.querySelector("span").textContent = open ? "Schliessen" : "Menü";
    document.documentElement.classList.toggle("sheet-open", open);
    if (open) {
      sheet.hidden = false; nav.classList.remove("tuck");
      requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add("open")));
    } else {
      sheet.classList.remove("open");
      setTimeout(() => { if (!sheetOpen) sheet.hidden = true; }, reduced.matches ? 0 : 350);
    }
  };
  if (btn && sheet) {
    btn.addEventListener("click", () => setSheet(!sheetOpen));
    sheet.addEventListener("click", (e) => { if (e.target.closest("a")) setSheet(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && sheetOpen) { setSheet(false); btn.focus(); } });
    matchMedia("(min-width: 881px)").addEventListener("change", (m) => { if (m.matches && sheetOpen) setSheet(false); });
  }

  onScroll();
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(rest);
})();
