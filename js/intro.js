// Intro zaman çizelgesi: sahne durumunu (S) sürer, bitince promise çözer.
const D = 4.6;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const outC = (x) => 1 - Math.pow(1 - x, 3);
const inC = (x) => x * x * x;
const io = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function createIntro(S) {
  let t = 0, done = null, active = false;
  return {
    get active() { return active; },
    start() {
      t = 0; active = true;
      return new Promise((r) => (done = r));
    },
    skip() { t = D; },
    update(dt) {
      if (!active) return;
      t += dt;
      const p = S.jet.position;
      const g = S.target;
      const ring = outC(seg(t, 0, 1.2));
      const rise = outC(seg(t, 0.8, 2.4));
      const fly = inC(seg(t, 2.4, 3.6));
      const settle = io(seg(t, 3.6, D));

      S.ringIn = ring;
      S.pulse = 1 + 0.25 * Math.sin(t * 6) * (1 - seg(t, 2.4, 3.6));
      S.jet.scale.setScalar(S.jetScale * rise);
      // yüzüğün içinden yüksel, sonra hedefe hızlan
      const bx = 0, by = 0.7 * rise, bz = -1 + rise;
      const f = fly < 1 ? fly : 1;
      p.set(bx + (g.x - bx) * f, by + (g.y - by) * f, bz + (g.z - bz) * f);
      S.shake = 0.06 * Math.sin(seg(t, 1.6, 3.8) * Math.PI) ;
      S.bloomBoost = 0.8 * Math.sin(seg(t, 2.2, 4.0) * Math.PI);
      S.trailOn = t > 2.3 && t < 3.9;
      S.ringDim = settle; // 0 -> hero yoğunluğu
      if (t >= D) {
        active = false; S.shake = 0; S.bloomBoost = 0; S.trailOn = false;
        done && done(); done = null;
      }
    },
  };
}
