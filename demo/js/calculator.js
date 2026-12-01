(function () {
  window.SITE.ready.then(function () {
  var S = window.SITE, root = document.getElementById('calculator');
  if (!S || !root) return;
  var T = S.tiers, RAD = T.length - 1, MAX = RAD * 3; // rank index: tier*3+(div-1); Radiant = 24
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var COL = ['#8a8a99', '#b07a4a', '#c9d2e0', '#f2c14e', '#3fd0d8', '#b57cff', '#3dff9a', '#ff2e7e', '#fff36b'];

  // rank = {t: tierIndex, d: 1..3} (d ignored for Radiant)
  function idx(r) { return r.t === RAD ? MAX : r.t * 3 + (r.d - 1); }
  function name(r) { return r.t === RAD ? 'Radiant' : T[r.t] + ' ' + r.d; }

  function priceFor(from, to, extras) {
    var a = idx(from), b = idx(to), base = 0, hrs = 0, i, pct = 0, mPct = 0, fixed = 0, bad = { valid: false, base: 0, extrasCost: 0, price: 0, hours: 0 };
    if (b <= a) return bad;
    if (b > S.maxTargetRank) return Object.assign(bad, { over: true });
    for (i = a; i < b; i++) { base += S.stepCents[i]; hrs += S.stepHours[i]; }
    // same order as the panel's pricing: method and option percents, fixed extras, global percent, floor
    (extras || []).forEach(function (id) {
      S.extras.forEach(function (e) {
        if (e.id !== id) return;
        if (e.method) mPct += S.method[e.method].pct;
        else if (e.kind === 'percent') pct += e.value; else fixed += e.value;
      });
    });
    var cents = (base * (100 + mPct) / 100 * (100 + pct) / 100 + fixed) * (100 + S.globalPct) / 100;
    cents = Math.max(cents, S.floorCents);
    return { valid: true, base: base / 100, extrasCost: Math.round(cents - base) / 100, price: Math.round(cents) / 100, hours: Math.round(hrs * 10) / 10 };
  }
  window.priceFor = priceFor;

  console.assert(!priceFor({ t: 4, d: 2 }, { t: 4, d: 2 }, []).valid, 'calc: equal ranks are invalid');

  var st = { from: { t: 1, d: 1 }, to: { t: 3, d: 1 }, extras: [] };

  function chips(which) {
    var r = st[which];
    return '<div class="vc-tiers" role="radiogroup" aria-label="' + which + ' tier">' + T.map(function (n, i) {
      return '<button type="button" class="vc-chip' + (r.t === i ? ' on' : '') + '" role="radio" aria-checked="' + (r.t === i) +
        '" data-w="' + which + '" data-t="' + i + '" style="--c:' + COL[i] + '"><img src="img/tier' + i + '.png" alt=""><span>' + n + '</span></button>';
    }).join('') + '</div><div class="vc-divs" role="radiogroup" aria-label="' + which + ' division"' + (r.t === RAD ? ' hidden' : '') + '>' +
      [1, 2, 3].map(function (d) {
        return '<button type="button" class="vc-div' + (r.d === d ? ' on' : '') + '" role="radio" aria-checked="' + (r.d === d) +
          '" data-w="' + which + '" data-d="' + d + '">' + d + '</button>';
      }).join('') + '</div>';
  }

  root.innerHTML =
    '<div class="vc reveal"><h2 class="vc-title">Boost <em>Calculator</em></h2>' +
    '<p class="vc-sub">Pick your ranks, add extras, see your price instantly.</p>' +
    '<div class="vc-grid"><div class="vc-main">' +
    '<div class="vc-box"><h3>Current Rank <b data-n="from"></b></h3><div data-s="from"></div></div>' +
    '<div class="vc-box"><h3>Desired Rank <b data-n="to"></b></h3><div data-s="to"></div></div>' +
    '<div class="vc-box"><h3>Extras</h3><div class="vc-extras">' + S.extras.map(function (e) {
      return '<label class="vc-ex"><input type="checkbox" value="' + e.id + '"><span class="vc-tick"></span><span class="vc-exl">' + e.label +
        '</span><span class="vc-exm">' + (e.method ? '+' + S.method[e.method].pct + '%' : e.kind === 'percent' ? '+' + e.value + '%' : '+$' + (e.value / 100)) + '</span></label>';
    }).join('') + '</div></div></div>' +
    '<aside class="vc-sum"><div class="vc-err" role="alert" hidden>Desired rank must be higher than your current rank.</div>' +
    '<div class="r3 vc-mini" aria-hidden="true"><div class="r3-emb"></div></div><div class="vc-route"></div>' +
    '<div class="vc-total"><small>Estimated price</small><strong data-o="price">$0.00</strong></div>' +
    '<div class="vc-time"><small>Estimated time</small><strong data-o="hours">0h</strong></div>' +
    '<ul class="vc-bd"><li><span>Base boost</span><b data-o="base">$0.00</b></li><li><span>Extras</span><b data-o="ex">$0.00</b></li></ul>' +
    '<p class="vc-est">Estimate, final price is confirmed on Eldorado</p><div class="vc-acts"><a class="vc-go" target="_blank" rel="noopener" href="' + S.eldoradoUrl + '">Continue on Eldorado</a><button type="button" class="vc-go vc-copy" style="background:transparent;color:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)">Copy order note</button></div></aside></div></div>';

  var q = function (s) { return root.querySelector(s); };
  var shown = { price: 0, hours: 0, base: 0, ex: 0 }, raf = {};
  var fmt = { price: money, base: money, ex: money, hours: function (v) { return (Math.round(v * 10) / 10) + 'h'; } };
  function money(v) { return '~$' + Math.round(v); }

  function tween(key, to) {
    var el = q('[data-o="' + key + '"]'), from = shown[key];
    cancelAnimationFrame(raf[key]);
    if (reduce || from === to) { shown[key] = to; el.textContent = fmt[key](to); return; }
    var t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      shown[key] = from + (to - from) * e; el.textContent = fmt[key](shown[key]);
      if (p < 1) raf[key] = requestAnimationFrame(step); else shown[key] = to;
    })(t0);
  }

  function renderRanks() {
    ['from', 'to'].forEach(function (w) {
      q('[data-s="' + w + '"]').innerHTML = chips(w);
      q('[data-n="' + w + '"]').textContent = name(st[w]);
    });
  }

  function update() {
    var r = priceFor(st.from, st.to, st.extras);
    q('.vc-err').hidden = r.valid; q('.vc-err').textContent = r.over ? 'That rank is not available for boosting.' : 'Desired rank must be higher than your current rank.';
    q('.vc-go').setAttribute('aria-disabled', !r.valid); q('.vc-go').style.pointerEvents = r.valid ? '' : 'none'; q('.vc-go').style.opacity = r.valid ? '' : '.4';
    if (q('.vc-mini').dataset.k != st.to.t) { q('.vc-mini').dataset.k = st.to.t; window.rank3d(q('.vc-mini .r3-emb'), st.to.t); }
    q('.vc-sum').classList.toggle('bad', !r.valid);
    q('.vc-route').innerHTML = '<span style="color:' + COL[st.from.t] + '">' + name(st.from) + '</span><i>&rarr;</i><span style="color:' + COL[st.to.t] + '">' + name(st.to) + '</span>';
    tween('price', r.price); tween('hours', r.hours); tween('base', r.base); tween('ex', r.extrasCost);
  }

  root.addEventListener('click', function (e) {
    var c = e.target.closest('.vc-chip,.vc-div');
    if (c) {
      var r = st[c.dataset.w];
      if (c.dataset.t !== undefined) r.t = +c.dataset.t; else r.d = +c.dataset.d;
      renderRanks(); update(); return;
    }
    if (e.target.closest('.vc-copy')) {
      var o = priceFor(st.from, st.to, st.extras); if (!o.valid) return;
      var note = 'Valorant boost: ' + name(st.from) + ' to ' + name(st.to) + (st.extras.length ? ' | Extras: ' + st.extras.join(', ') : ''), btn = e.target.closest('.vc-copy');
      (navigator.clipboard ? navigator.clipboard.writeText(note) : Promise.reject()).then(function () { btn.textContent = 'Copied'; }, function () { btn.textContent = note; });
      setTimeout(function () { if (btn.isConnected) btn.textContent = 'Copy order note'; }, 2400);
    }
  });
  root.addEventListener('change', function (e) {
    if (e.target.type !== 'checkbox') return;
    st.extras = [].map.call(root.querySelectorAll('.vc-extras input:checked'), function (i) { return i.value; });
    update();
  });

  renderRanks(); update();
  // base.css .reveal starts hidden; reveal here in case no global observer adds .in
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .08 });
    io.observe(q('.vc'));
  } else q('.vc').classList.add('in');
  });
})();
