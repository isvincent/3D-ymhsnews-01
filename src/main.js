import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from './config.js';
import { loadNews, buildYearSlots, previewUrl, viewUrl } from './data.js';
import { buildWorld, ROOM } from './world.js';
import { buildCabinet } from './cabinet.js';
import { buildMachines } from './machines.js';
import { buildPeople } from './people.js';
import { createPapers } from './papers.js';
import { createAudio } from './audio.js';
import { newspaperTexture } from './textures.js';
import { setupPWA } from './pwa.js';

const $ = (id) => document.getElementById(id);
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 720;
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

/* ---------------- 載入 ---------------- */
function loadImage(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

let news;
try {
  [news] = await Promise.all([loadNews()]);
} catch (err) {
  $('loader-text').textContent = '讀不到剪報清單。請用網頁伺服器開啟（見 README），或檢查 data/news.json。';
  throw err;
}
const emblemImg = await loadImage('assets/emblem.jpg');
const slots = buildYearSlots(news.byYear);

/* ---------------- 統計 ---------------- */
const all = slots.flatMap((s) => s.files);
const allDesc = [...all].sort((a, b) => b.sortKey.localeCompare(a.sortKey));
const withNews = slots.filter((s) => s.files.length);
const peak = withNews.reduce((m, s) => (s.files.length > m.files.length ? s : m), withNews[0] || { year: '-', files: [] });
const emptyPast = slots.filter((s) => !s.future && !s.files.length).map((s) => s.year);
const stats = {
  total: all.length,
  yearsWithNews: withNews.length,
  peakYear: peak.year, peakCount: peak.files.length,
  future: slots.filter((s) => s.future).length,
  perYear: slots.map((s) => ({ year: s.year, count: s.files.length, future: s.future })),
  latest: allDesc.slice(0, 12),
  all: allDesc,
};
const firstItem = [...all].sort((a, b) => a.sortKey.localeCompare(b.sortKey))[0];
$('subtitle').textContent = `楊梅高中歷年新聞剪輯 · ${slots[0].year}–${withNews.at(-1)?.year ?? ''} · 共 ${stats.total} 則`;

/* ---------------- 場景 ---------------- */
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile || devicePixelRatio < 2, powerPreference: 'high-performance' });
} catch (err) {
  $('loader-text').textContent = '這台裝置的瀏覽器無法啟用 WebGL，請改用新版 Chrome、Edge 或 Safari。';
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .05, 200);

const env = buildWorld(scene, { emblemImg, isMobile, sampleHeadlines: [firstItem, allDesc[0]] });
const cabinet = buildCabinet(scene, slots, { cols: CONFIG.cabinetColumns });
cabinet.setTicker(stats.latest.map((f) => `${f.date}　${f.title}`).join('　　◆　　'));

const audio = createAudio();
setupPWA({ toast: (m, ms) => ui.toast(m, ms) });
const ui = {
  toast(msg, ms = 3800) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(ui._tt); ui._tt = setTimeout(() => (t.hidden = true), ms);
  },
};

const machines = buildMachines(scene, {
  stats, isMobile,
  hooks: {
    toast: (m) => ui.toast(m),
    onClick: () => audio.click(),
    onPressBoost: () => { audio.pressLevel(3.2); setTimeout(() => audio.pressLevel(1), 6500); ui.toast('號外！印刷機全速運轉中。'); },
    onPressClunk: (s) => audio.pressClunk(s),
    onRadio: (on) => { audio.radio(on); ui.toast(on ? '梅高新聞台播放中，再點一次關掉。' : '收音機已關閉。'); },
    onShutter: () => audio.shutter(),
  },
});

const bubbles = [];
const people = buildPeople(scene, {}, {
  newspaperTex: newspaperTexture(pick(all)?.title || '梅高新聞', []),
  isBusy: () => false,
  say(p, text) {
    bubbles.filter((b) => b.p === p).forEach(removeBubble);
    const el = document.createElement('div');
    el.className = 'bubble';
    el.innerHTML = `<b>${p.name}・${p.role}</b>`;
    el.append(document.createTextNode(text));
    $('bubbles').append(el);
    const b = { p, el, until: performance.now() + 4800 };
    bubbles.push(b);
    audio.speak(text);
  },
  reporterLines: [
    '截稿前還要再整理幾則剪報！',
    '點後面抽屜櫃上的年份，就能翻那一年的剪報。',
    `目前檔案館一共收了 ${stats.total} 則新聞剪輯。`,
  ],
  editorLines: [
    `${stats.peakYear} 年是收錄最多的一年，共有 ${stats.peakCount} 則。`,
    '點我身後的新聞牆，可以切換儀表板、焦點新聞與時間軸。',
    `從 ${slots[0].year} 年起，已經有 ${stats.yearsWithNews} 個年度留下了剪報。`,
  ],
  onEditorTalk: () => { machines.wallState.mode = (machines.wallState.mode + 1) % 3; },
  archivistLines: [
    '歡迎來到梅高新聞檔案館！每個抽屜放一年份的剪報。',
    firstItem ? `館裡最早的一則是 ${firstItem.date}〈${firstItem.title}〉。` : '館裡的剪報都依日期排好了。',
    `上鎖的灰色抽屜保留給未來 ${CONFIG.futureYears} 年的好消息。`,
    ...(emptyPast.length ? [`${emptyPast.join('、')} 年的資料夾目前還沒有剪報，抽屜是空的。`] : []),
  ],
  printerLines: ['號外號外！點這台印刷機會加速印報。', '滾筒轉一圈，新聞就上紙了。', '看看控制台的計數器，今天印了不少份。'],
  onPrinterTalk: () => machines.boostPress(),
  studentLines: () => { const f = pick(all); return f ? `我在看 ${f.date} 的〈${f.title}〉。` : '好多剪報可以看！'; },
  onPageFlip: () => audio.paper(),
});
function removeBubble(b) { b.el.remove(); bubbles.splice(bubbles.indexOf(b), 1); }

const papers = createPapers(scene);

/* ---------------- 鏡頭 ---------------- */
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = .08;
controls.minDistance = 1;
controls.maxDistance = 42;
controls.maxPolarAngle = Math.PI * .49;
controls.zoomSpeed = 1.1;
controls.rotateSpeed = isMobile ? .7 : .9;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

function overview() {
  const portrait = camera.aspect < 1;
  return portrait
    ? { pos: new THREE.Vector3(2, 17, 25), target: new THREE.Vector3(0, .5, 1.2) }
    : { pos: new THREE.Vector3(3, 8.6, 17.5), target: new THREE.Vector3(0, 1.7, -1.8) };
}
{ const o = overview(); camera.position.set(o.pos.x * 1.8, o.pos.y * 2.2, o.pos.z * 1.6); controls.target.copy(o.target); }

let flight = null;
function flyTo(pos, target, duration = 1.4) {
  flight?.kill();
  controls.enabled = false;
  flight = gsap.timeline({ onComplete: () => { controls.enabled = true; flight = null; } });
  flight.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration, ease: 'power2.inOut' }, 0);
  flight.to(controls.target, { x: target.x, y: target.y, z: target.z, duration, ease: 'power2.inOut' }, 0);
  return flight;
}

/* ---------------- 抽屜與剪報 ---------------- */
const panel = $('drawer-panel');
let openState = null; // { drawer, slot, worldPos }
let busy = false;

function freeView() {
  // 依面板實際位置計算「沒被遮住」的畫面區域，任何尺寸、直橫向都適用
  const w = innerWidth, h = innerHeight;
  const top = Math.min(document.querySelector('.topbar').getBoundingClientRect().bottom + 8, h * .3);
  const r = panel.hidden ? null : panel.getBoundingClientRect();
  if (r && r.top > h * .35) { // 面板在下方（手機直向）
    const freeH = Math.max(.25, (r.top - 8 - top) / h);
    return { aspect: w / h, freeW: 1, freeX: .5, freeH, freeY: (top + freeH * h / 2) / h };
  }
  const left = r ? r.right + 12 : 0;
  const tb = document.querySelector('.toolbar').getBoundingClientRect();
  const bottom = tb.top > h * .5 ? tb.top - 8 : h; // 工具列在下方時避開
  const freeW = (w - left) / w, freeH = Math.max(.3, (bottom - top) / h);
  return { aspect: w / h, freeW, freeX: (left + freeW * w / 2) / w, freeH, freeY: (top + freeH * h / 2) / h };
}

function drawerWorld(d) {
  const p = new THREE.Vector3(); d.getWorldPosition(p); return p;
}

cabinet.drawers.forEach((d) => { d.userData.action = () => toggleDrawer(d); });

async function closeDrawer({ silent } = {}) {
  if (!openState) return;
  const { drawer } = openState;
  const wp = drawerWorld(drawer);
  closeViewer(true);
  panel.hidden = true;
  openState = null;
  if (view === 'drawer') view = 'free';
  if (!silent) audio.drawerClose();
  await new Promise((res) => papers.hide(wp, res));
  gsap.to(drawer.position, { z: drawer.userData.closedZ, duration: .45, ease: 'power2.inOut' });
}

async function toggleDrawer(d, { thenOpenId } = {}) {
  if (busy) return;
  const slot = d.userData.slot;
  if (openState?.drawer === d) { await closeDrawer(); return; }
  if (slot.future) {
    audio.locked();
    gsap.fromTo(d.position, { x: d.position.x - .02 }, { x: d.position.x, duration: .35, ease: 'elastic.out(4, .2)' });
    ui.toast(`${slot.year} 年的抽屜還鎖著，保留給未來的新聞。`);
    return;
  }
  busy = true;
  try {
    if (openState) await closeDrawer({ silent: true });
    audio.drawerOpen();
    await gsap.to(d.position, { z: d.userData.closedZ + .72, duration: .55, ease: 'power2.out' });
    const wp = drawerWorld(d);
    openState = { drawer: d, slot };
    view = 'drawer';
    fillPanel(slot);
    if (!slot.files.length) {
      flyTo(new THREE.Vector3(wp.x, wp.y + 1.2, wp.z + 3.2), new THREE.Vector3(wp.x, wp.y, wp.z), 1.1);
      ui.toast(`${slot.year} 年的資料夾目前沒有剪報。`);
      return;
    }
    const plan = papers.plan(slot.files.length, wp, cabinet.frontZ, camera, freeView());
    flyTo(plan.camPos, plan.target, 1.2);
    papers.show(slot.files, wp, plan.homes, (i) => openPaper(i), () => audio.paper());
    if (thenOpenId) {
      const idx = slot.files.findIndex((f) => f.id === thenOpenId);
      if (idx >= 0) setTimeout(() => openPaper(idx), 1500);
    }
  } finally { busy = false; }
}

function fillPanel(slot) {
  $('panel-year').textContent = `${slot.year} 年`;
  $('panel-meta').textContent = slot.files.length
    ? `共 ${slot.files.length} 則剪報，依日期排列。點紙張或下方標題閱讀 PDF。`
    : '';
  const list = $('panel-list');
  list.innerHTML = '';
  if (!slot.files.length) {
    const p = document.createElement('p'); p.className = 'panel__empty';
    p.textContent = '這一年的雲端資料夾目前沒有檔案。之後放進新的剪報，這個抽屜就會自動裝滿。';
    list.append(p);
  }
  slot.files.forEach((f, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.innerHTML = `<span class="d"></span><span class="t"></span>`;
    b.querySelector('.d').textContent = f.date + (f.kind === 'image' ? '　圖片' : '');
    b.querySelector('.t').textContent = f.title;
    b.addEventListener('click', () => openPaper(i));
    b.addEventListener('pointerenter', () => papers.setHover(i));
    b.addEventListener('pointerleave', () => papers.setHover(null));
    li.append(b); list.append(li);
  });
  panel.hidden = false;
  panel.scrollTop = 0;
}

/* ---------------- PDF 檢視 ---------------- */
const viewer = $('viewer');
const iframe = $('viewer-iframe');
let viewing = -1;

async function openPaper(i) {
  if (!openState) return;
  const f = openState.slot.files[i]; if (!f) return;
  audio.paper();
  if (viewing < 0) await papers.lift(i, camera);
  else papers.settle(viewing);
  viewing = i;
  $('viewer-date').textContent = `${f.date}　·　${openState.slot.year} 年第 ${i + 1} 則，共 ${openState.slot.files.length} 則`;
  $('viewer-title').textContent = f.title;
  $('viewer-open').href = viewUrl(f.id);
  iframe.src = previewUrl(f.id);
  viewer.hidden = false;
  [...$('panel-list').querySelectorAll('button')].forEach((b, k) => b.classList.toggle('is-hot', k === i));
  $('viewer-close').focus({ preventScroll: true });
}
function closeViewer(quiet) {
  if (viewer.hidden) return;
  viewer.hidden = true;
  iframe.src = 'about:blank';
  if (viewing >= 0 && !quiet) papers.settle(viewing);
  viewing = -1;
}
function stepPaper(dir) {
  if (!openState || viewing < 0) return;
  const n = openState.slot.files.length;
  openPaper((viewing + dir + n) % n);
}
$('viewer-close').addEventListener('click', () => closeViewer());
$('viewer-prev').addEventListener('click', () => stepPaper(-1));
$('viewer-next').addEventListener('click', () => stepPaper(1));
viewer.addEventListener('click', (e) => { if (e.target === viewer) closeViewer(); });
$('panel-close').addEventListener('click', () => closeDrawer());

/* 牆上裱框剪報：點了直接打開那一則 */
env.frames.forEach(({ group, item }) => {
  if (!item) return;
  group.userData.label = `裱框剪報｜${item.date}`;
  group.userData.action = () => {
    const d = cabinet.drawers.find((x) => x.userData.slot.year === item.year);
    if (d) toggleDrawer(d, { thenOpenId: item.id });
  };
});

/* ---------------- 回全景、導覽 ---------------- */
async function goHome() {
  stopTour();
  closeViewer(true);
  if (openState) await closeDrawer();
  const o = overview();
  flyTo(o.pos, o.target, 1.5);
  view = 'overview';
}
function goCabinet() {
  stopTour();
  view = 'cabinet';
  const c = cabinet.center;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = THREE.MathUtils.clamp(Math.max((cabinet.width / 2 + .4) / (t * camera.aspect), 6.4), 6.4, 22);
  flyTo(new THREE.Vector3(c.x + .8, c.y + 1.2 + d * .08, c.z + d), new THREE.Vector3(c.x, c.y + .6, c.z), 1.4);
}

let tour = null;
function startTour() {
  if (openState) closeDrawer();
  const c = cabinet.center;
  const stops = [
    [[3, 8.6, 17.5], [0, 1.7, -1.8], '歡迎來到梅高新聞檔案館。'],
    [[1.5, 3.2, c.z + 6.2], [0, 2.6, c.z], `抽屜櫃：每格一個年份，${slots[0].year} 到 ${slots.at(-1).year}，最後 ${CONFIG.futureYears} 格保留給未來。`],
    [[-4.5, 3, 3.5], [-8.6, 1.3, -3.1], '印刷機：滾筒、飛輪和齒輪都在轉，點它會加速印號外。'],
    [[4.2, 2.6, 2.4], [6.8, 1.2, -3], '編輯台：三台螢幕顯示剪報索引、伺服器狀態與版面。'],
    [[5.5, 3.4, 3], [12.8, 3.2, -1.2], `新聞牆：剪報總數 ${stats.total} 則，點一下可切換畫面。`],
    [[-1.5, 2.6, 8.5], [-4.2, 1, 4.2], '閱讀角：收音機會播新聞台片頭，地球儀可以轉動。'],
    [[3, 8.6, 17.5], [0, 1.7, -1.8], '導覽結束，點任何一個抽屜開始翻閱吧！'],
  ];
  $('btn-tour').classList.add('is-on');
  tour = gsap.timeline({ onComplete: stopTour });
  stops.forEach(([p, t, msg], i) => {
    tour.add(() => { flyTo(new THREE.Vector3(...p), new THREE.Vector3(...t), 2.2); ui.toast(msg, 4200); audio.chime(); }, i * 4.6);
  });
  tour.add(() => {}, stops.length * 4.6);
}
function stopTour() {
  if (!tour) return;
  tour.kill(); tour = null;
  $('btn-tour').classList.remove('is-on');
}

$('btn-home').addEventListener('click', goHome);
$('btn-cabinet').addEventListener('click', async () => { if (openState) await closeDrawer(); goCabinet(); });
$('btn-tour').addEventListener('click', () => (tour ? stopTour() : startTour()));
$('btn-sound').addEventListener('click', (e) => {
  const on = !audio.enabled; audio.setEnabled(on);
  e.currentTarget.setAttribute('aria-pressed', String(on));
  ui.toast(on ? '音效已開啟' : '音效已關閉', 1500);
});
$('btn-help').addEventListener('click', () => ($('help').hidden = false));
$('help-close').addEventListener('click', () => ($('help').hidden = true));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('help').hidden) $('help').hidden = true;
    else if (!viewer.hidden) closeViewer();
    else if (openState) closeDrawer();
  }
  if (!viewer.hidden && e.key === 'ArrowRight') stepPaper(1);
  if (!viewer.hidden && e.key === 'ArrowLeft') stepPaper(-1);
});

/* ---------------- 點擊與滑過 ---------------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function hitAction(clientX, clientY) {
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(scene.children, true);
  for (const h of hits) {
    let o = h.object;
    while (o) {
      if (o.userData.action) return o;
      o = o.parent;
    }
    if (h.object.material && !h.object.material.transparent) return null; // 被實體擋住
  }
  return null;
}

let down = null;
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (tour) stopTour();
});
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const quick = performance.now() - down.t < 650;
  down = null;
  if (moved > 8 || !quick) return;
  const o = hitAction(e.clientX, e.clientY);
  if (o) o.userData.action();
});
document.addEventListener('pointerdown', () => audio.unlock(), { once: true });

const tooltip = $('tooltip');
let hoverDrawer = null, lastHover = 0;
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons) { tooltip.hidden = true; return; }
  const now = performance.now(); if (now - lastHover < 50) return; lastHover = now;
  const o = hitAction(e.clientX, e.clientY);
  canvas.style.cursor = o ? 'pointer' : 'grab';
  if (o?.userData.label) {
    tooltip.textContent = o.userData.label; tooltip.hidden = false;
    tooltip.style.left = `${e.clientX}px`; tooltip.style.top = `${e.clientY}px`;
  } else tooltip.hidden = true;
  const d = o?.userData.slot ? o : null;
  if (d !== hoverDrawer) {
    if (hoverDrawer) { hoverDrawer.userData.faceMat.emissiveIntensity = 0; if (openState?.drawer !== hoverDrawer) gsap.to(hoverDrawer.position, { z: hoverDrawer.userData.closedZ, duration: .2 }); }
    if (d) { d.userData.faceMat.emissiveIntensity = .22; if (openState?.drawer !== d) gsap.to(d.position, { z: d.userData.closedZ + .06, duration: .2 }); }
    hoverDrawer = d;
  }
  papers.setHover(o && o.userData.paperIndex !== undefined ? o.userData.paperIndex : null);
});
canvas.addEventListener('pointerleave', () => { tooltip.hidden = true; });

/* ---------------- 迴圈 ---------------- */
// RWD：視窗大小或手機轉向改變時，重新配置畫面
let view = 'overview'; // overview | cabinet | drawer | free
controls.addEventListener('start', () => { if (controls.enabled && view !== 'drawer') view = 'free'; });
let resizeTimer;
function onResize() {
  const mobileNow = innerWidth < 720 || matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobileNow ? 1.5 : 2));
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (openState && openState.slot.files.length && papers.count) {
      const plan = papers.plan(openState.slot.files.length, drawerWorld(openState.drawer), cabinet.frontZ, camera, freeView());
      papers.relayout(plan.homes);
      flyTo(plan.camPos, plan.target, .8);
    } else if (!openState && view === 'overview') {
      const o = overview(); flyTo(o.pos, o.target, .8);
    } else if (!openState && view === 'cabinet') goCabinet();
  }, 220);
}
addEventListener('resize', onResize);
screen.orientation?.addEventListener?.('change', onResize);

const clock = new THREE.Clock();
const v = new THREE.Vector3();
const roomBox = new THREE.Box3(new THREE.Vector3(-ROOM.w / 2 + .5, 0, -ROOM.d / 2 + .5), new THREE.Vector3(ROOM.w / 2 - .5, ROOM.h, ROOM.d / 2 + 6));
let first = true;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05);
  const t = clock.elapsedTime;
  machines.update(t, dt);
  people.update(t, dt, camera);
  papers.update(t);
  cabinet.updateTicker(dt);
  roomBox.clampPoint(controls.target, controls.target);
  if (controls.enabled) controls.update();
  else camera.lookAt(controls.target);

  const now = performance.now();
  for (const b of [...bubbles]) {
    if (now > b.until) { removeBubble(b); continue; }
    v.copy(b.p.headPos()); v.y += .45; v.project(camera);
    const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    b.el.style.display = vis ? '' : 'none';
    b.el.style.left = `${(v.x + 1) / 2 * innerWidth}px`;
    b.el.style.top = `${(1 - v.y) / 2 * innerHeight}px`;
  }

  renderer.render(scene, camera);
  if (first) {
    first = false;
    $('loader').classList.add('is-done');
    setTimeout(() => $('loader').remove(), 700);
    const o = overview();
    flyTo(o.pos, o.target, 2.6);
    if (!localStorage.getItem('ymhs-news-help')) { $('help').hidden = false; localStorage.setItem('ymhs-news-help', '1'); }
    if (news.live) ui.toast('已即時連線雲端硬碟清單', 2500);
    const q = new URLSearchParams(location.search).get('view');
    if (q === 'cabinet') setTimeout(goCabinet, 2700);
    if (q === 'tour') setTimeout(startTour, 2700);
  }
});
