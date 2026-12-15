// ===== 最初のミニ説明（2026-12-15）=====
// 据え付けが終わって本編に入ったら、3枚だけ出す。場所を明るく抜いて、短い説明と「次へ」「とばす」。
// 一度見たら（とばしても）その端末では出さない。答えや正解は言わない（ロボと同じ、事実だけ）。
const INTRO_KEY = 'cl-intro-seen';
function introAsk() { const a = document.getElementById('cd-ask'); return a && !a.hidden && a.offsetHeight ? a : null; }
const INTRO = [
  { el: () => document.getElementById('cd-vis'), t: 'ハウスの中', b: 'あなたのハウスです。指で横に送ると、端から端まで見られます。タップすると、その場所の中（水槽の中・ベッドの根・ミズアブの箱など）が見えます。' },
  { el: () => introAsk() || document.getElementById('cd-rules'), t: 'ロボの質問', b: () => introAsk() ? '作業はロボットがします。決めることがあると、ここで聞いてきます。答えるのがあなたの仕事です。決めたことは「決まりごと」から、いつでも変えられます。' : '作業はロボットがします。決めることがあると、ハウスの絵のすぐ下に質問が出ます。答えるのがあなたの仕事です。決めたことは、この「決まりごと」から、いつでも変えられます。' },
  { el: () => { const u = document.getElementById('cd-uri'); return (u && u.nextElementSibling) || u; }, t: '計器と時間', b: '水の具合や魚の数は、計器で読みます。数字が赤くなったら、どこかが崩れている合図です。慣れたら、いちばん上の速さボタンで時間を速めて見守ってください。' },
];
function introSeen() { try { return localStorage.getItem(INTRO_KEY) === '1'; } catch (e) { return false; } }
function introDone() { try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) { } const o = document.getElementById('intro'); if (o) o.remove(); }
function introShow(i) {
  const st = INTRO[i], el = st && st.el(); if (!el) return introDone();
  el.scrollIntoView({ block: 'center', behavior: 'instant' });
  requestAnimationFrame(() => { let o = document.getElementById('intro'); if (!o) { o = document.createElement('div'); o.id = 'intro'; document.body.appendChild(o); }
    const r = el.getBoundingClientRect(), H = innerHeight, pad = 6, below = r.bottom + 190 < H;
    o.innerHTML = `<div class="ihole" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>
      <div class="icard" style="${below ? `top:${Math.min(H - 190, r.bottom + 12)}px` : `bottom:${Math.min(H - 190, H - r.top + 12)}px`}">
        <div class="ist">${i + 1} / ${INTRO.length}</div><b>${st.t}</b><p>${typeof st.b === 'function' ? st.b() : st.b}</p>
        <div class="ibt"><button data-intro="skip">とばす</button><button class="go" data-intro="next">${i + 1 < INTRO.length ? '次へ' : 'はじめる'}</button></div></div>`;
    o.dataset.i = i; }); }
document.addEventListener('click', e => { const b = e.target.closest('#intro button[data-intro]'); if (!b) { if (e.target.closest('#intro')) { e.stopPropagation(); e.preventDefault(); } return; }
  e.stopPropagation(); e.preventDefault(); const i = +document.getElementById('intro').dataset.i;
  if (b.dataset.intro === 'skip' || i + 1 >= INTRO.length) introDone(); else introShow(i + 1); }, true);
{ let armed = false; setInterval(() => { if (armed || introSeen() || typeof S !== 'object' || !S || !isMain(S) || !S.setup || !S.setup.done || !CARDS.on) return;
  armed = true; setTimeout(() => introShow(0), 1500); }, 700); }
{ const st = document.createElement('style'); st.textContent = `#intro{position:fixed;inset:0;z-index:200}
#intro .ihole{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(4,8,10,.72);border:1.5px solid rgba(160,215,222,.8);pointer-events:none;transition:all .25s}
#intro .icard{position:fixed;left:16px;right:16px;max-width:520px;margin:0 auto;background:#141b1e;border:1px solid rgba(200,215,220,.25);border-radius:14px;padding:14px 16px;color:#e4e8ea;font-size:14px;line-height:1.6}
#intro .icard b{font-size:16px}#intro .icard p{margin:6px 0 10px}#intro .ist{font-size:11px;opacity:.6}
#intro .ibt{display:flex;gap:8px;justify-content:flex-end}#intro .ibt button{padding:8px 16px;border-radius:10px;border:1px solid rgba(200,215,220,.3);background:transparent;color:inherit;font-size:14px}
#intro .ibt button.go{background:#9fd8c4;color:#0d1416;border-color:transparent;font-weight:600}`; document.head.appendChild(st); }
