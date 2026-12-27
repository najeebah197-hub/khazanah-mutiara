(() => {
  const $ = s => document.querySelector(s), root = document.documentElement;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const store = {
    get(k, d = null) { try { const v = localStorage.getItem("nm-" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("nm-" + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem("nm-" + k); } catch (e) {} }
  };
  const abs = u => new URL(u, location.href).href;

  /* ---------- data ---------- */
  const published = window.GAMES || [];
  let draft = store.get("draft");
  if (draft && JSON.stringify(draft) === JSON.stringify(published)) { store.del("draft"); draft = null; }
  // Dengan Apps Script, senarai datang daripada Google Sheet; salinan terakhir dipapar dahulu supaya laman terus terisi.
  const API = (window.GAS_URL || "").trim();
  if (API) draft = null;
  let sheetState = API ? "loading" : "", games = API ? store.get("sheet", []) : draft || published;
  const past = API && store.get("data") || {};
  let lang = store.get("lang"); if (!LANGS[lang]) lang = "ms";
  let name = store.get("name", ""), local = store.get("plays", {}), remote = past.plays || null, visitors = past.visitors || null, comments = past.comments || null, remoteFailed = false, asTable = false;
  const T = () => TEXT[lang];

  /* ---------- bahasa, tulisan, sapaan ---------- */
  function applyFont() {
    const L = LANGS[lang], fonts = store.get("fonts", {}), f = L.fonts.includes(fonts[lang]) ? fonts[lang] : L.fonts[0];
    const id = "f-" + lang;
    if (!document.getElementById(id)) document.head.append(el("link", { id, rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?" + L.fonts.map(x => "family=" + x.replace(/ /g, "+") + ":wght@400;700").join("&") + "&display=swap" }));
    root.style.setProperty("--font", `"${f}"`);
    $("#fontList").replaceChildren(...L.fonts.map(x => {
      const b = el("button", { type: "button", textContent: x + (lang === "ar" ? " · نور" : ""), onclick() { fonts[lang] = x; store.set("fonts", fonts); applyFont(); $(`#fontList [aria-pressed="true"]`).focus(); } });
      b.style.fontFamily = `"${x}"`; b.setAttribute("aria-pressed", x === f); return b;
    }));
  }
  function greeting() {
    const h = new Date().getHours(), t = T(), part = h < 5 ? "night" : h < 12 ? "morning" : h < 14 ? "noon" : h < 19 ? "evening" : "night";
    return t.salam + t.comma + t[part] + t.comma;
  }
  function greet() {
    const t = T();
    $("#greet").replaceChildren(greeting(), el("bdi", { textContent: name || t.visitor }), " 👋");
    $("#nameEdit").hidden = $("#nameLeave").hidden = !name; $("#wStart span").textContent = name ? t.saveName : t.start; if ($("#wErr").textContent) $("#wErr").textContent = t.nameNeeded;
    $("#wGreet").textContent = greeting().slice(0, -t.comma.length) + "!";
  }
  function applyLang() {
    const t = T(); root.lang = lang; root.dir = LANGS[lang].dir;
    document.querySelectorAll("[data-i18n]").forEach(n => n.textContent = t[n.dataset.i18n]);
    document.querySelectorAll("[data-i18n-label]").forEach(n => { n.setAttribute("aria-label", t[n.dataset.i18nLabel]); if (n.tagName === "BUTTON") n.title = t[n.dataset.i18nLabel]; });
    document.querySelectorAll("[data-i18n-ph]").forEach(n => n.placeholder = t[n.dataset.i18nPh]);
    document.querySelectorAll("[data-i18n-alt]").forEach(n => n.alt = t[n.dataset.i18nAlt]);
    greet();
    const mk = (cls, key) => Object.keys(LANGS).map(c => {
      const b = el("button", { type: "button", className: cls, lang: c, onclick() { setLang(c); } }, el("span", { textContent: LANGS[c][key] }));
      b.setAttribute("aria-pressed", c === lang); if (key === "label") b.setAttribute("aria-label", LANGS[c].full); return b;
    });
    $("#langs").replaceChildren(...mk("", "label")); $("#wLangs").replaceChildren(...mk("ink small", "full"));
    $("#aSubmit").textContent = editing ? t.save : t.add;
    applyFont(); renderGames(); renderChart(); renderVisitors(); renderAdmin();
  }
  function setLang(c) {
    const box = document.activeElement && document.activeElement.parentElement;
    lang = c; store.set("lang", c); applyLang();
    if (box && box.isConnected) { const b = box.querySelector(`[lang="${c}"]`); if (b) b.focus(); }
  }

  /* ---------- mod warna ---------- */
  const moods = ["light", "sunset", "dark"], stops = [...document.querySelectorAll(".toggle [role=radio]")];
  $("#rays").innerHTML = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path transform="rotate(${a} 24 24)" d="M24 4v5.500"/>`).join("");
  function setMood(m, quiet) {
    if (!moods.includes(m)) m = "light";
    root.dataset.mood = m; $(".toggle").style.setProperty("--i", moods.indexOf(m));
    stops.forEach(s => { const on = s.dataset.mood === m; s.setAttribute("aria-checked", on); s.tabIndex = on ? 0 : -1; });
    if (quiet) return;
    try { localStorage.setItem("nm-mood", m); } catch (e) {}
    Sound.fire(m);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) $(".face").animate([{ transform: "scale(1)" }, { transform: "scale(1.16,.84)" }, { transform: "scale(.94,1.06)" }, { transform: "scale(1)" }], { duration: 700 });
  }
  stops.forEach((s, i) => {
    s.dataset.quiet = "1"; s.onclick = () => setMood(s.dataset.mood);
    s.onkeydown = e => {
      let d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
      e.preventDefault(); const n = stops[(i + d + 3) % 3]; setMood(n.dataset.mood); n.focus();
    };
  });

  /* ---------- bunyi ---------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("button, a"); if (b && !b.dataset.quiet) Sound.fire(b.dataset.snd || "tap");
  }, true);
  const sb = $("#soundBtn"); sb.setAttribute("aria-pressed", Sound.on); sb.dataset.quiet = "1";
  sb.onclick = () => { Sound.set(!Sound.on); sb.setAttribute("aria-pressed", Sound.on); Sound.fire("light"); };
  ["#pClose", "#qClose", "#aClose"].forEach(s => $(s).dataset.snd = "close"); $("#wStart").dataset.snd = "play";

  let toastTimer;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600); }

  /* ---------- pautan embed ---------- */
  function embedUrl(u) {
    const x = new URL(abs(u));
    if (/(^|\.)canva\.com$/.test(x.hostname) && x.pathname.startsWith("/design/")) {
      x.pathname = x.pathname.replace(/\/(edit|watch)\/?$/, "/view"); x.search = "?embed"; x.hash = "";
    } else if (x.hostname === "scratch.mit.edu") {
      const m = x.pathname.match(/^\/projects\/(\d+)/); if (m) x.pathname = `/projects/${m[1]}/embed`;
    }
    return x.href;
  }
  function parseInput(raw) {
    raw = raw.trim();
    if (/<iframe/i.test(raw)) { const f = new DOMParser().parseFromString(raw, "text/html").querySelector("iframe"); raw = (f && f.getAttribute("src") || "").trim(); if (raw.startsWith("//")) raw = "https:" + raw; }
    if (/^contoh\/[\w-]+\.html$/.test(raw)) return raw;
    try { const u = new URL(raw); if (u.protocol !== "https:" && u.protocol !== "http:") return ""; if (/(^|\.)canva\.com$/.test(u.hostname) && u.pathname.startsWith("/design/")) { u.search = ""; u.pathname = u.pathname.replace(/\/edit\/?$/, "/view"); } return u.href; } catch (e) { return ""; }
  }
  // Laman terbitan Canva dan laman lain yang menghalang paparan embed dibuka dalam tab baru.
  const isBlocked = g => !!g.blocked || /(^|\.)canva\.site$/.test(new URL(abs(g.url)).hostname);
  function frame(g) {
    const f = el("iframe", { src: embedUrl(g.url), title: g.name, allow: "fullscreen; autoplay; microphone; camera", referrerPolicy: "strict-origin-when-cross-origin" });
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-pointer-lock");
    return f;
  }
  const qrs = {};
  const qrSvg = text => qrs[text] = qrs[text] || makeQr(text);
  function makeQr(text) {
    const q = qrcode(0, "M"); q.addData(unescape(encodeURIComponent(text))); q.make();
    const n = q.getModuleCount(), size = n + 8; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#2b1a55" d="${d}"/></svg>`;
  }

  /* ---------- kad permainan ---------- */
  // Preview hidup hanya dimuatkan apabila kad kelihatan, dan dibuang apabila jauh dari skrin.
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const s = e.target, f = s.querySelector("iframe");
    if (e.isIntersecting && !f) { const n = frame(s.game); n.tabIndex = -1; n.setAttribute("aria-hidden", "true"); n.setAttribute("allow", ""); n.onload = () => n.classList.add("in"); s.append(n); }
    else if (!e.isIntersecting && f) f.remove();
  }), { rootMargin: "250px" });
  const fit = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty("--k", e.contentRect.width / 1024)));

  const shotLabel = g => `${T().play}: ${g.name}` + (isBlocked(g) ? ` (${T().newTab})` : "");
  function fillShot(shot, g) {
    if (shot.childElementCount) return;
    shot.append(el("span", { className: "poster", textContent: g.emoji || "🎮" }));
    const blocked = isBlocked(g);
    // Turutan gambar: Sheet, gambar wakil laman, tangkapan skrin automatik (.github/workflows/preview.yml), kemudian preview hidup atau emoji.
    const live = () => { if (!blocked) { shot.game = g; seen.observe(shot); fit.observe(shot); } };
    const pics = [g.image, blocked && g.shot, API && `assets/preview/${g.id}.jpg`].filter(Boolean);
    if (pics.length) shot.append(el("img", { src: pics.shift(), alt: "", draggable: false, referrerPolicy: "no-referrer",
      onload() { const r = this.naturalWidth / this.naturalHeight; this.classList.toggle("whole", r > 1.7 || r < 1.5); },
      onerror() { if (pics.length) this.src = pics.shift(); else { this.remove(); live(); } } }));
    else live();
  }
  function card(g) {
    const t = T(), url = abs(g.url), blocked = isBlocked(g);
    const qr = el("button", { type: "button", className: "qr", innerHTML: qrSvg(url), title: t.enlarge, onclick() { bigQr(g); } }); qr.setAttribute("aria-label", t.enlarge + ": " + g.name);
    const go = el("button", { type: "button", className: "gold", onclick() { play(g); } }, el("span", { textContent: t.play + (blocked ? " ↗" : "") })); if (blocked) go.title = t.newTab; go.dataset.snd = "play";
    return el("article", { className: "card glass" },
      el("div", { className: "info" },
        el("div", { className: "ttl" }, el("h3", { textContent: g.name, dir: "auto" }), g.source ? el("p", { className: "src", textContent: g.source, dir: "auto" }) : ""),
        go,
        el("div", { className: "share" }, qr, el("div", {},
          el("a", { className: "url", href: url, target: "_blank", rel: "noopener", dir: "ltr", textContent: url.replace(/^https?:\/\//, "") , onclick() { count(g); } }),
          el("button", { type: "button", className: "ink small", onclick() { copy(url); } }, el("span", { textContent: t.copy }))))),
      comments ? feedback(g) : "");
  }

  /* ---------- pemilih: kad 3D yang boleh dileret ---------- */
  const TONES = ["#a9ecd0", "#aed2ff", "#d0bcff", "#ffdc8c", "#ffc2d8", "#a5e8ee"], STICKS = ["🎮", "📚", "🎯", "🏆"];
  const flow = $("#flow"), tabs = $("#tabs"), still = matchMedia("(prefers-reduced-motion: reduce)");
  let shown = [], slides = [], sel = null, pos = 0, goal = 0, moving = 0;
  const two = n => nf(n, { minimumIntegerDigits: 2 }), mod = (a, n) => ((a % n) + n) % n;
  const loops = () => shown.length > 4, side = () => root.dir === "rtl" ? -1 : 1;
  // Jarak kad dari tengah; dengan lima permainan atau lebih, senarai bersambung semula ke awal.
  const off = i => { const n = shown.length, d = i - pos; return loops() ? mod(d + n / 2, n) - n / 2 : d; };
  function place() {
    slides.forEach((s, i) => {
      const d = off(i), far = Math.abs(d), x = d * side(), near = far < 2.4;
      s.style.visibility = near ? "" : "hidden"; if (!near) return;
      fillShot(s.firstChild, shown[i]);
      s.style.transform = `translate3d(${x * 78}%,${Math.min(far, 2) * 10}px,${-far * 190}px) rotateY(${Math.max(-1, Math.min(1, x)) * -24}deg) rotateZ(${Math.max(-1, Math.min(1, x)) * 3}deg)`;
      s.style.zIndex = 10 - Math.round(far * 3); s.style.opacity = Math.max(0, Math.min(1, 2.4 - far));
    });
  }
  function run() {
    const gap = goal - pos;
    if (still.matches || Math.abs(gap) < .002) { pos = goal; moving = 0; return place(); }
    pos += gap * .16; place(); moving = requestAnimationFrame(run);
  }
  function glide() { if (!moving) moving = requestAnimationFrame(run); }
  function step(k) { goal = Math.round(goal) + k; if (!loops()) goal = Math.max(0, Math.min(shown.length - 1, goal)); choose(); }
  function pick(i) { goal = Math.round(goal); const n = shown.length; let d = i - mod(goal, n); if (loops()) d = mod(d + n / 2, n) - n / 2; step(Math.round(d)); }
  function choose(redraw) {
    const n = shown.length, i = mod(Math.round(goal), n), g = shown[i], fresh = redraw || sel !== g.id;
    sel = g.id; glide(); if (!fresh) return;
    $(".sky").style.setProperty("--tint", slides[i].style.getPropertyValue("--tone"));
    $("#where").textContent = two(i + 1) + " / " + two(n);
    slides.forEach((s, j) => { const on = i === j; s.classList.toggle("on", on); s.tabIndex = on ? 0 : -1; s.setAttribute("aria-hidden", !on); s.dataset.snd = on ? "play" : "tap"; });
    [...tabs.querySelectorAll("button")].forEach((b, j) => { b.setAttribute("aria-selected", i === j); b.tabIndex = i === j ? 0 : -1; });
    $("#prev").disabled = !loops() && !i; $("#next").disabled = !loops() && i === n - 1;
    seekTab(); $("#panel").setAttribute("aria-label", g.name); $("#panel").replaceChildren(card(g));
  }
  function seekTab() {
    const b = tabs.querySelector('[aria-selected="true"]'), k = tabs.querySelector("i"); if (!b) return;
    k.style.width = b.offsetWidth + "px"; k.style.transform = `translateX(${b.offsetLeft}px)`;
    const move = b.getBoundingClientRect(), box = tabs.getBoundingClientRect();
    tabs.scrollBy({ left: move.left + move.width / 2 - box.left - box.width / 2, behavior: still.matches ? "auto" : "smooth" });
  }
  $("#prev").onclick = () => step(-1); $("#next").onclick = () => step(1);
  tabs.onkeydown = e => {
    const n = shown.length, d = { ArrowRight: side(), ArrowLeft: -side() }[e.key], i = mod(Math.round(goal), n);
    const to = d ? i + d : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null; if (to === null) return;
    e.preventDefault(); pick(mod(to, n)); tabs.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
  };
  flow.onkeydown = e => { const d = { ArrowRight: side(), ArrowLeft: -side() }[e.key]; if (d) { e.preventDefault(); step(d); slides[mod(Math.round(goal), shown.length)].focus({ preventScroll: true }); } };
  // Leret dengan jari atau tetikus. Gerakan menegak kekal untuk skrol laman.
  let hold = null, dragged = false;
  flow.addEventListener("pointerdown", e => { if (e.button || shown.length < 2) return; dragged = false; hold = { x: e.clientX, at: pos, id: e.pointerId }; });
  flow.addEventListener("pointermove", e => {
    if (!hold || e.pointerId !== hold.id) return;
    const dx = e.clientX - hold.x; if (!dragged && Math.abs(dx) < 7) return;
    if (!dragged) { dragged = true; flow.setPointerCapture(e.pointerId); flow.classList.add("drag"); cancelAnimationFrame(moving); moving = 0; hold.at = pos; }
    pos = hold.at - dx * side() / (slides[0].offsetWidth * .78);
    if (!loops()) pos = Math.max(-.35, Math.min(shown.length - .65, pos));
    place();
  });
  function drop(e) {
    if (!hold || e.pointerId !== hold.id) return;
    const h = hold; hold = null; flow.classList.remove("drag"); if (!dragged) return;
    // Leretan pendek pun memadai untuk ke kad seterusnya.
    const moved = pos - h.at; goal = Math.abs(moved) > .1 && Math.abs(moved) < .5 ? Math.round(h.at) + Math.sign(moved) : Math.round(pos);
    if (!loops()) goal = Math.max(0, Math.min(shown.length - 1, goal));
    choose();
  }
  flow.addEventListener("pointerup", drop); flow.addEventListener("pointercancel", drop);
  flow.addEventListener("click", e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  addEventListener("resize", seekTab); if (document.fonts) document.fonts.addEventListener("loadingdone", seekTab);
  // Carian tidak mengira baris, bentuk alif, ta marbutah atau huruf besar.
  const plain = s => s.toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

  /* ---------- komen tanpa nama ---------- */
  const drafts = {}, opened = new Set();
  const ago = ms => new Intl.DateTimeFormat({ ms: "ms-MY", en: "en-GB", ar: "ar-u-nu-arab" }[lang], { day: "numeric", month: "short", year: "numeric" }).format(ms);
  function feedback(g) {
    const t = T(), box = el("textarea", { className: "field", rows: 2, maxLength: 1000, placeholder: t.fbPh, value: drafts[g.id] || "", dir: "auto", oninput() { drafts[g.id] = box.value; } });
    box.dataset.game = g.id;
    const note = el("p", { className: "hint", id: "fb-" + g.id, textContent: "🔒 " + t.fbNote }); box.setAttribute("aria-describedby", note.id);
    const send = el("button", { className: "ink small" }, el("span", { textContent: t.fbSend }));
    const sum = el("summary"), list = el("ul"), more = el("button", { type: "button", className: "linkish", textContent: t.fbMore, onclick() { all(true); } });
    const old = el("details", { open: opened.has(g.id), ontoggle() { old.open ? opened.add(g.id) : opened.delete(g.id); } }, sum, list, more);
    const none = el("p", { className: "hint", textContent: t.fbNone });
    function draw() {
      const c = comments[g.id] || { n: 0, list: [] };
      sum.textContent = t.fbView(nf(c.n)); old.hidden = !c.n; none.hidden = !!c.n; more.hidden = c.list.length >= c.n;
      list.replaceChildren(...c.list.map(k => el("li", {}, el("p", { textContent: k.text, dir: "auto" }), el("small", { textContent: t.fbAnon + " · " + ago(k.t) }))));
    }
    async function all() {
      more.disabled = true;
      try { const r = await (await fetch(API + "?komen=" + g.id)).json(); if (!r.ok) throw 0; comments[g.id] = { n: r.list.length, list: r.list }; draw(); }
      catch (e) { toast(t.sheet_fail); }
      more.disabled = false;
    }
    const form = el("form", { className: "fb", async onsubmit(e) {
      e.preventDefault(); const text = box.value.trim(); if (!text) return box.focus();
      // Komen terus dipapar; jika penghantaran gagal, teks dikembalikan ke dalam kotak.
      const k = { t: Date.now(), text }, c = comments[g.id] = comments[g.id] || { n: 0, list: [] };
      c.list.unshift(k); c.n++; box.value = drafts[g.id] = ""; opened.add(g.id); old.open = true; draw();
      try {
        const r = await (await fetch(API, { method: "POST", body: JSON.stringify({ type: "komen", id: g.id, text }) })).json();
        if (!r.ok) throw 0; toast(T().fbThanks);
      } catch (err) {
        const now = comments[g.id], i = now ? now.list.indexOf(k) : -1; if (i >= 0) { now.list.splice(i, 1); now.n--; }
        if (!drafts[g.id]) drafts[g.id] = text;
        toast(T().fbFail); if (box.isConnected) { box.value = drafts[g.id]; draw(); } else renderGames();
      }
    } }, el("label", {}, el("span", { textContent: "💬 " + t.fbLabel }), box), note, send, none, old);
    draw(); return form;
  }
  function renderGames() {
    const at = document.activeElement, typing = at && at.dataset.game && [at.dataset.game, at.selectionStart, at.selectionEnd];
    const q = plain($("#search").value.trim()), t = T(), list = games.filter(g => plain(g.name + " " + (g.source || "")).includes(q));
    $("#search").hidden = !games.length;
    seen.disconnect(); fit.disconnect(); cancelAnimationFrame(moving); moving = 0; hold = null;
    shown = list; $("#picker").hidden = !list.length;
    slides = list.map((g, i) => {
      const s = el("button", { type: "button", className: "slide", onclick() { mod(Math.round(goal), shown.length) === i ? play(g) : pick(i); } },
        el("span", { className: "shot" }), el("span", { className: "no" }, el("b", { textContent: two(games.indexOf(g) + 1) }), el("bdi", { textContent: g.source || t.games })),
        el("span", { className: "cap", textContent: g.name, dir: "auto" }),
        ...STICKS.map((x, k) => { const n = el("span", { className: "stick s" + k }, el("span", { textContent: x }), el("b", { textContent: t.stick[k] })); n.setAttribute("aria-hidden", "true"); return n; }));
      s.setAttribute("aria-label", shotLabel(g)); s.style.setProperty("--tone", TONES[games.indexOf(g) % TONES.length]); return s;
    });
    flow.replaceChildren(...slides);
    tabs.replaceChildren(el("i"), ...list.map((g, i) => { const b = el("button", { type: "button", onclick() { pick(i); } }, el("small", { textContent: two(games.indexOf(g) + 1) }), el("bdi", { textContent: g.name })); b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "panel"); return b; }));
    if (list.length) { pos = goal = Math.max(0, list.findIndex(g => g.id === sel)); choose(true); place(); } else $("#panel").replaceChildren();
    $("#none").hidden = !!list.length; $("#none").textContent = games.length ? T().noMatch : sheetState ? T()["sheet_" + sheetState] : T().noGames;
    $("#draft").hidden = !draft;
    if (typing) { const b = $(`textarea[data-game="${typing[0]}"]`); if (b) { b.focus({ preventScroll: true }); b.setSelectionRange(typing[1], typing[2]); } }
  }
  $("#search").oninput = () => renderGames();
  async function copy(u) { try { await navigator.clipboard.writeText(u); toast(T().copied); } catch (e) { toast(T().copyFail); } }

  function play(g) {
    if (isBlocked(g)) { window.open(abs(g.url), "_blank", "noopener"); return count(g); }
    $("#pTitle").textContent = g.name; $("#pOpen").href = abs(g.url);
    $("#stage").replaceChildren(frame(g)); $("#player").showModal(); count(g);
  }
  $("#pClose").onclick = () => $("#player").close();
  $("#player").onclose = () => $("#stage").replaceChildren();
  $("#pFull").onclick = () => { const s = $("#stage"); const f = s.requestFullscreen || s.webkitRequestFullscreen; if (f) f.call(s); else window.open($("#pOpen").href, "_blank", "noopener"); };

  let qrGame;
  function bigQr(g) { qrGame = g; $("#qTitle").textContent = g.name; $("#qBox").innerHTML = qrSvg(abs(g.url)); $("#qUrl").textContent = abs(g.url); $("#qrBig").showModal(); }
  $("#qClose").onclick = () => $("#qrBig").close();
  function download(blob, file) { const a = el("a", { href: URL.createObjectURL(blob), download: file }); a.dataset.quiet = "1"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  $("#qSave").onclick = () => {
    const img = new Image();
    img.onload = () => { const c = el("canvas", { width: 1000, height: 1000 }), x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, 1000, 1000); c.toBlob(b => download(b, "qr-" + qrGame.id + ".png")); };
    img.src = "data:image/svg+xml," + encodeURIComponent(qrSvg(abs(qrGame.url)).replace("<svg ", '<svg width="1000" height="1000" '));
  };

  /* ---------- kiraan & graf ---------- */
  function count(g) {
    local[g.id] = (local[g.id] || 0) + 1; store.set("plays", local);
    if (remote) remote[g.id] = (remote[g.id] || 0) + 1;
    if (API) fetch(API, { method: "POST", mode: "no-cors", keepalive: true, body: JSON.stringify({ id: g.id }) }).catch(() => {});
    renderChart();
  }
  const clean = list => list.map(g => ({ ...g, url: parseInput(g.url) })).filter(g => g.url).map(g => ({ ...g, name: g.name || new URL(abs(g.url)).hostname }));
  async function loadRemote() {
    if (!API) return;
    // Pelawat kali pertama: papar senarai simpanan di GitHub dahulu sementara Google Sheet menjawab.
    if (!games.length) fetch("data/senarai.json").then(r => r.ok ? r.json() : []).then(l => { if (sheetState === "loading" && !games.length && l.length) { games = clean(l); renderGames(); renderChart(); } }).catch(() => {});
    try {
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 25000);
      const r = await (await fetch(API, { signal: stop.signal })).json(); clearTimeout(timer);
      if (!r.ok) throw new Error(r.message);
      const was = JSON.stringify([games, comments]), list = clean(r.games);
      remote = r.plays; visitors = r.visitors || null; comments = r.comments || null; sheetState = "empty";
      store.set("sheet", list); store.set("data", { plays: remote, visitors, comments });
      games = list; renderVisitors(); countVisit();
      if (list.length && was === JSON.stringify([games, comments])) return renderChart();
    } catch (e) { console.warn("Google Sheet:", e.message); remoteFailed = true; sheetState = "fail"; }
    if (!remoteFailed || !games.length) renderGames();
    renderChart();
  }
  const nf = (v, o) => new Intl.NumberFormat({ ms: "ms-MY", en: "en-GB", ar: "ar-u-nu-arab" }[lang], o).format(v);
  function renderChart() {
    const t = T(), data = remote || local, rows = games.map(g => ({ g, n: Number(data[g.id]) || 0 })).sort((a, b) => b.n - a.n);
    const total = rows.reduce((s, r) => s + r.n, 0), box = $("#chart"), pct = n => nf(n / total, { style: "percent", maximumFractionDigits: 0 });
    $("#tableBtn").hidden = !total; $("#tableBtn").setAttribute("aria-pressed", asTable); $("#tableBtn span").textContent = asTable ? t.showBars : t.showTable;
    $("#scope").textContent = (remoteFailed ? t.statsFail + " " : "") + (total ? (remote ? t.scopeAll : t.scopeLocal)(nf(total)) : "");
    if (!total) return box.replaceChildren(el("p", { className: "empty", textContent: t.noPlays }));
    if (asTable) {
      const tb = el("table", {}, el("thead", {}, el("tr", {}, ...[t.colGame, t.colPlays, t.colShare].map(h => { const th = el("th", { textContent: h }); th.scope = "col"; return th; }))),
        el("tbody", {}, ...rows.map(r => el("tr", {}, el("td", { textContent: r.g.name, dir: "auto" }), el("td", { textContent: nf(r.n) }), el("td", { textContent: pct(r.n) })))));
      return box.replaceChildren(tb);
    }
    const max = rows[0].n;
    box.replaceChildren(el("ul", { className: "bars" }, ...rows.map(r => {
      const bar = el("i"); bar.style.inlineSize = r.n / max * 100 + "%"; if (!r.n) bar.hidden = true;
      const li = el("li", { tabIndex: 0, className: r.n === max ? "top" : "" },
        el("span", { className: "lab" }, el("span", { textContent: r.g.emoji || "🎮" }), el("bdi", { textContent: r.g.name })),
        el("span", { className: "track" }, bar, el("b", { textContent: pct(r.n) })), el("span", { className: "tip", textContent: t.plays(nf(r.n)) }));
      return li;
    })));
  }
  /* ---------- pelawat ---------- */
  // Satu peranti dikira sekali, dan sekali lagi hanya jika orang lain masuk selepas "Keluar". Nama tidak dihantar.
  let counting = false;
  async function countVisit() {
    if (!API || !visitors || !name || counting || store.get("counted")) return;
    counting = true;
    try {
      if (!window.NEGARA) await new Promise((ok, no) => document.head.append(el("script", { src: "js/negara.js", onload: ok, onerror: no })));
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, cc = Object.keys(NEGARA).find(c => NEGARA[c].split(" ").includes(zone)) || "ZZ";
      const r = await (await fetch(API, { method: "POST", body: JSON.stringify({ type: "lawat", cc }) })).json();
      if (r.ok) { store.set("counted", 1); visitors[cc] = (visitors[cc] || 0) + 1; renderVisitors(); }
    } catch (e) { console.warn("Pelawat:", e.message); }
    counting = false;
  }
  // Windows tidak memaparkan emoji bendera, jadi gambar digunakan; kod negara keluar jika gambar gagal dimuatkan.
  function flag(c) {
    const box = el("span", { className: "cc", ariaHidden: "true" });
    if (!/^[A-Z]{2}$/.test(c) || c === "ZZ") { box.textContent = "🌐"; return box; }
    box.append(el("img", { src: `assets/bendera/${c.toLowerCase()}.svg`, alt: "", width: 36, height: 27, onerror() { box.textContent = c; } }));
    return box;
  }
  function renderVisitors() {
    const t = T(), v = visitors || {}, rows = Object.keys(v).map(c => ({ c, n: v[c] })).sort((a, b) => b.n - a.n), total = rows.reduce((s, r) => s + r.n, 0);
    $("#pelawat").hidden = !visitors; $("#visLine").hidden = !total;
    if (!visitors) return;
    const names = new Intl.DisplayNames([lang], { type: "region" }), places = rows.filter(r => r.c !== "ZZ").length;
    $("#visLine").textContent = "🌏 " + t.visitorsLine(nf(total), nf(places)); $("#visTotal").textContent = nf(total);
    $("#visList").replaceChildren(total ? el("ul", { className: "bars" }, ...rows.map(r => {
      const bar = el("i"); bar.style.inlineSize = r.n / rows[0].n * 100 + "%";
      return el("li", { tabIndex: 0, className: r.n === rows[0].n ? "top" : "" },
        el("span", { className: "lab" }, flag(r.c), el("bdi", { textContent: r.c === "ZZ" ? t.otherPlace : names.of(r.c) })),
        el("span", { className: "track" }, bar, el("b", { textContent: nf(r.n) })), el("span", { className: "tip", textContent: t.visitors(nf(r.n)) + " · " + nf(r.n / total, { style: "percent", maximumFractionDigits: 0 }) }));
    })) : el("p", { className: "empty", textContent: t.visitorsNone }));
  }
  $("#tableBtn").onclick = () => { asTable = !asTable; renderChart(); };

  /* ---------- urus permainan ---------- */
  var editing = null;
  const openAdmin = () => { renderAdmin(); $("#admin").showModal(); };
  $("#manageBtn").hidden = !!API;
  $("#manageBtn").onclick = $("#draftOpen").onclick = openAdmin; $("#aClose").onclick = () => $("#admin").close();
  function setGames(list) { games = draft = list; store.set("draft", list); renderGames(); renderChart(); renderAdmin(); }
  function endEdit() { editing = null; $("#aForm").reset(); $("#aErr").textContent = ""; $("#aCancel").hidden = true; $("#aSubmit").textContent = T().add; }
  $("#aCancel").onclick = endEdit;
  function renderAdmin() {
    const t = T(); $("#aReset").hidden = !draft;
    $("#aList").replaceChildren(...games.map(g => el("li", {}, el("bdi", { textContent: (g.emoji || "🎮") + " " + g.name }),
      el("button", { type: "button", className: "linkish", textContent: t.edit, ariaLabel: t.edit + ": " + g.name, onclick() {
        editing = g.id; $("#fUrl").value = g.url; $("#fName").value = g.name; $("#fSource").value = g.source || ""; $("#fEmoji").value = g.emoji || ""; $("#fImage").value = g.image || "";
        $("#aCancel").hidden = false; $("#aSubmit").textContent = T().save; $("#fName").focus(); } }),
      el("button", { type: "button", className: "linkish", textContent: t.del, ariaLabel: t.del + ": " + g.name, onclick() { if (editing === g.id) endEdit(); setGames(games.filter(x => x.id !== g.id)); } }))));
  }
  $("#aForm").onsubmit = e => {
    e.preventDefault(); const url = parseInput($("#fUrl").value); if (!url) { $("#aErr").textContent = T().badUrl; $("#fUrl").focus(); return; }
    const g = { id: editing || "g" + Date.now().toString(36), name: $("#fName").value.trim(), source: $("#fSource").value.trim(), emoji: $("#fEmoji").value.trim() || "🎮", url, image: $("#fImage").value.trim() };
    const list = editing ? games.map(x => x.id === editing ? g : x) : [...games, g]; endEdit(); setGames(list);
  };
  $("#aExport").onclick = () => download(new Blob(["window.GAMES = " + JSON.stringify(games, null, 2) + ";\n"], { type: "text/javascript" }), "games.js");
  $("#aReset").onclick = () => { if (!confirm(T().resetAsk)) return; store.del("draft"); draft = null; games = published; endEdit(); renderGames(); renderChart(); renderAdmin(); };

  /* ---------- pop tulisan, dialog, mula ---------- */
  const pop = $("#fontPop"), fb = $("#fontBtn"), showPop = v => { pop.hidden = !v; fb.setAttribute("aria-expanded", v); };
  fb.onclick = () => showPop(pop.hidden);
  document.addEventListener("pointerdown", e => { if (!pop.contains(e.target) && !fb.contains(e.target)) showPop(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { showPop(false); fb.focus(); } });
  document.querySelectorAll("#qrBig, #admin").forEach(d => { let down; d.onpointerdown = e => down = e.target === d; d.onclick = e => { if (down && e.target === d) d.close(); }; });
  // Nama wajib: skrin ini tidak boleh ditutup selagi nama belum diisi.
  const welcome = $("#welcome"), wName = $("#wName");
  function askName() { wName.value = name; $("#wErr").textContent = ""; wName.removeAttribute("aria-invalid"); $("#wCancel").hidden = !name; welcome.returnValue = ""; applyWelcome(); if (!welcome.open) welcome.showModal(); wName.focus(); wName.select(); }
  const applyWelcome = () => $("#wStart span").textContent = name ? T().saveName : T().start;
  welcome.querySelector("form").onsubmit = e => {
    if (wName.value.trim()) return;
    e.preventDefault(); $("#wErr").textContent = T().nameNeeded; wName.setAttribute("aria-invalid", "true"); wName.focus();
  };
  wName.oninput = () => { $("#wErr").textContent = ""; wName.removeAttribute("aria-invalid"); };
  welcome.oncancel = e => { if (!name) e.preventDefault(); };
  welcome.onclose = () => {
    if (welcome.returnValue === "go" && wName.value.trim()) { name = wName.value.trim(); store.set("name", name); greet(); countVisit(); }
    else if (!name) askName();
  };
  $("#wCancel").onclick = () => welcome.close("");
  $("#nameEdit").onclick = askName;
  $("#nameLeave").onclick = () => { name = ""; store.del("name"); store.del("counted"); greet(); toast(T().bye); askName(); };

  /* ---------- penunjuk berkilau ---------- */
  // Lapisan popover supaya kilauan kekal di atas dialog yang terbuka.
  const fx = $("#fx"), spot = $("#spot"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const raise = () => { if (!fx.showPopover) { fx.removeAttribute("popover"); return; } if (fx.matches(":popover-open")) fx.hidePopover(); fx.showPopover(); };
  function spark(x, y, far, size) {
    if (calm.matches || fx.childElementCount > 60) return;
    const s = el("i", { className: "spark" }), a = Math.random() * 6.283, r = far * (.4 + Math.random() * .6);
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--s:${size * (.6 + Math.random() * .6)}px`;
    fx.append(s); setTimeout(() => s.remove(), 700);
  }
  function aim(e) {
    const b = e.target.closest && e.target.closest("button, a"); if (!b) return null;
    const r = b.getBoundingClientRect(); b.style.setProperty("--mx", e.clientX - r.left + "px"); b.style.setProperty("--my", e.clientY - r.top + "px"); return b;
  }
  let last = 0;
  document.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    aim(e); spot.style.opacity = 1; spot.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
    if (e.timeStamp - last > 70) { last = e.timeStamp; spark(e.clientX, e.clientY, 26, 9); }
  }, { passive: true });
  document.addEventListener("pointerover", e => { if (e.target.tagName === "IFRAME") spot.style.opacity = 0; });
  root.addEventListener("pointerleave", () => spot.style.opacity = 0);
  document.addEventListener("pointerdown", e => {
    const b = aim(e); if (!b) return;
    for (let i = 0; i < 9; i++) spark(e.clientX, e.clientY, 52, 13);
    b.classList.remove("kilau"); void b.offsetWidth; b.classList.add("kilau"); setTimeout(() => b.classList.remove("kilau"), 650);
  }, { passive: true });
  raise();
  new MutationObserver(ms => { if (ms.some(m => m.target.tagName === "DIALOG" && m.target.open)) raise(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });

  setMood(root.dataset.mood, true); applyLang(); loadRemote();
  if (!name) askName();
})();
