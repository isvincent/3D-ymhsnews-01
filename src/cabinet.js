import * as THREE from 'three';
import { mat, box, rbox, cyl, clickable } from './kit.js';
import { canvasTexture, woodTexture, SERIF, SANS } from './textures.js';
import { ROOM } from './world.js';

const CELL_W = 1.12, CELL_H = .68, DEPTH = 1.3, PLINTH = .35;

function drawerFace(slot) {
  return canvasTexture(320, 192, (g, w, h) => {
    const base = slot.future ? '#5d5148' : '#8d5a30';
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = 'rgba(30,12,4,.16)'; g.lineWidth = Math.random() * 2 + .5;
      const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5, w * .7, y - 5, w, y); g.stroke();
    }
    // 內框倒角
    g.strokeStyle = 'rgba(255,230,190,.25)'; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(16, 16, w - 32, h - 32);
    // 黃銅名牌
    const lx = w / 2 - 92, ly = 24, lw = 184, lh = 74;
    const gr = g.createLinearGradient(0, ly, 0, ly + lh);
    gr.addColorStop(0, slot.future ? '#a7a29a' : '#e9c977'); gr.addColorStop(1, slot.future ? '#76716a' : '#a77b2c');
    g.fillStyle = gr; g.fillRect(lx, ly, lw, lh);
    g.fillStyle = slot.future ? '#e4e0d8' : '#f7f0de'; g.fillRect(lx + 8, ly + 8, lw - 16, lh - 16);
    g.fillStyle = slot.future ? '#7a736b' : '#1f1a17';
    g.font = `800 46px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(slot.year), w / 2, ly + lh / 2 + 2);
    g.font = `600 22px ${SANS}`;
    g.fillStyle = slot.future ? 'rgba(255,255,255,.75)' : '#f6e6c0';
    const sub = slot.future ? '保留給未來' : (slot.files.length ? `${slot.files.length} 則剪報` : '本年度無剪報');
    g.fillText(sub, w / 2, h - 30);
  });
}

export function buildCabinet(scene, slots, { cols = 7 } = {}) {
  const rows = Math.ceil(slots.length / cols);
  const W = cols * CELL_W + .26, H = rows * CELL_H + .22;
  const group = new THREE.Group();
  const backZ = -ROOM.d / 2 + .05;
  const frontZ = backZ + DEPTH;
  group.position.set(0, 0, 0);
  scene.add(group);

  const body = new THREE.MeshStandardMaterial({ map: woodTexture('#5a3820'), roughness: .5 });
  const brass = mat('#c9a050', { metal: .85, rough: .28 });
  const inner = mat('#2a1a10', { rough: 1 });

  // 櫃體：底座、側板、頂板、背板、隔板
  group.add(box(W + .2, PLINTH, DEPTH + .1, mat('#3a2415', { rough: .6 }), 0, PLINTH / 2, backZ + DEPTH / 2));
  group.add(box(.13, H, DEPTH, body, -W / 2 + .065, PLINTH + H / 2, backZ + DEPTH / 2));
  group.add(box(.13, H, DEPTH, body, W / 2 - .065, PLINTH + H / 2, backZ + DEPTH / 2));
  group.add(box(W, .11, DEPTH, body, 0, PLINTH + .055, backZ + DEPTH / 2));
  group.add(box(W, .11, DEPTH, body, 0, PLINTH + H - .055, backZ + DEPTH / 2));
  group.add(box(W, H, .05, inner, 0, PLINTH + H / 2, backZ + .03));
  for (let c = 1; c < cols; c++) group.add(box(.03, H - .2, DEPTH - .02, inner, -W / 2 + .13 + c * CELL_W, PLINTH + H / 2, backZ + DEPTH / 2));
  for (let r = 1; r < rows; r++) group.add(box(W - .2, .03, DEPTH - .02, inner, 0, PLINTH + .11 + r * CELL_H, backZ + DEPTH / 2));
  // 頂冠
  const topY = PLINTH + H;
  group.add(box(W + .3, .1, DEPTH + .2, mat('#3a2415', { rough: .5 }), 0, topY + .05, backZ + DEPTH / 2));
  group.add(box(W + .1, .62, .12, body, 0, topY + .41, backZ + .1));

  // LED 跑馬燈（顯示最新新聞標題）
  const ticker = canvasTexture(2048, 96, () => {});
  ticker.anisotropy = 8;
  const tickerMesh = new THREE.Mesh(new THREE.PlaneGeometry(W - .2, .4), new THREE.MeshBasicMaterial({ map: ticker, toneMapped: false }));
  tickerMesh.position.set(0, topY + .42, backZ + .17);
  group.add(tickerMesh);
  group.add(box(W - .08, .5, .04, mat('#111', { rough: .4 }), 0, topY + .42, backZ + .15));

  const drawers = [];
  slots.forEach((slot, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const x = -W / 2 + .13 + CELL_W * (c + .5);
    const y = PLINTH + H - .11 - CELL_H * (r + .5);
    const d = new THREE.Group();
    d.position.set(x, y, frontZ - .02);
    d.userData.closedZ = d.position.z;

    const faceMat = new THREE.MeshStandardMaterial({ map: drawerFace(slot), roughness: .55, emissive: new THREE.Color('#ffcf7a'), emissiveIntensity: 0 });
    const sideMat = slot.future ? mat('#4b423b', { rough: .6 }) : mat('#6e4527', { rough: .6 });
    const front = new THREE.Mesh(new THREE.BoxGeometry(CELL_W - .07, CELL_H - .07, .06), [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat]);
    front.castShadow = front.receiveShadow = true;
    d.add(front);

    // 把手
    const handle = new THREE.Group();
    const bar = cyl(.018, .018, .28, brass, 10); bar.rotation.z = Math.PI / 2; bar.position.z = .07;
    handle.add(bar, cyl(.02, .02, .06, brass, 8, -.13, 0, .04), cyl(.02, .02, .06, brass, 8, .13, 0, .04));
    handle.children[1].rotation.x = handle.children[2].rotation.x = Math.PI / 2;
    handle.position.y = -.12;
    d.add(handle);

    // 抽屜盒（拉出時看得到）
    const bd = DEPTH - .12;
    const sides = mat('#b98a5c', { rough: .7 });
    d.add(box(CELL_W - .12, .03, bd, sides, 0, -CELL_H / 2 + .06, -bd / 2));
    d.add(box(.03, CELL_H - .18, bd, sides, -(CELL_W - .12) / 2, -.04, -bd / 2));
    d.add(box(.03, CELL_H - .18, bd, sides, (CELL_W - .12) / 2, -.04, -bd / 2));
    d.add(box(CELL_W - .12, CELL_H - .18, .03, sides, 0, -.04, -bd + .02));

    // 抽屜裡的紙疊
    if (slot.files.length) {
      const hgt = Math.min(slot.files.length, 44) * .006 + .01;
      const stackMesh = box(.66, hgt, .9, mat('#efe7d3', { rough: .95 }), 0, -CELL_H / 2 + .075 + hgt / 2, -.55);
      stackMesh.castShadow = false;
      d.add(stackMesh);
    }
    if (slot.future) {
      const lock = new THREE.Group();
      lock.add(box(.09, .08, .03, brass));
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 6, 14, Math.PI), brass);
      shackle.position.y = .04; lock.add(shackle);
      lock.position.set(.34, .17, .05);
      d.add(lock);
    }

    d.userData.slot = slot;
    d.userData.faceMat = faceMat;
    d.userData.index = i;
    clickable(d, slot.future ? `${slot.year}｜保留抽屜` : `${slot.year}｜${slot.files.length} 則剪報`, null);
    group.add(d);
    drawers.push(d);
  });

  // 櫃子前的小頂燈
  const spot = new THREE.SpotLight('#ffe2b0', 22, 9, .62, .7, 1.2);
  spot.position.set(0, ROOM.h - .2, frontZ + 3.4);
  spot.target.position.set(0, 1.6, frontZ);
  scene.add(spot, spot.target);

  // 跑馬燈繪製
  let tickerText = '梅高新聞檔案館　歡迎參觀';
  let offset = 0;
  function setTicker(text) { tickerText = text; }
  function updateTicker(dt) {
    const { ctx: g, canvas } = ticker.userData;
    const w = canvas.width, h = canvas.height;
    g.fillStyle = '#120806'; g.fillRect(0, 0, w, h);
    g.font = `700 60px ${SANS}`; g.textBaseline = 'middle';
    const tw = g.measureText(tickerText).width + 200;
    offset = (offset + dt * 260) % tw;
    g.fillStyle = '#ffb347'; g.shadowColor = '#ff8a00'; g.shadowBlur = 16;
    for (let x = -offset; x < w; x += tw) g.fillText(tickerText, x, h / 2 + 3);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(0,0,0,.35)';
    for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h);
    for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    ticker.needsUpdate = true;
  }

  return {
    group, drawers, frontZ, topY, width: W, rows, cols,
    setTicker, updateTicker,
    center: new THREE.Vector3(0, PLINTH + H / 2, frontZ),
  };
}
