// 우리 반 크리스마스 트리 — 학생 그림 오너먼트 + 크리스마스에 열리는 편지
(() => {
'use strict';
const SB = 'https://qfjkmlsphtfuxoftrdnl.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmamttbHNwaHRmdXhvZnRyZG5sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NjAwMTUsImV4cCI6MjExMTQzNjAxNX0.AHlDK-FL_QpoBnkdH6iyGXiEXmzjb_bSZWdw3rsfwIw';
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
  const r = await fetch(SB + '/storage/v1/object/' + BUCKET + '/' + path, { method: 'POST', headers: { ...H, 'Content-Type': 'image/png', 'x-upsert': 'false' }, body: blob });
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

/* ---------- 눈 내리기 ---------- */
(function snow() {
  const cv = $('snow'), c = cv.getContext('2d'); let W = 0, Hh = 0, fl = [];
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rs() { const d = devicePixelRatio || 1; W = innerWidth; Hh = innerHeight; cv.width = W * d; cv.height = Hh * d; c.setTransform(d, 0, 0, d, 0, 0);
    const n = rm ? 25 : Math.min(140, Math.round(W * Hh / 9000)); fl = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * Hh, s: 2 + Math.floor(Math.random() * 3), v: 18 + Math.random() * 40, ph: Math.random() * 6 })); }
  addEventListener('resize', rs); rs(); let last = performance.now();
  (function f(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; c.clearRect(0, 0, W, Hh); c.fillStyle = 'rgba(255,255,255,.85)';
    for (const p of fl) { if (!rm) { p.y += p.v * dt; p.x += Math.sin(now / 900 + p.ph) * 10 * dt; } if (p.y > Hh) { p.y = -4; p.x = Math.random() * W; } c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    requestAnimationFrame(f); })(last);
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
function toBase(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sc = Math.min(1, 520 / Math.max(iw, ih));
  const c = mk(iw * sc, ih * sc), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, h = c.height;
  let tr = 0; const lim = w * h * 0.02; for (let i = 3; i < p.length; i += 4) if (p[i] < 200 && ++tr > lim) break;
  if (tr <= lim) removeBg(p, w, h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) if (p[(y * w + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0 || x1 - x0 < 4 || y1 - y0 < 4) return c;
  x.putImageData(d, 0, 0); const o = mk(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
}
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
function finalize(c, smooth) { const m = Math.max(c.width, c.height); if (m <= 360) return c; const k = 360 / m, o = mk(c.width * k, c.height * k), x = o.getContext('2d'); x.imageSmoothingEnabled = smooth; x.drawImage(c, 0, 0, o.width, o.height); return o; }
const FX = [['sticker', '스티커', b => finalize(fxSticker(b), true)], ['3d', '입체', b => finalize(fx3D(b), true)], ['pixel', '도트', b => finalize(fxPixel(b), false)]];

/* ---------- 라우팅 ---------- */
const params = new URLSearchParams(location.search);
const boardId = (params.get('b') || '').toLowerCase().replace(/[^a-f0-9]/g, '').slice(0, 10);
const shareUrl = id => location.origin + location.pathname.replace(/index\.html$/, '') + '?b=' + id;
let board = null, offset = 0, adminPw = null, placing = null, dragging = null;

/* ---------- QR ---------- */
function drawQR(text, holder) {
  holder.innerHTML = ''; if (typeof qrcode !== 'function') { holder.textContent = 'QR을 만들 수 없어요'; return null; }
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), S = 8, M = 2, c = mk((n + M * 2) * S, (n + M * 2) * S), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + M) * S, (r + M) * S, S, S);
  holder.appendChild(c); return c;
}
let qrCanvas = null, qrName = 'tree-qr.png';
function showShare(id, title) {
  const url = shareUrl(id); $('shareLink').textContent = url; qrCanvas = drawQR(url, $('qrBox')); qrName = (title || 'tree').replace(/[^\w가-힣 -]/g, '').trim().replace(/\s+/g, '_') + '_QR.png';
  $('mShareT').textContent = '📱 ' + (title || '우리 반 트리') + ' QR'; openM('mShare');
}
$('copyBtn').onclick = async () => { const t = $('shareLink').textContent; try { await navigator.clipboard.writeText(t); toast('링크를 복사했어요'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('shareLink')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('링크를 길게 눌러 복사해 주세요'); } };
$('qrSave').onclick = () => { if (!qrCanvas) return; const a = document.createElement('a'); a.download = qrName; a.href = qrCanvas.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); };

/* ---------- 선생님: 트리 만들기 ---------- */
function initHome() {
  $('home').classList.remove('hidden'); drawTree($('heroCv'));
  $('ttl').textContent = '우리 반 크리스마스 트리'; $('sub').textContent = '선생님이 반 트리를 만들고, 학생들은 그림과 편지를 달아요';
  $('createForm').onsubmit = async e => {
    e.preventDefault(); const school = $('cSchool').value.trim(), cls = $('cClass').value.trim(), title = $('cTitle').value.trim() || (cls + ' 크리스마스 트리'), pw = $('cPw').value, date = $('cOpen').value || '2026-12-25';
    if (!school || !cls) { $('createMsg').textContent = '학교와 학년·반을 적어 주세요'; return; }
    if (pw.length < 4) { $('createMsg').textContent = '관리 비밀번호는 4자 이상이에요'; return; }
    $('createBtn').disabled = true; $('createMsg').textContent = '트리를 만드는 중...';
    try {
      const id = await rpc('tree_create_board', { p_school: school, p_class: cls, p_title: title.slice(0, 40), p_password: pw, p_open_at: date + 'T00:00:00+09:00' });
      $('createMsg').textContent = ''; LS.set('tree_last_admin_' + id, '1');
      showShare(id, title);
      $('shareExtra').innerHTML = ''; const a = document.createElement('a'); a.className = 'btn green'; a.href = shareUrl(id); a.textContent = '🎄 우리 반 트리 열기'; $('shareExtra').append('QR을 저장하거나 링크를 복사해서 학생들에게 나눠 주세요. ', a);
    } catch (err) { $('createMsg').textContent = '❌ ' + err.message; }
    $('createBtn').disabled = false;
  };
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
    const im = document.createElement('img'); im.src = imgUrl(o.image_path); im.alt = ''; im.loading = 'lazy'; im.draggable = false;
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = o.nickname;
    const del = document.createElement('span'); del.className = 'del'; del.textContent = '✕'; del.setAttribute('role', 'button'); del.setAttribute('aria-label', '지우기');
    b.append(im, nm, del); orns.appendChild(b);
    b.addEventListener('pointerdown', e => onOrnDown(e, o, b));
    b.addEventListener('click', e => { if (!adminPw && !placing && !e.target.classList.contains('del')) openLetter(o); });
  }
  renderDday();
}
async function loadBoard(quiet) {
  try { const j = await rpc('tree_get_board', { p_id: boardId }); if (!j) { showMissing(); return; } offset = new Date(j.now).getTime() - Date.now();
    const changed = !board || JSON.stringify(board.ornaments) !== JSON.stringify(j.ornaments); board = j;
    $('ttl').textContent = j.title; $('sub').textContent = j.school + ' ' + j.class_name; document.title = j.title;
    if (changed && !dragging) renderOrns(); else renderDday();
  } catch (err) { if (!quiet) toast('❌ 트리를 불러오지 못했어요: ' + err.message, 4000); }
}
function showMissing() { $('board').classList.add('hidden'); $('ttl').textContent = '트리를 찾을 수 없어요'; $('sub').innerHTML = ''; const a = document.createElement('a'); a.href = location.pathname; a.className = 'btn'; a.textContent = '새 트리 만들기'; $('sub').appendChild(a); }

/* 그림 누르기: 편지 / 선생님 이동·삭제 */
function stagePos(e) { const r = stage.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; }
function onOrnDown(e, o, el) {
  if (e.target.classList.contains('del')) { e.preventDefault(); e.stopPropagation(); askDelete(o); return; }
  if (!adminPw || placing) return;
  e.preventDefault(); el.setPointerCapture(e.pointerId); const start = { x: e.clientX, y: e.clientY }; let moved = false; dragging = o;
  el.onpointermove = ev => { if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) moved = true; if (!moved) return; const p = stagePos(ev); el.style.left = p.x * 100 + '%'; el.style.top = p.y * 100 + '%'; };
  el.onpointerup = async ev => { el.onpointermove = el.onpointerup = null; dragging = null;
    if (!moved) { openLetter(o); return; } const p = stagePos(ev);
    try { await rpc('tree_admin_update', { p_board: boardId, p_password: adminPw, p_id: o.id, p_x: p.x, p_y: p.y, p_scale: o.scale }); o.x = p.x; o.y = p.y; toast('위치를 옮겼어요'); }
    catch (err) { toast('❌ ' + err.message); renderOrns(); } };
}
async function openLetter(o) {
  $('lImg').src = imgUrl(o.image_path); $('mLetterT').textContent = 'From. ' + o.nickname; const body = $('lBody'); body.innerHTML = '<p class="muted" style="text-align:center">편지를 여는 중...</p>'; openM('mLetter');
  try { const j = await rpc('tree_get_letter', { p_id: o.id }); body.innerHTML = '';
    if (!j) { body.textContent = '편지를 찾을 수 없어요'; return; }
    if (j.locked) { const d = Math.max(1, Math.ceil((new Date(j.open_at) - new Date(j.now)) / 86400000)); const w = document.createElement('div'); w.className = 'lock';
      w.innerHTML = '<div>🔒 아직 열 수 없는 편지예요</div><div class="big"></div><div class="muted"></div>'; w.querySelector('.big').textContent = 'D-' + d; w.querySelector('.muted').textContent = fmtOpen(j.open_at) + '에 열려요. 조금만 기다려요! 🎁'; body.appendChild(w); }
    else { const l = document.createElement('div'); l.className = 'letter'; l.textContent = j.letter || '(편지 없이 그림만 달았어요)'; body.appendChild(l); }
  } catch (err) { body.textContent = '❌ ' + err.message; }
}
function askDelete(o) { openM('mConfirm'); $('cNo').onclick = () => closeM('mConfirm'); $('cYes').onclick = async () => { closeM('mConfirm');
  try { await rpc('tree_admin_delete', { p_board: boardId, p_password: adminPw, p_id: o.id }); board.ornaments = board.ornaments.filter(x => x.id !== o.id); renderOrns(); toast('지웠어요'); } catch (err) { toast('❌ ' + err.message); } }; }

/* 선생님 모드 */
function setAdmin(pw) { adminPw = pw; document.body.classList.toggle('admin', !!pw); $('adminBar').classList.toggle('hidden', !pw); if (pw) SS.set('tree_pw_' + boardId, pw); else SS.del('tree_pw_' + boardId); }
$('teachBtn').onclick = () => { if (adminPw) { toast('이미 선생님 모드예요'); return; } $('tMsg').textContent = ''; $('tPw').value = ''; openM('mTeach'); setTimeout(() => $('tPw').focus(), 50); };
$('teachForm').onsubmit = async e => { e.preventDefault(); const pw = $('tPw').value; $('tMsg').textContent = '확인 중...';
  try { const ok = await rpc('tree_admin_check', { p_board: boardId, p_password: pw }); if (ok) { setAdmin(pw); closeM('mTeach'); toast('선생님 모드를 켰어요'); } else $('tMsg').textContent = '❌ 비밀번호가 달라요'; }
  catch (err) { $('tMsg').textContent = '❌ ' + err.message; } };
$('adminOff').onclick = () => { setAdmin(null); toast('선생님 모드를 껐어요'); };
$('shareBtn').onclick = () => { $('shareExtra').textContent = ''; showShare(boardId, board ? board.title : ''); };

/* ---------- 그림 달기 ---------- */
let baseCanvas = null, fxCanvases = {}, fxSel = LS.get('tree_fx') || 'sticker';
$('addBtn').onclick = () => { resetAdd(); openM('mAdd'); };
function resetAdd() { $('addStep1').classList.remove('hidden'); $('addStep2').classList.add('hidden'); $('addMsg').textContent = ''; $('fileIn').value = ''; }
$('reBtn').onclick = resetAdd;
$('letter').oninput = () => { $('lcnt').textContent = $('letter').value.length + '/500'; };
$('nick').value = LS.get('tree_nick') || '';
$('fileIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('addMsg').textContent = '그림을 준비하는 중...';
  try { const img = await new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('이 그림은 열 수 없어요. PNG나 JPG를 골라 주세요')); im.src = u; });
    baseCanvas = toBase(img); fxCanvases = {}; const box = $('fx'); box.innerHTML = '';
    for (const [k, label, fn] of FX) { let c; try { c = fn(baseCanvas); } catch (er) { c = baseCanvas; } fxCanvases[k] = c;
      const b = document.createElement('button'); b.type = 'button'; b.className = k === fxSel ? 'on' : ''; const pv = mk(160, 160), px = pv.getContext('2d'), s = Math.min(150 / c.width, 150 / c.height);
      px.imageSmoothingEnabled = k !== 'pixel'; px.drawImage(c, (160 - c.width * s) / 2, (160 - c.height * s) / 2, c.width * s, c.height * s);
      b.append(pv, label); b.onclick = () => { fxSel = k; LS.set('tree_fx', k); box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }; box.appendChild(b); }
    $('addStep1').classList.add('hidden'); $('addStep2').classList.remove('hidden');
  } catch (err) { $('addMsg').textContent = '❌ ' + err.message; } };
$('toPlace').onclick = () => {
  const nick = $('nick').value.trim(), letter = $('letter').value.trim();
  if (!nick) { toast('닉네임을 적어 주세요'); $('nick').focus(); return; }
  if (!letter) { toast('편지를 한 줄이라도 써 주세요'); $('letter').focus(); return; }
  LS.set('tree_nick', nick); closeM('mAdd'); startPlacing(fxCanvases[fxSel] || baseCanvas, nick, letter);
};
function startPlacing(canvas, nick, letter) {
  placing = { canvas, nick, letter, x: .5, y: .5, scale: 1 }; $('sizeR').value = 1;
  const g = document.createElement('div'); g.className = 'orn ghost'; g.style.left = '50%'; g.style.top = '50%'; g.style.setProperty('--s', 1);
  const im = document.createElement('img'); im.src = canvas.toDataURL('image/png'); im.alt = '내 그림'; const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = nick; g.append(im, nm); orns.appendChild(g); placing.el = g;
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
  try { const blob = await new Promise((res, rej) => p.canvas.toBlob(b => b ? res(b) : rej(new Error('그림 저장 실패')), 'image/png'));
    const path = boardId + '/' + uuid() + '.png'; await upload(path, blob);
    await rpc('tree_add_ornament', { p_board: boardId, p_nickname: p.nick, p_image_path: path, p_x: p.x, p_y: p.y, p_scale: p.scale, p_letter: p.letter });
    endPlacing(); $('letter').value = ''; $('lcnt').textContent = '0/500'; await loadBoard(); toast('🎉 트리에 달았어요! 편지는 ' + (board ? fmtOpen(board.open_at) : '크리스마스') + '에 열려요', 3500);
  } catch (err) { toast('❌ ' + err.message, 4000); }
  $('placeOk').disabled = false; };

function initBoard() {
  $('board').classList.remove('hidden'); drawTree($('treeCv')); sparkles();
  const pw = SS.get('tree_pw_' + boardId); if (pw) setAdmin(pw);
  loadBoard(); setInterval(() => { if (!placing && !dragging && document.visibilityState === 'visible') loadBoard(true); }, 15000);
  setInterval(renderDday, 60000);
}

if (boardId.length === 10) initBoard(); else initHome();
})();
