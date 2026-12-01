(function () {
  var root = document.getElementById('reviews');
  if (!root || !window.SITE) return;
  if (!window.SITE.stats || !window.SITE.reviews.length) { root.remove(); return; }
  var S = window.SITE, esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var card = function (r, hidden) {
    return '<article class="rv-card"' + (hidden ? ' aria-hidden="true"' : '') + '>' +
      '<div class="rv-top"><span class="rv-name">' + esc(r.name) + '</span><span class="rv-tag">' + esc(r.type) + '</span></div>' +
      '<p class="rv-text">' + esc(r.text) + '</p>' +
      '<div class="rv-foot"><span class="rv-stars" aria-label="5 stars">★★★★★</span><span class="rv-ver">✔ Verified on Eldorado</span></div></article>';
  };
  var row = function (list, rev) {
    // second copy makes the -50% loop seamless
    return '<div class="rv-row' + (rev ? ' rev' : '') + '"><div class="rv-track">' +
      list.map(function (r) { return card(r); }).join('') + list.map(function (r) { return card(r, true); }).join('') + '</div></div>';
  };
  var a = S.reviews.filter(function (_, i) { return i % 2 === 0; });
  var b = S.reviews.filter(function (_, i) { return i % 2 === 1; });
  root.innerHTML =
    '<div class="rv-head reveal"><h2 class="section-title">Live Customer Feedback</h2>' +
    '<p class="section-sub">Real words from real buyers, straight from our Eldorado profile.</p>' +
    '<div class="rv-trust"><span class="rv-stars" aria-label="5 stars">★★★★★</span><span><b>' + esc(S.stats.rating) + '</b> positive · <b>' + esc(S.stats.reviews) + '</b> reviews on Eldorado</span></div></div>' +
    '<div class="rv-rows reveal">' + row(a, false) + row(b, true) + '</div>' +
    '<div class="rv-cta reveal"><a class="btn" href="' + esc(S.eldoradoUrl) + '/reviews" target="_blank" rel="noopener">Read all reviews on Eldorado</a></div>';
  var els = root.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.1 });
  els.forEach(function (e) { io.observe(e); });
})();
