import * as THREE from 'three';

export const SANS = '"Noto Sans TC","Microsoft JhengHei","PingFang TC","Heiti TC",sans-serif';
export const SERIF = '"Noto Serif TC","PMingLiU","Songti TC","MingLiU",serif';

export function canvasTexture(w, h, draw, { repeat, anisotropy = 4 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.userData = { canvas: c, ctx: g };
  return t;
}

/** 依字寬自動換行（中文逐字、英文以詞為單位）。 */
export function wrapText(g, text, maxWidth, maxLines = 99) {
  const tokens = text.match(/[A-Za-z0-9.,:%'’\-]+|\s+|./gu) || [];
  const lines = [];
  let line = '';
  for (const tk of tokens) {
    const test = line + tk;
    if (g.measureText(test).width > maxWidth && line.trim()) {
      lines.push(line.trim());
      line = tk.trimStart();
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line.trim()) lines.push(line.trim());
  if (lines.length === maxLines) {
    const used = lines.join('');
    if (used.replace(/\s/g, '').length < text.replace(/\s/g, '').length) {
      let last = lines[maxLines - 1];
      while (g.measureText(last + '…').width > maxWidth && last.length) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
  }
  return lines;
}

export function woodTexture(base = '#7a4a26', grain = 'rgba(40,18,6,.18)', w = 512, h = 512) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y = Math.random() * h;
      g.strokeStyle = grain; g.lineWidth = Math.random() * 2.2 + .4;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .012 + i) * 4 + (Math.random() - .5) * 2);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const r = g.createRadialGradient(x, y, 1, x, y, 18);
      r.addColorStop(0, 'rgba(30,12,4,.45)'); r.addColorStop(1, 'rgba(30,12,4,0)');
      g.fillStyle = r; g.beginPath(); g.ellipse(x, y, 22, 8, 0, 0, Math.PI * 2); g.fill();
    }
  });
}

export function floorTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      let x = -((r * 173) % 300);
      while (x < w) {
        const len = 260 + Math.random() * 240;
        const l = 34 + Math.random() * 10;
        g.fillStyle = `hsl(${26 + Math.random() * 8} 45% ${l}%)`;
        g.fillRect(x, r * h / rows, len, h / rows);
        g.strokeStyle = 'rgba(30,14,6,.55)'; g.lineWidth = 3;
        g.strokeRect(x, r * h / rows, len, h / rows);
        for (let i = 0; i < 10; i++) {
          g.strokeStyle = 'rgba(40,18,6,.12)'; g.lineWidth = 1.2;
          const yy = r * h / rows + Math.random() * h / rows;
          g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + 4, x + len * .6, yy - 4, x + len, yy); g.stroke();
        }
        x += len;
      }
    }
  }, { repeat: [3, 3] });
}

export function plasterTexture(color = '#e9dfcc') {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - .5) * 14;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [4, 2] });
}

/** 報紙版面（用於牆上大型剪報、桌上報紙）。 */
export function newspaperTexture(headline, lines = [], { w = 512, h = 680, masthead = '梅 高 週 報', accent = '#c8282e' } = {}) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f1a17';
    g.font = `900 ${w * .1}px ${SERIF}`; g.textAlign = 'center';
    g.fillText(masthead, w / 2, h * .1);
    g.fillRect(w * .05, h * .125, w * .9, 3); g.fillRect(w * .05, h * .133, w * .9, 1);
    g.textAlign = 'left'; g.fillStyle = accent; g.font = `700 ${w * .065}px ${SERIF}`;
    const hl = wrapText(g, headline, w * .9, 3);
    hl.forEach((l, i) => g.fillText(l, w * .05, h * .21 + i * w * .08));
    let y = h * .21 + hl.length * w * .08 + 10;
    g.fillStyle = '#9b9183'; g.fillRect(w * .05, y, w * .42, h * .2);
    g.fillStyle = '#1f1a17'; g.font = `400 ${w * .03}px ${SERIF}`;
    const body = lines.join('　') || '';
    const col = wrapText(g, body.repeat(3), w * .42, 40);
    col.slice(0, Math.floor((h - y - 20) / (w * .042))).forEach((l, i) => g.fillText(l, w * .53, y + 14 + i * w * .042));
    for (let r = 0; r < 14; r++) {
      const yy = y + h * .2 + 22 + r * w * .042;
      if (yy > h - 16) break;
      g.fillStyle = 'rgba(31,26,23,.55)'; g.fillRect(w * .05, yy - 9, w * .42 * (r % 5 === 4 ? .6 : 1), 5);
    }
  });
}
