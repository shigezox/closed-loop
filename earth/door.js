// ---- 序章 → 本編の扉：3つの条件がそろったら開く。栽培方式・魚・置き場所を選んで、屋外1トンへ ----
const DOOR = { open: false, el: null, sel: { bed: 'media', fish: 'tilapia', house: true, keepFish: true, climate: 'temperate' }, skip: false };
function doorCss() {
  if (document.getElementById('door-css')) return;
  const st = document.createElement('style'); st.id = 'door-css'; st.textContent = `
#door{position:fixed;inset:0;z-index:40;overflow:auto;background:#0f1517;color:#e6e9ea;font-family:system-ui,-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#door .in{max-width:640px;margin:0 auto;padding:18px 16px calc(40px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px}
#door h1{margin:0;font-weight:700;font-size:22px;letter-spacing:.06em}
#door .lead{color:#b7c0c4;font-size:14px;line-height:1.7;margin:0}
#door h2{margin:6px 0 0;font-size:12.5px;letter-spacing:.14em;color:#8a969c;font-weight:600;font-family:inherit}
#door .box{background:#161e21;border:1px solid #243035;border-radius:12px;padding:10px 12px}
#door .cond{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid #1d272b}
#door .cond:last-child{border-bottom:0}
#door .cond i{flex:none;width:22px;height:22px;border-radius:50%;border:1px solid #2c363b;display:grid;place-items:center;font-style:normal;font-size:13px;color:#8a969c}
#door .cond.ok i{background:#9fd8c6;color:#0f1517;border-color:#9fd8c6}
#door .cond b{display:block;font-size:14px}
#door .cond small{color:#8a969c;font-size:12px}
#door .opts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#door .opts.two{grid-template-columns:1fr 1fr}
#door .opts button{background:#1f272b;border:1px solid #2c363b;color:#e6e9ea;border-radius:12px;padding:10px 10px;text-align:left;font-family:inherit;cursor:pointer;min-height:76px;display:flex;flex-direction:column;gap:3px}
#door .opts button b{font-size:14px}
#door .opts button small{font-size:11.5px;color:#8a969c;line-height:1.4}
#door .opts button[aria-pressed="true"]{background:#e6e9ea;color:#0f1517;border-color:#e6e9ea}
#door .opts button[aria-pressed="true"] small{color:#3a4a50}
#door .sum{display:grid;grid-template-columns:1fr auto;gap:4px 12px;font-size:13.5px;font-variant-numeric:tabular-nums}
#door .sum .k{color:#8a969c}#door .sum .v{text-align:right}
#door .sum .tot{border-top:1px solid #243035;padding-top:6px;font-weight:700}
#door .btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
#door .btns button{background:#1f272b;border:1px solid #2c363b;color:#e6e9ea;border-radius:12px;padding:14px 12px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer}
#door .btns button.pri{background:#9fd8c6;color:#0f1517;border-color:#9fd8c6}
#door .btns button:disabled{opacity:.4;cursor:default}
#door .fine{font-size:12px;color:#8a969c;line-height:1.6}
#door .fine button{background:none;border:0;color:#9fd8c6;text-decoration:underline;font:inherit;cursor:pointer;padding:0}`;
  document.head.appendChild(st);
}
const DY = n => '¥' + Math.round(n).toLocaleString();
function doorHtml() {
  const conds = doorConds(S), ready = doorReady(S) || DOOR.skip, sel = DOOR.sel, cost = mainKitCost(S, sel), left = S.money + MAIN_FUND - cost;
  const opt = (k, v, b, s) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(sel[k]) === String(v)}"><b>${b}</b><small>${s}</small></button>`;
  const alive = S.fish.filter(f => !f.dead && isFood(f)).length; // 金魚は本編に連れて行かない
  return `<div class="in">
    <div><h1>ここから先は本気の設備</h1><p class="lead">90cm水槽でやったことを、庭の1トンタンクでやる。分離層とサンプが付き、魚は30匹、ベッドは2m²。ここから12年を数える。</p></div>
    <h2>扉の条件</h2>
    <div class="box">${conds.map(c => `<div class="cond ${c.ok ? 'ok' : ''}"><i>${c.ok ? '✓' : ''}</i><div><b>${c.t}</b><small>${c.why}</small></div></div>`).join('')}</div>
    ${ready ? '' : `<div class="fine">そろうと自動で開きます。${DOOR.skip ? '' : '慣れている人は <button data-d="skip">序章を飛ばす</button>'}</div>`}
    <h2>栽培の方式</h2>
    <div class="opts">
      ${opt('bed', 'media', 'メディアベッド', 'ハイドロトン。頑丈で菌の住みかにもなる。' + DY(MAIN_KIT.bed.media))}
      ${opt('bed', 'nft', 'NFT', '塩ビ管に薄く流す。安くて軽い。停電で根がすぐ乾く。' + DY(MAIN_KIT.bed.nft))}
      ${opt('bed', 'dwc', 'DWC', '発泡板に浮かべる。葉物が速い。エアが止まると根腐れ。' + DY(MAIN_KIT.bed.dwc))}
    </div>
    <h2>土地</h2>
    <div class="opts">
      ${opt('climate', 'cold', '寒い地方（札幌あたり）', '夏も水が冷たい。ニジマス向き。冬は長く、加温と光が足りない')}
      ${opt('climate', 'temperate', '東京あたり', '四季がはっきり。夏は暑く冬は寒い。ナマズが楽')}
      ${opt('climate', 'warm', '暖かい地方（那覇あたり）', '冬も暖かい。ティラピア向き。夏は葉物が育ちにくく、台風が多い')}
    </div>
    <h2>魚</h2>
    <div class="opts two">
      ${opt('fish', 'tilapia', 'ティラピア 30匹', '暖かい水が好き。冬は加温。1匹¥300')}
      ${opt('fish', 'trout', 'ニジマス 30匹', '冷たい水が好き。夏は井戸水で冷やさないと死ぬ。1匹¥150')}
      ${opt('fish', 'catfish', 'ナマズ 30匹', '丈夫で酸欠に強い。1匹¥200')}
    </div>
    <h2>置き場所</h2>
    <div class="opts two">
      ${opt('house', 'false', '軒下（露地）', '安い。冬は外気そのまま。ティラピアは冬を越せない')}
      ${opt('house', 'true', 'パイプハウス 3坪', '＋' + DY(MAIN_KIT.house) + '。昼は日差しで暖まる。冬の加温がずっと楽')}
    </div>
    ${alive ? `<h2>いまの食用魚 ${alive}匹</h2><div class="opts two">${opt('keepFish', 'true', '連れて行く', '1トンに一緒に入れる')}${opt('keepFish', 'false', 'ご近所に譲る', '手ぶらで始める')}</div>` : ''}
    <h2>お金</h2>
    <div class="box"><div class="sum">
      <span class="k">いまの所持金</span><span class="v">${DY(S.money)}</span>
      <span class="k">開業資金（貯金を崩す）</span><span class="v">+${DY(MAIN_FUND)}</span>
      <span class="k">設備一式・魚・餌10kg</span><span class="v">−${DY(cost)}</span>
      <span class="k tot">始めたときの手元</span><span class="v tot">${DY(left)}</span>
    </div><div class="fine" style="margin-top:6px">ここから先は小遣いなし。野菜と魚の売上だけで回す。開業資金はリザルトで「投資の元手」として数える。</div></div>
    <div class="btns"><button data-d="close">あとで</button><button data-d="go" class="pri" ${ready ? '' : 'disabled'}>この設備で始める</button></div>
  </div>`;
}
function doorOpen() {
  doorCss(); if (typeof closeMenu === 'function') closeMenu(); if (typeof closeSheets === 'function') closeSheets();
  let el = DOOR.el; if (!el) { el = document.createElement('div'); el.id = 'door'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '本編への扉'); document.body.appendChild(el); DOOR.el = el;
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) { const k = b.dataset.k, v = b.dataset.v; DOOR.sel[k] = v === 'true' ? true : v === 'false' ? false : v; el.innerHTML = doorHtml(); return; }
      if (b.dataset.d === 'skip') { DOOR.skip = true; el.innerHTML = doorHtml(); return; }
      if (b.dataset.d === 'close') return doorClose();
      if (b.dataset.d === 'go') { const MX = /[?&]max\b/.test(location.search); if (MX) S.money += 600000; // 試験用：URLに ?max を付けると最大形（IBC2台・ベッド6台・80匹）で始まる
        const r = startMain(S, MX ? Object.assign({}, DOOR.sel, { tanks: 2, beds: 6, n: 80 }) : DOOR.sel); if (r) { toast(r); return; } S.doorSeen = true; save(); doorClose(); if (typeof setSpeed === 'function') setSpeed(RT); if (typeof cardsCamTo === 'function' && CARDS.on) cardsCamTo('tank'); renderAll(true); toast('本編が始まった。分離層の排泥を忘れずに。'); if (typeof showTip === 'function') showTip('bigtank'); }
    }); }
  el.innerHTML = doorHtml(); el.hidden = false; el.scrollTop = 0; DOOR.open = true;
}
function doorClose() { if (DOOR.el) DOOR.el.hidden = true; DOOR.open = false; }
if (typeof EXTRA_A !== 'object') var EXTRA_A = {};
EXTRA_A.door = () => doorOpen();
document.addEventListener('click', e => { const b = e.target.closest('button[data-cd="door"]'); if (b) doorOpen(); });
setInterval(() => {
  if (typeof S !== 'object' || !S) return;
  const cd = document.getElementById('cd-door'); if (cd) cd.hidden = isMain(S);
  if (!DOOR.open && !S.doorSeen && doorReady(S) && !(typeof RESULT === 'object' && RESULT.open)) { S.doorSeen = true; save(); if (typeof setSpeed === 'function') setSpeed(RT); doorOpen(); }
}, 800);
