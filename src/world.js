import * as THREE from 'three';
import { mat, box, rbox, cyl, sphere, shadow } from './kit.js';
import { canvasTexture, floorTexture, plasterTexture, woodTexture, newspaperTexture, SERIF, SANS } from './textures.js';

export const ROOM = { w: 26, d: 20, h: 6.5 };
const HX = ROOM.w / 2, HZ = ROOM.d / 2;

export function buildWorld(scene, { emblemImg, isMobile, sampleHeadlines }) {
  const world = new THREE.Group();
  scene.add(world);

  /* ---------- 天空與光 ---------- */
  scene.background = new THREE.Color('#2a2233');
  scene.fog = new THREE.Fog('#2a2233', 34, 70);

  const hemi = new THREE.HemisphereLight('#fff1dc', '#4a3a52', .55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.1);
  sun.position.set(-22, 15, 7);
  sun.target.position.set(0, 0, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 5, far: 60 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#c9d6ff', .35);
  fill.position.set(14, 10, 14);
  scene.add(fill);

  /* ---------- 地板、牆、天花板 ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: .62 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  world.add(floor);

  // 外圍校園地面（從外面看時不會飄在空中）
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), mat('#3d4a36', { rough: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; ground.receiveShadow = true;
  world.add(ground);

  const plaster = new THREE.MeshStandardMaterial({ map: plasterTexture('#ece2cf'), roughness: .95 });
  const wainscotMat = new THREE.MeshStandardMaterial({ map: woodTexture('#5e3a22'), roughness: .6 });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.h), plaster);
  backWall.position.set(0, ROOM.h / 2, -HZ); backWall.receiveShadow = true;
  world.add(backWall);
  world.add(box(ROOM.w, 1.1, .08, wainscotMat, 0, .55, -HZ + .04));
  world.add(box(ROOM.w, .08, .14, mat('#3b2414'), 0, 1.12, -HZ + .07));
  world.add(box(ROOM.w, .3, .1, mat('#efe6d5'), 0, ROOM.h - .15, -HZ + .05));

  // 左牆（有窗，陽光從這裡照進來）
  const left = new THREE.Group();
  left.position.set(-HX, 0, 0); left.rotation.y = Math.PI / 2;
  world.add(left);
  const winW = 2.6, winH = 2.8, winY = 3.2, winXs = [-6, -1, 4];
  const shape = new THREE.Shape();
  shape.moveTo(-HZ, 0); shape.lineTo(HZ, 0); shape.lineTo(HZ, ROOM.h); shape.lineTo(-HZ, ROOM.h); shape.closePath();
  for (const wx of winXs) {
    const hole = new THREE.Path();
    hole.moveTo(wx - winW / 2, winY - winH / 2); hole.lineTo(wx + winW / 2, winY - winH / 2);
    hole.lineTo(wx + winW / 2, winY + winH / 2); hole.lineTo(wx - winW / 2, winY + winH / 2); hole.closePath();
    shape.holes.push(hole);
  }
  const leftWall = new THREE.Mesh(new THREE.ShapeGeometry(shape), plaster);
  leftWall.receiveShadow = true;
  left.add(leftWall);
  left.add(box(ROOM.d, 1.1, .08, wainscotMat, 0, .55, .04));
  const frameMat = mat('#f3efe6', { rough: .5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', transparent: true, opacity: .16, roughness: .05, metalness: 0, side: THREE.DoubleSide });
  for (const wx of winXs) {
    const g = new THREE.Group(); g.position.set(wx, winY, 0); left.add(g);
    g.add(box(winW + .2, .14, .2, frameMat, 0, -winH / 2, .02), box(winW + .2, .14, .2, frameMat, 0, winH / 2, .02));
    g.add(box(.14, winH, .2, frameMat, -winW / 2, 0, .02), box(.14, winH, .2, frameMat, winW / 2, 0, .02));
    g.add(box(.06, winH, .08, frameMat, 0, 0, 0), box(winW, .06, .08, frameMat, 0, .3, 0));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat);
    glass.castShadow = false; g.add(glass);
    g.add(box(winW + .5, .08, .4, frameMat, 0, -winH / 2 - .08, .2));
  }

  // 窗外：天空、樹與校舍剪影
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), new THREE.MeshBasicMaterial({
    map: canvasTexture(1024, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#7fb4e6'); gr.addColorStop(.7, '#f7d9b0'); gr.addColorStop(1, '#f2c48e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.65)';
      for (let i = 0; i < 14; i++) { const x = Math.random() * w, y = Math.random() * h * .45; g.beginPath(); g.ellipse(x, y, 60 + Math.random() * 80, 14 + Math.random() * 10, 0, 0, 7); g.fill(); }
      g.fillStyle = '#8a7a8e'; // 校舍
      g.fillRect(w * .1, h * .62, w * .32, h * .38); g.fillRect(w * .55, h * .58, w * .3, h * .42);
      g.fillStyle = '#c9b9b0';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { g.fillRect(w * .12 + c * w * .03, h * .66 + r * h * .08, w * .018, h * .04); g.fillRect(w * .57 + c * w * .028, h * .62 + r * h * .08, w * .016, h * .04); }
      g.fillStyle = '#3f6b3c';
      for (let i = 0; i < 22; i++) { const x = Math.random() * w, s = 30 + Math.random() * 40; g.beginPath(); g.arc(x, h - s * .6, s, 0, 7); g.fill(); }
    }),
    fog: false,
  }));
  sky.position.set(-HX - 16, 8, 0); sky.rotation.y = Math.PI / 2;
  world.add(sky);

  // 右牆
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.d, ROOM.h), plaster);
  rightWall.position.set(HX, ROOM.h / 2, 0); rightWall.rotation.y = -Math.PI / 2; rightWall.receiveShadow = true;
  world.add(rightWall);
  const wr = box(.08, 1.1, ROOM.d, wainscotMat, HX - .04, .55, 0); world.add(wr);

  // 天花板（朝下，從外面俯瞰時不會擋住）
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), mat('#f4eee3', { rough: 1 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = ROOM.h;
  world.add(ceil);

  /* ---------- 地毯（中央有校徽） ---------- */
  const rugTex = canvasTexture(1024, 640, (g, w, h) => {
    g.fillStyle = '#5b3d7d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d8b35e'; g.lineWidth = 14; g.strokeRect(30, 30, w - 60, h - 60);
    g.lineWidth = 4; g.strokeRect(58, 58, w - 116, h - 116);
    g.fillStyle = '#7356a0'; g.fillRect(70, 70, w - 140, h - 140);
    g.fillStyle = 'rgba(216,179,94,.35)';
    for (let i = 0; i < 4; i++) { const cx = i % 2 ? w - 130 : 130, cy = i < 2 ? 130 : h - 130; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 22, 12, a, 0, 7); } g.fill(); }
    if (emblemImg) {
      g.fillStyle = '#f4efe6'; g.beginPath(); g.arc(w / 2, h / 2, 170, 0, 7); g.fill();
      const s = 230; g.drawImage(emblemImg, w / 2 - s / 2, h / 2 - s / 2 * (emblemImg.height / emblemImg.width), s, s * emblemImg.height / emblemImg.width);
    }
    g.fillStyle = '#d8b35e'; g.font = `700 44px ${SERIF}`; g.textAlign = 'center';
    g.fillText('梅 高 新 聞 檔 案 館', w / 2, h - 92);
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.6), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, .012, 1.8); rug.receiveShadow = true;
  world.add(rug);

  /* ---------- 校徽牌匾 ---------- */
  const plaque = new THREE.Group();
  const emblemTex = new THREE.Texture(emblemImg || undefined);
  if (emblemImg) { emblemTex.image = emblemImg; emblemTex.needsUpdate = true; emblemTex.colorSpace = THREE.SRGBColorSpace; }
  const ratio = emblemImg ? emblemImg.height / emblemImg.width : .8;
  plaque.add(rbox(2.3, 2.3 * ratio + .5, .14, .05, mat('#6b3f1f', { rough: .45, map: woodTexture('#6e4321') }), 0, 0, 0));
  plaque.add(box(2.06, 2.06 * ratio + .26, .02, mat('#c9a050', { metal: .8, rough: .3 }), 0, 0, .08));
  const em = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.94 * ratio), new THREE.MeshStandardMaterial({ map: emblemTex, roughness: .5 }));
  em.position.z = .095; plaque.add(em);
  plaque.position.set(0, 5.22, -HZ + .1); plaque.scale.setScalar(.82);
  world.add(plaque);
  const plaqueLight = new THREE.SpotLight('#fff0d0', 18, 7, .5, .6, 1.4);
  plaqueLight.position.set(0, 6.3, -HZ + 2.2); plaqueLight.target = plaque;
  world.add(plaqueLight);

  /* ---------- 牆上裱框剪報 ---------- */
  const frames = [];
  [[-8.3, sampleHeadlines[0]], [8.3, sampleHeadlines[1]]].forEach(([x, item]) => {
    const g = new THREE.Group();
    g.add(box(1.6, 2.1, .08, mat('#2b1d14', { rough: .4 })));
    const tex = newspaperTexture(item?.title || '梅高新聞', [item?.date || ''], { masthead: '新 聞 剪 輯' });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.84), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 }));
    p.position.z = .05; g.add(p);
    g.position.set(x, 3.6, -HZ + .06);
    world.add(g); frames.push({ group: g, item });
  });

  /* ---------- 家具 ---------- */
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture('#8a5a33'), roughness: .55 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture('#4b2e1b'), roughness: .5 });
  const metal = mat('#55565c', { metal: .7, rough: .35 });

  function desk(x, z, rot = 0) {
    const g = new THREE.Group();
    g.add(box(2.6, .08, 1.2, wood, 0, .78, 0));
    for (const [dx, dz] of [[-1.2, -.5], [1.2, -.5], [-1.2, .5], [1.2, .5]]) g.add(box(.08, .78, .08, metal, dx, .39, dz));
    g.add(box(.7, .6, 1.1, darkWood, .85, .45, 0));
    for (let i = 0; i < 3; i++) g.add(box(.6, .02, .02, mat('#c9a050', { metal: .8, rough: .3 }), .85, .3 + i * .18, .56));
    g.position.set(x, 0, z); g.rotation.y = rot;
    world.add(g); return g;
  }
  function chair(x, z, rot = 0) {
    const g = new THREE.Group();
    g.add(rbox(.55, .08, .55, .03, mat('#7d2a2e', { rough: .8 }), 0, .5, 0));
    g.add(rbox(.55, .6, .07, .03, mat('#7d2a2e', { rough: .8 }), 0, .85, -.25));
    g.add(cyl(.04, .04, .45, metal, 10, 0, .27, 0));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const leg = box(.32, .04, .05, metal, Math.cos(a) * .16, .06, Math.sin(a) * .16); leg.rotation.y = -a; g.add(leg); }
    g.position.set(x, 0, z); g.rotation.y = rot;
    world.add(g); return g;
  }

  const deskA = desk(6.6, -3.2, Math.PI);
  const chairA = chair(6.6, -2.1, Math.PI);
  const deskB = desk(6.6, 1.6, Math.PI);
  chair(6.2, 2.7, Math.PI + .3);

  // 閱讀圓桌
  const table = new THREE.Group();
  table.add(cyl(1.2, 1.2, .07, wood, 40, 0, .76, 0));
  table.add(cyl(.08, .12, .74, darkWood, 16, 0, .37, 0));
  table.add(cyl(.5, .55, .04, darkWood, 24, 0, .02, 0));
  table.position.set(-4.2, 0, 4.2);
  world.add(table);
  const readerChair = chair(-4.2, 5.55, Math.PI);

  // 長椅
  const bench = new THREE.Group();
  bench.add(box(2.4, .08, .6, wood, 0, .46, 0), box(2.4, .5, .06, wood, 0, .78, -.28));
  for (const dx of [-1.1, 1.1]) bench.add(box(.08, .46, .5, metal, dx, .23, 0));
  bench.position.set(3.2, 0, 7.2); bench.rotation.y = Math.PI;
  world.add(bench);

  // 書架（左後角）
  const shelf = new THREE.Group();
  shelf.add(box(.5, 4, 3.2, darkWood, 0, 2, 0));
  const bookColors = ['#7d2a2e', '#2e4a7d', '#c9a050', '#3d6b47', '#6f4fa3', '#d9cbb0', '#3b3b3b'];
  for (let s = 0; s < 5; s++) {
    shelf.add(box(.52, .05, 3.1, wood, .02, .35 + s * .8, 0));
    let z = -1.45;
    while (z < 1.4) {
      const bw = .07 + Math.random() * .09, bh = .45 + Math.random() * .22;
      const b = box(.36, bh, bw, mat(bookColors[(Math.random() * bookColors.length) | 0], { rough: .8 }), .08, .38 + s * .8 + bh / 2, z + bw / 2);
      if (Math.random() < .08) b.rotation.x = .15;
      b.castShadow = false;
      shelf.add(b); z += bw + .01;
    }
  }
  shelf.position.set(-HX + .3, 0, -7.6);
  world.add(shelf);

  // 盆栽
  function plant(x, z, s = 1) {
    const g = new THREE.Group();
    g.add(cyl(.32, .24, .55, mat('#b5653a', { rough: .8 }), 20, 0, .28, 0));
    const leaf = mat('#3f7a3a', { rough: .7 });
    for (let i = 0; i < 9; i++) {
      const l = sphere(.28 + Math.random() * .12, leaf, (Math.random() - .5) * .45, .8 + Math.random() * .7, (Math.random() - .5) * .45, 10);
      l.scale.y = 1.4; g.add(l);
    }
    g.scale.setScalar(s); g.position.set(x, 0, z);
    world.add(g);
  }
  plant(11.8, -8.8, 1.2); plant(-11.6, 8.4, 1.1); plant(11.8, 8.6, 1);

  // 吊燈
  const lampMat = mat('#2f2a26', { metal: .6, rough: .4 });
  const bulbMat = mat('#fff4d6', { emissive: '#ffd998', emissiveIntensity: 2.2 });
  const lamps = [];
  for (const [x, z] of [[6.6, -3.2], [6.6, 1.6], [-4.2, 4.2]]) {
    const g = new THREE.Group();
    g.add(cyl(.01, .01, 2.2, lampMat, 6, 0, 1.1, 0));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.45, .4, 24, 1, true), mat('#2e5b4a', { rough: .5, side: THREE.DoubleSide }));
    g.add(shade);
    g.add(sphere(.1, bulbMat, 0, -.12, 0, 12));
    const pl = new THREE.PointLight('#ffd9a0', 6, 7, 1.6);
    pl.position.y = -.3; g.add(pl);
    g.position.set(x, ROOM.h - 2.3, z);
    world.add(g); lamps.push(g);
  }

  return {
    world, sun, hemi, frames, desks: { deskA, deskB, chairA }, table, readerChair, bench, lamps,
    materials: { wood, darkWood, metal },
  };
}
