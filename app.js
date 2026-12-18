// 우리 반 크리스마스 트리 — 학생 그림 오너먼트 + 크리스마스에 열리는 편지
(() => {
'use strict';
const SB = 'https://fdqldhpqqnujwilhabik.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkcWxkaHBxcW51andpbGhhYmlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1Mjk3MDcsImV4cCI6MjExMzEwNTcwN30.VFFbc9I96x8si7Xh_A_6bD4N20dd6YJYODppeYb_yKc';
const BUCKET = 'tree-ornaments';
const $ = id => document.getElementById(id);
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };

/* ---------- 서버 ---------- */
async function rpc(fn, args) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
  if (!r.ok) throw new Error((j && (j.message || j.error || j.hint)) || ('서버 오류 ' + r.status));
  return j;
}
async function upload(path, blob) {
  const r = await fetch(SB + '/storage/v1/object/' + BUCKET + '/' + path, { method: 'POST', headers: { ...H, 'Content-Type': blob.type || 'image/png', 'x-upsert': 'false', 'cache-control': 'max-age=31536000' }, body: blob });
  if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch (e) {} throw new Error('그림 올리기 실패 ' + (m || r.status)); }
}
const imgUrl = p => SB + '/storage/v1/object/public/' + BUCKET + '/' + p;
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

/* ---------- 공통 UI ---------- */
function toast(m, ms) { const t = $('toast'); t.textContent = m; t.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.opacity = 0, ms || 2600); }
function openM(id) { $(id).classList.remove('hidden'); }
function closeM(id) { $(id).classList.add('hidden'); }
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) c.closest('.modal').classList.add('hidden'); });
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'mConfirm') m.classList.add('hidden'); }));
addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal:not(.hidden)').forEach(m => m.classList.add('hidden')); });
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const SS = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} } };

/* ---------- 도트 트리 그리기 (90x120 픽셀) ---------- */
function drawTree(cv) {
  const W = 90, Hh = 120, c = cv.getContext('2d'); c.clearRect(0, 0, W, Hh);
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cx = 45;
  // 줄기
  rect(cx - 5, 100, 10, 9, '#7a4a2a'); rect(cx - 5, 100, 3, 9, '#94603a');
  // 층층 트리
  const tiers = [[14, 30, 4, 15], [24, 44, 6, 22], [36, 60, 9, 29], [50, 78, 12, 36], [66, 101, 14, 43]];
  const inside = new Set();
  for (const [y0, y1, w0, w1] of tiers) {
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0); let hw = Math.round(w0 + (w1 - w0) * t);
      if (y === y1) hw -= 1;
      const jag = (y % 3 === 0) ? 1 : 0;
      for (let x = cx - hw - jag; x <= cx + hw + jag; x++) inside.add(x + ',' + y);
    }
  }
  for (const k of inside) {
    const [x, y] = k.split(',').map(Number);
    const edge = !inside.has((x - 1) + ',' + y) || !inside.has((x + 1) + ',' + y) || !inside.has(x + ',' + (y + 1));
    let col = x < cx - 2 ? '#2f9e4f' : '#23853f';
    if ((x + y) % 7 === 0) col = '#3bb35d';
    if (edge) col = '#145a2c';
    px(x, y, col);
  }
  // 가랜드(노란 줄)
  const garland = (y0, amp, dir) => { for (let x = 0; x < W; x++) { const y = Math.round(y0 + dir * (x - cx) * 0.32 + Math.sin(x * 0.5) * amp); if (inside.has(x + ',' + y)) { px(x, y, '#f6cf57'); if (inside.has(x + ',' + (y + 1))) px(x, y + 1, '#d9a82e'); } } };
  garland(26, .6, 1); garland(40, .8, -1); garland(55, .8, 1); garland(71, 1, -1); garland(88, 1, 1);
  // 작은 전구
  const cols = ['#e74c3c', '#fdf1d6', '#5ad1ff', '#f6cf57', '#ff8fb1'];
  const keys = [...inside]; for (let i = 0; i < 46; i++) { const [x, y] = keys[Math.floor(rnd() * keys.length)].split(',').map(Number); if (y > 18) px(x, y, cols[i % cols.length]); }
  // 별
  const star = ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.##...##.'];
  star.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') px(cx - 4 + i, 6 + j, (i + j) % 4 ? '#f6cf57' : '#fff3b0'); }));
  // 선물 상자
  const gift = (x, y, w, h, body, rib) => { rect(x, y, w, h, body); rect(x + Math.floor(w / 2) - 1, y, 2, h, rib); rect(x, y + Math.floor(h / 2) - 1, w, 2, rib); rect(x + Math.floor(w / 2) - 3, y - 2, 2, 2, rib); rect(x + Math.floor(w / 2) + 1, y - 2, 2, 2, rib); rect(x, y + h - 1, w, 1, 'rgba(0,0,0,.18)'); };
  gift(10, 104, 16, 12, '#1f7a3d', '#f6cf57'); gift(26, 107, 12, 9, '#ff8fb1', '#fdf1d6');
  gift(52, 106, 11, 10, '#7cc6e8', '#fdf1d6'); gift(63, 101, 15, 15, '#f6cf57', '#1f7a3d');
}

/* ---------- 눈 내리기 (펑펑: 뒤 작은 눈 + 앞 큰 눈송이) ---------- */
(function snow() {
  const back = $('snow'), front = document.createElement('canvas'); front.id = 'snowFront'; front.setAttribute('aria-hidden', 'true'); document.body.appendChild(front);
  const cb = back.getContext('2d'), cf = front.getContext('2d'); let W = 0, Hh = 0, fb = [], ff = [];
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mkF = (big) => ({ x: Math.random() * W, y: Math.random() * Hh, s: big ? 8 + Math.floor(Math.random() * 7) : 2 + Math.floor(Math.random() * 3),
    v: big ? 60 + Math.random() * 70 : 35 + Math.random() * 50, a: big ? .7 + Math.random() * .3 : .55 + Math.random() * .4, ph: Math.random() * 6.28, sw: big ? 28 : 14 });
  function rs() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; Hh = innerHeight;
    for (const [cv, c] of [[back, cb], [front, cf]]) { cv.width = W * d; cv.height = Hh * d; c.setTransform(d, 0, 0, d, 0, 0); }
    const area = W * Hh, nb = rm ? 40 : Math.min(650, Math.round(area / 1500)), nf = rm ? 0 : Math.min(150, Math.round(area / 7000));
    fb = Array.from({ length: nb }, () => mkF(false)); ff = Array.from({ length: nf }, () => mkF(true)); }
  addEventListener('resize', rs); rs(); let last = performance.now();
  function step(c, list, dt, now, wind) { c.clearRect(0, 0, W, Hh);
    for (const p of list) { if (!rm) { p.y += p.v * dt; p.x += (Math.sin(now / 1100 + p.ph) * p.sw + wind) * dt; }
      if (p.y > Hh + 8) { p.y = -8; p.x = Math.random() * W; } if (p.x > W + 8) p.x = -8; else if (p.x < -8) p.x = W + 8;
      c.globalAlpha = p.a; c.fillStyle = '#fff'; const x = Math.round(p.x), y = Math.round(p.y), s = p.s;
      if (s >= 8) { const k = Math.max(2, Math.round(s / 4)); c.fillRect(x + k, y, s - k * 2, s); c.fillRect(x, y + k, s, s - k * 2); c.fillRect(x + k / 2, y + k / 2, s - k, s - k); } else c.fillRect(x, y, s, s); }
    c.globalAlpha = 1; }
  (function f(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; const wind = Math.sin(now / 5200) * 22 + 10;
    step(cb, fb, dt, now, wind); step(cf, ff, dt, now, wind * 1.4); requestAnimationFrame(f); })(last);
})();

/* ---------- 그림 처리: 배경 제거 · 테두리 · 효과 ---------- */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function removeBg(p, w, h) {
  const seen = new Uint8Array(w * h), st = new Int32Array(w * h); let sp = 0;
  const ok = i => { const j = i * 4, r = p[j], g = p[j + 1], b = p[j + 2], mn = Math.min(r, g, b); return mn >= 212 && Math.max(r, g, b) - mn <= 38; };
  const push = i => { if (!seen[i]) { seen[i] = 1; if (ok(i)) st[sp++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (sp) { const i = st[--sp]; p[i * 4 + 3] = 0; const x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * h - w) push(i + w); }
}
const dims = src => [src.naturalWidth || src.videoWidth || src.displayWidth || src.width, src.naturalHeight || src.videoHeight || src.displayHeight || src.height];
function prepFrame(src, maxSide) {
  const [iw, ih] = dims(src), sc = Math.min(1, maxSide / Math.max(iw, ih));
  const c = mk(iw * sc, ih * sc), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, h = c.height;
  let tr = 0; const lim = w * h * 0.02; for (let i = 3; i < p.length; i += 4) if (p[i] < 200 && ++tr > lim) break;
  if (tr <= lim) { removeBg(p, w, h); x.putImageData(d, 0, 0); }
  return c;
}
function bbox(c, acc) {
  const w = c.width, h = c.height, p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, b = acc || { x0: w, y0: h, x1: -1, y1: -1 };
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (p[(y * w + xx) * 4 + 3] > 24) { if (xx < b.x0) b.x0 = xx; if (xx > b.x1) b.x1 = xx; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; }
  return b;
}
function crop(c, b) { if (b.x1 < 0 || b.x1 - b.x0 < 4 || b.y1 - b.y0 < 4) return c; const o = mk(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1); o.getContext('2d').drawImage(c, b.x0, b.y0, o.width, o.height, 0, 0, o.width, o.height); return o; }
function toBase(img) { const c = prepFrame(img, 520); return crop(c, bbox(c)); }
function toBaseFrames(list) { let b = null; for (const c of list) b = bbox(c, b); return list.map(c => crop(c, b)); }

/* 애니메이션 프레임 뽑기: MP4 등 영상 / GIF */
const ANIM_MAX_SEC = 5, ANIM_MAX_FRAMES = 24, ANIM_SIDE = 240, ANIM_OUT = 180;
async function videoFrames(file) {
  const url = URL.createObjectURL(file), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url;
  await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('영상을 여는 데 너무 오래 걸려요')), 20000); v.onloadeddata = () => { clearTimeout(t); res(); }; v.onerror = () => { clearTimeout(t); rej(new Error('이 영상은 열 수 없어요. MP4로 저장해 주세요')); }; });
  let dur = v.duration; if (!isFinite(dur) || dur <= 0) dur = 2; const D = Math.min(dur, ANIM_MAX_SEC), n = Math.max(2, Math.min(ANIM_MAX_FRAMES, Math.round(D * 10))), out = [];
  for (let i = 0; i < n; i++) {
    const t = Math.min(D - 0.001, (i + 0.5) * D / n);
    await new Promise(res => { const to = setTimeout(res, 3000); v.onseeked = () => { clearTimeout(to); res(); }; v.currentTime = t; });
    out.push(prepFrame(v, ANIM_SIDE)); $('addMsg').textContent = '애니메이션 준비 중... ' + Math.round((i + 1) / n * 100) + '%';
  }
  URL.revokeObjectURL(url); return { frames: out, fps: n / D };
}
async function gifFrames(file) {
  if (!('ImageDecoder' in window)) return null;
  try { const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type || 'image/gif' }); await dec.tracks.ready; const N = dec.tracks.selectedTrack.frameCount;
    if (!N || N <= 1) { dec.close(); return null; }
    const take = Math.min(N, ANIM_MAX_FRAMES), out = []; let total = 0;
    for (let k = 0; k < take; k++) { const r = await dec.decode({ frameIndex: Math.floor(k * N / take) }); total += r.image.duration || 100000; out.push(prepFrame(r.image, ANIM_SIDE)); r.image.close(); }
    dec.close(); const per = total / take * (N / take) / 1e6; return { frames: out, fps: Math.max(2, Math.min(24, 1 / (per || 0.1))) };
  } catch (e) { return null; }
}
function makeSheet(frames) { const n = frames.length, cols = Math.min(n, 6), rows = Math.ceil(n / cols), fw = frames[0].width, fh = frames[0].height, s = mk(cols * fw, rows * fh), x = s.getContext('2d');
  frames.forEach((f, i) => x.drawImage(f, (i % cols) * fw, Math.floor(i / cols) * fh)); return { canvas: s, n, cols, fw, fh }; }

/* 애니메이션 재생기 (트리·미리보기·편지 공용) */
const anims = new Set();
function animate(cv, n, fps, draw) { const a = { cv, n, fps, draw, last: -1 }; anims.add(a); return a; }
(function loop(t) { for (const a of anims) { if (!a.cv.isConnected) { if (a.seen) anims.delete(a); continue; } a.seen = true; const f = Math.floor(t / 1000 * a.fps) % a.n; if (f !== a.last && a.draw(f) !== false) a.last = f; } requestAnimationFrame(loop); })(0);
function sheetCanvas(img, o) { const cv = mk(o.fw, o.fh), x = cv.getContext('2d'); animate(cv, o.frames, o.fps || 8, f => { if (!img.naturalWidth && !img.width) return false; x.clearRect(0, 0, o.fw, o.fh); x.drawImage(img, (f % o.cols) * o.fw, Math.floor(f / o.cols) * o.fh, o.fw, o.fh, 0, 0, o.fw, o.fh); }); return cv; }

function silhouette(src, r, color, pad) {
  const c = mk(src.width + pad * 2, src.height + pad * 2), x = c.getContext('2d');
  for (const rr of [r, r * .66, r * .33]) { const n = Math.max(12, Math.ceil(rr * 3)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; x.drawImage(src, pad + Math.cos(a) * rr, pad + Math.sin(a) * rr); } }
  x.drawImage(src, pad, pad); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c;
}
function fxSticker(base) {
  const m = Math.max(base.width, base.height), r = Math.max(4, Math.round(m * .035)), pad = r + 4;
  const out = mk(base.width + pad * 2, base.height + pad * 2), x = out.getContext('2d');
  x.drawImage(silhouette(base, r + 2, 'rgba(90,40,25,.35)', pad), 0, 0);
  x.drawImage(silhouette(base, r, '#ffffff', pad), 0, 0);
  x.drawImage(base, pad, pad); return out;
}
function fx3D(base) {
  const m = Math.max(base.width, base.height), r = Math.max(4, Math.round(m * .03)), depth = Math.max(5, Math.round(m * .035)), pad = r + 4;
  const lit = mk(base.width, base.height), lx = lit.getContext('2d'); lx.drawImage(base, 0, 0); lx.globalCompositeOperation = 'source-atop';
  const g = lx.createLinearGradient(0, 0, base.width, base.height); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); lx.fillStyle = g; lx.fillRect(0, 0, base.width, base.height);
  const white = silhouette(base, r, '#ffffff', pad), side = silhouette(base, r, '#d8c4a6', pad), edge = silhouette(base, r + 2, 'rgba(70,35,20,.45)', pad);
  const out = mk(white.width + depth, white.height + depth), x = out.getContext('2d');
  for (let i = depth; i >= 1; i--) x.drawImage(i === depth ? edge : side, i * .6, i);
  x.drawImage(edge, 0, 0); x.drawImage(white, 0, 0); x.drawImage(lit, pad, pad); return out;
}
function fxPixel(base) {
  const N = 46, k = N / Math.max(base.width, base.height), sw = Math.max(4, Math.round(base.width * k)), sh = Math.max(4, Math.round(base.height * k));
  const P = 3, s = mk(sw + P * 2, sh + P * 2), x = s.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.drawImage(base, P, P, sw, sh);
  const d = x.getImageData(0, 0, s.width, s.height), p = d.data, w = s.width, h = s.height, a = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const j = i * 4; if (p[j + 3] > 110) { a[i] = 1; p[j + 3] = 255; for (let q = 0; q < 3; q++) p[j + q] = Math.round(p[j + q] / 51) * 51; } else p[j + 3] = 0; }
  const ring = (src, col) => { const out = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const i = y * w + xx; if (src[i]) continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, x2 = xx + dx; if (yy >= 0 && yy < h && x2 >= 0 && x2 < w && src[yy * w + x2]) out[i] = 1; } }
    for (let i = 0; i < w * h; i++) if (out[i]) { const j = i * 4; p[j] = col[0]; p[j + 1] = col[1]; p[j + 2] = col[2]; p[j + 3] = 255; } return out; };
  const w1 = ring(a, [255, 255, 255]); const both = a.map((v, i) => v || w1[i]); ring(both, [92, 45, 30]);
  x.putImageData(d, 0, 0); const S = Math.max(2, Math.floor(360 / Math.max(w, h))), out = mk(w * S, h * S), ox = out.getContext('2d'); ox.imageSmoothingEnabled = false; ox.drawImage(s, 0, 0, out.width, out.height); return out;
}
function finalize(c, smooth, max) { max = max || 300; const m = Math.max(c.width, c.height); if (m <= max) return c; const k = max / m, o = mk(c.width * k, c.height * k), x = o.getContext('2d'); x.imageSmoothingEnabled = smooth; x.drawImage(c, 0, 0, o.width, o.height); return o; }
const FX = [['sticker', '스티커', (b, m) => finalize(fxSticker(b), true, m)], ['3d', '입체', (b, m) => finalize(fx3D(b), true, m)], ['pixel', '도트', (b, m) => finalize(fxPixel(b), false, m)]];

/* 용량 줄이기: WebP로 저장 (도트는 무손실), 안 되는 브라우저는 PNG */
function encodeImage(canvas, lossless) {
  return new Promise((res, rej) => canvas.toBlob(b => {
    if (b && b.type === 'image/webp') return res({ blob: b, ext: 'webp' });
    canvas.toBlob(p => p ? res({ blob: p, ext: 'png' }) : rej(new Error('그림 저장 실패')), 'image/png');
  }, 'image/webp', lossless ? 1 : 0.82));
}

/* ---------- 라우팅 ---------- */
const params = new URLSearchParams(location.search);
const boardId = (params.get('b') || '').toLowerCase().replace(/[^a-f0-9]/g, '').slice(0, 10);
const baseUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
const shareUrl = id => baseUrl() + '?b=' + id;
const isTeacherPage = params.has('teacher');
const TK = { get() { return LS.get('tree_token'); }, set(v) { if (v) LS.set('tree_token', v); else { try { localStorage.removeItem('tree_token'); } catch (e) {} } } };
let board = null, offset = 0, adminOn = false, placing = null, dragging = null;

/* ---------- QR ---------- */
function drawQR(text, holder) {
  holder.innerHTML = ''; if (typeof qrcode !== 'function') { holder.textContent = 'QR을 만들 수 없어요'; return null; }
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), S = 8, M = 2, c = mk((n + M * 2) * S, (n + M * 2) * S), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + M) * S, (r + M) * S, S, S);
  holder.appendChild(c); return c;
}
let qrCanvas = null, qrName = 'tree-qr.png';
function showShare(id, title, code) {
  const url = shareUrl(id); $('shareLink').textContent = url;
  $('codeWrap').classList.toggle('hidden', !code); if (code) { $('bigCode').textContent = code.slice(0, 3) + ' ' + code.slice(3); $('homeUrl').textContent = baseUrl().replace(/^https?:\/\//, ''); } qrCanvas = drawQR(url, $('qrBox')); qrName = (title || 'tree').replace(/[^\w가-힣 -]/g, '').trim().replace(/\s+/g, '_') + '_QR.png';
  $('mShareT').textContent = '📱 ' + (title || '우리 반 트리') + ' QR'; openM('mShare');
}
$('copyBtn').onclick = async () => { const t = $('shareLink').textContent; try { await navigator.clipboard.writeText(t); toast('링크를 복사했어요'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('shareLink')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('링크를 길게 눌러 복사해 주세요'); } };
$('qrSave').onclick = () => { if (!qrCanvas) return; const a = document.createElement('a'); a.download = qrName; a.href = qrCanvas.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); };

/* ---------- 첫 화면: 입장 코드 ---------- */
function initHome() {
  $('home').classList.remove('hidden'); drawTree($('heroCv'));
  $('ttl').textContent = '우리 반 크리스마스 트리'; $('sub').textContent = '그림을 달고, 크리스마스에 열리는 편지를 남겨요';
  $('joinForm').onsubmit = async e => { e.preventDefault(); const code = $('joinCode').value.replace(/\D/g, '');
    if (code.length !== 6) { $('joinMsg').textContent = '입장 코드 6자리를 넣어 주세요'; return; }
    $('joinMsg').textContent = '찾는 중...';
    try { const id = await rpc('tree_join', { p_code: code }); if (id) location.href = shareUrl(id); else $('joinMsg').textContent = '❌ 그런 코드의 트리가 없어요. 다시 확인해 주세요'; }
    catch (err) { $('joinMsg').textContent = '❌ ' + err.message; } };
}

/* ---------- 선생님 페이지 ---------- */
function initTeacher() {
  $('teacher').classList.remove('hidden'); $('ttl').textContent = '선생님 페이지'; $('sub').textContent = '학교(트리)를 만들고 QR·입장 코드를 나눠 줘요';
  let mode = 'login';
  const setMode = m => { mode = m; $('tabLogin').classList.toggle('on', m === 'login'); $('tabSignup').classList.toggle('on', m === 'signup'); $('aPw2Wrap').classList.toggle('hidden', m !== 'signup');
    $('authBtn').textContent = m === 'login' ? '들어가기' : '가입하고 시작하기'; $('aPw').autocomplete = m === 'login' ? 'current-password' : 'new-password'; $('authMsg').textContent = ''; };
  $('tabLogin').onclick = () => setMode('login'); $('tabSignup').onclick = () => setMode('signup');
  $('authForm').onsubmit = async e => { e.preventDefault(); const name = $('aName').value.trim(), pw = $('aPw').value;
    if (mode === 'signup' && pw !== $('aPw2').value) { $('authMsg').textContent = '❌ 비밀번호가 서로 달라요'; return; }
    $('authBtn').disabled = true; $('authMsg').textContent = '확인 중...';
    try { const j = await rpc(mode === 'login' ? 'tree_teacher_login' : 'tree_teacher_signup', { p_name: name, p_password: pw });
      if (j && j.error) { $('authMsg').textContent = '❌ ' + j.error; } else { TK.set(j.token); $('aPw').value = $('aPw2').value = ''; showDash(j.name); } }
    catch (err) { $('authMsg').textContent = '❌ ' + err.message; }
    $('authBtn').disabled = false; };
  $('logoutBtn').onclick = async () => { const t = TK.get(); TK.set(null); try { await rpc('tree_teacher_logout', { p_token: t }); } catch (e) {} $('tDash').classList.add('hidden'); $('tAuth').classList.remove('hidden'); toast('로그아웃했어요'); };
  $('newForm').onsubmit = async e => { e.preventDefault(); const school = $('nSchool').value.trim(); if (!school) { $('newMsg').textContent = '학교 이름을 적어 주세요'; return; }
    $('newBtn').disabled = true; $('newMsg').textContent = '만드는 중...';
    try { const j = await rpc('tree_teacher_create_board', { p_token: TK.get(), p_school: school, p_title: $('nTitle').value.trim(), p_open_at: ($('nOpen').value || '2026-12-25') + 'T00:00:00+09:00' });
      if (j && j.error) $('newMsg').textContent = '❌ ' + j.error; else { $('newMsg').textContent = ''; $('nSchool').value = $('nTitle').value = ''; await loadBoards(); showShare(j.id, j.title, j.code); $('shareExtra').textContent = '이 QR이나 입장 코드를 학생들에게 나눠 주세요.'; } }
    catch (err) { $('newMsg').textContent = '❌ ' + err.message; }
    $('newBtn').disabled = false; };
  const t = TK.get(); if (t) rpc('tree_teacher_me', { p_token: t }).then(j => { if (j && j.name) showDash(j.name); else TK.set(null); }).catch(() => {});
}
function showDash(name) { $('tAuth').classList.add('hidden'); $('tDash').classList.remove('hidden'); $('tHello').textContent = name + ' 선생님의 트리'; loadBoards(); }
async function loadBoards() {
  const box = $('boardList'); box.innerHTML = '<p class="muted" style="color:var(--cream)">불러오는 중...</p>';
  try { const j = await rpc('tree_teacher_boards', { p_token: TK.get() }); box.innerHTML = '';
    if (j && j.error) { TK.set(null); $('tDash').classList.add('hidden'); $('tAuth').classList.remove('hidden'); $('authMsg').textContent = j.error; return; }
    if (!j.boards.length) { const p = document.createElement('p'); p.style.color = 'var(--cream)'; p.textContent = '아직 만든 트리가 없어요. 아래에서 학교를 추가해 주세요 👇'; box.appendChild(p); return; }
    for (const b of j.boards) { const c = document.createElement('div'); c.className = 'bcard';
      const h = document.createElement('h3'); h.textContent = b.title; const sc = document.createElement('div'); sc.className = 'muted'; sc.textContent = b.school + ' · 그림 ' + b.count + '개 · 편지 ' + fmtOpen(b.open_at) + ' 공개';
      const cd = document.createElement('div'); cd.className = 'code'; cd.textContent = b.code ? b.code.slice(0, 3) + ' ' + b.code.slice(3) : '';
      const row = document.createElement('div'); row.className = 'row'; const q = document.createElement('button'); q.className = 'btn'; q.textContent = '📱 QR·코드'; q.onclick = () => { $('shareExtra').textContent = ''; showShare(b.id, b.title, b.code); };
      const a = document.createElement('a'); a.className = 'btn main'; a.href = shareUrl(b.id); a.textContent = '🎄 트리 보기'; row.append(q, a); c.append(h, sc, cd, row); box.appendChild(c); } }
  catch (err) { box.innerHTML = ''; toast('❌ ' + err.message, 4000); }
}

/* ---------- 트리 보기 ---------- */
const stage = $('stage'), orns = $('orns');
function sparkles() { const pos = [[4, 8], [92, 12], [8, 40], [94, 46], [3, 74], [96, 78], [20, 20], [80, 26]]; pos.forEach(([l, t], i) => { const s = document.createElement('span'); s.className = 'spark'; s.textContent = '✦'; s.style.left = l + '%'; s.style.top = t + '%'; s.style.animationDelay = (i * .37) + 's'; stage.appendChild(s); }); }
function fmtOpen(iso) { try { return new Date(iso).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }); } catch (e) { return '공개일'; } }
function daysLeft(iso) { const now = Date.now() + offset, t = new Date(iso).getTime(); return Math.ceil((t - now) / 86400000); }
function renderDday() { if (!board) return; const d = daysLeft(board.open_at); $('dday').textContent = d > 0 ? `💌 편지는 ${fmtOpen(board.open_at)}에 열려요 · D-${d} · 그림 ${board.ornaments.length}개` : `🎁 편지가 열렸어요! 그림을 눌러 보세요 · 그림 ${board.ornaments.length}개`; }
function renderOrns() {
  orns.innerHTML = '';
  for (const o of board.ornaments) {
    const b = document.createElement('button'); b.className = 'orn'; b.style.left = (o.x * 100) + '%'; b.style.top = (o.y * 100) + '%'; b.style.setProperty('--s', o.scale);
    b.setAttribute('aria-label', o.nickname + '의 그림, 편지 보기'); b.dataset.id = o.id;
    let im; if (o.frames > 1 && o.fw > 0) { const sh = new Image(); sh.src = imgUrl(o.image_path); im = sheetCanvas(sh, o); im.className = 'animcv'; } else { im = document.createElement('img'); im.src = imgUrl(o.image_path); im.alt = ''; im.loading = 'lazy'; im.draggable = false; }
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = o.nickname;
    const del = document.createElement('span'); del.className = 'del'; del.textContent = '✕'; del.setAttribute('role', 'button'); del.setAttribute('aria-label', '지우기');
    b.append(im, nm, del); orns.appendChild(b);
    b.addEventListener('pointerdown', e => onOrnDown(e, o, b));
    b.addEventListener('click', e => { if (!adminOn && !placing && !e.target.classList.contains('del')) openLetter(o); });
  }
  renderDday();
}
async function loadBoard(quiet) {
  try { const j = await rpc('tree_get_board', { p_id: boardId }); if (!j) { showMissing(); return; } offset = new Date(j.now).getTime() - Date.now();
    const changed = !board || JSON.stringify(board.ornaments) !== JSON.stringify(j.ornaments); board = j;
    $('ttl').textContent = j.title; $('sub').textContent = [j.school, j.class_name].filter(Boolean).join(' ') + (j.code ? ' · 입장 코드 ' + j.code : ''); document.title = j.title;
    if (changed && !dragging) renderOrns(); else renderDday();
  } catch (err) { if (!quiet) toast('❌ 트리를 불러오지 못했어요: ' + err.message, 4000); }
}
function showMissing() { $('board').classList.add('hidden'); $('ttl').textContent = '트리를 찾을 수 없어요'; $('sub').innerHTML = ''; const a = document.createElement('a'); a.href = location.pathname; a.className = 'btn'; a.textContent = '새 트리 만들기'; $('sub').appendChild(a); }

/* 그림 누르기: 편지 / 선생님 이동·삭제 */
function stagePos(e) { const r = stage.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; }
function onOrnDown(e, o, el) {
  if (e.target.classList.contains('del')) { e.preventDefault(); e.stopPropagation(); askDelete(o); return; }
  if (!adminOn || placing) return;
  e.preventDefault(); el.setPointerCapture(e.pointerId); const start = { x: e.clientX, y: e.clientY }; let moved = false; dragging = o;
  el.onpointermove = ev => { if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) moved = true; if (!moved) return; const p = stagePos(ev); el.style.left = p.x * 100 + '%'; el.style.top = p.y * 100 + '%'; };
  el.onpointerup = async ev => { el.onpointermove = el.onpointerup = null; dragging = null;
    if (!moved) { openLetter(o); return; } const p = stagePos(ev);
    try { await rpc('tree_admin_update', { p_board: boardId, p_token: TK.get(), p_id: o.id, p_x: p.x, p_y: p.y, p_scale: o.scale }); o.x = p.x; o.y = p.y; toast('위치를 옮겼어요'); }
    catch (err) { toast('❌ ' + err.message); renderOrns(); } };
}
async function openLetter(o) {
  const art = $('lArt'); art.innerHTML = ''; if (o.frames > 1 && o.fw > 0) { const sh = new Image(); sh.src = imgUrl(o.image_path); const c = sheetCanvas(sh, o); c.className = 'oimg'; art.appendChild(c); } else { const im = document.createElement('img'); im.className = 'oimg'; im.alt = ''; im.src = imgUrl(o.image_path); art.appendChild(im); } $('mLetterT').textContent = 'From. ' + o.nickname; const body = $('lBody'); body.innerHTML = '<p class="muted" style="text-align:center">편지를 여는 중...</p>'; openM('mLetter');
  try { const j = await rpc('tree_get_letter', { p_id: o.id }); body.innerHTML = '';
    if (!j) { body.textContent = '편지를 찾을 수 없어요'; return; }
    if (j.locked) { const d = Math.max(1, Math.ceil((new Date(j.open_at) - new Date(j.now)) / 86400000)); const w = document.createElement('div'); w.className = 'lock';
      w.innerHTML = '<div>🔒 아직 열 수 없는 편지예요</div><div class="big"></div><div class="muted"></div>'; w.querySelector('.big').textContent = 'D-' + d; w.querySelector('.muted').textContent = fmtOpen(j.open_at) + '에 열려요. 조금만 기다려요! 🎁'; body.appendChild(w); }
    else { const l = document.createElement('div'); l.className = 'letter'; l.textContent = j.letter || '(편지 없이 그림만 달았어요)'; body.appendChild(l); }
  } catch (err) { body.textContent = '❌ ' + err.message; }
}
function askDelete(o) { openM('mConfirm'); $('cNo').onclick = () => closeM('mConfirm'); $('cYes').onclick = async () => { closeM('mConfirm');
  try { await rpc('tree_admin_delete', { p_board: boardId, p_token: TK.get(), p_id: o.id }); board.ornaments = board.ornaments.filter(x => x.id !== o.id); renderOrns(); toast('지웠어요'); } catch (err) { toast('❌ ' + err.message); } }; }

/* 선생님 모드 */
function setAdmin(on) { adminOn = !!on; document.body.classList.toggle('admin', adminOn); $('adminBar').classList.toggle('hidden', !adminOn); }
async function tryAdmin(quiet) { const t = TK.get(); if (!t) return false; try { const ok = await rpc('tree_is_owner', { p_board: boardId, p_token: t }); if (ok) { setAdmin(true); if (!quiet) toast('선생님 모드를 켰어요'); } return !!ok; } catch (e) { return false; } }
$('teachBtn').onclick = async () => { if (adminOn) { toast('이미 선생님 모드예요'); return; } if (await tryAdmin()) return; $('tMsg').textContent = ''; $('tPw').value = ''; openM('mTeach'); setTimeout(() => $('tName').focus(), 50); };
$('teachForm').onsubmit = async e => { e.preventDefault(); $('tMsg').textContent = '확인 중...';
  try { const j = await rpc('tree_teacher_login', { p_name: $('tName').value.trim(), p_password: $('tPw').value });
    if (j && j.error) { $('tMsg').textContent = '❌ ' + j.error; return; } TK.set(j.token);
    if (await tryAdmin()) closeM('mTeach'); else $('tMsg').textContent = '❌ 이 트리를 만든 선생님 계정이 아니에요'; }
  catch (err) { $('tMsg').textContent = '❌ ' + err.message; } };
$('adminOff').onclick = () => { setAdmin(false); toast('선생님 모드를 껐어요'); };
$('shareBtn').onclick = () => { $('shareExtra').textContent = ''; showShare(boardId, board ? board.title : '', board ? board.code : ''); };

/* ---------- 그림 달기 ---------- */
let baseCanvas = null, fxCanvases = {}, fxSel = LS.get('tree_fx') || 'sticker';
$('addBtn').onclick = () => { resetAdd(); openM('mAdd'); };
function resetAdd() { $('addStep1').classList.remove('hidden'); $('addStep2').classList.add('hidden'); $('addMsg').textContent = ''; $('fileIn').value = ''; }
$('reBtn').onclick = resetAdd;
$('letter').oninput = () => { $('lcnt').textContent = $('letter').value.length + '/500'; };
$('nick').value = LS.get('tree_nick') || '';
let animSrc = null, fxAnim = {};
$('fileIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('addMsg').textContent = '그림을 준비하는 중...';
  try {
    animSrc = null; fxAnim = {}; fxCanvases = {};
    const isVideo = (f.type || '').startsWith('video/') || /\.(mp4|mov|m4v|webm)$/i.test(f.name);
    const isGif = f.type === 'image/gif' || /\.gif$/i.test(f.name);
    if (isVideo) animSrc = await videoFrames(f); else if (isGif) animSrc = await gifFrames(f);
    if (animSrc) { $('addMsg').textContent = '배경을 지우고 효과를 만드는 중...'; await new Promise(r => setTimeout(r, 20)); animSrc.frames = toBaseFrames(animSrc.frames); }
    else { const img = await new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('이 그림은 열 수 없어요. PNG·JPG·GIF·MP4를 골라 주세요')); im.src = u; }); baseCanvas = toBase(img); }
    const box = $('fx'); box.innerHTML = '';
    for (const [k, label, fn] of FX) {
      const b = document.createElement('button'); b.type = 'button'; b.className = k === fxSel ? 'on' : ''; const pv = mk(160, 160), px = pv.getContext('2d'); px.imageSmoothingEnabled = k !== 'pixel';
      const fit = c => { const sc = Math.min(150 / c.width, 150 / c.height); px.clearRect(0, 0, 160, 160); px.drawImage(c, (160 - c.width * sc) / 2, (160 - c.height * sc) / 2, c.width * sc, c.height * sc); };
      if (animSrc) { let fr; try { fr = animSrc.frames.map(c => fn(c, ANIM_OUT)); } catch (er) { fr = animSrc.frames; } fxAnim[k] = fr; animate(pv, fr.length, animSrc.fps, i => fit(fr[i])); }
      else { let c; try { c = fn(baseCanvas); } catch (er) { c = baseCanvas; } fxCanvases[k] = c; fit(c); }
      b.append(pv, label + (animSrc ? ' ▶' : '')); b.onclick = () => { fxSel = k; LS.set('tree_fx', k); box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }; box.appendChild(b); }
    $('addMsg').textContent = ''; $('addStep1').classList.add('hidden'); $('addStep2').classList.remove('hidden');
  } catch (err) { $('addMsg').textContent = '❌ ' + err.message; } };
$('toPlace').onclick = () => {
  const nick = $('nick').value.trim(), letter = $('letter').value.trim();
  if (!nick) { toast('닉네임을 적어 주세요'); $('nick').focus(); return; }
  if (!letter) { toast('편지를 한 줄이라도 써 주세요'); $('letter').focus(); return; }
  LS.set('tree_nick', nick); closeM('mAdd');
  if (animSrc) { const fr = fxAnim[fxSel] || animSrc.frames, sh = makeSheet(fr); startPlacing(sh.canvas, nick, letter, { frames: sh.n, cols: sh.cols, fw: sh.fw, fh: sh.fh, fps: Math.round(animSrc.fps * 100) / 100, list: fr }); }
  else startPlacing(fxCanvases[fxSel] || baseCanvas, nick, letter);
};
function startPlacing(canvas, nick, letter, anim) {
  placing = { canvas, nick, letter, anim, fx: fxSel, x: .5, y: .5, scale: 1 }; $('sizeR').value = 1;
  const g = document.createElement('div'); g.className = 'orn ghost'; g.style.left = '50%'; g.style.top = '50%'; g.style.setProperty('--s', 1);
  let im; if (anim) { im = mk(anim.fw, anim.fh); const x = im.getContext('2d'); im.className = 'animcv'; animate(im, anim.frames, anim.fps, i => { x.clearRect(0, 0, anim.fw, anim.fh); x.drawImage(anim.list[i], 0, 0); }); } else { im = document.createElement('img'); im.src = canvas.toDataURL('image/png'); im.alt = '내 그림'; } const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = nick; g.append(im, nm); orns.appendChild(g); placing.el = g;
  $('actions').classList.add('hidden'); $('placeBar').classList.remove('hidden'); stage.scrollIntoView({ block: 'center', behavior: 'smooth' });
  g.addEventListener('pointerdown', e => { e.preventDefault(); g.setPointerCapture(e.pointerId);
    g.onpointermove = ev => { const p = stagePos(ev); placing.x = p.x; placing.y = p.y; g.style.left = p.x * 100 + '%'; g.style.top = p.y * 100 + '%'; };
    g.onpointerup = () => { g.onpointermove = g.onpointerup = null; }; });
  stage.onpointerdown = e => { if (!placing || e.target.closest('.ghost')) return; const p = stagePos(e); placing.x = p.x; placing.y = p.y; g.style.left = p.x * 100 + '%'; g.style.top = p.y * 100 + '%'; };
}
$('sizeR').oninput = () => { if (!placing) return; placing.scale = +$('sizeR').value; placing.el.style.setProperty('--s', placing.scale); };
function endPlacing() { if (placing && placing.el) placing.el.remove(); placing = null; stage.onpointerdown = null; $('placeBar').classList.add('hidden'); $('actions').classList.remove('hidden'); }
$('placeCancel').onclick = () => { endPlacing(); toast('취소했어요'); };
$('placeOk').onclick = async () => { if (!placing) return; const p = placing; $('placeOk').disabled = true; toast('트리에 다는 중... 🎄', 8000);
  try { const enc = await encodeImage(p.canvas, p.fx === 'pixel');
    const path = boardId + '/' + uuid() + '.' + enc.ext; await upload(path, enc.blob);
    if (p.anim) await rpc('tree_add_ornament_anim', { p_board: boardId, p_nickname: p.nick, p_image_path: path, p_x: p.x, p_y: p.y, p_scale: p.scale, p_letter: p.letter, p_frames: p.anim.frames, p_cols: p.anim.cols, p_fps: p.anim.fps, p_fw: p.anim.fw, p_fh: p.anim.fh });
    else await rpc('tree_add_ornament', { p_board: boardId, p_nickname: p.nick, p_image_path: path, p_x: p.x, p_y: p.y, p_scale: p.scale, p_letter: p.letter });
    endPlacing(); $('letter').value = ''; $('lcnt').textContent = '0/500'; await loadBoard(); toast('🎉 트리에 달았어요! 편지는 ' + (board ? fmtOpen(board.open_at) : '크리스마스') + '에 열려요', 3500);
  } catch (err) { toast('❌ ' + err.message, 4000); }
  $('placeOk').disabled = false; };

function initBoard() {
  $('board').classList.remove('hidden'); drawTree($('treeCv')); sparkles();
  tryAdmin(true);
  loadBoard(); setInterval(() => { if (!placing && !dragging && document.visibilityState === 'visible') loadBoard(true); }, 60000);
  setInterval(renderDday, 60000);
}

if (boardId.length === 10) initBoard(); else if (isTeacherPage) initTeacher(); else initHome();
})();
