import * as THREE from 'three';
import { canvasTexture, wrapText, SERIF, SANS } from './textures.js';
import { clickable } from './kit.js';

const PW = .5, PH = .68, SX = .58, SY = .78;

function bentPlane() {
  const g = new THREE.PlaneGeometry(PW, PH, 8, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (PW / 2); p.setZ(i, -.025 * x * x); }
  g.computeVertexNormals();
  return g;
}
const GEO = bentPlane();
const BACK_MAT = new THREE.MeshStandardMaterial({ color: '#e7dec8', roughness: .95, depthTest: false });

function clippingTexture(file, index, total) {
  return canvasTexture(320, 436, (g, w, h) => {
    const tone = 228 + Math.random() * 14;
    g.fillStyle = `rgb(${tone + 8},${tone + 2},${tone - 18})`; g.fillRect(0, 0, w, h);
    // 紙張邊緣陰影與泛黃
    const vg = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(120,90,40,.22)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    // 膠帶
    g.save(); g.translate(w / 2, 10); g.rotate((Math.random() - .5) * .12);
    g.fillStyle = 'rgba(240,215,140,.75)'; g.fillRect(-46, -12, 92, 26); g.restore();
    g.fillStyle = '#1f1a17';
    g.font = `700 15px ${SANS}`; g.fillText('楊梅高中 · 新聞剪輯', 16, 44);
    g.textAlign = 'right'; g.fillText(`No.${index + 1}/${total}`, w - 16, 44); g.textAlign = 'left';
    g.fillRect(16, 52, w - 32, 2.5); g.fillRect(16, 57, w - 32, 1);
    g.fillStyle = '#c8282e'; g.font = `800 25px ui-monospace, Consolas, monospace`;
    g.fillText(file.date || String(file.year), 16, 90);
    g.fillStyle = '#1f1a17'; g.font = `800 27px ${SERIF}`;
    const lines = wrapText(g, file.title, w - 32, 6);
    lines.forEach((l, i) => g.fillText(l, 16, 130 + i * 35));
    let y = 130 + lines.length * 35 + 4;
    if (y < h - 110) {
      g.fillStyle = 'rgba(80,70,60,.28)'; g.fillRect(16, y, (w - 40) / 2, 74);
      for (let r = 0; r < 5; r++) { g.fillStyle = 'rgba(31,26,23,.38)'; g.fillRect(w / 2 + 4, y + 6 + r * 15, (w - 40) / 2 - (r === 4 ? 40 : 0), 6); }
      y += 90;
    }
    for (; y < h - 22; y += 15) { g.fillStyle = 'rgba(31,26,23,.3)'; g.fillRect(16, y, (w - 32) * (Math.random() < .15 ? .55 : 1), 6); }
    if (file.kind === 'image') { g.fillStyle = '#6f4fa3'; g.font = `700 14px ${SANS}`; g.fillText('〔圖片檔〕', w - 96, h - 10); }
  });
}

export function createPapers(scene) {
  const group = new THREE.Group();
  scene.add(group);
  let items = [];
  let hovered = null;

  function layout(n, view) {
    const { aspect, freeW, freeH } = view; // freeW/freeH：未被面板遮住的畫面比例
    const aspectEff = aspect * freeW / freeH;
    let cols = n <= 3 ? n : Math.round(Math.sqrt(n * aspectEff * (SY / SX)));
    cols = THREE.MathUtils.clamp(cols, 1, 12);
    const rows = Math.ceil(n / cols);
    return { cols, rows, W: cols * SX, H: rows * SY };
  }

  /** 計算剪報位置與相機落點。 */
  function plan(n, drawerWorld, frontZ, camera, view) {
    const { cols, rows, W, H } = layout(n, view);
    const planeZ = frontZ + 1.55;
    const cx = THREE.MathUtils.clamp(drawerWorld.x, -1.2, 1.2);
    const cy = Math.max(2.05, H / 2 + .3);
    const homes = [];
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      const inRow = Math.min(cols, n - r * cols);
      homes.push(new THREE.Vector3(cx + (c - (inRow - 1) / 2) * SX, cy + ((rows - 1) / 2 - r) * SY, planeZ + (Math.random() - .5) * .02));
    }
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = THREE.MathUtils.clamp(Math.max((H * 1.12) / (2 * t * view.freeH), (W * 1.1) / (2 * t * camera.aspect * view.freeW), 2.2), 2.2, 13);
    // 讓剪報落在未被遮住的區域中央
    const ndcX = view.freeX * 2 - 1, ndcY = 1 - view.freeY * 2;
    const target = new THREE.Vector3(cx - ndcX * d * t * camera.aspect, cy - ndcY * d * t, planeZ);
    const camPos = new THREE.Vector3(target.x, target.y, planeZ + d);
    return { homes, target, camPos };
  }

  function clear() {
    for (const it of items) { gsap.killTweensOf(it.mesh.position); gsap.killTweensOf(it.mesh.rotation); gsap.killTweensOf(it.mesh.scale); it.tex.dispose(); }
    group.clear(); items = []; hovered = null;
  }

  function show(files, drawerWorld, homes, onPick, onPaperSound) {
    clear();
    files.forEach((file, i) => {
      const tex = clippingTexture(file, i, files.length);
      const m = new THREE.Group();
      const front = new THREE.Mesh(GEO, new THREE.MeshStandardMaterial({ map: tex, roughness: .92, emissive: new THREE.Color('#fff2c8'), emissiveIntensity: 0, depthTest: false }));
      front.renderOrder = 20 + i * 2 + 1;
      const back = new THREE.Mesh(GEO, BACK_MAT); back.rotation.y = Math.PI; back.renderOrder = 20 + i * 2;
      front.castShadow = true;
      m.add(front, back);
      m.position.copy(drawerWorld).add(new THREE.Vector3((Math.random() - .5) * .2, .05, -.2));
      m.rotation.set(-Math.PI / 2, 0, (Math.random() - .5) * .4);
      m.scale.setScalar(.5);
      clickable(m, `${file.date}｜${file.title}`, () => onPick(i));
      m.userData.paperIndex = i;
      group.add(m);
      const tilt = (Math.random() - .5) * .07;
      const delay = .15 + i * .035;
      gsap.to(m.position, { x: homes[i].x, y: homes[i].y, z: homes[i].z, duration: .9, delay, ease: 'back.out(1.3)' });
      gsap.to(m.rotation, { x: 0, y: 0, z: tilt, duration: .9, delay, ease: 'power2.out' });
      gsap.to(m.scale, { x: 1, y: 1, z: 1, duration: .9, delay, ease: 'power2.out' });
      if (i % 4 === 0) gsap.delayedCall(delay, () => onPaperSound?.());
      items.push({ mesh: m, front, tex, file, home: homes[i], tilt });
    });
  }

  function hide(drawerWorld, done) {
    const list = items; items = [];
    if (!list.length) { done?.(); return; }
    list.forEach((it, i) => {
      const delay = (list.length - i) * .012;
      gsap.to(it.mesh.position, { x: drawerWorld.x, y: drawerWorld.y + .05, z: drawerWorld.z - .2, duration: .5, delay, ease: 'power2.in' });
      gsap.to(it.mesh.rotation, { x: -Math.PI / 2, duration: .5, delay });
      gsap.to(it.mesh.scale, { x: .4, y: .4, z: .4, duration: .5, delay, onComplete: () => { group.remove(it.mesh); it.tex.dispose(); it.front.material.dispose(); } });
    });
    gsap.delayedCall(.55 + list.length * .012, () => done?.());
  }

  function setHover(index) {
    if (hovered === index) return;
    const prev = items[hovered]; const next = items[index];
    if (prev) { gsap.to(prev.mesh.scale, { x: 1, y: 1, z: 1, duration: .25 }); gsap.to(prev.mesh.position, { z: prev.home.z, duration: .25 }); prev.front.material.emissiveIntensity = 0; }
    if (next) { gsap.to(next.mesh.scale, { x: 1.14, y: 1.14, z: 1.14, duration: .25 }); gsap.to(next.mesh.position, { z: next.home.z + .12, duration: .25 }); next.front.material.emissiveIntensity = .12; }
    hovered = index ?? null;
  }

  /** 點選時剪報飛到鏡頭前。 */
  function lift(index, camera) {
    const it = items[index]; if (!it) return Promise.resolve();
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    const to = camera.position.clone().add(dir.multiplyScalar(1.1));
    return new Promise((res) => {
      gsap.to(it.mesh.position, { x: to.x, y: to.y, z: to.z, duration: .45, ease: 'power2.inOut', onComplete: res });
      gsap.to(it.mesh.rotation, { z: 0, duration: .45 });
    });
  }
  function settle(index) {
    const it = items[index]; if (!it) return;
    gsap.to(it.mesh.position, { x: it.home.x, y: it.home.y, z: it.home.z, duration: .6, ease: 'power2.out' });
    gsap.to(it.mesh.rotation, { z: it.tilt, duration: .6 });
    gsap.to(it.mesh.scale, { x: 1, y: 1, z: 1, duration: .3 });
  }

  /** 視窗改變時把剪報移到新位置。 */
  function relayout(homes) {
    items.forEach((it, i) => {
      if (!homes[i]) return;
      it.home = homes[i];
      gsap.to(it.mesh.position, { x: it.home.x, y: it.home.y, z: it.home.z, duration: .6, ease: 'power2.out' });
    });
  }

  function update(t) {
    items.forEach((it, i) => { it.mesh.rotation.y = Math.sin(t * .8 + i) * .03; });
  }

  return { group, show, hide, plan, relayout, setHover, lift, settle, update, clear, get count() { return items.length; } };
}
