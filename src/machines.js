import * as THREE from 'three';
import { mat, box, rbox, cyl, sphere, clickable } from './kit.js';
import { canvasTexture, wrapText, newspaperTexture, SANS, SERIF } from './textures.js';
import { ROOM } from './world.js';

const HZ = ROOM.d / 2, HX = ROOM.w / 2;
const TAU = Math.PI * 2;

export function buildMachines(scene, { stats, hooks, isMobile }) {
  const updaters = [];
  const iron = mat('#2f4a45', { metal: .55, rough: .45 });
  const steel = mat('#9aa0a8', { metal: .9, rough: .25 });
  const darkSteel = mat('#3a3c42', { metal: .8, rough: .35 });
  const brass = mat('#c9a050', { metal: .85, rough: .28 });
  const red = mat('#c8282e', { rough: .5 });

  /* =====================================================
     印刷機
     ===================================================== */
  const press = new THREE.Group();
  press.position.set(-8.6, 0, -3.1);
  scene.add(press);
  const state = { speed: 1, boost: 0, printed: 1280 + stats.total * 7 };

  press.add(box(5.2, .45, 2.2, darkSteel, 0, .225, 0));
  for (const z of [-1, 1]) {
    const frame = box(4.4, 1.9, .14, iron, 0, 1.4, z);
    press.add(frame);
    for (const x of [-1.6, -.5, .6, 1.7]) { const b = cyl(.12, .12, .18, brass, 16, x, 1.5, z + Math.sign(z) * .04); b.rotation.x = Math.PI / 2; press.add(b); }
  }
  press.add(box(4.4, .12, 2.1, iron, 0, 2.38, 0));

  const rollers = [];
  const rollerSpecs = [[-1.6, 1.1, .26], [-1.6, 1.62, .22], [-.5, 1.3, .3], [.6, 1.1, .26], [.6, 1.62, .22], [1.7, 1.35, .24]];
  for (const [x, y, r] of rollerSpecs) {
    const g = new THREE.Group(); g.position.set(x, y, 0);
    const c = cyl(r, r, 1.86, r > .25 ? steel : mat('#1d1d1f', { rough: .6 }), 28); c.rotation.x = Math.PI / 2; g.add(c);
    // 標記條紋讓轉動看得出來
    const stripe = box(.04, .04, 1.87, red, 0, r - .01, 0); g.add(stripe);
    press.add(g); rollers.push({ g, r });
  }

  // 紙帶（捲動貼圖）
  const webTex = canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(30,26,23,.7)';
    for (let i = 0; i < 4; i++) { g.font = `700 26px ${SERIF}`; g.fillText('梅高新聞', 10 + i * 128, 34); for (let r = 0; r < 5; r++) g.fillRect(10 + i * 128, 48 + r * 14, 100, 6); }
  }, { repeat: [3, 1] });
  const webMat = new THREE.MeshStandardMaterial({ map: webTex, roughness: .9, side: THREE.DoubleSide });
  const webPts = [[-2.4, .9], [-1.6, 1.36], [-.5, 1.6], [.6, 1.36], [1.7, 1.6], [2.5, 1.0]];
  for (let i = 0; i < webPts.length - 1; i++) {
    const [x1, y1] = webPts[i], [x2, y2] = webPts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), webMat);
    p.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    p.rotation.set(-Math.PI / 2, 0, 0);
    p.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.atan2(y2 - y1, x2 - x1));
    p.receiveShadow = true;
    press.add(p);
  }
  // 進紙捲筒
  const reel = new THREE.Group(); reel.position.set(-2.55, .9, 0);
  const reelC = cyl(.5, .5, 1.6, mat('#efe7d4', { rough: .9 }), 32); reelC.rotation.x = Math.PI / 2; reel.add(reelC);
  const reelCore = cyl(.1, .1, 1.8, steel, 12); reelCore.rotation.x = Math.PI / 2; reel.add(reelCore);
  press.add(reel);

  // 飛輪
  const fly = new THREE.Group(); fly.position.set(1.4, 1.2, -1.25);
  fly.add(new THREE.Mesh(new THREE.TorusGeometry(.72, .07, 10, 40), iron));
  for (let i = 0; i < 6; i++) { const s = box(1.4, .07, .05, iron); s.rotation.z = i / 6 * Math.PI; fly.add(s); }
  { const hub = cyl(.13, .13, .14, brass, 16); hub.rotation.x = Math.PI / 2; fly.add(hub); }
  fly.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  press.add(fly);

  // 齒輪
  function gear(r, teeth, material) {
    const g = new THREE.Group();
    const disc = cyl(r, r, .1, material, 32); disc.rotation.x = Math.PI / 2; g.add(disc);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU; const t = box(.09, .12, .1, material, Math.cos(a) * (r + .04), Math.sin(a) * (r + .04), 0); t.rotation.z = a; g.add(t); }
    return g;
  }
  const g1 = gear(.4, 16, brass); g1.position.set(-1.2, 1.2, -1.16); press.add(g1);
  const g2 = gear(.24, 10, brass); g2.position.set(-.53, 1.53, -1.16); press.add(g2);

  // 出紙台與報紙堆
  const tray = new THREE.Group(); tray.position.set(3.05, 0, 0);
  tray.add(box(1.1, .8, 1.8, darkSteel, 0, .4, 0));
  const pile = new THREE.Group(); pile.position.y = .8; tray.add(pile);
  const sheetMat = mat('#f1ead8', { rough: .9 });
  let pileCount = 0;
  function addSheet() {
    if (pileCount > 40) { pile.clear(); pileCount = 0; }
    const s = box(.8, .01, 1.2, sheetMat, (Math.random() - .5) * .04, pileCount * .011 + .005, (Math.random() - .5) * .04);
    s.rotation.y = (Math.random() - .5) * .06; s.castShadow = false;
    pile.add(s); pileCount++;
  }
  for (let i = 0; i < 12; i++) addSheet();
  press.add(tray);
  const flying = box(.8, .01, 1.2, sheetMat); flying.visible = false; press.add(flying);

  // 控制台
  const panel = new THREE.Group(); panel.position.set(-1.2, 0, 1.95);
  panel.add(box(1.1, 1.05, .5, iron, 0, .525, 0));
  const slope = box(1.1, .06, .62, darkSteel, 0, 1.13, .02); slope.rotation.x = -.5; panel.add(slope);
  const gaugeTex = canvasTexture(512, 300, () => {});
  const gaugeFace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .58), new THREE.MeshBasicMaterial({ map: gaugeTex }));
  gaugeFace.position.set(0, 1.17, .05); gaugeFace.rotation.x = -.5; panel.add(gaugeFace);
  const bigBtn = cyl(.07, .07, .06, red, 16, .38, 1.0, .25); bigBtn.rotation.x = Math.PI / 2 - .5; panel.add(bigBtn);
  const lever = new THREE.Group(); lever.position.set(-.62, 1.0, 0);
  lever.add(cyl(.025, .025, .55, steel, 8, 0, .27, 0), sphere(.06, red, 0, .55, 0, 12));
  panel.add(lever);
  press.add(panel);

  // 警示燈
  const beacon = new THREE.Group(); beacon.position.set(-1.9, 2.44, -.8);
  beacon.add(cyl(.09, .1, .08, darkSteel, 16));
  const beaconGlass = sphere(.1, mat('#ff6a3d', { emissive: '#ff3b1a', emissiveIntensity: .2, transparent: true, opacity: .85 }), 0, .1, 0, 16);
  beacon.add(beaconGlass);
  const beaconLight = new THREE.SpotLight('#ff4a1f', 0, 9, .45, .5, 1);
  beaconLight.position.set(0, .1, 0);
  beaconLight.target.position.set(3, -1, 0);
  beacon.add(beaconLight, beaconLight.target);
  press.add(beacon);
  press.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  function boostPress() {
    state.boost = 1;
    gsap.killTweensOf(state);
    gsap.to(state, { speed: 3.2, duration: 1.2, ease: 'power2.out' });
    gsap.to(state, { speed: 1, boost: 0, duration: 2.5, delay: 5, ease: 'power2.inOut' });
    gsap.fromTo(lever.rotation, { z: 0 }, { z: -.9, duration: .35, yoyo: true, repeat: 1, ease: 'power2.inOut' });
    hooks.onPressBoost?.();
  }
  clickable(press, '印刷機｜點一下加速印報', boostPress);

  function drawGauge() {
    const { ctx: g, canvas } = gaugeTex.userData;
    const w = canvas.width, h = canvas.height;
    g.fillStyle = '#1b2422'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a050'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
    // 轉速表
    const cx = 130, cy = 170, R = 105;
    g.fillStyle = '#f1ead8'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.strokeStyle = '#1f1a17'; g.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * .75 + i / 10 * Math.PI * 1.5;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * .78, cy + Math.sin(a) * R * .78); g.lineTo(cx + Math.cos(a) * R * .92, cy + Math.sin(a) * R * .92); g.stroke();
    }
    g.strokeStyle = '#c8282e'; g.lineWidth = 8;
    g.beginPath(); g.arc(cx, cy, R * .86, Math.PI * .75 + Math.PI * 1.5 * .75, Math.PI * .75 + Math.PI * 1.5); g.stroke();
    const v = Math.min(state.speed / 3.6, 1);
    const a = Math.PI * .75 + v * Math.PI * 1.5 + Math.sin(performance.now() / 90) * .01 * state.speed;
    g.strokeStyle = '#1f1a17'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * .8, cy + Math.sin(a) * R * .8); g.stroke();
    g.fillStyle = '#1f1a17'; g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.fill();
    g.font = `700 22px ${SANS}`; g.textAlign = 'center'; g.fillText('轉速', cx, cy + 50);
    // 計數器與狀態
    g.textAlign = 'left'; g.fillStyle = '#9fd8b0'; g.font = `600 24px ${SANS}`;
    g.fillText('今日印量', 270, 70);
    g.fillStyle = '#071'; g.fillRect(270, 84, 220, 64);
    g.fillStyle = '#7dffa8'; g.font = `700 50px ui-monospace, Consolas, monospace`;
    g.fillText(String(Math.floor(state.printed)).padStart(7, '0'), 278, 136);
    g.fillStyle = '#9fd8b0'; g.font = `600 22px ${SANS}`;
    g.fillText(`每分鐘 ${Math.round(state.speed * 60)} 份`, 270, 190);
    g.fillStyle = state.boost > .5 ? '#ff5a3c' : '#5fe08a';
    g.beginPath(); g.arc(285, 240, 12, 0, TAU); g.fill();
    g.fillStyle = '#f1ead8'; g.fillText(state.boost > .5 ? '加速印製號外！' : '正常運轉', 308, 248);
    gaugeTex.needsUpdate = true;
  }

  let flyT = 1, sheetTimer = 0, clunkPhase = 0, gaugeTimer = 0;
  updaters.push((t, dt) => {
    const w = dt * state.speed * 2.2;
    rollers.forEach(({ g, r }, i) => (g.rotation.z -= (i % 2 ? -1 : 1) * w * (.26 / r)));
    reel.rotation.z -= w * .45;
    fly.rotation.z -= w * .7;
    g1.rotation.z += w * .6; g2.rotation.z -= w * .6 * (16 / 10);
    webTex.offset.x -= dt * state.speed * .35;
    state.printed += dt * state.speed;
    clunkPhase += w;
    if (clunkPhase > Math.PI) { clunkPhase -= Math.PI; hooks.onPressClunk?.(state.speed); }
    sheetTimer += dt * state.speed;
    if (sheetTimer > 1.6 && flyT >= 1) { sheetTimer = 0; flyT = 0; flying.visible = true; }
    if (flyT < 1) {
      flyT = Math.min(1, flyT + dt * 1.2 * state.speed);
      flying.position.set(2.5 + flyT * .55, 1.0 + Math.sin(flyT * Math.PI) * .25 - flyT * .2 + (pileCount * .011) * flyT * 0, 0);
      flying.position.y = THREE.MathUtils.lerp(1.0, .8 + pileCount * .011, flyT) + Math.sin(flyT * Math.PI) * .2;
      flying.rotation.z = -Math.sin(flyT * Math.PI) * .2;
      if (flyT >= 1) { flying.visible = false; addSheet(); }
    }
    beaconGlass.material.emissiveIntensity = .2 + state.boost * 3;
    beaconLight.intensity = state.boost * 40;
    beacon.rotation.y += dt * (2 + state.boost * 10);
    gaugeTimer += dt;
    if (gaugeTimer > .12) { gaugeTimer = 0; drawGauge(); }
  });

  /* =====================================================
     吊扇
     ===================================================== */
  const fans = [];
  for (const [x, z] of [[-6, 2.5], [5.5, 4.5]]) {
    const f = new THREE.Group(); f.position.set(x, ROOM.h, z);
    f.add(cyl(.03, .03, .6, darkSteel, 8, 0, -.3, 0));
    const rotor = new THREE.Group(); rotor.position.y = -.65; f.add(rotor);
    rotor.add(cyl(.16, .2, .18, mat('#d8cfc0', { metal: .3, rough: .4 }), 20));
    for (let i = 0; i < 4; i++) {
      const b = box(1.25, .02, .26, mat('#7a5232', { rough: .5 }), .78, 0, 0);
      const arm = new THREE.Group(); arm.rotation.y = i / 4 * TAU; b.rotation.x = .12; arm.add(b); rotor.add(arm);
    }
    scene.add(f); fans.push({ f, rotor, speed: 3 });
    clickable(f, '吊扇｜點一下切換風速', () => {
      const fan = fans.find((o) => o.f === f);
      fan.speed = fan.speed > 6 ? 1.2 : fan.speed + 2.5;
      hooks.onClick?.();
    });
  }
  updaters.push((t, dt) => fans.forEach((o) => (o.rotor.rotation.y += dt * o.speed)));

  /* =====================================================
     擺鐘
     ===================================================== */
  const clock = new THREE.Group(); clock.position.set(-5.2, 3.4, -HZ + .1);
  clock.add(rbox(1.1, 2.4, .22, .05, mat('#4b2e1b', { rough: .45 }), 0, 0, 0));
  const faceTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#f6f0e1'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, TAU); g.fill();
    g.strokeStyle = '#c9a050'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#1f1a17'; g.font = `700 30px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU - Math.PI / 2; g.fillText(String(i), w / 2 + Math.cos(a) * 96, h / 2 + Math.sin(a) * 96); }
    g.font = `600 16px ${SANS}`; g.fillText('楊梅高中', w / 2, h / 2 + 46);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(.42, 40), new THREE.MeshStandardMaterial({ map: faceTex, roughness: .5 }));
  face.position.set(0, .62, .115); clock.add(face);
  const handMat = mat('#1f1a17');
  const hourHand = new THREE.Group(), minHand = new THREE.Group(), secHand = new THREE.Group();
  hourHand.add(box(.03, .2, .01, handMat, 0, .09, 0)); minHand.add(box(.02, .3, .01, handMat, 0, .14, 0)); secHand.add(box(.008, .33, .01, red, 0, .13, 0));
  for (const [hnd, z] of [[hourHand, .125], [minHand, .132], [secHand, .139]]) { hnd.position.set(0, .62, z); clock.add(hnd); }
  const glassDoor = box(.8, 1.1, .02, mat('#cfe6ff', { transparent: true, opacity: .18, rough: .05 }), 0, -.55, .12); glassDoor.castShadow = false;
  clock.add(glassDoor);
  const pendulum = new THREE.Group(); pendulum.position.set(0, .05, .06);
  pendulum.add(box(.02, .8, .02, brass, 0, -.4, 0), cyl(.12, .12, .03, brass, 24, 0, -.85, 0));
  pendulum.children[1].rotation.x = Math.PI / 2;
  clock.add(pendulum);
  scene.add(clock);
  clickable(clock, '擺鐘｜顯示現在時間', () => hooks.toast?.(`現在時間 ${new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}，檔案館開放中`));
  let lastSec = -1;
  updaters.push((t) => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, hh = (d.getHours() % 12) + m / 60;
    secHand.rotation.z = -s / 60 * TAU; minHand.rotation.z = -m / 60 * TAU; hourHand.rotation.z = -hh / 12 * TAU;
    pendulum.rotation.z = Math.sin(t * Math.PI) * .18;
    if (d.getSeconds() !== lastSec) { lastSec = d.getSeconds(); hooks.onTick?.(); }
  });

  /* =====================================================
     典藏環境監測面板
     ===================================================== */
  const envTex = canvasTexture(512, 384, () => {});
  const env = new THREE.Group(); env.position.set(5.3, 3.75, -HZ + .08);
  env.add(rbox(1.75, 1.35, .1, .04, mat('#222428', { metal: .4, rough: .4 })));
  const envScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: envTex }));
  envScreen.position.z = .055; env.add(envScreen);
  scene.add(env);
  const envState = { temp: 22.4, rh: 48, lux: 160, history: Array.from({ length: 60 }, () => 48) };
  clickable(env, '典藏環境監測｜溫溼度儀表', () => { envState.rh += 4; hooks.toast?.('紙本剪報怕潮，館內濕度維持在 45–55% 之間。'); });
  function drawEnv(t) {
    const { ctx: g, canvas } = envTex.userData; const w = canvas.width, h = canvas.height;
    g.fillStyle = '#0d1418'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7fd1ff'; g.font = `700 26px ${SANS}`; g.fillText('典藏環境監測', 20, 40);
    g.fillStyle = '#5c7a88'; g.font = `500 18px ${SANS}`; g.fillText('ARCHIVE CLIMATE', 210, 40);
    const dial = (cx, label, val, min, max, unit, color) => {
      const cy = 160, R = 70;
      g.strokeStyle = '#1e2c33'; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, R, Math.PI * .8, Math.PI * 2.2); g.stroke();
      const v = (val - min) / (max - min);
      g.strokeStyle = color; g.beginPath(); g.arc(cx, cy, R, Math.PI * .8, Math.PI * .8 + v * Math.PI * 1.4); g.stroke();
      g.fillStyle = '#e9f6ff'; g.font = `700 34px ui-monospace, Consolas, monospace`; g.textAlign = 'center';
      g.fillText(val.toFixed(unit === '%' ? 0 : 1), cx, cy + 10);
      g.font = `500 18px ${SANS}`; g.fillStyle = '#8fb3c4'; g.fillText(`${label} ${unit}`, cx, cy + 44); g.textAlign = 'left';
    };
    dial(100, '溫度', envState.temp, 15, 30, '°C', '#ffb347');
    dial(256, '濕度', envState.rh, 30, 70, '%', '#5fd0ff');
    dial(412, '照度', envState.lux, 0, 300, 'lx', '#b9f27a');
    g.strokeStyle = '#5fd0ff'; g.lineWidth = 3; g.beginPath();
    envState.history.forEach((v, i) => { const x = 20 + i * (w - 40) / 59, y = h - 30 - (v - 35) * 3.2; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.stroke();
    g.fillStyle = '#3b5560'; g.font = `500 16px ${SANS}`; g.fillText('近一小時濕度', 20, h - 8);
    envTex.needsUpdate = true;
  }
  let envTimer = 0;
  updaters.push((t, dt) => {
    envTimer += dt; if (envTimer < .5) return; envTimer = 0;
    envState.temp += (22.4 + Math.sin(t * .05) * .5 - envState.temp) * .1 + (Math.random() - .5) * .04;
    envState.rh += (48 + Math.sin(t * .07) * 2 - envState.rh) * .06 + (Math.random() - .5) * .3;
    envState.lux = 160 + Math.sin(t * .3) * 8;
    envState.history.push(envState.rh); envState.history.shift();
    drawEnv(t);
  });

  /* =====================================================
     地球儀與收音機（閱讀圓桌）
     ===================================================== */
  const globe = new THREE.Group(); globe.position.set(-3.7, .8, 3.75);
  globe.add(cyl(.16, .2, .05, brass, 20, 0, .025, 0), cyl(.02, .02, .3, brass, 8, 0, .17, 0));
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(.27, .012, 8, 40, Math.PI * 1.3), brass);
  meridian.position.y = .52; meridian.rotation.z = Math.PI * .85; globe.add(meridian);
  const globeTex = canvasTexture(512, 256, (g, w, h) => {
    g.fillStyle = '#2a6aa8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7fae5a';
    const blobs = [[.18, .32, .09, .12], [.25, .65, .06, .14], [.5, .3, .07, .07], [.53, .55, .07, .14], [.72, .3, .16, .1], [.85, .7, .06, .05], [.8, .42, .012, .025]];
    for (const [x, y, rx, ry] of blobs) { g.beginPath(); g.ellipse(x * w, y * h, rx * w, ry * h, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#c8282e'; g.beginPath(); g.arc(.8 * w, .42 * h, 4, 0, TAU); g.fill(); // 臺灣
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); }
    for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * w / 16, 0); g.lineTo(i * w / 16, h); g.stroke(); }
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.25, 40, 28), new THREE.MeshStandardMaterial({ map: globeTex, roughness: .5 }));
  const tilt = new THREE.Group(); tilt.position.y = .52; tilt.rotation.z = .41; tilt.add(ball); globe.add(tilt);
  ball.castShadow = true;
  scene.add(globe);
  const globeState = { spin: .3 };
  clickable(globe, '地球儀｜轉一轉', () => {
    gsap.killTweensOf(globeState);
    globeState.spin = 9; gsap.to(globeState, { spin: .3, duration: 4, ease: 'power3.out' });
    hooks.onClick?.();
    hooks.toast?.('梅高的新聞也上過《僑務電子報》，傳到世界各地的僑胞手上。');
  });
  updaters.push((t, dt) => (ball.rotation.y += dt * globeState.spin));

  const radio = new THREE.Group(); radio.position.set(-4.85, .8, 4.0); radio.rotation.y = .5;
  radio.add(rbox(.6, .38, .26, .05, mat('#7a4a26', { rough: .4 }), 0, .19, 0));
  const grill = new THREE.Mesh(new THREE.CircleGeometry(.11, 24), mat('#2a1d15', { rough: .9 })); grill.position.set(-.13, .2, .131); radio.add(grill);
  const dialWin = new THREE.Mesh(new THREE.PlaneGeometry(.22, .08), mat('#ffe2a0', { emissive: '#ffb347', emissiveIntensity: .2 })); dialWin.position.set(.14, .25, .131); radio.add(dialWin);
  const needle = box(.006, .07, .004, red, .06, .25, .134); radio.add(needle);
  for (const x of [.08, .2]) { const k = cyl(.03, .03, .03, brass, 14, x, .11, .14); k.rotation.x = Math.PI / 2; radio.add(k); }
  radio.add(cyl(.004, .004, .5, steel, 6, .24, .58, -.06));
  scene.add(radio);
  const radioState = { on: false };
  clickable(radio, '收音機｜播放梅高新聞台', () => {
    radioState.on = !radioState.on;
    dialWin.material.emissiveIntensity = radioState.on ? 2.2 : .2;
    gsap.to(needle.position, { x: radioState.on ? .2 : .06, duration: .8, ease: 'power2.inOut' });
    hooks.onRadio?.(radioState.on);
  });
  updaters.push((t) => { if (radioState.on) radio.children[0].scale.setScalar(1 + Math.sin(t * 30) * .004); });

  /* =====================================================
     三腳架相機（點擊閃光）
     ===================================================== */
  const cam = new THREE.Group(); cam.position.set(9.6, 0, 6.2); cam.rotation.y = -2.4;
  for (let i = 0; i < 3; i++) { const leg = new THREE.Group(); leg.rotation.y = i / 3 * TAU; const l = cyl(.015, .02, 1.45, darkSteel, 8, 0, .7, .22); l.rotation.x = -.16; leg.add(l); cam.add(leg); }
  const body = rbox(.34, .22, .16, .03, mat('#1d1d1f', { rough: .4 }), 0, 1.5, 0); cam.add(body);
  const lens = cyl(.07, .08, .16, mat('#111', { metal: .5, rough: .3 }), 20, 0, 1.5, .14); lens.rotation.x = Math.PI / 2; cam.add(lens);
  cam.add(box(.12, .07, .08, steel, .08, 1.65, 0));
  const flash = new THREE.PointLight('#ffffff', 0, 14, 1.4); flash.position.set(0, 1.75, .3); cam.add(flash);
  scene.add(cam);
  clickable(cam, '記者相機｜按下快門', () => {
    gsap.fromTo(flash, { intensity: 140 }, { intensity: 0, duration: .5, ease: 'expo.out' });
    hooks.onShutter?.();
    hooks.toast?.('喀嚓！這一刻也會變成明年的剪報。');
  });

  /* =====================================================
     大型新聞牆（右牆）
     ===================================================== */
  const wallTex = canvasTexture(isMobile ? 1280 : 1920, isMobile ? 640 : 960, () => {});
  const vw = new THREE.Group(); vw.position.set(HX - .12, 3.25, -1.2); vw.rotation.y = -Math.PI / 2;
  vw.add(box(7.4, 3.75, .18, mat('#151518', { metal: .5, rough: .4 })));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), new THREE.MeshBasicMaterial({ map: wallTex, toneMapped: false }));
  screen.position.z = .095; vw.add(screen);
  for (const x of [-1.2, 1.2]) vw.add(box(.02, 3.6, .01, mat('#000'), x, 0, .1));
  vw.add(box(7.2, .02, .01, mat('#000'), 0, 0, .1));
  scene.add(vw);
  const wallState = { mode: 0, spot: 0, spotT: 0 };
  clickable(vw, '新聞牆｜點一下切換畫面', () => { wallState.mode = (wallState.mode + 1) % 3; wallState.spotT = 0; hooks.onClick?.(); });
  const glow = new THREE.PointLight('#8fb7ff', 4, 8, 1.5); glow.position.set(HX - 1.4, 3.2, -1.2); scene.add(glow);

  function drawWall(t) {
    const { ctx: g, canvas } = wallTex.userData; const w = canvas.width, h = canvas.height; const k = w / 1920;
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#101633'); bg.addColorStop(1, '#2a1640');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.04)';
    for (let x = 0; x < w; x += 48 * k) g.fillRect(x, 0, 1, h);
    // 標頭
    g.fillStyle = '#c8282e'; g.fillRect(0, 0, w, 88 * k);
    g.fillStyle = '#fff'; g.font = `800 ${52 * k}px ${SANS}`; g.textBaseline = 'middle';
    g.fillText(['梅高新聞儀表板', '今日焦點 · 剪報回顧', '歷年新聞時間軸'][wallState.mode], 36 * k, 46 * k);
    g.font = `600 ${32 * k}px ui-monospace, Consolas, monospace`; g.textAlign = 'right';
    g.fillText(new Date().toLocaleString('zh-TW', { hour12: false }), w - 36 * k, 46 * k); g.textAlign = 'left';
    g.fillStyle = '#ffd27a'; g.fillRect(0, 88 * k, w, 6 * k);

    if (wallState.mode === 0) {
      const cards = [['剪報總數', stats.total, '則'], ['收錄年份', stats.yearsWithNews, '年'], ['最多的一年', stats.peakYear, `${stats.peakCount} 則`], ['保留抽屜', stats.future, '格']];
      cards.forEach(([label, value, unit], i) => {
        const x = 36 * k + i * 300 * k, y = 120 * k;
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, 280 * k, 170 * k);
        g.fillStyle = '#9fb3ff'; g.font = `600 ${28 * k}px ${SANS}`; g.fillText(label, x + 20 * k, y + 36 * k);
        g.fillStyle = '#fff'; g.font = `800 ${74 * k}px ${SANS}`; g.fillText(String(value), x + 20 * k, y + 108 * k);
        g.fillStyle = '#ffd27a'; g.font = `600 ${26 * k}px ${SANS}`; g.fillText(unit, x + 20 * k, y + 150 * k);
      });
      // 長條圖
      const cx = 36 * k, cy = 330 * k, cw = 1190 * k, ch = 560 * k;
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(cx, cy, cw, ch);
      g.fillStyle = '#cfd8ff'; g.font = `700 ${30 * k}px ${SANS}`; g.fillText('各年度剪報數量', cx + 20 * k, cy + 36 * k);
      const ys = stats.perYear; const max = Math.max(...ys.map((d) => d.count), 1);
      const bw = (cw - 60 * k) / ys.length;
      const sweep = (t * .25) % 1;
      ys.forEach((d, i) => {
        const bh = (d.count / max) * (ch - 140 * k);
        const x = cx + 30 * k + i * bw, y = cy + ch - 50 * k - bh;
        const hot = Math.abs(i / ys.length - sweep) < .05;
        g.fillStyle = d.future ? 'rgba(255,255,255,.12)' : hot ? '#ffd27a' : '#7d63c7';
        g.fillRect(x + 3 * k, d.future ? cy + ch - 56 * k : y, bw - 6 * k, d.future ? 6 * k : bh);
        if (!d.future && d.count) { g.fillStyle = '#fff'; g.font = `600 ${18 * k}px ${SANS}`; g.textAlign = 'center'; g.fillText(String(d.count), x + bw / 2, y - 14 * k); }
        g.fillStyle = d.future ? 'rgba(255,255,255,.35)' : '#cfd8ff'; g.font = `500 ${16 * k}px ${SANS}`; g.textAlign = 'center';
        g.fillText(String(d.year).slice(2), x + bw / 2, cy + ch - 24 * k); g.textAlign = 'left';
      });
      // 最新剪報
      const lx = 1250 * k, ly = 120 * k, lw = 634 * k, lh = 770 * k;
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(lx, ly, lw, lh);
      g.fillStyle = '#ffd27a'; g.font = `700 ${30 * k}px ${SANS}`; g.fillText('最新收錄', lx + 22 * k, ly + 40 * k);
      stats.latest.slice(0, 7).forEach((f, i) => {
        const y = ly + 90 * k + i * 98 * k;
        g.fillStyle = '#ff8a8a'; g.font = `600 ${22 * k}px ui-monospace, Consolas, monospace`; g.fillText(f.date, lx + 22 * k, y);
        g.fillStyle = '#fff'; g.font = `600 ${25 * k}px ${SANS}`;
        wrapText(g, f.title, lw - 44 * k, 2).forEach((l, j) => g.fillText(l, lx + 22 * k, y + 34 * k + j * 30 * k));
      });
    } else if (wallState.mode === 1) {
      wallState.spotT += 1 / 4;
      if (wallState.spotT > 28) { wallState.spotT = 0; wallState.spot = (wallState.spot + 1) % stats.all.length; }
      const f = stats.all[wallState.spot];
      if (f) {
        g.fillStyle = '#f2ecdc'; g.fillRect(110 * k, 150 * k, 520 * k, 700 * k);
        g.fillStyle = '#1f1a17'; g.font = `800 ${40 * k}px ${SERIF}`; g.fillText('新 聞 剪 輯', 160 * k, 210 * k);
        g.fillRect(140 * k, 240 * k, 460 * k, 4 * k);
        for (let r = 0; r < 16; r++) { g.fillStyle = 'rgba(31,26,23,.45)'; g.fillRect(150 * k, (290 + r * 32) * k, (r % 4 === 3 ? 260 : 440) * k, 12 * k); }
        g.fillStyle = '#ffd27a'; g.font = `700 ${46 * k}px ui-monospace, Consolas, monospace`; g.fillText(f.date, 720 * k, 230 * k);
        g.fillStyle = '#fff'; g.font = `800 ${70 * k}px ${SERIF}`;
        wrapText(g, f.title, 1100 * k, 5).forEach((l, j) => g.fillText(l, 720 * k, (340 + j * 92) * k));
        g.fillStyle = '#9fb3ff'; g.font = `600 ${30 * k}px ${SANS}`;
        g.fillText(`第 ${wallState.spot + 1} / ${stats.all.length} 則　·　到抽屜櫃打開 ${f.year} 年即可閱讀原件`, 720 * k, 860 * k);
      }
    } else {
      const ys = stats.perYear; const x0 = 90 * k, x1 = w - 90 * k, y0 = 520 * k;
      g.strokeStyle = '#ffd27a'; g.lineWidth = 6 * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke();
      const step = (x1 - x0) / (ys.length - 1);
      const head = (t * 2) % ys.length;
      ys.forEach((d, i) => {
        const x = x0 + i * step;
        const r = (d.future ? 6 : 10 + Math.sqrt(d.count) * 4) * k * (Math.abs(head - i) < .6 ? 1.35 : 1);
        g.fillStyle = d.future ? 'rgba(255,255,255,.25)' : '#c8282e'; g.beginPath(); g.arc(x, y0, r, 0, TAU); g.fill();
        g.fillStyle = d.future ? 'rgba(255,255,255,.4)' : '#fff'; g.font = `600 ${20 * k}px ${SANS}`; g.textAlign = 'center';
        g.save(); g.translate(x, y0 + (i % 2 ? 70 : 50) * k); g.fillText(String(d.year), 0, 0); g.restore();
        if (!d.future && d.count) {
          const up = i % 2 === 0;
          g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y0 - r); g.lineTo(x, up ? 250 * k : 330 * k); g.stroke();
          g.fillStyle = '#cfd8ff'; g.font = `700 ${22 * k}px ${SANS}`; g.fillText(`${d.count} 則`, x, (up ? 235 : 315) * k);
        }
        g.textAlign = 'left';
      });
      g.fillStyle = '#fff'; g.font = `700 ${34 * k}px ${SANS}`;
      g.fillText(`從 ${ys[0].year} 到今天，楊梅高中被報導了 ${stats.total} 次；灰點是留給未來的十個年份。`, 90 * k, 760 * k);
    }
    wallTex.needsUpdate = true;
  }
  let wallTimer = 0;
  updaters.push((t, dt) => { wallTimer += dt; if (wallTimer > .25) { wallTimer = 0; drawWall(t); } });

  /* =====================================================
     辦公桌螢幕
     ===================================================== */
  function monitor(x, y, z, rotY, w = .9, h = .55) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
    g.add(box(.3, .02, .2, darkSteel, 0, .01, 0), box(.05, .3, .05, darkSteel, 0, .16, -.02));
    g.add(rbox(w + .06, h + .06, .05, .015, mat('#141416', { rough: .4 }), 0, .3 + h / 2, 0));
    const tex = canvasTexture(512, Math.round(512 * h / w), () => {});
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    s.position.set(0, .3 + h / 2, .027); g.add(s);
    scene.add(g);
    return { g, tex };
  }
  const monA = monitor(6.25, .82, -3.55, 0);
  const monB = monitor(7.15, .82, -3.45, -.35, .7, .45);
  const monC = monitor(6.6, .82, 1.2, 0);
  // 鍵盤與紙杯
  scene.add(box(.5, .02, .16, mat('#2b2b2e'), 6.6, .83, -2.95));
  scene.add(cyl(.045, .035, .12, mat('#f4f4f4'), 14, 7.5, .88, -2.95));
  const deskPaper = new THREE.Mesh(new THREE.PlaneGeometry(.42, .56), new THREE.MeshStandardMaterial({ map: newspaperTexture(stats.latest[0]?.title || '梅高新聞', [stats.latest[0]?.date || '']), roughness: .9 }));
  deskPaper.rotation.set(-Math.PI / 2, 0, .3); deskPaper.position.set(5.75, .825, -3.0); scene.add(deskPaper);

  let scrollA = 0, monTimer = 0, sys = { cpu: 30, net: 40 };
  function drawMonitors(t) {
    // A：新聞稿系統（標題捲動）
    { const { ctx: g, canvas } = monA.tex.userData; const w = canvas.width, h = canvas.height;
      g.fillStyle = '#071a12'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b6b4a'; g.fillRect(0, 0, w, 34);
      g.fillStyle = '#d9ffe8'; g.font = `700 20px ${SANS}`; g.fillText('梅高新聞稿系統 › 歷年剪報索引', 12, 24);
      scrollA += .6; const lh = 30, n = stats.all.length;
      g.save(); g.beginPath(); g.rect(0, 36, w, h - 36); g.clip();
      const first = Math.floor(scrollA / lh);
      for (let i = 0; i < Math.ceil(h / lh) + 1; i++) {
        const f = stats.all[(first + i) % n]; if (!f) break;
        const y = 60 + i * lh - (scrollA % lh);
        g.fillStyle = '#58d68d'; g.font = `500 16px ui-monospace, Consolas, monospace`; g.fillText(f.date, 12, y);
        g.fillStyle = '#c8f7dc'; g.font = `500 17px ${SANS}`; g.fillText(wrapText(g, f.title, w - 130, 1)[0] || '', 118, y);
      }
      g.restore();
      if ((t * 2 | 0) % 2) { g.fillStyle = '#58d68d'; g.fillRect(12, h - 18, 10, 14); }
      monA.tex.needsUpdate = true; }
    // B：系統狀態
    { const { ctx: g, canvas } = monB.tex.userData; const w = canvas.width, h = canvas.height;
      sys.cpu += (30 + Math.sin(t) * 20 + state.speed * 8 - sys.cpu) * .2; sys.net += (40 + Math.random() * 30 - sys.net) * .2;
      g.fillStyle = '#10121a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#9fb3ff'; g.font = `700 22px ${SANS}`; g.fillText('伺服器狀態', 14, 30);
      [['CPU', sys.cpu, '#ff7a6b'], ['網路', sys.net, '#5fd0ff'], ['儲存', stats.total / 6, '#b9f27a']].forEach(([l, v, c], i) => {
        const y = 64 + i * 66;
        g.fillStyle = '#cfd8ff'; g.font = `600 18px ${SANS}`; g.fillText(`${l}  ${Math.round(v)}%`, 14, y);
        g.fillStyle = '#23283a'; g.fillRect(14, y + 10, w - 28, 18);
        g.fillStyle = c; g.fillRect(14, y + 10, (w - 28) * Math.min(v, 100) / 100, 18);
      });
      monB.tex.needsUpdate = true; }
    // C：版面編排（年度圓餅）
    { const { ctx: g, canvas } = monC.tex.userData; const w = canvas.width, h = canvas.height;
      g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f1a17'; g.font = `800 24px ${SERIF}`; g.fillText('版面編排中…', 16, 34);
      const cx = 140, cy = h / 2 + 18, R = 100; let a0 = -Math.PI / 2 + t * .2;
      const colors = ['#6f4fa3', '#c8282e', '#c9a050', '#2f6b5a', '#3d5a8a', '#8a5a33'];
      stats.perYear.filter((d) => d.count).forEach((d, i) => {
        const a1 = a0 + d.count / stats.total * TAU;
        g.fillStyle = colors[i % colors.length]; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a1); g.closePath(); g.fill(); a0 = a1;
      });
      g.fillStyle = '#f2ecdc'; g.beginPath(); g.arc(cx, cy, 46, 0, TAU); g.fill();
      g.fillStyle = '#1f1a17'; g.font = `800 26px ${SANS}`; g.textAlign = 'center'; g.fillText(stats.total, cx, cy + 9); g.textAlign = 'left';
      for (let r = 0; r < 9; r++) { g.fillStyle = r === 0 ? '#c8282e' : 'rgba(31,26,23,.4)'; g.fillRect(270, 70 + r * 24, r === 0 ? 210 : 190 - (r % 3) * 30, r === 0 ? 14 : 9); }
      monC.tex.needsUpdate = true; }
  }
  updaters.push((t, dt) => { monTimer += dt; if (monTimer > .08) { monTimer = 0; drawMonitors(t); } });

  // 初始繪製
  drawGauge(); drawEnv(0); drawWall(0); drawMonitors(0);

  return {
    update(t, dt) { for (const u of updaters) u(t, dt); },
    press, pressState: state, boostPress, videoWall: vw, wallState, globe, radio, cam, clock, env,
    monitors: [monA, monB, monC],
  };
}
