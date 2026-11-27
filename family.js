// Family page: Santa guides each person from picking their tag to pulling a name from his sack.
(async function () {
  "use strict";
  const S = Santa, $ = S.$;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  let me = null, busy = false;

  // ---------- artwork ----------
  const SANTA_SVG = `
<svg viewBox="0 0 200 200" aria-hidden="true">
  <path d="M34 200C38 172 64 158 100 158s62 14 66 42z" fill="#c8202f"/>
  <path d="M94 160h12v40H94z" fill="#fff"/>
  <g class="arm">
    <path d="M150 178c10-16 16-30 20-44" stroke="#c8202f" stroke-width="17" stroke-linecap="round" fill="none"/>
    <rect x="159" y="130" width="22" height="9" rx="4.5" fill="#fff" transform="rotate(-15 170 134)"/>
    <circle cx="173" cy="119" r="11" fill="#2f7356"/>
    <ellipse cx="163" cy="117" rx="4" ry="6.5" fill="#2f7356" transform="rotate(-30 163 117)"/>
  </g>
  <path d="M58 96C58 52 98 30 134 40c22 6 36 26 38 48l-12 2c-4-18-14-28-24-30 4 14 7 26 6 36z" fill="#c8202f"/>
  <path d="M136 60c4 14 7 26 6 36h-8c0-10-2-22-6-34z" fill="#a3172a" opacity=".5"/>
  <circle cx="166" cy="92" r="11" fill="#fff"/>
  <circle cx="100" cy="112" r="36" fill="#f6c9a6"/>
  <path d="M62 112c-6 32 10 62 38 72 28-10 44-40 38-72-8 18-22 26-38 26s-30-8-38-26z" fill="#fff"/>
  <g fill="#fff"><circle cx="64" cy="132" r="8"/><circle cx="70" cy="152" r="9"/><circle cx="84" cy="169" r="10"/><circle cx="100" cy="177" r="10"/><circle cx="116" cy="169" r="10"/><circle cx="130" cy="152" r="9"/><circle cx="136" cy="132" r="8"/></g>
  <g fill="#ece4da"><circle cx="86" cy="158" r="4"/><circle cx="112" cy="162" r="4"/><circle cx="100" cy="150" r="3"/></g>
  <rect x="54" y="84" width="92" height="20" rx="10" fill="#fff"/>
  <path d="M80 107q7-5 14 0M106 107q7-5 14 0" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none"/>
  <g class="eyes"><ellipse cx="87" cy="114" rx="3.6" ry="4.6" fill="#3a2418"/><ellipse cx="113" cy="114" rx="3.6" ry="4.6" fill="#3a2418"/><circle cx="88.3" cy="112.4" r="1.2" fill="#fff"/><circle cx="114.3" cy="112.4" r="1.2" fill="#fff"/></g>
  <circle cx="76" cy="125" r="8" fill="#f08f86" opacity=".6"/><circle cx="124" cy="125" r="8" fill="#f08f86" opacity=".6"/>
  <ellipse class="mouth" cx="100" cy="142" rx="6" ry="3.5" fill="#7a1d22"/>
  <path d="M100 132c-7-8-23-7-28 3 8 6 22 5 28-1 6 6 20 7 28 1-5-10-21-11-28-3z" fill="#fff" stroke="#e6ddd2"/>
  <circle cx="100" cy="126" r="7" fill="#ef9f86"/>
  <g class="tutu">
    <path d="M26 202Q38 182 58 190q13-11 28 0 14-11 28 0 14-11 28 0 20-8 32 12z" fill="#ff7ac0"/>
    <path d="M36 202q12-13 28-7 14-9 28 0 14-9 28 0 14-9 28 0 14-6 20 7z" fill="#ffb3da"/>
    <g fill="#fff"><circle cx="60" cy="196" r="1.6"/><circle cx="92" cy="193" r="1.6"/><circle cx="124" cy="196" r="1.6"/><circle cx="148" cy="193" r="1.6"/></g>
  </g>
</svg>`;

  const SACK_SVG = `
<svg viewBox="0 0 200 200" aria-hidden="true">
  <rect x="42" y="84" width="116" height="100" rx="8" fill="#ff4fa3"/>
  <rect x="122" y="84" width="36" height="100" rx="8" fill="#b31f6a" opacity=".35"/>
  <g fill="#fff" opacity=".4" font-family="serif" font-size="20"><text x="54" y="112">♪</text><text x="126" y="122">♫</text><text x="62" y="168">♫</text><text x="132" y="170">♪</text></g>
  <rect x="92" y="84" width="16" height="100" fill="#f5c84c"/>
  <g class="lid">
    <rect x="34" y="66" width="132" height="26" rx="6" fill="#ff7ac0"/>
    <rect x="92" y="66" width="16" height="26" fill="#f5c84c"/>
    <path d="M100 66C80 36 58 48 76 66zM100 66c20-30 42-18 24 0z" fill="#f5c84c"/>
    <path d="M100 66C86 46 72 52 80 64zM100 66c14-20 28-14 20-2z" fill="#c9952a" opacity=".5"/>
    <circle cx="100" cy="64" r="7" fill="#c9952a"/>
  </g>
</svg>`;

  // ---------- sound (synthesised, no files) ----------
  const Sound = {
    on: S.store.get("santa-sound", true),
    ctx: null,
    ready() {
      if (!this.on) return null;
      try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === "suspended") this.ctx.resume(); } catch (_) { return null; }
      return this.ctx;
    },
    bell(freq, at, dur = 0.9, vol = 0.18) {
      const c = this.ready(); if (!c) return;
      const t = c.currentTime + at;
      for (const [mult, v] of [[1, vol], [2.76, vol * 0.35], [5.4, vol * 0.12]]) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = freq * mult;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    ding() { this.bell(1760, 0, 0.6, 0.12); this.bell(2217, 0.07, 0.6, 0.08); },
    shake(seconds = 1.6) {
      const c = this.ready(); if (!c) return;
      const len = Math.floor(c.sampleRate * 0.05), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      for (let t = 0; t < seconds; t += 0.11) {
        const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        src.buffer = buf; f.type = "bandpass"; f.frequency.value = 6500 + Math.random() * 2500; f.Q.value = 3;
        g.gain.value = 0.35; src.connect(f).connect(g).connect(c.destination); src.start(c.currentTime + t + Math.random() * 0.03);
      }
    },
    kick(at) {
      const c = this.ready(); if (!c) return;
      const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.25);
    },
    hat(at) {
      const c = this.ready(); if (!c) return;
      const len = Math.floor(c.sampleRate * 0.04), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; f.type = "highpass"; f.frequency.value = 7000; g.gain.value = 0.25;
      src.connect(f).connect(g).connect(c.destination); src.start(c.currentTime + at);
    },
    jingle() { // "Jingle Bells" (public domain, 1857) over a four-on-the-floor beat
      const E = 659.3, G = 784, C = 523.3, D = 587.3, q = 0.24;
      for (let b = 0; b < 8; b++) { this.kick(b * q * 2); this.hat(b * q * 2 + q); }
      [[E, 0], [E, 1], [E, 2], [E, 4], [E, 5], [E, 6], [E, 8], [G, 9], [C, 10.5], [D, 11], [E, 12]]
        .forEach(([f, beat]) => this.bell(f, beat * q, beat === 12 ? 1.6 : 0.5, 0.15));
    },
    toggle() { this.on = !this.on; S.store.set("santa-sound", this.on); return this.on; }
  };

  // ---------- effects ----------
  function lights() {
    const box = $("#lights"), w = Math.max(320, innerWidth), gap = 26, n = Math.ceil(w / gap);
    const colors = ["#fff1c4", "#f5c84c", "#ff7ac0"];
    let bulbs = "";
    for (let i = 0; i <= n; i++) {
      const x = i * gap + 6, c = colors[i % 3];
      bulbs += `<g class="bulb" style="animation-delay:${i % 2 ? "-0.6s" : "0s"}"><circle cx="${x}" cy="10" r="8" fill="${c}" opacity=".25"/><circle cx="${x}" cy="10" r="4" fill="${c}"/></g>`;
    }
    box.innerHTML = `<svg viewBox="0 0 ${w} 22" preserveAspectRatio="none">${bulbs}</svg>`;
  }

  function notes() {
    if (reduced) return;
    const box = $("#notes"), glyphs = ["♪", "♫", "♩", "♬"];
    for (let i = 0; i < 12; i++) {
      box.append(S.el("span", { style: `left:${5 + Math.random() * 90}%;font-size:${16 + Math.random() * 16}px;animation-duration:${14 + Math.random() * 10}s;animation-delay:-${Math.random() * 24}s` }, glyphs[i % 4]));
    }
  }

  function sparkle(fromEl) {
    if (reduced) return;
    const r = fromEl.getBoundingClientRect();
    const sp = S.el("span", { class: "sparkle", style: `left:${r.left + r.width * (0.3 + Math.random() * 0.4)}px;top:${r.top + r.height * 0.25}px;--dx:${(Math.random() - 0.5) * 140}px;--dy:${-40 - Math.random() * 90}px;font-size:${12 + Math.random() * 14}px` }, ["♪", "♫", "✦", "✧"][Math.floor(Math.random() * 4)]);
    $("#fx").append(sp);
    setTimeout(() => sp.remove(), 1000);
  }

  function confetti(fromEl, count = 110) {
    if (reduced) return;
    const r = fromEl.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const colors = ["#ff4fa3", "#f5c84c", "#3ee6d2", "#fff6ea", "#b38cff", "#ff7ac0"];
    const parts = [];
    for (let i = 0; i < count; i++) {
      const size = 6 + Math.random() * 7, round = Math.random() < 0.3;
      const el = S.el("i", { class: "confetti", style: `width:${size}px;height:${round ? size : size * 0.45}px;background:${colors[i % colors.length]};border-radius:${round ? "50%" : "2px"}` });
      $("#fx").append(el);
      const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 9;
      parts.push({ el, x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 7, rot: Math.random() * 360, vr: (Math.random() - 0.5) * 20 });
    }
    const start = performance.now();
    (function step(now) {
      const t = now - start;
      for (const p of parts) {
        p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        p.el.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.rot}deg)`;
        p.el.style.opacity = t > 1800 ? Math.max(0, 1 - (t - 1800) / 700) : 1;
      }
      if (t < 2500) requestAnimationFrame(step); else parts.forEach((p) => p.el.remove());
    })(start);
  }

  // Santa speaks: the bubble types out the line while his mouth moves.
  let sayToken = 0;
  async function say(text) {
    const me = ++sayToken, bubble = $("#bubble"), santa = $("#santa");
    $("#said").textContent = text;
    bubble.replaceChildren(); bubble.style.animation = "none"; void bubble.offsetWidth; bubble.style.animation = "";
    const parts = text.split(/(Ho ho ho!)/).filter(Boolean);
    santa.classList.add("talking");
    for (const part of parts) {
      const span = S.el("span", { class: part === "Ho ho ho!" ? "hoho" : "" });
      bubble.append(span);
      if (reduced) { span.textContent = part; continue; }
      for (const ch of part) {
        if (me !== sayToken) return;
        span.textContent += ch;
        await new Promise((r) => setTimeout(r, ch === " " ? 18 : 26));
      }
    }
    if (me === sayToken) santa.classList.remove("talking");
  }

  // ---------- page ----------
  $("#santa").innerHTML = SANTA_SVG;
  $("#sack").innerHTML = SACK_SVG;
  lights(); addEventListener("resize", () => { clearTimeout(lights.t); lights.t = setTimeout(lights, 200); });
  notes();
  S.snow();

  const soundBtn = $("#sound");
  const paintSound = () => { soundBtn.textContent = Sound.on ? "🔔" : "🔕"; soundBtn.setAttribute("aria-label", Sound.on ? "Sound on" : "Sound off"); };
  paintSound();
  soundBtn.addEventListener("click", () => { Sound.toggle(); paintSound(); Sound.ding(); });

  const SANTA_LINES = ["Ho ho ho! Five, six, seven, eight!", "Ho ho ho! Point those toes!", "Ho ho ho! Nice moves!", "Ho ho ho! From the top, everyone!", "Ho ho ho! Jazz hands!"];
  $("#santa").addEventListener("click", () => {
    const s = $("#santa"); s.classList.remove("jolly"); void s.offsetWidth; s.classList.add("jolly");
    Sound.bell(523.3, 0, 0.5, 0.12); Sound.bell(392, 0.15, 0.6, 0.12);
    if (busy) return;
    say(SANTA_LINES[Math.floor(Math.random() * SANTA_LINES.length)]);
  });

  const show = (id) => ["open", "pick", "drawStep"].forEach((s) => $("#" + s).classList.toggle("hidden", s !== id));

  let fam = null;
  try {
    const res = await fetch("family.json?" + Date.now(), { cache: "no-store" });
    if (res.ok) fam = await res.json();
    else if (res.status !== 404) throw new Error(res.status);
  } catch (_) {
    say("Oh dear, the stage crew can't find the list. Try refreshing the page!");
    return;
  }
  if (fam && fam.title) { $("#title").textContent = fam.title; document.title = fam.title; }
  const names = fam ? fam.people.map((p) => p.name) : [];
  const sorted = names.slice().sort((a, b) => a.localeCompare(b));

  function tagEl(name, i, opts = {}) {
    const tilt = [-2.2, 1.6, -0.8, 2, -1.4][i % 5];
    const btn = S.el(opts.small ? "div" : "button", Object.assign({ class: "tag" + (opts.small ? " small" : ""), style: `--tilt:${tilt}deg;--i:${i}` }, opts.small ? {} : { type: "button" }),
      S.el("span", { class: "tag-body" }, S.el("span", { class: "hand" }, name), opts.done ? S.el("span", { class: "done" }, "✓ drawn") : ""));
    return S.el("div", { class: "tag-wrap", style: `--i:${i}` }, btn);
  }

  // The hat is still open: show who's in so far.
  if (!fam || !fam.drawn) {
    $("#soFar").replaceChildren(...sorted.map((n, i) => tagEl(n, i, { small: true })));
    show("open");
    say(names.length
      ? `Ho ho ho! The show hasn't started yet. ${names.length} ${names.length === 1 ? "dancer has" : "dancers have"} signed up so far. Come back once the whole class is in!`
      : "Ho ho ho! The show hasn't started yet. Come back soon!");
    return;
  }

  const meKey = "santa-me:" + fam.id;

  // ---- The lock: once someone draws on this phone, the phone belongs to them for this draw.
  // Kept in both localStorage and a cookie; whichever survives restores the other.
  const lockKey = "santa-lock:" + fam.id;
  const cookieName = "santa_lock_" + fam.id;
  const cookiePath = new URL(".", location.href).pathname;
  function readCookie() {
    const m = document.cookie.match(new RegExp("(?:^|; )" + cookieName + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }
  function setLock(name) {
    S.store.set(lockKey, name);
    document.cookie = `${cookieName}=${encodeURIComponent(name)}; max-age=${60 * 60 * 24 * 400}; path=${cookiePath}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  }
  function clearLock() {
    try { localStorage.removeItem(lockKey); } catch (_) {}
    document.cookie = `${cookieName}=; max-age=0; path=${cookiePath}`;
  }
  function getLock() {
    const name = S.store.get(lockKey, "") || readCookie();
    if (name && names.includes(name)) { setLock(name); return name; }
    return "";
  }
  let lock = getLock();

  // ---- Shared marks: who has drawn, on any phone. Taken tags are crossed out for everyone.
  let taken = {};            // name -> true once drawn anywhere
  let allowTaken = false;    // set by the organiser's unlock link: lets a crossed-out tag be picked once
  async function refreshMarks() {
    const got = await S.marks.all(fam.id, names);
    for (const n of names) if (got[n] !== null) taken[n] = got[n];
    paintTaken();
  }
  function paintTaken() {
    for (const btn of document.querySelectorAll("#tags .tag")) {
      const n = btn.dataset.name, isTaken = !!taken[n] && !allowTaken;
      btn.classList.toggle("taken", isTaken);
      btn.setAttribute("aria-disabled", isTaken);
      btn.setAttribute("aria-label", isTaken ? `${n}, already drawn` : n);
      const stamp = btn.querySelector(".stamp");
      if (isTaken && !stamp) btn.querySelector(".tag-body").append(S.el("span", { class: "stamp", "aria-hidden": "true" }, "Drawn"));
      if (!isTaken && stamp) stamp.remove();
    }
    const left = names.filter((n) => !taken[n]).length;
    const anyTaken = names.some((n) => taken[n]);
    $("#leftCount").textContent = anyTaken ? (left ? `${left} of ${names.length} still to draw` : "Everyone has drawn! 🎉") : "";
  }
  let marksTimer = null;
  let confirmedTaken = null;   // a crossed-out name this phone has confirmed is really them (new phone)

  // "Are you sure?" card for picking a crossed-out name. Resolves true (continue) or false (go back).
  function askSure(name) {
    return new Promise((resolve) => {
      const close = (ok) => { document.removeEventListener("keydown", onKey); box.classList.add("closing"); setTimeout(() => box.remove(), 180); resolve(ok); };
      const onKey = (e) => { if (e.key === "Escape") close(false); };
      const yes = S.el("button", { class: "btn gold", type: "button", onclick: () => close(true) }, `Yes, I'm ${name}`);
      const no = S.el("button", { class: "btn ghost", type: "button", onclick: () => close(false) }, "Go back");
      const box = S.el("div", { class: "confirm", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "confirmTitle", "aria-describedby": "confirmBody" },
        S.el("div", { class: "confirm-card" },
          S.el("h2", { id: "confirmTitle" }, `Are you sure you're ${name}?`),
          S.el("div", { id: "confirmBody" },
            S.el("p", {}, `${name} has already drawn on another phone. If you continue, this phone will show ${name}'s ticket and stay locked to ${name}.`),
            S.el("p", { class: "warn" }, "You won't be able to select a different name after.")),
          S.el("div", { class: "confirm-actions" }, yes, no)));
      box.addEventListener("click", (e) => { if (e.target === box) close(false); });
      document.body.append(box); document.addEventListener("keydown", onKey);
      no.focus();   // the safe choice has focus, so a stray Enter doesn't lock the phone
    });
  }

  function goPick() {
    if (lock) { goLocked(); return; }
    confirmedTaken = null;
    me = null; S.store.set(meKey, "");
    $("#tags").replaceChildren(...sorted.map((n, i) => {
      const wrap = tagEl(n, i);
      const btn = wrap.firstChild;
      btn.dataset.name = n;
      btn.setAttribute("aria-label", n);
      btn.addEventListener("click", () => {
        if (btn.classList.contains("taken")) {
          Sound.bell(330, 0, 0.4, 0.1);
          askSure(n).then((ok) => {
            if (!ok) { say("Ho ho ho! No problem. Find your own ticket and give it a tap."); return; }
            confirmedTaken = n;
            Sound.ding();
            btn.classList.add("picked");
            setTimeout(() => { history.pushState({ s: "draw" }, ""); goDraw(n); }, reduced ? 0 : 380);
          });
          return;
        }
        Sound.ding();
        btn.classList.add("picked");
        setTimeout(() => { history.pushState({ s: "draw" }, ""); goDraw(n); }, reduced ? 0 : 380);
      });
      return wrap;
    }));
    paintTaken();
    show("pick");
    say(names.some((n) => taken[n])
      ? "Ho ho ho! Welcome to the Secret Santa recital! Find your ticket. Crossed-out tickets have already drawn. New phone? You can still tap yours."
      : "Ho ho ho! Welcome to the Secret Santa recital! Find your ticket and give it a tap.");
    refreshMarks();
    clearInterval(marksTimer);
    marksTimer = setInterval(() => { if (!$("#pick").classList.contains("hidden")) refreshMarks(); }, 20000);
  }

  function goDraw(name) {
    if (lock && name !== lock) { goLocked(); return; }
    me = name; busy = false;
    S.store.set(meKey, name);
    $("#notMe").textContent = `Not ${name}?`;
    $("#notMe").classList.toggle("hidden", !!lock);
    $("#lockNote").classList.toggle("hidden", !lock);
    $("#lockNote").textContent = `🔒 This phone is ${name}'s`;
    $("#sack").className = "sack"; $("#sack").disabled = false;
    $("#bigtag").classList.add("hidden"); $("#bigtag").classList.remove("pop");
    $("#from").textContent = name; $("#to").textContent = ""; $("#to").className = "val";
    $("#seal").classList.remove("on");
    $("#before").classList.remove("hidden");
    $("#after").classList.add("hidden");
    $("#drawBtn").disabled = false;
    const back = !!lock || confirmedTaken === name;
    $("#drawBtn").textContent = back ? "Peek at my ticket" : "💃 Shake the gift box";
    show("drawStep");
    window.scrollTo({ top: 0 });
    say(back
      ? `Welcome back, ${name}! Your ticket is safe in my gift box. Tap to peek at it again.`
      : `Hi ${name}! Give my gift box a shake and see who you're the Secret Santa for. No peeking!`);
  }

  // A locked phone always opens on its owner's tag, already showing.
  function goLocked() {
    goDraw(lock);
    draw({ quiet: true });
    // A phone locked before marks existed (or while the service was down) records its owner now.
    S.marks.get(fam.id, lock).then((m) => { if (m === false) S.marks.hit(fam.id, lock); });
  }

  function showFacts() {
    const facts = $("#facts"); facts.replaceChildren();
    if (fam.budget) facts.append(S.el("span", { class: "chip" }, "🎁 Budget " + fam.budget));
    if (fam.date) facts.append(S.el("span", { class: "chip" }, "📅 " + S.formatDate(fam.date)));
    $("#note").textContent = fam.note || "";
    $("#note").classList.toggle("hidden", !fam.note);
  }

  // ---- Wishlists (Firebase): read your recipient's, write your own. Only on a phone locked to you.
  const wishCfg = fam.wishlist;
  const wishOn = !!(S.wish && S.wish.ok(wishCfg));
  let wishTimer = null, wishSaved = "";
  async function loadTheirs(recipient) {
    const box = $("#theirWish");
    try {
      const w = await S.wish.read(wishCfg, fam.id, recipient);
      box.classList.toggle("empty", !w.items.trim());
      box.textContent = w.items.trim() || `${recipient} hasn't written a wishlist yet. Check back later!`;
    } catch (_) { if (!box.textContent) { box.classList.add("empty"); box.textContent = "Couldn't load the wishlist right now."; } }
  }
  async function showWishlists(recipient) {
    if (!wishOn || !lock || lock !== me) return;
    $("#wishBox").classList.remove("hidden");
    $("#theirTitle").textContent = `🎁 ${recipient}'s wishlist`;
    loadTheirs(recipient);
    clearInterval(wishTimer);
    wishTimer = setInterval(() => { if (!$("#wishBox").offsetParent) return; loadTheirs(recipient); }, 30000);
    const mine = $("#myWish"), status = $("#wishStatus");
    if (mine.dataset.loadedFor !== me) {
      mine.value = ""; status.textContent = "Loading…"; mine.disabled = true;
      try {
        const w = await S.wish.read(wishCfg, fam.id, me);
        mine.value = wishSaved = w.items;
        mine.dataset.loadedFor = me;
        mine.disabled = w.exists && !w.mine;
        status.textContent = w.exists && !w.mine ? "This wishlist was started on another phone, so it can only be changed there." : (w.items ? "Saved ✓" : "");
      } catch (_) { mine.disabled = false; status.textContent = "Couldn't load your wishlist right now."; }
    }
  }
  $("#myWish").addEventListener("input", () => {
    $("#wishStatus").textContent = $("#myWish").value === wishSaved ? "Saved ✓" : `Not saved yet · ${$("#myWish").value.length}/${S.wish ? S.wish.MAX : 600}`;
  });
  $("#saveWish").addEventListener("click", async () => {
    const btn = $("#saveWish"), status = $("#wishStatus"), text = $("#myWish").value.trim();
    btn.disabled = true; status.textContent = "Saving…";
    try {
      await S.wish.write(wishCfg, fam.id, me, text);
      wishSaved = $("#myWish").value = text;
      status.textContent = "Saved ✓ Your Secret Santa can see it.";
      Sound.ding();
    } catch (e) {
      status.textContent = e.message || "Couldn't save. Try again.";
      if (e.code === "owned") $("#myWish").disabled = true;
    }
    btn.disabled = false;
  });

  async function draw(opts = {}) {
    if (busy) return;
    const token = fam.drawn.draws[me];
    if (!token) { say("Hmm, your name isn't on my list this year. Ask your teacher!"); return; }
    busy = true;
    if (!lock && !allowTaken && confirmedTaken !== me) {
      // The list may be a few seconds old: check again that nobody drew as this person.
      $("#drawBtn").disabled = true;
      const already = await S.marks.get(fam.id, me);
      $("#drawBtn").disabled = false;
      if (already) {
        taken[me] = true;
        busy = false;
        if (!(await askSure(me))) { say("Ho ho ho! No problem. Find your own ticket and give it a tap."); return; }
        confirmedTaken = me;
        return draw(opts);
      }
    }
    const again = !!lock || confirmedTaken === me;
    const recipient = S.unscramble(token);
    if (!lock) {                       // first draw on this phone: lock it to this person
      lock = me; setLock(me); allowTaken = false;
      taken[me] = true; S.marks.hit(fam.id, me);
      $("#notMe").classList.add("hidden");
      $("#lockNote").textContent = `🔒 This phone is ${me}'s`;
      $("#lockNote").classList.remove("hidden");
      history.replaceState({ s: "draw" }, "");
    }
    $("#drawBtn").disabled = true; $("#sack").disabled = true;
    const sack = $("#sack"), tag = $("#bigtag"), to = $("#to");

    if (!again) {
      say("Shimmy, shimmy, shake…");
      sack.classList.add("shake");
      Sound.shake(1.6);
      const sp = reduced ? 0 : setInterval(() => sparkle(sack), 90);
      await wait(1700);
      clearInterval(sp);
      sack.classList.remove("shake");
    }
    sack.classList.add("gone");
    await wait(opts.quiet ? 0 : 300);
    $("#before").classList.add("hidden");
    tag.classList.remove("hidden"); tag.classList.add("pop");

    if (!again && !reduced) {
      const others = names.filter((n) => n !== me);
      const seq = []; while (seq.length < 14) seq.push(...S.shuffle(others));
      await wait(500);
      let delay = 50;
      for (let i = 0; i < 14; i++) { to.className = "val spin"; to.textContent = seq[i]; await wait(delay); delay *= 1.16; }
    }
    to.className = "val final"; to.textContent = recipient;
    await wait(again ? 500 : 900);
    $("#seal").classList.add("on");
    showFacts();
    showWishlists(recipient);
    $("#after").classList.remove("hidden");
    if (!again) {
      confetti(tag);
      Sound.jingle();
      const s = $("#santa"); s.classList.remove("jolly"); void s.offsetWidth; s.classList.add("jolly");
      say(`Ho ho ho! ${me}, you're ${recipient}'s Secret Santa! Shh… keep it under your tutu.${wishOn ? " Peek at their wishlist below!" : ""}`);
    } else if (opts.quiet) {
      say(`Welcome back, ${me}! Here's your ticket. Shh… it's still our secret.`);
    } else {
      Sound.ding();
      say("There it is! Remember, it's a secret.");
    }
    busy = false;
  }

  $("#drawBtn").addEventListener("click", () => draw());
  $("#sack").addEventListener("click", () => draw());
  $("#notMe").addEventListener("click", () => { if (!lock) goPick(); });
  $("#done").addEventListener("click", () => {
    goDraw(me);
    say(`Bravo, ${me}! Pop back any time to peek at your ticket.`);
  });

  // Browser back/forward: a locked phone stays on its owner's tag; otherwise back returns to the tags.
  addEventListener("popstate", () => {
    if (busy) return;
    if (lock) goLocked();
    else if (history.state && history.state.s === "draw" && me) goDraw(me);
    else goPick();
  });

  // The organiser's unlock link (for a phone shared between people): ?unlock=<code>
  const params = new URLSearchParams(location.search);
  let unlocked = false;
  if (params.has("unlock")) {
    if (params.get("unlock") === await S.unlockCode(fam.id)) {
      clearLock(); lock = ""; S.store.set(meKey, ""); unlocked = true; allowTaken = true;
    }
    history.replaceState(null, "", location.pathname);
  }

  // Know who has drawn before showing the tags (but don't wait long if the service is slow).
  if (!lock) await Promise.race([refreshMarks(), new Promise((r) => setTimeout(r, 2500))]);

  history.replaceState({ s: "start" }, "");
  if (lock) goLocked();
  else {
    const remembered = S.store.get(meKey, "");
    if (!unlocked && remembered && names.includes(remembered)) { history.pushState({ s: "draw" }, ""); goDraw(remembered); }
    else goPick();
  }
  if (unlocked) say("Ho ho ho! This phone is unlocked. Who's up next? Tap your ticket. (Crossed-out tickets can be picked this once.)");
})();
