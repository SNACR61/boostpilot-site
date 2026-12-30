/* ===== SETTINGS: fill these in ===== */
const SETTINGS = {
  DISCORD: "https://discord.gg/R9htBDcbKC",   // e.g. "https://discord.gg/xxxx" (Discord links stay hidden while empty)
  CHECKOUT: "https://panel.boostpilot.pro/kayit",  // purchase / install URL for "Get started" (falls back to #pricing)
  SHOP_NAME: "BoostPilot", // sample shop name shown in the storefront preview
  API: "https://api.boostpilot.pro", // panel API; until the VDS is up the fetch fails and static pricing shows
  STATS_MIN: 100, // live counters show once this many offers were sent
  WINS_MIN: 20, // ...and this many were won; a 5-win record would hurt more than it sells
  PANEL: "https://panel.boostpilot.pro/kayit", // where a new seller creates the account
};
/* ==================================== */

(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- sample price data (illustrative, not real prices) ---------- */
  const TIERS = ["Iron", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Ascendant", "Immortal", "Radiant"];
  const STEP = [4, 6, 9, 14, 22, 34, 55, 120];
  const price = (a, b, duo) => {
    let s = 0;
    for (let i = a; i < b; i++) s += STEP[i];
    return Math.round(s * (duo ? 0.9 : 1));
  };

  function tweenNum(el, to, ms = 900) {
    if (reduced) { el.textContent = to; return; }
    const t0 = performance.now();
    (function f(t) {
      const k = Math.min(1, (t - t0) / ms);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* ---------- settings-driven content ---------- */
  const startHref = SETTINGS.CHECKOUT || SETTINGS.DISCORD || "#pricing";
  $$("[data-start]").forEach((a) => {
    a.href = startHref;
    if (/^https?:/.test(startHref)) { a.target = "_blank"; a.rel = "noopener"; }
  });
  if (SETTINGS.DISCORD) $$("[data-discord]").forEach((a) => { a.href = SETTINGS.DISCORD; a.target = "_blank"; a.rel = "noopener"; a.hidden = false; });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));


  /* plan cards; same numbers as packages/core/src/billing.ts, used while the API is out of reach */
  const PLANS = {
    options: [
      { id: "c-week", plan: "standard", days: 7, usdCents: 500 }, { id: "c-month", plan: "standard", days: 30, usdCents: 1500 }, { id: "c-quarter", plan: "standard", days: 90, usdCents: 4000 },
      { id: "week", plan: "pro", days: 7, usdCents: 600 }, { id: "month", plan: "pro", days: 30, usdCents: 2000 }, { id: "quarter", plan: "pro", days: 90, usdCents: 5000 },
    ],
    founder: { spots: 15, prices: { month: 1500, quarter: 3750, "c-month": 1125, "c-quarter": 3000 }, left: 15 },
  };
  const usd = (c) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;
  const NAME = { "c-week": "Client · 1 week", "c-month": "Client · 1 month", "c-quarter": "Client · 3 months", week: "24/7 · 1 week", month: "24/7 · 1 month", quarter: "24/7 · 3 months" };
  const PACKAGES = [
    { plan: "standard", title: "Client", lead: "The extension sends offers while your PC and Chrome are on.", perks: ["Every bot feature", "Runs in your own browser"] },
    { plan: "pro", title: "24/7 Server", lead: "Everything in Client, and our server keeps sending with your PC off.", perks: ["Every bot feature", "24/7 server mode: PC can be off"] },
  ];
  // FAQ structured data from the visible answers, so the two never drift apart
  const faqLd = document.createElement("script");
  faqLd.type = "application/ld+json";
  faqLd.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [...document.querySelectorAll("#faq details")].map((d) => ({ "@type": "Question", name: d.querySelector("summary").textContent, acceptedAnswer: { "@type": "Answer", text: d.querySelector("div").textContent } })) });
  document.head.append(faqLd);
  // the sale ends at midnight Istanbul time: name the last full day
  const saleEnd = (sale) => new Date(Date.parse(sale.until) - 1).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Europe/Istanbul" });
  const planCards = (options, founder, button, sale) => PACKAGES.map((pk) => {
    const own = options.filter((o) => (o.plan || "pro") === pk.plan);
    if (!own.length) return "";
    const month = own.find((o) => o.days === 30);
    const cards = own.map((o) => {
      const sc = sale ? sale.prices[o.id] : undefined, onSale = sc !== undefined;
      const fc = !onSale && founder && founder.left > 0 ? founder.prices[o.id] : undefined, f = fc !== undefined;
      const save = month && o.days > month.days ? Math.round((1 - o.usdCents / (month.usdCents * o.days / month.days)) * 100) : 0;
      const price = onSale ? `${usd(sc)}<span class="mute tiny"> / ${o.days} days, normally <s>${usd(o.usdCents)}</s></span>` : f ? `${usd(fc)}<span class="mute tiny"> first ${o.days === 30 ? "month" : "3 months"}, then ${usd(o.usdCents)}</span>` : `${usd(o.usdCents)}<span class="mute tiny"> / ${o.days} days</span>`;
      const tag = onSale ? `<span class="badge">${esc(sale.name)}: ${Math.round((1 - sc / o.usdCents) * 100)}% off until ${saleEnd(sale)}</span>` : f ? `<span class="badge">Founder price: ${founder.left} of ${founder.spots} spots left</span>` : save > 0 ? `<span class="badge">Save ${save}%</span>` : "";
      return `<article class="plan glass">${tag}<h3>${esc(NAME[o.id] || o.label)}</h3><div class="p">${price}</div><ul><li>About ${usd(Math.round((onSale ? sc : f ? fc : o.usdCents) / o.days))} a day</li>${pk.perks.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${button(o)}</article>`;
    }).join("");
    return `<div class="plan-group"><h3 class="plan-group__title">${esc(pk.title)}</h3><p class="mute">${esc(pk.lead)}</p><div class="plans">${cards}</div></div>`;
  }).join("");
  // API down: same cards, the button leads to the free trial
  const pricingStatic = () => {
    $("#plans").innerHTML = planCards(PLANS.options, PLANS.founder, () => `<a class="btn btn-primary" href="${esc(startHref)}"${/^https?:/.test(startHref) ? ' target="_blank" rel="noopener"' : ""}>Start free trial</a>`);
  };
  initCheckout().catch(pricingStatic);

  /* ---------- nav toggle ---------- */
  const tog = $("#navToggle"), links = $("#navLinks");
  tog.addEventListener("click", () => { const o = links.classList.toggle("open"); tog.setAttribute("aria-expanded", o); });
  links.addEventListener("click", (e) => { if (e.target.closest("a")) { links.classList.remove("open"); tog.setAttribute("aria-expanded", "false"); } });

  /* ---------- hero order card ---------- */
  const EX = [
    { f: 2, t: 3, solo: 1, rr: 42, eta: "2 days", note: "Can you start tonight?" },
    { f: 3, t: 4, solo: 1, rr: 18, eta: "3 days", note: "No rush, just keep it safe." },
    { f: 1, t: 2, solo: 0, rr: 77, eta: "1 day", note: "Duo with my friend, EU evenings." },
    { f: 4, t: 5, solo: 1, rr: 55, eta: "5 days", note: "Which agents do you play?" },
    { f: 5, t: 6, solo: 0, rr: 30, eta: "6 days", note: "Need it before the act ends." },
  ];
  let exI = 0, cardTimer;
  const oc = (id) => $("#" + id);
  async function runCard() {
    const e = EX[exI++ % EX.length];
    oc("ocStatus").textContent = "Request received";
    oc("ocSent").classList.remove("on");
    oc("ocPrice").textContent = "0";
    oc("ocFrom").textContent = TIERS[e.f]; oc("ocTo").textContent = TIERS[e.t];
    oc("ocMode").textContent = e.solo ? "Solo" : "Duo"; oc("ocRR").textContent = e.rr;
    oc("ocEta").textContent = e.eta; oc("ocNote").textContent = `"${e.note}"`;
    if (reduced) { oc("ocPrice").textContent = price(e.f, e.t, !e.solo); oc("ocSent").classList.add("on"); oc("ocStatus").textContent = "Offer sent"; return; }
    await sleep(700);
    oc("ocStatus").textContent = "Pricing from your table";
    tweenNum(oc("ocPrice"), price(e.f, e.t, !e.solo), 1000);
    await sleep(1200);
    oc("ocStatus").textContent = "Offer sent";
    oc("ocSent").classList.add("on");
  }
  function startCard() {
    runCard();
    if (!reduced) cardTimer = setInterval(() => { if (!document.hidden) runCard(); }, 6000);
  }

  /* ---------- price table ---------- */
  let duo = false, pair = [0, 3];
  const tbl = $("#ptable");
  tbl.innerHTML = `<thead><tr><th scope="col"><span class="sr" style="position:absolute;left:-9999px">From / to</span></th>${TIERS.slice(1).map((t, j) => `<th scope="col" data-c="${j + 1}">${t}</th>`).join("")}</tr></thead><tbody>${TIERS.slice(0, 8).map((t, i) => `<tr data-r="${i}"><th scope="row">${t}</th>${TIERS.slice(1).map((_, j) => j + 1 > i ? `<td data-a="${i}" data-b="${j + 1}"></td>` : `<td class="x"></td>`).join("")}</tr>`).join("")}</tbody>`;
  function fillTable() { $$("td[data-a]", tbl).forEach((td) => { td.textContent = price(+td.dataset.a, +td.dataset.b, duo); }); }
  function showPair() {
    $$(".hit", tbl).forEach((n) => n.classList.remove("hit"));
    $$(".rowhit,.colhit", tbl).forEach((n) => n.classList.remove("rowhit", "colhit"));
    const [a, b] = pair;
    $(`td[data-a="${a}"][data-b="${b}"]`, tbl).classList.add("hit");
    $(`tr[data-r="${a}"]`, tbl).classList.add("rowhit");
    $(`th[data-c="${b}"]`, tbl).classList.add("colhit");
    $("#ptFrom").textContent = TIERS[a]; $("#ptTo").textContent = TIERS[b];
    tweenNum($("#ptPrice"), price(a, b, duo), 600);
  }
  function rollPair() {
    const a = Math.floor(Math.random() * 8), b = a + 1 + Math.floor(Math.random() * (8 - a));
    pair = [a, b]; showPair();
  }
  function setMode(d) {
    duo = d; $("#modeSolo").setAttribute("aria-pressed", !d); $("#modeDuo").setAttribute("aria-pressed", d);
    fillTable(); showPair();
  }
  $("#modeSolo").onclick = () => setMode(false);
  $("#modeDuo").onclick = () => setMode(true);
  $("#ptRoll").onclick = rollPair;
  fillTable(); showPair();

  /* ---------- Reads-the-order sequence ---------- */
  let readDone = false;
  async function runRead() {
    if (readDone) return; readDone = true;
    const fs = $$("#parsed .fields .field");
    for (const f of fs) { f.classList.add("on"); if (!reduced) await sleep(260); }
    $("#readOffer").classList.add("on");
    tweenNum($("#readPrice"), price(3, 4, false), 800);
  }

  /* ---------- scene (3D) glue, defensive ---------- */
  let scene = null;
  async function loadScene() {
    await import("./scene.js");
    if (!window.BPScene) throw new Error("BPScene missing");
    await window.BPScene.init($("#bp-canvas"));
    scene = window.BPScene;
  }
  const safe = (fn) => { try { fn(); } catch (e) { /* 3D must never break the page */ } };

  /* ---------- intro ---------- */
  const LINES = [
    ["boostpilot ", "cell online"],
    ["> attaching to your eldorado session ", "ok"],
    ["> loading price table and rules ", "ok"],
    ["> watching for new boost requests ", "ok"],
    ["> ready", ""],
  ];
  const term = $("#terminal");
  async function typeLines(skip) {
    for (const [a, b] of LINES) {
      if (skip.v) break;
      const d = document.createElement("div");
      d.className = "ln"; d.textContent = a;
      if (b) { const s = document.createElement("span"); s.className = "ok"; s.textContent = b; d.append(s); }
      term.append(d); requestAnimationFrame(() => d.classList.add("on"));
      await sleep(380);
    }
  }
  function finishIntro() {
    if (!document.body.classList.contains("is-intro")) return;
    document.body.classList.remove("is-intro");
    $("#intro").classList.add("done");
    document.dispatchEvent(new CustomEvent("bp:intro-done"));
    if (hasGsap) setTimeout(() => ScrollTrigger.refresh(), 150);
    startCard();
  }
  async function runIntro() {
    const skip = { v: false }, skipBtn = $("#introSkip");
    let skipRes; const skipP = new Promise((r) => (skipRes = r));
    skipBtn.onclick = () => { skip.v = true; skipRes(); };
    addEventListener("keydown", (e) => { if (e.key === "Escape") skipBtn.onclick(); });
    if (reduced) { loadScene().catch(() => document.documentElement.classList.add("no-3d")); finishIntro(); return; }

    const lines = typeLines(skip);
    const play = loadScene().then(() => scene.playIntro()).catch(() => { document.documentElement.classList.add("no-3d"); scene = null; });
    // 3D failed: lines finish in ~2s then we close. 3D ok: wait for playIntro, hard cap 9s.
    await Promise.race([skipP, sleep(9000), Promise.all([play, lines])]);
    finishIntro();
  }

  /* ---------- scroll wiring ---------- */
  function setupScroll() {
    const sections = $$("[data-section]");
    if (hasGsap) {
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => scene && safe(() => scene.setScroll(s.progress)) });
      sections.forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 55%", onToggle: (s) => s.isActive && scene && safe(() => scene.setSection(el.dataset.section)) }));
      $$("[data-step]").forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 78%", onEnter: () => el.classList.add("on") }));
      ScrollTrigger.create({ trigger: "#parsed", start: "top 70%", once: true, onEnter: runRead });
      if (!reduced) {
        gsap.set("[data-reveal]", { opacity: 0, y: 28 });
        ScrollTrigger.batch("[data-reveal]", { start: "top 88%", once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.09, overwrite: true }) });
      }
    } else {
      $$("[data-step]").forEach((el) => el.classList.add("on"));
      runRead();
      addEventListener("scroll", () => {
        const p = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
        scene && safe(() => scene.setScroll(p));
      }, { passive: true });
    }
    addEventListener("resize", () => scene && safe(() => scene.resize()));
  }

  // live counters from the API; stay hidden until there is something worth showing
  fetch(`${SETTINGS.API}/api/public/stats`).then((r) => (r.ok ? r.json() : null)).then((s) => {
    if (!s) return;
    // real wins, newest first: game, what was asked, price, how long ago (no seller or buyer names)
    const wins = (s.recentWins || []).filter((w) => w.priceCents && w.at).slice(0, 5);
    if (wins.length && s.ordersWon >= SETTINGS.WINS_MIN) {
      const ago = (iso) => {
        const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
        return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
      };
      const list = $("#liveWinsList");
      wins.forEach((w) => {
        const li = document.createElement("li");
        const what = document.createElement("span");
        what.textContent = `${w.game} · ${w.what}`;
        const price = document.createElement("strong");
        price.className = "mono";
        price.textContent = `$${(w.priceCents / 100).toFixed(2)}`;
        const when = document.createElement("span");
        when.className = "mute tiny";
        when.textContent = ago(w.at);
        li.append(what, price, when);
        list.append(li);
      });
      $("#liveWins").hidden = false;
    }
    if (s.offersSent < SETTINGS.STATS_MIN || s.ordersWon < SETTINGS.WINS_MIN) return;
    $$("[data-stat]").forEach((el) => { el.textContent = Number(s[el.dataset.stat] || 0).toLocaleString("en-US"); });
    $("#liveStats").hidden = false;
  }).catch(() => {});
  $$("[data-shop-name]").forEach((el) => { el.textContent = SETTINGS.SHOP_NAME; });

  /* games ring: spins on its own, drag to turn it, lets go with a little momentum */
  const stage = $(".gring-stage"), ring = $(".gring");
  if (stage && !reduced) {
    // speeds were tuned for 14 tiles; the ring is wider with more, so turn it slower to keep the same tile speed
    const k = 14 / (Number(getComputedStyle(ring).getPropertyValue("--n")) || 14);
    const AUTO = (-360 / 38) * k; // deg per second
    let angle = 0, vel = AUTO, dragging = false, hover = false, lastX = 0, lastT = 0, prev = performance.now();
    const frame = (now) => {
      const dt = Math.min((now - prev) / 1000, 0.05); prev = now;
      if (!dragging) {
        const target = hover ? 0 : AUTO;
        vel += (target - vel) * Math.min(dt * 2.5, 1); // ease from fling speed back to the slow spin
        angle += vel * dt;
      }
      ring.style.setProperty("--a", angle + "deg");
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hover = true; });
    stage.addEventListener("pointerleave", () => { hover = false; });
    stage.addEventListener("pointerdown", (e) => {
      dragging = true; lastX = e.clientX; lastT = e.timeStamp; vel = 0;
      stage.setPointerCapture(e.pointerId); stage.classList.add("drag");
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const d = (e.clientX - lastX) * 0.35 * k, t = Math.max(e.timeStamp - lastT, 1);
      angle += d; vel = (d / t) * 1000; lastX = e.clientX; lastT = e.timeStamp;
    });
    const end = () => { dragging = false; stage.classList.remove("drag"); vel = Math.max(-720 * k, Math.min(720 * k, vel)); };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
  }

  /* dashboard tabs */
  const tabs = $$(".dash-tabs [role=tab]");
  const pick = (t) => tabs.forEach((b) => {
    const on = b === t;
    b.setAttribute("aria-selected", on);
    b.tabIndex = on ? 0 : -1;
    $("#" + b.getAttribute("aria-controls")).hidden = !on;
  });
  tabs.forEach((b, i) => {
    b.addEventListener("click", () => pick(b));
    b.addEventListener("keydown", (e) => {
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1 }[e.key];
      if (n === undefined) return;
      const t = tabs[(n + tabs.length) % tabs.length];
      pick(t); t.focus();
    });
  });

  setupScroll();
  runIntro();

  /* ---------- plans + manual payment checkout (data from the panel API) ---------- */
  async function initCheckout() {
    const res = await fetch(`${SETTINGS.API}/api/public/billing`);
    if (!res.ok) throw new Error(String(res.status));
    const { options, methods, details, founder, sale } = await res.json();
    if (!options.length || !methods.length) return pricingStatic();
    const LABEL = { crypto: "Crypto (USDT, BTC, LTC, ...)", btc: "Bitcoin", eldorado: "Eldorado balance" };
    const REF = { btc: "Transaction ID (TXID)", eldorado: "Eldorado order number or your username" };
    const ERR = {
      unknown_email: `No account with this e-mail. <a href="${esc(SETTINGS.PANEL)}" target="_blank" rel="noopener">Create one first</a>, then notify.`,
      too_many_pending: "You already have 3 notices waiting. We'll approve them soon.",
      too_many_attempts: "Too many tries. Wait a bit and try again.",
      method_unavailable: "This method is closed right now.",
      checkout_failed: "The payment page could not be opened. Try again in a minute.",
      checkout_busy: "Your payment page is being prepared. Try again in a few seconds.",
      invalid_body: "Check the e-mail and the reference.",
    };
    const form = $("#checkout");
    if (new URLSearchParams(location.search).has("paid")) { form.hidden = false; $("#coPlan").textContent = "your plan"; $("#coMsg").textContent = "Thanks! Once the payment confirms, your plan is extended. Check the Account page in the panel."; $("#coMsg").className = "co-msg ok"; }
    let plan = null, method = methods[0];

    $("#plans").innerHTML = planCards(options, founder, (o) => `<button class="btn btn-primary" type="button" data-plan="${esc(o.id)}">Buy ${esc(NAME[o.id] || o.label)}</button>`, sale);
    // the server decides who gets the founder price; a renewal pays the normal price
    const isFounder = () => founder && founder.left > 0 && founder.prices[plan.id] !== undefined;
    const salePrice = () => sale ? sale.prices[plan.id] : undefined;
    const price = () => salePrice() !== undefined ? usd(salePrice()) : isFounder() ? `${usd(founder.prices[plan.id])} (first payment) or ${usd(plan.usdCents)}` : usd(plan.usdCents);
    $("#coMethods").insertAdjacentHTML("beforeend", methods.map((m, i) => `<label class="co-method"><input type="radio" name="coMethod" value="${esc(m)}"${i ? "" : " checked"}> ${esc(LABEL[m] || m)}</label>`).join(""));

    const copyBtn = (t) => `<button class="btn btn-ghost btn-sm" type="button" data-copy="${esc(t)}">Copy</button>`;
    const renderPay = () => {
      const amt = `<strong class="mono">${price()}</strong>`;
      const crypto = method === "crypto";
      $("#coRef").closest("label").hidden = crypto;
      $("#coRef").required = !crypto;
      $("#coSend").textContent = crypto ? "Continue to payment" : "I paid, notify";
      if (crypto) { $("#coPay").innerHTML = `<p>Pay ${amt} in the coin you like on the next page. Your plan is extended automatically once the payment confirms.</p>`; return; }
      const d = details[method];
      $("#coPay").innerHTML =
        method === "btc" ? `<p>Send ${amt} in BTC (Bitcoin network only, network fee on you) to:</p><p><code>${esc(d.address)}</code> ${copyBtn(d.address)}</p>`
        : `<p>Send ${amt} on Eldorado to <strong>${esc(d.username)}</strong>.</p>`;
      $("#coRefLabel").textContent = REF[method];
    };
    const msg = (html, ok) => { const m = $("#coMsg"); m.innerHTML = html; m.className = "co-msg" + (html ? (ok ? " ok" : " err") : ""); };

    $("#plans").addEventListener("click", (e) => {
      const b = e.target.closest("[data-plan]"); if (!b) return;
      plan = options.find((o) => o.id === b.dataset.plan);
      $("#coPlan").textContent = `${NAME[plan.id] || plan.label} · ${price()}`;
      renderPay(); msg("");
      form.hidden = false;
      form.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
    $("#coMethods").addEventListener("change", (e) => { method = e.target.value; renderPay(); });
    form.addEventListener("click", (e) => {
      const b = e.target.closest("[data-copy]"); if (!b) return;
      navigator.clipboard.writeText(b.dataset.copy).then(() => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1500); });
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const send = $("#coSend"); send.disabled = true; msg("");
      try {
        const crypto = method === "crypto";
        const r = await fetch(`${SETTINGS.API}/api/public/${crypto ? "checkout" : "payments"}`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify(crypto ? { email: $("#coEmail").value, option: plan.id } : { email: $("#coEmail").value, option: plan.id, method, reference: $("#coRef").value }),
        });
        const out = await r.json().catch(() => ({}));
        if (r.ok && crypto && /^https:\/\//.test(out.url || "")) { location.href = out.url; return; }
        if (r.ok && !crypto) { $("#coRef").value = ""; msg("Got it. We'll check the payment and extend your plan. You can follow it in the panel, on the Account page.", true); }
        else msg(ERR[out.error] || "Couldn't send. Try again.");
      } catch { msg("Couldn't reach the server. Try again."); }
      finally { send.disabled = false; }
    });
  }
})();
