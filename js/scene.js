import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createIntro } from './intro.js';

const ORANGE = 0xff7a1a, GOLD = 0xffb020;
const SECTIONS = {
  hero:   { pos: [3.3, 2.15, 0.4],   ring: [2.3, -0.3, -2.5], rings: 5, gap: 0.0,  rI: 0.7, grid: 0, rot: -0.45 },
  how:    { pos: [3.0, 0.6, 0],   ring: [-1.2, 0, -3],    rings: 6, gap: 0.9,  rI: 0.9, grid: 0, rot: -0.2 },
  read:   { pos: [-3.0, 0.9, 0],  ring: [1.6, 0, -3],     rings: 3, gap: 0.3,  rI: 0.4, grid: 0, rot: 0.4 },
  prices: { pos: [3.1, 1.4, -0.5], ring: [0, -1, -4],     rings: 2, gap: 0.2,  rI: 0.3, grid: 1, rot: -0.3 },
  games:  { pos: [-3.0, 1.2, 0],  ring: [1.4, 0, -3],     rings: 4, gap: 0.5,  rI: 0.5, grid: 0.4, rot: 0.5 },
  cta:    { pos: [0, 0.3, -0.5],  ring: [0, 0, -2],       rings: 6, gap: 0.2,  rI: 1.0, grid: 0, rot: 0, orbit: true },
};
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function jetGeometry() {
  // icon.svg: M8 23L16 8l8 15-8-4.3z (viewBox 32), y ters çevrilir
  const pts = [[8, 23], [16, 8], [24, 23], [16, 18.7]].map(([x, y]) => new THREE.Vector2(x - 16, -(y - 15.5)));
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 3, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.6, bevelSegments: 3 });
  g.center();
  return g;
}

const S = {
  jet: null, jetScale: 0.055, target: new THREE.Vector3(2.6, 1.3, 0),
  ringIn: 0, ringDim: 1, pulse: 1, shake: 0, bloomBoost: 0, trailOn: false,
};
let renderer, composer, bloom, scene, camera, clock, intro, canvas;
let rings = [], ringGroup, grid, ambient, trail, jetMat, light;
let scroll = 0, section = 'hero', sec = SECTIONS.hero, ready = false, dirty = true, raf = 0;
let reduced = false, mobile = false;
// quality governor: weak GPUs drop render resolution instead of the whole page dropping to 30fps
let quality = 1, qT = 0, qN = 0;
const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2();
const ringState = [];
const vel = new THREE.Vector3(), prev = new THREE.Vector3(), tmp = new THREE.Vector3();
let heading = -0.45, time = 0, orbitT = 0;
let TN = 0, tHead = 0, tAge, tVel, tPos, tSeed;

const trailMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uScale: { value: 400 } },
  vertexShader: `attribute float aAge; attribute float aSeed; uniform float uScale; varying float vA; varying float vS;
    void main(){ vA=aAge; vS=aSeed; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
    gl_PointSize=(0.16+0.1*aSeed)*(1.-aAge*.7)*uScale/-mv.z*step(aAge,.999); }`,
  fragmentShader: `varying float vA; varying float vS; void main(){ float d=length(gl_PointCoord-.5); if(d>.5)discard;
    float a=pow(1.-vA,2.)*smoothstep(.5,.0,d); vec3 c=mix(vec3(1.,.8,.3),vec3(1.,.35,.05),vA+vS*.2); gl_FragColor=vec4(c*1.6,a); }`,
});

function build() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e1013);
  scene.fog = new THREE.FogExp2(0x0e1013, 0.045);
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
  camera.position.set(0, 0, 8);

  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.5;
  pm.dispose();

  light = new THREE.PointLight(ORANGE, 6, 12);
  scene.add(light, new THREE.AmbientLight(0x404858, 0.4));

  jetMat = new THREE.MeshStandardMaterial({ color: ORANGE, metalness: 0.9, roughness: 0.28, emissive: 0xff4a00, emissiveIntensity: 0.35 });
  S.jet = new THREE.Mesh(jetGeometry(), jetMat);
  S.jet.scale.setScalar(S.jetScale);
  scene.add(S.jet);

  ringGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 3 === 2 ? GOLD : ORANGE).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
    const r = 1.5 + i * 0.5;
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, i === 0 ? 0.035 : 0.014, 8, 128), m);
    rings.push(mesh); ringGroup.add(mesh);
    ringState.push({ w: 0, z: 0 });
  }
  ringGroup.position.set(...sec.ring);
  scene.add(ringGroup);

  grid = new THREE.GridHelper(40, 40, ORANGE, 0x3a3f46);
  grid.position.y = -3.2;
  grid.material.transparent = true; grid.material.opacity = 0; grid.material.depthWrite = false;
  scene.add(grid);

  const AN = mobile ? 450 : 1400, ap = new Float32Array(AN * 3), asd = new Float32Array(AN);
  for (let i = 0; i < AN; i++) {
    ap.set([(Math.random() - .5) * 26, (Math.random() - .5) * 12, -Math.random() * 16 + 2], i * 3);
    asd[i] = Math.random();
  }
  const ag = new THREE.BufferGeometry();
  ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
  ag.setAttribute('aSeed', new THREE.BufferAttribute(asd, 1));
  ambient = new THREE.Points(ag, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uI: { value: 0.5 }, uScale: { value: 400 } },
    vertexShader: `attribute float aSeed; uniform float uT; uniform float uScale; varying float vS;
      void main(){ vS=aSeed; vec3 p=position; p.y=mod(p.y+uT*(.1+aSeed*.25)+6.,12.)-6.; p.x+=sin(uT*.2+aSeed*30.)*.3;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(.05+aSeed*.07)*uScale/-mv.z; }`,
    fragmentShader: `uniform float uI; varying float vS; void main(){ float d=length(gl_PointCoord-.5); if(d>.5)discard;
      vec3 c=mix(vec3(1.,.48,.1),vec3(1.,.69,.12),vS); gl_FragColor=vec4(c,smoothstep(.5,0.,d)*uI*(.3+vS*.5)); }`,
  }));
  scene.add(ambient);

  TN = mobile ? 260 : 700;
  tPos = new Float32Array(TN * 3); tVel = new Float32Array(TN * 3);
  tAge = new Float32Array(TN).fill(1); tSeed = new Float32Array(TN);
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tPos, 3).setUsage(THREE.DynamicDrawUsage));
  tg.setAttribute('aAge', new THREE.BufferAttribute(tAge, 1).setUsage(THREE.DynamicDrawUsage));
  tg.setAttribute('aSeed', new THREE.BufferAttribute(tSeed, 1));
  trail = new THREE.Points(tg, trailMat());
  trail.frustumCulled = false;
  scene.add(trail);

  if (!mobile) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.6, 0.85);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
}

function emit(n, dir) {
  for (let k = 0; k < n; k++) {
    const i = tHead; tHead = (tHead + 1) % TN;
    const j = i * 3, s = Math.random();
    tPos[j] = S.jet.position.x - dir.x * 0.5 + (Math.random() - .5) * .15;
    tPos[j + 1] = S.jet.position.y - dir.y * 0.5 + (Math.random() - .5) * .15;
    tPos[j + 2] = S.jet.position.z + (Math.random() - .5) * .15;
    tVel[j] = -dir.x * s * 1.2 + (Math.random() - .5) * .5;
    tVel[j + 1] = -dir.y * s * 1.2 + (Math.random() - .5) * .5;
    tVel[j + 2] = (Math.random() - .5) * .5;
    tAge[i] = 0; tSeed[i] = s;
  }
}

function step(dt) {
  time += dt;
  mouseS.lerp(mouse, 1 - Math.exp(-4 * dt));
  const asp = camera.aspect, k = Math.min(1, Math.max(0.35, asp / 1.6));
  S.target.set(sec.pos[0] * k, sec.pos[1] + (asp < 0.9 ? -0.3 : 0), sec.pos[2]);
  if (sec.orbit) {
    orbitT += dt * 0.9;
    S.target.set(Math.cos(orbitT) * 3 * k, Math.sin(orbitT * 1.3) * 1.2 + 0.3, Math.sin(orbitT) * 1.2 - 0.5);
  }

  intro.update(dt);
  const j = S.jet;
  if (!intro.active) {
    const goal = tmp.copy(S.target);
    goal.x += mouseS.x * 0.35; goal.y += mouseS.y * 0.25 + Math.sin(time * 1.3) * 0.08;
    j.position.x = damp(j.position.x, goal.x, 2.2, dt);
    j.position.y = damp(j.position.y, goal.y, 2.2, dt);
    j.position.z = damp(j.position.z, goal.z, 2.2, dt);
    j.scale.setScalar(damp(j.scale.x, S.jetScale * (camera.aspect < 0.9 ? 0.5 : 1), 4, dt));
    S.ringDim = damp(S.ringDim, 1, 3, dt);
    S.pulse = damp(S.pulse, 1, 3, dt);
  }
  vel.copy(j.position).sub(prev).divideScalar(Math.max(dt, 1e-4)); prev.copy(j.position);
  const sp = vel.length();
  let want = sec.rot;
  if (sp > 0.8) want = Math.atan2(-vel.x, vel.y);
  heading = damp(heading, want, 6, dt);
  j.rotation.set(mouseS.y * 0.2, mouseS.x * 0.3 + Math.sin(time * .7) * .1, heading);
  light.position.copy(j.position).add(tmp.set(0, 0, 3));
  light.intensity = 6 + S.bloomBoost * 8;

  if (sp > 1.2 && j.scale.x > 0.03) emit(Math.min(8, Math.ceil(sp * dt * 30)), tmp.copy(vel).normalize());
  for (let i = 0; i < TN; i++) {
    if (tAge[i] >= 1) continue;
    tAge[i] += dt / 1.3;
    const p = i * 3;
    tPos[p] += tVel[p] * dt; tPos[p + 1] += tVel[p + 1] * dt; tPos[p + 2] += tVel[p + 2] * dt;
  }
  trail.geometry.attributes.position.needsUpdate = true;
  trail.geometry.attributes.aAge.needsUpdate = true;

  // halkalar
  ringGroup.position.x = damp(ringGroup.position.x, sec.ring[0] * k, 2, dt);
  ringGroup.position.y = damp(ringGroup.position.y, sec.ring[1], 2, dt);
  ringGroup.position.z = damp(ringGroup.position.z, sec.ring[2], 2, dt);
  const I = S.ringIn * (1 + (sec.rI - 1) * S.ringDim) * (camera.aspect < 0.9 ? 0.45 : 1);
  rings.forEach((m, i) => {
    const st = ringState[i];
    st.w = damp(st.w, Math.min(1, Math.max(0, sec.rings - i)), 3, dt);
    st.z = damp(st.z, -i * sec.gap, 3, dt);
    m.position.z = st.z;
    m.material.opacity = st.w * I * (i === 0 ? 0.9 : 0.4) * S.pulse * (0.85 + 0.15 * Math.sin(time * 1.5 + i));
    m.rotation.z += dt * (0.12 + i * 0.05) * (i % 2 ? -1 : 1);
    m.rotation.x = Math.sin(time * 0.3 + i) * 0.08 + (scroll - 0.5) * 0.3;
    m.visible = m.material.opacity > 0.003;
  });

  grid.material.opacity = damp(grid.material.opacity, sec.grid * 0.35, 3, dt);
  grid.visible = grid.material.opacity > 0.004;
  grid.position.z = -(time * 0.4 % 1);
  ambient.material.uniforms.uT.value = time;
  ambient.material.uniforms.uI.value = damp(ambient.material.uniforms.uI.value, 0.4 + sec.rI * 0.5, 2, dt);
  jetMat.emissiveIntensity = 0.3 + S.bloomBoost * 0.5;

  // kamera: scroll yolu + paralaks + sarsıntı
  const cz = 8 - scroll * 2.5, cy = -scroll * 2.2, cx = Math.sin(scroll * Math.PI * 2) * 0.8;
  camera.position.set(cx + mouseS.x * 0.3 + (Math.random() - .5) * S.shake, cy + mouseS.y * 0.2 + (Math.random() - .5) * S.shake, cz);
  camera.lookAt(cx * 0.3, cy * 0.5, 0);
  if (bloom) bloom.strength = 0.55 + S.bloomBoost;
}

function frame() {
  raf = requestAnimationFrame(frame);
  if (document.hidden) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.05);
  if (reduced && !intro.active && !dirty) return;
  step(reduced ? (dirty ? 1.5 : 0.016) : dt);
  dirty = false;
  if (!reduced && quality > 0.5) {
    qT += dt; qN++;
    if (qN === 90) { if (qT / qN > 1 / 50) { quality = Math.max(0.5, quality - 0.15); resize(); } qT = 0; qN = 0; }
  }
  composer ? composer.render() : renderer.render(scene, camera);
}

function resize() {
  if (!renderer) return;
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  if (!w || !h) return;
  mobile = w < 768 || matchMedia('(pointer:coarse)').matches;
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5) * quality;
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  composer && (composer.setPixelRatio(dpr), composer.setSize(w, h));
  const sc = h * dpr / 2 / Math.tan(THREE.MathUtils.degToRad(22.5)) * 0.5;
  trail.material.uniforms.uScale.value = sc * 0.5;
  ambient.material.uniforms.uScale.value = sc * 0.5;
  dirty = true;
}

window.BPScene = {
  get reducedMotion() { return reduced; },
  async init(c) {
    canvas = c;
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    mobile = innerWidth < 768 || matchMedia('(pointer:coarse)').matches;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      build();
    } catch (e) {
      renderer && renderer.dispose();
      throw e;
    }
    clock = new THREE.Clock();
    intro = createIntro(S);
    S.jet.position.set(0, 0, -1); S.jet.scale.setScalar(0.001); S.ringIn = 0; S.ringDim = 0;
    prev.copy(S.jet.position);
    if (reduced) { S.jet.position.copy(S.target); S.jet.scale.setScalar(S.jetScale); S.ringIn = 1; S.ringDim = 1; prev.copy(S.jet.position); }
    resize();
    new ResizeObserver(resize).observe(canvas);
    addEventListener('resize', resize);
    addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); dirty = true; }, { passive: true });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
    canvas.addEventListener('webglcontextrestored', () => { clock.getDelta(); frame(); });
    ready = true;
    frame();
  },
  playIntro() {
    if (!ready) return Promise.resolve();
    if (reduced) { dirty = true; return Promise.resolve(); }
    return intro.start();
  },
  setScroll(p) { scroll = Math.min(1, Math.max(0, p || 0)); dirty = true; },
  setSection(name) { if (SECTIONS[name]) { section = name; sec = SECTIONS[name]; dirty = true; } },
  resize,
};
