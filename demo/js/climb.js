// Scroll-pinned climb: scrolling rides the real rank icon from Iron to Radiant.
(function () {
  window.SITE.ready.then(function () {
  var S = window.SITE, root = document.getElementById('climb');
  if (!S || !root) return;
  var T = S.tiers, N = T.length, RAD = N - 1, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var COL = ['#8a8a99', '#b07a4a', '#c9d2e0', '#f2c14e', '#3fd0d8', '#b57cff', '#3dff9a', '#ff4d2e', '#fff36b'];
  var pad2 = function (n) { return String(n).padStart(2, '0'); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  root.innerHTML = '<div class="cl-track"><div class="cl-pin">' +
    '<div class="cl-glow" aria-hidden="true"></div>' +
    '<div class="cl-intro"><h2>Climb the <em>ladder</em></h2><p>Scroll to ride from Iron to Radiant.</p></div>' +
    '<div class="cl-name"><strong></strong><ul><li>Tier cost <b data-c></b></li><li>Tier time <b data-t></b></li><li class="dim">Placeholder figures</li></ul></div>' +
    '<div class="r3 cl-icon" aria-hidden="true"><div class="r3-emb"></div><i class="cl-scan"></i></div>' +
    '<ol class="cl-gauge" aria-hidden="true">' + T.map(function (n, k) { return '<li><span>' + n + '</span>' + pad2(k + 1) + '</li>'; }).join('') + '</ol>' +
    '<div class="cl-out"><p>Radiant is the target.</p><a class="btn" href="#calculator">Plan my climb</a></div>' +
    '<div class="cl-hud" aria-hidden="true">STAGE <b>01</b>/09</div></div></div>';
  var track = root.querySelector('.cl-track'), pin = root.querySelector('.cl-pin'), emb = root.querySelector('.r3-emb'), icon = root.querySelector('.cl-icon'),
    nm = root.querySelector('.cl-name strong'), cEl = root.querySelector('[data-c]'), tEl = root.querySelector('[data-t]'), hud = root.querySelector('.cl-hud b'),
    gi = [].slice.call(root.querySelectorAll('.cl-gauge li')), out = root.querySelector('.cl-out'), stage = -1, raf = 0;
  function setStage(k) {
    stage = k; nm.textContent = T[k]; hud.textContent = pad2(k + 1);
    pin.style.setProperty('--c', COL[k]);
    if (k < RAD) { cEl.textContent = '~$' + Math.round((S.stepCents[k*3] + S.stepCents[k*3+1] + S.stepCents[k*3+2]) / 100); tEl.textContent = '~' + (S.stepHours[k*3] + S.stepHours[k*3+1] + S.stepHours[k*3+2]) + ' h'; } else { cEl.textContent = 'Summit'; tEl.textContent = '--'; }
    gi.forEach(function (li, i) { li.className = i === k ? 'on' : i < k ? 'past' : ''; });
    window.rank3d(emb, k);
    if (!RM) { icon.classList.remove('swap', 'scan'); void icon.offsetWidth; icon.classList.add('swap', 'scan'); }
  }
  function scrub() {
    raf = 0;
    var r = track.getBoundingClientRect(), p = clamp(-r.top / (track.offsetHeight - innerHeight), 0, 1), pos = p * N, k = Math.min(N - 1, Math.floor(pos));
    pin.style.setProperty('--p', p.toFixed(4));
    pin.style.setProperty('--io', clamp(1 - p / .09, 0, 1).toFixed(3));
    pin.style.setProperty('--ro', clamp((p - .06) / .06, 0, 1).toFixed(3));
    pin.style.setProperty('--oo', clamp((p - .9) / .07, 0, 1).toFixed(3));
    out.classList.toggle('live', p > .92);
    emb.style.setProperty('--sc', ((pos - k - .5) * 36).toFixed(1) + 'deg');
    if (k !== stage) setStage(k);
  }
  function queue() { if (!raf) raf = requestAnimationFrame(scrub); }
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
  addEventListener('pointermove', function (e) { if (RM) return; emb.style.setProperty('--tx', ((e.clientX / innerWidth - .5) * 30).toFixed(1) + 'deg'); emb.style.setProperty('--ty', (-(e.clientY / innerHeight - .5) * 20).toFixed(1) + 'deg'); }, { passive: true });
  scrub();
  });
})();
