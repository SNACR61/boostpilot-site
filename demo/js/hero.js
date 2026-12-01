(function () {
  var S = window.SITE, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var stats = (S.stats ? [[S.stats.rating, 'Positive on Eldorado'], [S.stats.reviews, 'Verified Reviews']] : []).concat([['Eldorado', 'Protected Orders'], ['Solo + Duo', 'Boost Options']]);
  var hasRv = !!(S.stats && S.reviews.length);

  $('nav').innerHTML =
    '<nav class="vn" aria-label="Main"><a class="vn-logo" href="#hero">BOOST<span>PILOT</span></a>' +
    '<div class="vn-links"><a href="#calculator">Calculator</a>' + (hasRv ? '<a href="#reviews">Reviews</a>' : '') + '</div>' +
    '<a class="btn vn-cta" href="' + S.eldoradoUrl + '" target="_blank" rel="noopener">Order on Eldorado</a></nav>';

  $('hero').innerHTML =
    '<canvas class="hero-canvas" aria-hidden="true"></canvas><div class="hero-in">' +
    (S.stats ? '<div class="hero-badge reveal"><b data-live-rating>' + S.stats.rating + '</b> positive<i></i><b data-live-reviews>' + Number(S.stats.reviews).toLocaleString('en-US') + '</b> reviews on Eldorado</div>' : '') +
    '<div class="r3 hero-rank reveal" id="heroRank" aria-hidden="true"><div class="r3-emb"></div></div><div class="hero-ladder reveal" id="heroLadder" role="group" aria-label="Preview a rank"></div>' +
    '<h1 class="hero-title reveal">Rank Up. <span class="glitch" data-t="Dominate.">Dominate.</span></h1>' +
    '<p class="hero-sub reveal">Elite Valorant boosting from Iron to Radiant. Fast, private and secure, with every order protected by Eldorado.</p>' +
    '<div class="hero-cta reveal"><a class="btn" href="#calculator" id="heroCalc">Calculate Your Boost</a></div>' +
    '<div class="hero-stats reveal">' + stats.map(function (s) {
      var m = String(s[0]).match(/^(\d+)(.*)$/);
      return '<div class="hs"><strong' + (m ? ' data-n="' + m[1] + '" data-s="' + m[2] + '"' : '') + '>' + s[0] + '</strong><span>' + s[1] + '</span></div>';
    }).join('') + '</div></div>';

  // 3D rank preview: real tier icons, auto-cycles until the visitor picks one
  (function () {
    var emb = document.querySelector('#heroRank .r3-emb'), box = $('heroRank'), lad = $('heroLadder'), cur = 8, timer;
    lad.innerHTML = S.tiers.map(function (n, i) { return '<button type="button" data-k="' + i + '" aria-label="Preview ' + n + '"><img src="img/tier' + i + '.png" alt=""></button>'; }).join('');
    function show(k) { cur = k; window.rank3d(emb, k); box.classList.remove('swap'); void box.offsetWidth; if (!RM) box.classList.add('swap');
      Array.prototype.forEach.call(lad.children, function (b, i) { b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', i === k); }); }
    lad.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; clearInterval(timer); show(+b.dataset.k); });
    addEventListener('pointermove', function (e) { if (RM) return; emb.style.setProperty('--tx', ((e.clientX / innerWidth - .5) * 34).toFixed(1) + 'deg'); emb.style.setProperty('--ty', (-(e.clientY / innerHeight - .5) * 22).toFixed(1) + 'deg'); }, { passive: true });
    show(8);
    if (!RM) timer = setInterval(function () { show((cur + 1) % S.tiers.length); }, 2400);
  })();

  if (S.liveUrl) fetch(S.liveUrl).then(function (r) { return r.json(); }).then(function (d) { if (!d || !d.reviews) return;
    document.querySelectorAll('[data-live-rating]').forEach(function (e) { e.textContent = d.rating || S.stats.rating; });
    document.querySelectorAll('[data-live-reviews]').forEach(function (e) { e.textContent = Number(d.reviews).toLocaleString('en-US'); }); }).catch(function () {});

  $('footer').innerHTML =
    '<div class="ft"><div class="ft-top"><a class="vn-logo" href="#hero">BOOST<span>PILOT</span></a>' +
    '<div class="vn-links"><a href="#calculator">Calculator</a>' + (hasRv ? '<a href="#reviews">Reviews</a>' : '') + '' +
    '<a href="' + S.eldoradoUrl + '" target="_blank" rel="noopener">Eldorado Profile</a></div></div>' +
    '<p class="ft-note reveal">&#10003; Verified seller on Eldorado</p>' +
    '<p class="ft-copy">&copy; ' + new Date().getFullYear() + ' BoostPilot. All rights reserved. Not affiliated with Riot Games.</p></div>';

  $('heroCalc').addEventListener('click', function (e) {
    e.preventDefault();
    $('calculator').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  });

  // reveal + count-up (own observer so hero works standalone)
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('in');
      e.target.querySelectorAll('[data-n]').forEach(count);
    });
  }, { threshold: .15 });
  document.querySelectorAll('#hero .reveal,#footer .reveal').forEach(function (el, i) {
    el.style.transitionDelay = (i * 80) + 'ms';
    io.observe(el);
  });
  function count(el) {
    var n = +el.dataset.n, s = el.dataset.s;
    if (RM) return;
    var t0 = performance.now();
    (function f(t) {
      var p = Math.min((t - t0) / 1600, 1);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))) + (p < 1 ? '' : s);
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  }

  // neon grid + particles
  var cv = document.querySelector('.hero-canvas'), cx = cv.getContext('2d'), W, H, P = [], run = true, off = 0;
  function size() {
    W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight;
    P = []; for (var i = 0, n = Math.min(70, W / 14 | 0); i < n; i++)
      P.push({ x: Math.random() * W, y: Math.random() * H, v: .2 + Math.random() * .6, r: 1 + Math.random() * 1.6, c: ['#ff7a1a', '#ff4d2e', '#ffb020'][i % 3] });
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    var hz = H * .55; cx.strokeStyle = 'rgba(255,176,32,.35)'; cx.lineWidth = 1; cx.beginPath();
    for (var i = -12; i <= 12; i++) { cx.moveTo(W / 2 + i * W * .02, hz); cx.lineTo(W / 2 + i * W * .16, H); }
    for (var k = 0; k < 10; k++) { var y = hz + Math.pow((k + off) / 10, 2.2) * (H - hz); cx.moveTo(0, y); cx.lineTo(W, y); }
    cx.stroke();
    P.forEach(function (p) {
      cx.fillStyle = p.c; cx.globalAlpha = .8; cx.shadowColor = p.c; cx.shadowBlur = 8;
      cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
      if (!RM) { p.y -= p.v; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; } }
    });
    cx.globalAlpha = 1; cx.shadowBlur = 0;
    if (!RM) off = (off + .012) % 1;
  }
  function loop() { if (run) draw(); if (!RM) requestAnimationFrame(loop); }
  size(); draw();
  addEventListener('resize', function () { size(); draw(); });
  if (!RM) {
    new IntersectionObserver(function (e) { run = e[0].isIntersecting; }).observe(cv);
    loop();
  }
})();
