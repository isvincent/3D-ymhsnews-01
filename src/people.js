import * as THREE from 'three';
import { mat, box, sphere, clickable } from './kit.js';

function limb(r, len, material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), material);
  m.position.y = -len / 2 - r * .3;
  m.castShadow = true;
  return m;
}

/** 以基本幾何組成的人物，關節可動：肩、肘、髖、膝、頸。 */
export function makePerson({ skin = '#e8b894', shirt = '#3d5a8a', pants = '#2c2c34', hair = '#1d1612', hairStyle = 'short', shoes = '#2a1d15', accessory } = {}) {
  const S = mat(skin, { rough: .65 }), Sh = mat(shirt, { rough: .8 }), P = mat(pants, { rough: .85 }), H = mat(hair, { rough: .9 }), F = mat(shoes, { rough: .6 });
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .95; root.add(hips);
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .1, 4, 10), P); pelvis.rotation.z = Math.PI / 2; pelvis.castShadow = true; hips.add(pelvis);

  const torso = new THREE.Group(); torso.position.y = .08; hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .38, 4, 12), Sh); chest.position.y = .28; chest.scale.z = .75; chest.castShadow = true; torso.add(chest);

  const neck = new THREE.Group(); neck.position.y = .6; torso.add(neck);
  neck.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .1, 10), S), { castShadow: true }));
  const head = new THREE.Group(); head.position.y = .2; neck.add(head);
  const skull = sphere(.16, S, 0, 0, 0, 20); skull.scale.set(1, 1.1, 1.02); head.add(skull);
  // 頭髮
  if (hairStyle === 'bun') {
    const cap = sphere(.168, H, 0, .03, -.01, 20); cap.scale.set(1.02, 1.05, 1.05); head.add(cap);
    head.add(sphere(.08, H, 0, .1, -.16, 12));
  } else if (hairStyle === 'long') {
    const cap = sphere(.17, H, 0, .03, -.01, 20); cap.scale.set(1.03, 1.08, 1.06); head.add(cap);
    head.add(box(.32, .34, .08, H, 0, -.14, -.12));
  } else if (hairStyle === 'bald') {
    const ring = sphere(.165, H, 0, -.02, -.02, 20); ring.scale.set(1.02, .7, 1.03); head.add(ring);
  } else {
    const cap = sphere(.167, H, 0, .045, -.015, 20); cap.scale.set(1.02, .95, 1.04); head.add(cap);
  }
  // 臉
  const eyeM = mat('#1b1411', { rough: .3 });
  const eyes = [sphere(.018, eyeM, -.055, .02, .148, 8), sphere(.018, eyeM, .055, .02, .148, 8)];
  eyes.forEach((e) => head.add(e));
  head.add(sphere(.022, S, 0, -.02, .165, 8));
  const mouth = box(.06, .012, .01, mat('#8a3b32'), 0, -.075, .152); head.add(mouth);
  if (accessory === 'glasses') {
    const gm = mat('#222', { metal: .5, rough: .3 });
    for (const x of [-.055, .055]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.035, .006, 6, 16), gm); r.position.set(x, .02, .16); head.add(r); }
    head.add(box(.04, .006, .006, gm, 0, .025, .162));
  }
  if (accessory === 'cap') {
    const cm = mat('#c8282e', { rough: .7 });
    const c = sphere(.172, cm, 0, .06, 0, 16); c.scale.y = .6; head.add(c);
    head.add(box(.2, .02, .14, cm, 0, .06, .17));
  }

  function arm(side) {
    const shoulder = new THREE.Group(); shoulder.position.set(side * .27, .5, 0); torso.add(shoulder);
    shoulder.add(limb(.06, .26, Sh));
    const elbow = new THREE.Group(); elbow.position.y = -.34; shoulder.add(elbow);
    elbow.add(limb(.05, .24, S));
    const hand = sphere(.055, S, 0, -.32, 0, 10); elbow.add(hand);
    return { shoulder, elbow, hand };
  }
  function leg(side) {
    const hip = new THREE.Group(); hip.position.set(side * .1, -.05, 0); hips.add(hip);
    hip.add(limb(.08, .34, P));
    const knee = new THREE.Group(); knee.position.y = -.44; hip.add(knee);
    knee.add(limb(.07, .32, P));
    const foot = box(.12, .07, .24, F, 0, -.44, .05); knee.add(foot);
    return { hip, knee };
  }
  const armL = arm(1), armR = arm(-1), legL = leg(1), legR = leg(-1);
  armL.shoulder.rotation.z = .08; armR.shoulder.rotation.z = -.08;
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  return { root, hips, torso, neck, head, mouth, eyes, armL, armR, legL, legR };
}

export function sitPose(p) {
  p.hips.position.y = .58;
  for (const l of [p.legL, p.legR]) { l.hip.rotation.x = -Math.PI / 2; l.knee.rotation.x = Math.PI / 2; }
}

/**
 * 建立場景人物並回傳 update(t, dt)。每位人物有 talk() 可被點擊觸發。
 */
export function buildPeople(scene, refs, hooks) {
  const people = [];
  const tmp = new THREE.Vector3();

  function register(p, name, role, lines, opts = {}) {
    p.name = name; p.role = role; p.lines = lines; p.lineIdx = 0; p.talkUntil = 0; p.waveUntil = 0;
    p.headPos = () => p.head.getWorldPosition(tmp).clone();
    clickable(p.root, `${name}（${role}）`, () => {
      const t = performance.now() / 1000;
      const line = typeof p.lines === 'function' ? p.lines() : p.lines[p.lineIdx++ % p.lines.length];
      p.talkUntil = t + 4.2; p.waveUntil = t + 1.8;
      hooks.say(p, line);
      opts.onTalk?.(t);
    });
    scene.add(p.root);
    people.push(p);
    return p;
  }

  /* 1. 記者：坐在辦公桌前打字 */
  const reporter = makePerson({ shirt: '#e8e2d6', pants: '#3a3f55', hair: '#2a1c14', hairStyle: 'bun', skin: '#eec09a' });
  sitPose(reporter);
  reporter.root.position.set(6.6, 0, -2.25); reporter.root.rotation.y = Math.PI;
  for (const a of [reporter.armL, reporter.armR]) { a.shoulder.rotation.x = -.9; a.elbow.rotation.x = -.7; }
  register(reporter, '小晴', '校刊記者', hooks.reporterLines);

  /* 2. 總編輯：站在大螢幕前 */
  const editor = makePerson({ shirt: '#6f4fa3', pants: '#2b2b30', hair: '#3b3b3b', hairStyle: 'bald', accessory: 'glasses', skin: '#d9a47c' });
  editor.root.position.set(10.6, 0, 1.6); editor.root.rotation.y = -Math.PI / 2 + .45;
  register(editor, '陳總編', '新聞牆編輯', hooks.editorLines, { onTalk: () => hooks.onEditorTalk?.() });

  /* 3. 檔案管理員：在抽屜櫃與閱讀區之間巡走 */
  const archivist = makePerson({ shirt: '#2f6b5a', pants: '#4a3a2a', hair: '#6b6b6b', hairStyle: 'short', accessory: 'glasses', skin: '#e2b08c' });
  const stack = new THREE.Group();
  for (let i = 0; i < 6; i++) { const s = box(.34, .02, .46, mat(i % 2 ? '#f1ead8' : '#e3d6b8', { rough: .9 }), (Math.random() - .5) * .03, i * .022, 0); s.rotation.y = (Math.random() - .5) * .15; stack.add(s); }
  stack.position.set(0, -.3, .28);
  archivist.armL.elbow.add(stack);
  archivist.stack = stack;
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.5, 0, -6.6), new THREE.Vector3(3.5, 0, -6.6), new THREE.Vector3(4.2, 0, -1),
    new THREE.Vector3(2.5, 0, 5.4), new THREE.Vector3(-1.5, 0, 6.2), new THREE.Vector3(-6.2, 0, 1.2),
  ], true, 'catmullrom', .4);
  archivist.path = path; archivist.u = 0; archivist.paused = 0;
  register(archivist, '林老師', '圖書館檔案管理員', hooks.archivistLines, { onTalk: (t) => { archivist.paused = t + 4.5; } });

  /* 4. 印刷技師：站在印刷機旁 */
  const printer = makePerson({ shirt: '#5a6b7a', pants: '#2f3b4a', hair: '#1a1410', accessory: 'cap', skin: '#c98e66' });
  printer.root.position.set(-8.4, 0, -.95); printer.root.rotation.y = Math.PI - .2;
  register(printer, '阿明師', '印刷技師', hooks.printerLines, { onTalk: () => hooks.onPrinterTalk?.() });

  /* 5. 學生：在圓桌讀報 */
  const student = makePerson({ shirt: '#f4f4f4', pants: '#1f2a4a', hair: '#120d0a', hairStyle: 'long', skin: '#f0c7a5' });
  sitPose(student);
  student.root.position.set(-4.2, 0, 5.35); student.root.rotation.y = Math.PI;
  const paper = new THREE.Group();
  const sheetMat = new THREE.MeshStandardMaterial({ map: hooks.newspaperTex, roughness: .9, side: THREE.DoubleSide });
  const sheetL = new THREE.Mesh(new THREE.PlaneGeometry(.42, .58), sheetMat); sheetL.position.x = -.21;
  const sheetR = new THREE.Mesh(new THREE.PlaneGeometry(.42, .58), sheetMat); sheetR.position.x = .21;
  const leftPage = new THREE.Group(); leftPage.add(sheetL);
  paper.add(leftPage, sheetR);
  paper.position.set(0, 1.38, .5); paper.rotation.x = -.25;
  student.root.add(paper);
  student.leftPage = leftPage;
  for (const a of [student.armL, student.armR]) { a.shoulder.rotation.x = -1.05; a.elbow.rotation.x = -.6; }
  student.armL.shoulder.rotation.z = .35; student.armR.shoulder.rotation.z = -.35;
  register(student, '小宇', '來參觀的學生', hooks.studentLines, {
    onTalk: () => { gsap.fromTo(leftPage.rotation, { y: 0 }, { y: Math.PI, duration: .7, ease: 'power2.inOut', yoyo: true, repeat: 1 }); hooks.onPageFlip?.(); },
  });

  /* ---------- 動作 ---------- */
  const camPos = new THREE.Vector3();
  function faceCamera(p, camera, k) {
    camera.getWorldPosition(camPos);
    const local = p.root.worldToLocal(camPos.clone());
    const yaw = Math.atan2(local.x, local.z);
    p.neck.rotation.y += (THREE.MathUtils.clamp(yaw, -1.1, 1.1) - p.neck.rotation.y) * k;
  }
  function relaxHead(p, k) { p.neck.rotation.y += (0 - p.neck.rotation.y) * k; }
  function wave(p, t) {
    const w = p.waveUntil > t;
    const target = w ? -2.6 : null;
    if (target !== null) {
      p.armR.shoulder.rotation.x += (target - p.armR.shoulder.rotation.x) * .2;
      p.armR.shoulder.rotation.z = -.3 + Math.sin(t * 14) * .35;
      p.armR.elbow.rotation.x = -.3;
    }
    return w;
  }
  function talkMouth(p, t) { p.mouth.scale.y = p.talkUntil > t ? 1 + Math.abs(Math.sin(t * 18)) * 3 : 1; }
  function blink(p, t) { const b = (t * .37 + p.root.id * .13) % 1 < .025; p.eyes.forEach((e) => (e.scale.y = b ? .15 : 1)); }

  function update(t, dt, camera) {
    for (const p of people) { talkMouth(p, t); blink(p, t); }

    // 記者
    {
      const p = reporter;
      if (!wave(p, t)) {
        p.armR.shoulder.rotation.x = -.9 + Math.sin(t * 16) * .05; p.armR.shoulder.rotation.z = -.08;
        p.armL.shoulder.rotation.x = -.9 + Math.sin(t * 16 + 1.7) * .05;
        p.armR.elbow.rotation.x = -.7 + Math.sin(t * 21) * .08; p.armL.elbow.rotation.x = -.7 + Math.cos(t * 19) * .08;
      }
      if (p.talkUntil > t) faceCamera(p, camera, .1); else p.neck.rotation.y = Math.sin(t * .4) * .15;
      p.neck.rotation.x = p.talkUntil > t ? 0 : .18;
      p.torso.rotation.x = .12;
    }
    // 總編輯
    {
      const p = editor;
      p.torso.rotation.z = Math.sin(t * 1.1) * .02;
      if (!wave(p, t)) {
        const point = (t % 9) < 3;
        p.armR.shoulder.rotation.x += ((point ? -.5 : 0) - p.armR.shoulder.rotation.x) * .05;
        p.armR.shoulder.rotation.z += ((point ? -1.25 : -.08) - p.armR.shoulder.rotation.z) * .05;
        p.armR.elbow.rotation.x = point ? -.2 : -.15;
      }
      p.armL.shoulder.rotation.x = -.2; p.armL.elbow.rotation.x = -1.4; p.armL.shoulder.rotation.z = .25;
      if (p.talkUntil > t) faceCamera(p, camera, .08); else relaxHead(p, .05);
    }
    // 檔案管理員：沿路線走
    {
      const p = archivist;
      const walking = p.paused < t && !hooks.isBusy?.();
      if (walking) p.u = (p.u + dt * .018) % 1;
      const pos = path.getPointAt(p.u);
      const ahead = path.getPointAt((p.u + .004) % 1);
      p.root.position.copy(pos);
      const yaw = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      if (walking) {
        let d = yaw - p.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        p.root.rotation.y += d * .15;
        const s = Math.sin(t * 7);
        p.legL.hip.rotation.x = s * .5; p.legR.hip.rotation.x = -s * .5;
        p.legL.knee.rotation.x = Math.max(0, -s) * .7; p.legR.knee.rotation.x = Math.max(0, s) * .7;
        p.hips.position.y = .95 + Math.abs(Math.cos(t * 7)) * .03;
        if (p.waveUntil < t) { p.armR.shoulder.rotation.x = -s * .4; p.armR.shoulder.rotation.z = -.08; p.armR.elbow.rotation.x = -.2; }
        relaxHead(p, .05);
      } else {
        for (const l of [p.legL, p.legR]) { l.hip.rotation.x *= .85; l.knee.rotation.x *= .85; }
        if (p.talkUntil > t) {
          camera.getWorldPosition(camPos);
          const want = Math.atan2(camPos.x - pos.x, camPos.z - pos.z);
          let d = want - p.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
          p.root.rotation.y += d * .08;
        }
        wave(p, t);
      }
      p.armL.shoulder.rotation.x = -1.1; p.armL.elbow.rotation.x = -.5; p.armL.shoulder.rotation.z = .05;
    }
    // 印刷技師：拉桿與檢查
    {
      const p = printer;
      if (!wave(p, t)) {
        p.armR.shoulder.rotation.x = -.9 + Math.sin(t * 1.5) * .25; p.armR.shoulder.rotation.z = -.12; p.armR.elbow.rotation.x = -.6;
      }
      p.armL.shoulder.rotation.x = -.3; p.armL.elbow.rotation.x = -1.2;
      p.torso.rotation.x = .08 + Math.sin(t * 1.5) * .04;
      if (p.talkUntil > t) faceCamera(p, camera, .1); else p.neck.rotation.y = Math.sin(t * .5) * .5;
    }
    // 學生
    {
      const p = student;
      p.neck.rotation.x = .35 + Math.sin(t * .7) * .03;
      if (p.talkUntil > t) faceCamera(p, camera, .08); else p.neck.rotation.y = Math.sin(t * .35) * .25;
    }
  }

  return { people, update, reporter, editor, archivist, printer, student };
}
