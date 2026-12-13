// ===== 画面 =====
const SAVE_KEY = 'aquaponics-koubou-v1';
let lastLogHead = null;
const RT = 1 / 3600; // 実時間: 1秒＝1秒（1時間=1tick が 3600秒）
const FF = 2 / 15; // 早送り：1分で8時間（1日＝3分）。のぞく遊びの速さ
const FF2 = 6 / 5; // 最速：1日＝20秒（1週間＝2分20秒）。本編の季節をまたぐ用
// 本編の速さ（2026-12-13 整理：速さ1つに名前1つ）。[名前, 1秒あたりに進む時間, ボタン, 1日の長さ]
const MAIN_SPEEDS = [['rt', RT, '❚❚ 停止', '止まっています'], ['x1', FF, '1×', '1日 ≈ 3分'], ['x9', FF * 9, '9×', '1日 ≈ 20秒'], ['x30', FF * 30, '30×', '1日 ≈ 6秒'], ['x180', FF * 180, '180×', '1日 ≈ 1秒'], ['x360', FF * 360, '360×', '1日 ≈ 0.5秒']];
const ANIM_MAX = FF * 30; // これより速いと、ロボの作業の動きは描かない
function mainSpeed(k) { return MAIN_SPEEDS.find(x => x[0] === k); }
const spOf = b => { const m = mainSpeed(b.dataset.sp); return m ? m[1] : b.dataset.sp === 'rt' ? RT : b.dataset.sp === 'ff2' ? FF2 : b.dataset.sp === 'ff' ? FF : +b.dataset.sp; };
let S, speed = RT, acc = 0, tab = 'shop', autoPause = true, confirmKey = null, tipOpen = null;
const PERF = { q: 1, ms: 16, slow: 0 }; // 描画の軽さ：q は粒・泡・きらめきの数に掛ける倍率（1＝全部、0.5＝半分）。フレームが重い端末では自動で下げる
const $ = id => document.getElementById(id);
const yen = n => (n < 0 ? '-¥' : '¥') + Math.abs(Math.round(n)).toLocaleString();

function load() {
  try { const s = localStorage.getItem(SAVE_KEY); if (s) { const o = JSON.parse(s); if (o && o.v === 1) return o; } } catch (e) {}
  return null;
}
function save() { try { S.savedAt = Date.now(); S.spd = spKey(speed); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

function start(data) {
  S = (data && data.S) || load() || newGame();
  if (data && typeof data.speed === 'number') speed = data.speed === FF2 ? FF2 : data.speed > 0 && data.speed !== RT ? FF : RT;
  if (S.eq.led && S.eq.timer == null && S.ledTimerMig == null) { S.eq.timer = true; S.ledFrom = 6; S.ledTo = 20; S.ledTimerMig = true; } // 旧データ：以前は6〜20時固定だったのでタイマー付き扱い
  if (!S.bonus1) { // 初期資金の見直し（¥5,000→¥15,000）を、遊んでいる途中のデータにも反映
    S.bonus1 = true; S.money += 10000; ledger(S, 'other', 10000); S.inv.nh3test += 5;
    addLog(S, '開業支援金 ¥10,000 とアンモニア試薬5回分が届きました。', 'good');
  }
  if (!S.log.length) {
    addLog(S, '部屋に90cm水槽（約157L）・ポンプ・エアポンプ・水温計・ハイドロコーンの栽培ベッド2つを組みました（一式 約¥60,000）。金魚8匹とレタス苗2株から始めます。家庭用のうちは趣味なので、毎月1日に小遣い¥15,000が入ります。', 'info');
    addLog(S, '立ち上げ直後の水槽には、アンモニアを分解するバクテリアがまだほとんどいません。餌は少なめに。', 'warn');
  }
  if (!S.touched) S.touched = {};
  if (S.eq.thermo === undefined && S.eq.thermod === undefined) S.eq.thermo = true; // 水温計をお店に出す前のデータ：ガラス棒を持っていた扱い
  bind(); setSpeed(speed); renderAll(true);
  let last = performance.now();
  let hiddenAt = null;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = performance.now(); else { last = performance.now(); hiddenAt = null; } });
  function frame(now) {
    if (document.hidden) { requestAnimationFrame(frame); return; }                 // 裏に回ったら描かない（時間も進めない＝実機の電池を使わない）
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    { const t0 = performance.now(); frame.t0 = t0; }
    if (speed > 0 && !S.hold && !(speed === RT && isMain(S) && !(S.setup && !S.setup.done))) { // 本編では RT＝一時停止（進めない）
      acc += dt * speed;
      let n = Math.floor(acc); acc -= n;
      const before = S.log.length ? S.log[0] : null;
      while (n-- > 0) {
        tick(S);
        if (autoPause && S.log[0] !== before && S.log[0].kind === 'bad') { if (typeof holdOn === 'function') holdOn(S.log[0].msg); break; }
      }
    }
    frame.at = (frame.at || now / 1000) + dt * animRate(); // 動きの時計（早送り中は少し速く）。昔の部屋の絵 draw() は 2026-12-13 に外した（本編は zen・line などが自分で描く）
    // 出来事の音
    if (S.log[0] !== lastLogHead) {
      let k = 0, played = 0;
      while (k < S.log.length && S.log[k] !== lastLogHead && k < 12) {
        const l = S.log[k++]; if (played >= 2) continue;
        if (/死に|枯れ/.test(l.msg)) { SFX.death(); played++; }
        else if (/稚魚が.*(生まれ|放し)/.test(l.msg)) { SFX.born(); played++; }
        else if (/^達成/.test(l.msg)) { SFX.fanfare(); played++; }
        else if (l.kind === 'bad') { SFX.warn(); played++; }
      }
      lastLogHead = S.log[0];
    }
    SFX.ambient(pumpRunning(S), airRunning(S), speed);
    frame.c = (frame.c || 0) + dt;
    if (frame.c > 0.25) { frame.c = 0; renderAll(); }
    { const ms = performance.now() - frame.t0; PERF.ms = PERF.ms * 0.9 + ms * 0.1;        // 1フレームの描画時間（移動平均）
      if (PERF.ms > 22 && PERF.q > 0.4) { PERF.slow++; if (PERF.slow > 60) { PERF.q = Math.max(0.4, PERF.q - 0.1); PERF.slow = 0; } }
      else if (PERF.ms < 9 && PERF.q < 1) { PERF.slow--; if (PERF.slow < -300) { PERF.q = Math.min(1, PERF.q + 0.1); PERF.slow = 0; } } }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setInterval(save, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.claude?.hot?.snapshot?.(() => ({ S, speed }));
}

const SPEEDS = [RT, FF, FF2]; // 実時間と早送りの2本だけ（2026-12-07）。時計をクリックで切り替え
function speedLabel(v) { return v === RT ? '実時間' : v === FF ? '早送り' : v === FF2 ? '最速' : '×' + v; } // 家の水槽の速さ（本編は speedui.js）
function spKey(v) { if (typeof S === 'object' && S && typeof isMain === 'function' && isMain(S)) { const m = MAIN_SPEEDS.find(x => x[1] === v); if (m) return m[0]; } return v === RT ? 'rt' : v === FF2 ? 'ff2' : 'ff'; }
 // 段階は時計の下の札に出る（トーストは時計に重なるので出さない）
function setSpeed(v) {
  speed = v;
  document.querySelectorAll('#speed button').forEach(b => b.setAttribute('aria-pressed', String(spOf(b) === v)));
}
let toastT;
 try { hintOpen = localStorage.getItem('aqp-hint') === '1'; } catch (e) {}
// ---- ドックとシート（下から出る4枚） ----
let curSheet = null, recView = '', shopTab = 'all', tankTab = 'look';
function openSheet(name) { curSheet = name; document.querySelectorAll('.sheet').forEach(s => s.classList.toggle('open', s.id === 'sheet-' + name)); document.querySelectorAll('.dock button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pane === name))); closeMenu(); renderAll(true); }
function closeSheets() { curSheet = null; document.querySelectorAll('.sheet').forEach(s => s.classList.remove('open')); document.querySelectorAll('.dock button').forEach(b => b.setAttribute('aria-pressed', 'false')); }

function toast(msg) { // 文の長さに合わせて表示時間を延ばす。タップで消える
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, Math.max(4000, Math.min(20000, 2000 + msg.length * 110)));
}

// 後から読み込む層が data-a のボタンを足す箱（audio.js の音楽・result.js のまとめ など）
var EXTRA_A = {};
// ---- 操作の受け付け（委譲） ----
function bind() {
  try { const v = localStorage.getItem('aqp-sound'); if (v === '0') SFX.on = false; } catch (e) {}
  document.addEventListener('pointerdown', () => SFX.init(), { capture: true });
  $('toast').addEventListener('click', () => { $('toast').hidden = true; });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#smenu')) closeMenu(); }, { capture: true });
  $('speed').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSpeed(spOf(b)); });
  $('dock').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.getAttribute('aria-pressed') === 'true' ? closeSheets() : openSheet(b.dataset.pane); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, i = +b.dataset.i, id = b.dataset.id;
    if (b.closest('#smenu') && !['sellask', 'uproot', 'tip'].includes(a)) setTimeout(closeMenu, 0);
    const A = {
      closesheet: () => closeSheets(),
      recview: () => { recView = id || ''; renderAll(true); },
      snd: () => { SFX.init(); SFX.setOn(!SFX.on); if (SFX.on) SFX.click(); try { localStorage.setItem('aqp-sound', SFX.on ? '1' : '0'); } catch (e) {} renderAll(true); },
      reset: () => { if (confirmKey === 'reset') { confirmKey = null; S = newGame(); addLog(S, '最初からやり直しました。', 'info'); save(); renderAll(true); } else { confirmKey = 'reset'; renderAll(true); } },
      cancel: () => { confirmKey = null; renderAll(true); },
      tipclose: () => { $('tipcard').hidden = true; },
      finrange: () => { finRange = +id; renderAll(true); },
      tip: () => {
        tipOpen = id; $('tipcard').hidden = true; recView = 'tips'; openSheet('rec');
        const el = document.getElementById('tip-' + id); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      },
      xcopy: async () => { /* AQP2＝gzipで縮めたもの（10分の1ほど。長すぎて貼るときに切れるのを防ぐ）。縮められない端末は従来の AQP1 */
        const json = JSON.stringify(S); let code;
        try { const st = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip')); const u = new Uint8Array(await new Response(st).arrayBuffer()); let bin = ''; for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); code = 'AQP2:' + btoa(bin); }
        catch (err) { code = 'AQP1:' + btoa(unescape(encodeURIComponent(json))); }
        const ta = $('xcode'); ta.value = code;
        const fallback = () => { ta.focus(); ta.select(); toast('コードを選択しました。「コピー」してください。'); };
        try { navigator.clipboard.writeText(code).then(() => toast(`引き継ぎコードをコピーしました（${code.length.toLocaleString()}文字）`), fallback); } catch (err) { fallback(); }
      },
      xload: async () => {
        const v = $('xcode').value.replace(/\s+/g, ''); /* 途中に入った改行・空白は捨てる */
        const bad = why => toast(`コードを読めませんでした（受け取ったのは${v.length.toLocaleString()}文字${why ? '・' + why : ''}）。最初から最後まで全部貼ってください。`);
        let o;
        try {
          if (v.startsWith('AQP2:')) { const bin = atob(v.slice(5)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); o = JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); }
          else if (v.startsWith('AQP1:')) o = JSON.parse(decodeURIComponent(escape(atob(v.slice(5)))));
          else return bad(v ? '頭が AQP で始まっていない' : '空っぽ');
        } catch (err) { return bad('途中で切れているかも'); }
        if (!o || o.v !== 1 || typeof o.t !== 'number') return bad('中身が違う');
        S = o; setSpeed(RT); save(); $('xcode').value = ''; renderAll(true);
        toast('引き継ぎました。実時間で進んでいます。');
      },
    };
    if (!A[a] && typeof EXTRA_A === 'object' && EXTRA_A[a]) { EXTRA_A[a](i, id); renderAll(true); save(); return; }
    const head = S.log[0], money = S.money;
    if (A[a]) A[a]();
    const changed = S.log[0] !== head || S.money !== money;
    const SND = { feed1: () => SFX.plop(3), feed3: () => SFX.plop(7), feed5: () => SFX.plop(14), strip: () => SFX.pip(), nh3: () => SFX.pip(),
      top: () => SFX.pour(), change: () => SFX.pour(), vac: () => SFX.pour(), potash: () => SFX.pinch(), iron: () => SFX.pinch(), starter: () => SFX.pinch(),
      pick: () => SFX.pick(), pollen: () => SFX.pick(), spray: () => SFX.hiss(0.5, { freq: 3000, q: 0.8, vol: 0.08 }), corpse: () => SFX.plop(1), sepEggs: () => SFX.plant(),
      sellfish: () => SFX.click(), sellone: () => changed && SFX.coin(), sellbig: () => changed && SFX.coin(), cull: () => changed && SFX.coin(), harvest: () => changed ? SFX.harvest() : SFX.click(),
      plantSp: () => SFX.plant(), cheat: () => SFX.coin() };
    if (a !== 'buy') (SND[a] || (() => SFX.click()))();
  });
}

// ---- 表示 ----
const cache = {};
// シートの中身の描き直しは、スクロール中は止める（描き直すたびに慣性スクロールが切れてカクつく・位置が勝手にずれる）
const SCROLLING = { t: 0 };
['scroll', 'wheel', 'touchmove'].forEach(ev => document.addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('.sheet .bd')) SCROLLING.t = performance.now(); }, { capture: true, passive: true }));
function put(id, html, force) { if (cache[id] === html) return; if (!force && performance.now() - SCROLLING.t < 400) { put.pending = true; return; } cache[id] = html; $(id).innerHTML = html; }

function renderAll(force) {
  if (force) { for (const k in cache) delete cache[k]; SCROLLING.t = 0; }
  const d = dateOf(S);
  const wx = { sunny: '晴れ', cloudy: 'くもり', rain: '雨', typhoon: '台風' }[S.weather];
  $('clock').textContent = `${d.y}年目 ${d.m}/${d.d} ${d.h}時 ${wx}`;
  const m = $('money'); m.textContent = yen(S.money); m.classList.toggle('neg', S.money < 0);
  { const led = S.led || {}; const inc = Object.keys(LEDGER.in).reduce((a, k) => a + (led[k] || 0), 0), out = Object.keys(LEDGER.out).reduce((a, k) => a + (led[k] || 0), 0), net = inc + out;
    const dd = $('mdelta'); dd.textContent = `今日 ${net >= 0 ? '+' : '−'}¥${Math.abs(Math.round(net)).toLocaleString()}`; dd.className = 'mdelta ' + (net > 0.5 ? 'up' : net < -0.5 ? 'down' : ''); }
  if (!$('smenu').hidden && MENU.rebuild) MENU.rebuild();
  if (curSheet === 'rec') { const T = { fin: ['帳簿', '売上・小遣い・出費'], log: ['出来事', '新しい順'], goal: ['目標とこの先', ''], tips: ['豆知識', '用語と仕組み'], xfer: ['別の端末へ', '引き継ぎコード'], set: ['設定', ''] }[recView]; $('recTitle').textContent = T ? T[0] : '記録'; $('recSub').textContent = T ? T[1] : 'たまに見るもの'; $('recBack').hidden = !recView; put('recBody', recPane()); }
}
// ---- やること：状態から機械的に作る（助言ではなく、事実と1タップの作業） ----
// ---- 水槽の様子：数字＋横棒＋言葉。未測定は「測る」。下に作物と設備 ----
// ---- お店：おすすめ3つ＋タブ ----
// ---- 記録 ----
function recPane() {
  if (!recView) return `<div class="rec">
    <button data-a="recview" data-id="fin"><b>帳簿</b><span>${yen(S.money)}・小遣い 毎月¥${ALLOWANCE.toLocaleString()}</span></button>
    ${isMain(S) ? '' : `<button data-a="door"><b>本編への扉</b><span>${doorReady(S) ? '開いている。屋外1トンへ' : doorConds(S).filter(c => c.ok).length + '/3 そろった・飛ばして本編へも行ける'}</span></button>`}
    <button data-a="result"><b>まとめ（リザルト）</b><span>${(() => { const e = elapsedYMD(S); return `${e.y}年${e.m}ヶ月目・${GOAL_YEARS}年でひと区切り`; })()}</span></button>
    <button data-a="recview" data-id="log"><b>出来事</b><span>${S.log[0] ? S.log[0].msg.slice(0, 22) : ''}</span></button>
    <button data-a="recview" data-id="goal"><b>目標とこの先</b><span>${MILESTONES.filter(m => S.milestones[m.id]).length}/${MILESTONES.length} 達成</span></button>
    <button data-a="recview" data-id="tips"><b>豆知識</b><span>用語と仕組み ${TIPS.length}項目</span></button>
    <button data-a="recview" data-id="xfer"><b>別の端末へ</b><span>引き継ぎコード</span></button>
    <button data-a="recview" data-id="set"><b>設定</b><span>音 ${SFX.on ? 'オン' : 'オフ'}・時計を止める ${autoPause ? 'する' : 'しない'}</span></button>
  </div>`;
  if (recView === 'fin') return finPane();
  if (recView === 'log') return logPane();
  if (recView === 'goal') return goals();
  if (recView === 'tips') return tipsPane();
  if (recView === 'xfer') return `<div class="xfer"><p class="fine">「コードをコピー」で今のデータを文字にします。別の端末でこのページを開き、下の欄に貼って「読み込む」を押すと続きから遊べます。</p>
    <div class="row2"><button class="btn" data-a="xcopy">コードをコピー</button><button class="btn" data-a="xload">読み込む</button></div>
    <textarea id="xcode" rows="3" placeholder="ここに引き継ぎコードを貼る" aria-label="引き継ぎコード"></textarea></div>`;
  if (recView === 'set') return `<div class="set"><label>効果音</label><button class="btn" data-a="snd">${SFX.on ? 'オン' : 'オフ'}</button></div>
    <div class="set"><label>悪い出来事が起きたら時計を止める</label><button class="btn" data-a="autop">${autoPause ? 'する' : 'しない'}</button></div>
    ${confirmKey === 'reset' ? `<div class="set confirm"><label>本当に最初からやり直しますか？今のデータは消えます。</label><button class="btn" data-a="reset">やり直す</button><button class="btn" data-a="cancel">やめる</button></div>` : `<div class="set"><label>最初からやり直す（練習から）</label><button class="btn" data-a="reset">やり直す…</button></div>`}

    <p class="fine">機材名と価格は2026年時点の参考実勢価格です。数値モデルは実際の窒素循環・遊離アンモニアの式をもとに、ゲーム向けに単純化しています。</p>`;
  return '';
}

// 試薬・試験紙の色見本（実物の色に寄せた近似）
const SVG = (w, h, body) => `<svg class="gi" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
function thermo(T) {
  const lo = 0, hi = 36, top = 6, bot = 58, y = v => bot - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (bot - top);
  const col = T < 10 ? '#4a8fd6' : T > 29 ? '#e0452f' : '#e06a3a';
  let ticks = '';
  for (let v = 0; v <= 35; v += 5) ticks += `<line x1="17" x2="${v % 10 ? 20 : 22}" y1="${y(v)}" y2="${y(v)}" stroke="var(--mute)" stroke-width="1"/>`;
  return SVG(30, 74, `<rect x="16" y="${y(26)}" width="2" height="${y(18) - y(26)}" fill="var(--good)"/>${ticks}
    <rect x="8" y="3" width="8" height="58" rx="4" fill="var(--bg)" stroke="var(--line)"/>
    <rect x="10" y="${y(T)}" width="4" height="${62 - y(T)}" fill="${col}"/>
    <circle cx="12" cy="66" r="7" fill="${col}" stroke="var(--line)"/>`);
}
// 7日の推移：水温は常時、pHはpH計があれば線、試験紙・試薬は点。帯は目標の範囲。開閉は覚える
let trendOpen = (() => { try { return localStorage.getItem('aq_trend') !== '0'; } catch (e) { return true; } })();

// ---- 総合診断（いまの状態を項目ごとに評価） ----
try { diagOpen = localStorage.getItem('aqp-diag') !== '0'; } catch (e) {}
// 餌の記録：答え（ちょうどいい量）は出さない。本物で見られるものだけ——あげた量、浮いている食べ残し、底の餌カス、試験紙の結果
// 水温のストライクゾーン：魚・硝化菌・作物の好みと、今の水温
// pHのストライクゾーン：魚・硝化菌・作物の好みと、今のpH
function tipsPane() {
  return `<p class="fine">計器の名前や「詳しく」を押しても、ここに飛べます。</p>` + TIP_CATS.map(c => `<div class="tipcat">${c}</div>` + TIPS.filter(t => t.cat === c).map(t =>
    `<details class="tip" id="tip-${t.id}"${tipOpen === t.id ? ' open' : ''}><summary>${t.t}</summary><p>${t.b}</p>${t.game ? `<p class="gm"><b>ゲームでは</b>　${t.game}</p>` : ''}</details>`).join('')).join('');
}



// 機材と消耗品は用途ごとに見出しを付けて並べる

function equip() {
  const rows = [];
  const R = (label, mid, minus, plus) => rows.push(`<div class="set"><label>${label}</label>${minus || ''}<span class="num">${mid}</span>${plus || ''}</div>`);
  const pb = (a, i, t) => `<button class="btn" data-a="${a}" data-i="${i}" aria-label="${t}">${i > 0 ? '＋' : '−'}</button>`;
  R('水中ポンプ（水中ポンプ 600L/時）', S.pumpOk ? (pumpRunning(S) ? '運転中' : '停止') : '故障');
  if (S.eq.air) rows.push(`<div class="set"><label>エアポンプ ${airModel(S).name}（${airRunning(S) ? '運転中' : '停止'}）<br><small class="fine">エアストーン${airStones(S)}個・空気 約${airLpm(S).toFixed(1)}L/分・この水量だと酸素の効き ${airKla(S) >= 1 ? '強い' : airKla(S) >= 0.45 ? 'ふつう' : airKla(S) >= 0.2 ? '弱い' : 'ほとんど効かない'}</small></label>${pb('airpow', -1, '弱める')}<span class="num">${Math.round((S.airPower || 1) * 100)}%</span>${pb('airpow', 1, '強める')}</div>`);
  { const ac = S.ac || { on: false, set: 24 }; rows.push(`<div class="set"><label>部屋のエアコン ${ac.on ? `（${roomRaw(S) > ac.set ? '冷房' : '暖房'}中・約${Math.round(acWatts(S))}W・1日 約¥${Math.round(acWatts(S) * 24 / 1000 * ELEC_YEN_PER_KWH).toLocaleString()}）` : '（切）'}<br><small class="fine">室温を設定温度に近づける。水温・作物・ミミズに効く。外との差が大きいほど電気代がかさむ</small></label>${ac.on ? `${pb('acset', -1, '下げる')}<span class="num">${ac.set}℃</span>${pb('acset', 1, '上げる')}` : ''}<button class="btn" data-a="actoggle">${ac.on ? '切る' : '入れる'}</button></div>`); }
  if (S.eq.heater) R(`ヒーター設定温度 ${S.heaterOn ? '（加熱中）' : ''}`, S.heaterSet + '℃', pb('heat', -1, '下げる'), pb('heat', 1, '上げる'));
  if (S.eq.circ) rows.push(`<div class="set"><label>サーキュレーター（葉に風・約18W）</label><button class="btn" data-a="circ">${S.outage ? '停電中' : S.circOff ? '切' : '運転中'}</button></div>`);
  if (S.eq.uv) rows.push(`<div class="set"><label>UV殺菌灯（約9W）</label><button class="btn" data-a="uv">${S.outage ? '停電中' : S.uvOff ? '切' : '運転中'}</button></div>`);
  if (S.eq.fan) R(`冷却ファンが回り始める温度 ${S.fanOn ? '（運転中）' : ''}`, S.fanSet + '℃', pb('fan', -1, '下げる'), pb('fan', 1, '上げる'));
  if (S.eq.led) {
    const [a, b] = ledWindow(S);
    rows.push(`<div class="set"><label>LED ${S.eq.timer ? `（タイマー ${a}時〜${b}時・1日${ledHoursPerDay(S)}時間）` : '（タイマー無し：入は24時間つけっぱなし）'}${S.eq.timer ? '' : '<br><small class="fine">ショップのコンセントタイマーで時間を決められます</small>'}</label><button class="btn" data-a="led">${S.ledOn ? (S.eq.timer ? 'タイマー運転中' : '入（常時）') : '切'}</button></div>`);
    if (S.eq.timer) {
      rows.push(`<div class="set"><label>点灯の開始</label>${pb('ledfrom', -1, '1時間早く')}<span class="num">${a}時</span>${pb('ledfrom', 1, '1時間遅く')}</div>`);
      rows.push(`<div class="set"><label>点灯の終了</label>${pb('ledto', -1, '1時間早く')}<span class="num">${b}時</span>${pb('ledto', 1, '1時間遅く')}</div>`);
    }
  }
  rows.push(`<div class="set"><label>顕微鏡</label><span class="sub">${S.eq.scope ? (S.scopeAt != null ? '培地の粒をのぞいている（右の付箋から置き直せる）' : '右の付箋「顕微鏡」を培地までドラッグするとのぞける') : 'お店で買うと右の付箋に増える'}</span></div>`);
  if (S.eq.helper) rows.push(`<div class="set"><label>収穫アルバイト（週${helperDays(S)}回・10時・時給¥${WAGE.toLocaleString()}）これまで ${yen(S.stats.wages || 0)}${S.stats.wageHours ? `・${S.stats.wageHours}時間` : ''}</label><span class="num">${S.helperOff ? '休み中' : (S.eq.robot ? 'ロボットが代わりに作業中' : helperNext(S))}</span><button class="btn" data-a="helper">${S.helperOff ? '呼び戻す' : '休ませる'}</button></div>`);
  if (S.eq.helper) rows.push(`<div class="set"><label>来てもらう回数（週）</label>${pb('helperdaysPlus', -1, '減らす')}<span class="num">週${helperDays(S)}回</span>${pb('helperdaysPlus', 1, '増やす')}</div>`);
  if (S.eq.phctl) rows.push(`<div class="set"><label>pHコントローラー（これを切ったら炭酸カリウムを自動で入れる）<br><small class="fine">炭酸カリウムの残り ${S.inv.k2co3.toFixed(0)}g・これまで${(S.phDosed || 0).toFixed(1)}g</small></label>${pb('phset', -1, '下げる')}<span class="num">pH ${(S.phSet || 7.0).toFixed(1)}</span>${pb('phset', 1, '上げる')}</div>`);
  if (S.nails > 0) rows.push(`<div class="set"><label>鉄釘（${S.nails}握り・残り約${Math.round(S.nailsG || 0)}g）${pH(S) >= 7.5 ? '　pHが高くてほとんど溶けていません' : pH(S) >= 7 ? '　pH7以上なので効きは弱め' : ''}</label></div>`);
  if (S.shell > 0) rows.push(`<div class="set"><label>カキ殻（pHが7を切ると溶けてKHを補う）</label><span class="num">残り ${S.shell.toFixed(0)}g</span></div>`);
  if (S.eq.helper) rows.push(`<div class="set"><label>アルバイトに朝夕の餌やりも頼む（あなたが決めた1回の量どおり・朝夕1時間ずつ ¥${(WAGE * 2).toLocaleString()}/日）</label><button class="btn" data-a="helperFeed">${S.helperFeed ? '頼んでいる' : '頼んでいない'}</button></div>`);
  if (S.eq.robot) rows.push(`<div class="set"><label>人型ロボット（8・9・10・17時に作業）</label><button class="btn" data-a="robot">${S.robotOn === false ? '停止中' : '稼働中'}</button></div>`);
  if (S.eq.helper || S.eq.robot) rows.push(`<div class="set"><label>空いた所に植える作物</label>${Object.keys(PLANT).map(k => `<button class="btn" data-a="autocrop" data-id="${k}" ${(S.autoCrop || 'lettuce') === k ? 'disabled' : ''}>${PLANT[k].short}</button>`).join('')}</div>`);
  if (hasFeeder(S)) {
    const alive = S.fish.filter(f => !f.dead);
    const B = feedBudget(S), rec = B.rec * 0.5;
    rows.push(`<div class="set"><label>${S.eq.pondfeeder ? '池用給餌器' : '自動給餌器'}（8時・17時・1回${feederMax(S)}gまで）残り ${gStr(S.feederStock)}/${feederCap(S)}g<br><small class="fine">量は自分で決める。<button class="linkb" data-a="feedcalc">目安の出し方</button></small></label>
      ${pb('feeder', -1, '減らす')}<span class="num">${S.feederG < 10 ? S.feederG.toFixed(2) : S.feederG.toFixed(0)}g</span>${pb('feeder', 1, '増やす')}</div>`);
  }
  const ch = Object.keys(CHANNELS).filter(k => S.channels[k]).map(k => `<button class="btn" data-a="channel" data-id="${k}" ${S.channel === k ? 'disabled' : ''}>${CHANNELS[k].name}</button>`).join('');
  rows.push(`<div class="set"><label>売り先（収穫した物はここで売る）</label>${ch}</div>`);
  rows.push(`<div class="set"><label>今月の電気代（31円/kWh）</label><span class="num">${yen(S.stats.elecMonth)}</span></div>`);
  rows.push(`<div class="set"><label>悪い出来事が起きたら時計を止める</label><button class="btn" data-a="autop">${autoPause ? 'する' : 'しない'}</button></div>`);
  rows.push(`<div class="set"><label>これまで：売上 ${yen(S.stats.earned)}・収穫 ${S.stats.harvested}回・電気代 ${yen(S.stats.elec)}・死なせた魚 ${S.stats.deaths}匹</label></div>`);
  rows.push(`<div class="set"><label>テスト用：お金を足す${S.cheated ? `（これまで ${yen(S.cheated)}）` : ''}</label><button class="btn" data-a="cheat">¥100,000 もらう</button></div>`);
  rows.push(confirmKey === 'reset'
    ? `<div class="set confirm"><label>本当に最初からやり直しますか？今のデータは消えます。</label><button class="btn" data-a="reset">やり直す</button><button class="btn" data-a="cancel">やめる</button></div>`
    : `<div class="set"><label>最初からやり直す</label><button class="btn" data-a="reset">やり直す…</button></div>`);
  return rows.join('');
}

// ---- お金タブ：所持金の推移・毎日の収支・内訳・見通し ----
let finRange = 90;
const FIN_COL = { veg: '#3f8f3a', fish: '#e0702a', other: '#8fa3a0', fund: '#9fd8c6', elec: '#c9a227', water: '#4c8fbf', wage: '#b0569c', seed: '#7fb046', supply: '#c97a34', equip: '#6b7b85', life: '#e8a07a', channel: '#9a8cc0' };
function finPane() {
  const fin = (S.fin || []).slice();
  // 今日の分（締める前）も最後に足して表示する
  fin.push(Object.assign({ day: Math.floor(S.t / 24), money: Math.round(S.money), today: true }, S.led || {}));
  const days = fin.slice(-finRange);
  const sumKeys = (rows, keys) => rows.reduce((a, r) => a + keys.reduce((b, k) => b + (r[k] || 0), 0), 0);
  const inK = Object.keys(LEDGER.in), outK = Object.keys(LEDGER.out);
  const last30 = fin.slice(-30), n30 = last30.length;
  const inc30 = sumKeys(last30, inK.filter(k => k !== 'other' && k !== 'allow')), out30 = -sumKeys(last30, outK), allow30 = sumKeys(last30, ['allow']);
  // 機材などの一度きりの買い物を除いた「ふだんの収支」
  const run30 = sumKeys(last30, ['veg', 'fish', 'elec', 'water', 'wage', 'seed', 'supply']);
  const perDay = n30 ? run30 / n30 : 0;
  const card = (k, v, cls) => `<div><div class="k">${k}</div><div class="v" style="color:${cls || 'var(--ink)'}">${v}</div></div>`;
  const sgn = v => (v >= 0 ? '+' : '−') + '¥' + Math.abs(Math.round(v)).toLocaleString();
  let h = `<div class="fin"><div class="finsum">
    ${card('所持金', yen(S.money))}
    ${card(`売上（直近${n30}日）`, '+¥' + Math.round(inc30).toLocaleString(), 'var(--good)')}
    ${card('小遣い（毎月1日）', '+¥' + ALLOWANCE.toLocaleString() + (allow30 ? '' : '<small> 次の1日から</small>'), 'var(--water)')}
    ${card(`支出（直近${n30}日）`, '−¥' + Math.round(out30).toLocaleString(), 'var(--bad)')}
    ${card('ふだんの収支 1日あたり', sgn(perDay), perDay >= 0 ? 'var(--good)' : 'var(--bad)')}
  </div>`;
  // 見通し
  const proj = S.money + perDay * 30;
  h += `<div class="fine" style="margin:-2px 0 0">機材・拡張・生き物・販路などの一度きりの買い物と、テスト用のお金を除いた「ふだんの収支」のペースだと、30日後の所持金は <b>${yen(proj)}</b>。${perDay < 0 ? `このままだと${S.money > 0 ? `約${Math.floor(S.money / -perDay)}日でお金が尽きます。` : 'お金が足りません。'}` : ''}</div>`;
  // 所持金の推移（折れ線）
  const W2 = 560, H2 = 150, pad = 34;
  const vals = days.map(r => r.money), mn = Math.min(0, ...vals), mx = Math.max(1, ...vals);
  const X = i => pad + (days.length <= 1 ? 0 : i / (days.length - 1) * (W2 - pad - 8)), Y = v => 10 + (1 - (v - mn) / (mx - mn || 1)) * (H2 - 30);
  let line = '';
  days.forEach((r, i) => { line += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r.money).toFixed(1); });
  const area = line + `L${X(days.length - 1).toFixed(1)} ${Y(mn).toFixed(1)}L${X(0).toFixed(1)} ${Y(mn).toFixed(1)}Z`;
  const ticks = [mn, (mn + mx) / 2, mx].map(v => `<line x1="${pad}" x2="${W2 - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width=".6"/><text x="${pad - 4}" y="${Y(v) + 3}" font-size="9" text-anchor="end" fill="var(--mute)">${Math.abs(v) >= 10000 ? (v / 10000).toFixed(v % 10000 ? 1 : 0) + '万' : Math.round(v)}</text>`).join('');
  const last = days[days.length - 1];
  h += `<div class="finbox"><h3>所持金の推移<span>1日ごと</span><span class="finrange">${[30, 90, 365].map(r => `<button data-a="finrange" data-id="${r}" aria-pressed="${finRange === r}">${r === 365 ? '1年' : r + '日'}</button>`).join('')}</span></h3>
    <svg viewBox="0 0 ${W2} ${H2}" width="100%" role="img" aria-label="所持金の推移">${ticks}
      ${mn < 0 ? `<line x1="${pad}" x2="${W2 - 8}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--bad)" stroke-dasharray="3 2"/>` : ''}
      <path d="${area}" fill="var(--water)" opacity=".12"/><path d="${line}" fill="none" stroke="var(--water)" stroke-width="2"/>
      <circle cx="${X(days.length - 1)}" cy="${Y(last.money)}" r="3.5" fill="var(--water)"/>
      <text x="${Math.min(W2 - 60, X(days.length - 1))}" y="${Math.max(10, Y(last.money) - 6)}" font-size="10" text-anchor="end" fill="var(--ink)">${yen(last.money)}</text>
      <text x="${pad}" y="${H2 - 4}" font-size="9" fill="var(--mute)">${days.length}日前</text><text x="${W2 - 8}" y="${H2 - 4}" font-size="9" text-anchor="end" fill="var(--mute)">今日</text>
    </svg></div>`;
  // 毎日の収入と支出（積み上げ棒）
  const d30 = fin.slice(-30), BW = 560, BH = 150, mid = 80;
  const incOf = r => inK.reduce((a, k) => a + Math.max(0, r[k] || 0), 0), outOf = r => -outK.reduce((a, k) => a + Math.min(0, r[k] || 0), 0);
  const peak = Math.max(1, ...d30.map(r => Math.max(incOf(r), outOf(r))));
  const sc = v => Math.min(1, v / peak) * (mid - 12);
  const bw = (BW - 40) / Math.max(30, d30.length);
  let bars = '';
  d30.forEach((r, i) => {
    const x = 34 + i * bw; let up = mid, dn = mid;
    inK.forEach(k => { const v = Math.max(0, r[k] || 0); if (v > 0) { const hh = sc(v); up -= hh; bars += `<rect x="${x}" y="${up}" width="${bw - 1.5}" height="${hh}" fill="${FIN_COL[k]}"><title>${LEDGER.in[k]} +¥${Math.round(v)}</title></rect>`; } });
    outK.forEach(k => { const v = -Math.min(0, r[k] || 0); if (v > 0) { const hh = sc(v); bars += `<rect x="${x}" y="${dn}" width="${bw - 1.5}" height="${hh}" fill="${FIN_COL[k]}" opacity=".85"><title>${LEDGER.out[k]} −¥${Math.round(v)}</title></rect>`; dn += hh; } });
  });
  h += `<div class="finbox"><h3>毎日の収入と支出<span>直近30日・上が収入、下が支出（大きい買い物は棒が振り切れます）</span></h3>
    <svg viewBox="0 0 ${BW} ${BH}" width="100%" role="img" aria-label="毎日の収入と支出">
      <text x="30" y="16" font-size="9" text-anchor="end" fill="var(--good)">収入</text><text x="30" y="${BH - 8}" font-size="9" text-anchor="end" fill="var(--bad)">支出</text>
      ${bars}<line x1="34" x2="${BW - 6}" y1="${mid}" y2="${mid}" stroke="var(--ink)" stroke-width=".8"/></svg></div>`;
  // 内訳
  const rows = (keys, labels, sign) => {
    const tot = keys.map(k => [k, Math.abs(last30.reduce((a, r) => a + (r[k] || 0), 0))]).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]);
    const mxv = Math.max(1, ...tot.map(t => t[1]));
    return tot.length ? tot.map(([k, v]) => `<tr><td><i class="bar" style="width:10px;background:${FIN_COL[k]}"></i> ${labels[k]}</td><td style="width:45%"><i class="bar" style="width:${Math.max(2, v / mxv * 100)}%;background:${FIN_COL[k]}"></i></td><td class="n">${sign}¥${Math.round(v).toLocaleString()}</td></tr>`).join('') : `<tr><td colspan="3" class="fine">まだありません</td></tr>`;
  };
  h += `<div class="finbox"><h3>内訳<span>直近${n30}日の合計</span></h3>
    <table class="fintable"><tr><td colspan="3"><b style="color:var(--good)">収入</b></td></tr>${rows(inK, LEDGER.in, '+')}
    <tr><td colspan="3"><b style="color:var(--bad)">支出</b></td></tr>${rows(outK, LEDGER.out, '−')}</table></div>`;
  h += `<p class="fine">記録はこの更新以降の分から始まります。1日の締めは0時です。</p></div>`;
  return h;
}

function logPane() {
  return `<ul class="log">${S.log.map(l => `<li class="${l.kind}"><span class="at">${l.at}</span>${l.msg}</li>`).join('')}</ul>`;
}

function goals() {
  const ms = MILESTONES.map(m => `<div class="${S.milestones[m.id] ? 'done' : ''}">${S.milestones[m.id] ? '達成' : '未達成'}　${m.name}</div>`).join('');
  return `<div class="ms">${ms}</div>
  <h2>この先の段階（準備中）</h2>
  <div class="road">
    <div><b>② ハウス（10坪）</b><br>1トン水槽×2・ティラピア30匹。穴あきパイプに苗を挿すNFT、浄化槽にバイオチップ＋エアレーション。サーモスタットとボイラーで冬越し。マス目に機材を置いて配管でつなぐ設計の遊び。</div>
    <div><b>③ 工場（100坪〜）</b><br>大型プールから細長い栽培プール（DWC）へ、発泡スチロール板に苗。赤青のLED。タワー栽培は土地が安いが収穫に手間。人件費・燃料代。アメリカミズアブで残渣を餌に。ロボットで作業を自動化。</div>
    <div><b>④ 国</b><br>温帯・乾燥した暑い土地・凍る寒冷地から選ぶ。野菜と魚の自給率100%、残飯を全部虫の資源に、海の魚由来の餌ゼロでエンディング。</div>
    <div><b>⑤ 火星</b><br>水も空気も持ち込み。すべてが閉じた輪。</div>
  </div>`;
}

// ---- 絵 ----
const cv = $('cv'), ctx = cv.getContext('2d');
function helperNext(S) { const d = Math.floor(S.t / 24) % 7, n = helperDays(S); if (d < n) return S.t % 24 < 10 ? '今日10時に来る' : '今日は来た'; return `次は${7 - d}日後`; }
function animRate() { return speed >= 6 ? 2.2 : speed > 1 ? 1.5 : 1; } // 早送りの速さに合わせて、魚・餌・フンの動きを速める（ゲームの時間ほどではない）
function gStr(g) { g = g || 0; return g > 0 && g < 10 ? g.toFixed(1) : g.toFixed(0); }
let pellets = [], lastFeedInv = null, puffs = [], pelletDropX = null, scatterFx = null, splashes = [], poops = [];
// 餌袋のドラッグ＆ドロップ
const BAG = { x: 112, y: 416, w: 56, h: 62 }; // 立てて置いた餌のパウチ（台の上）
// 水槽の見た目の大きさ：120cm水槽を今までの大きさ（幅440）とし、45cmはその6割ほど。台の上・中央寄せで、ベッドは水槽の長さに合わせる
function placeHandle() {
  const hd = $('feedhandle'); if (!hd) return;
  const extra = sceneExtra();
  const TW = W + (VIEW.mx || 0) * 2, ox = VIEW.mx || 0, TH = H + (VIEW.my || 0) + (VIEW.myB || 0), oy = VIEW.my || 0;
  hd.style.left = (BAG.x - 6 + ox) / TW * 100 + '%'; hd.style.top = (BAG.y - 8 + extra + oy) / TH * 100 + '%'; hd.style.width = (BAG.w + 12) / TW * 100 + '%'; hd.style.height = (BAG.h + 12) / TH * 100 + '%';
}
// ===== 絵の中をタップ → その場に小さなメニュー（作業はボタン一覧ではなく、物をさわって行う） =====
const MENU = { rebuild: null, sellId: null };
function closeMenu() { const m = $('smenu'); if (m) m.hidden = true; MENU.rebuild = null; MENU.sellId = null; }
// 株が収穫できる状態か（葉物は生育60%以上、摘み菜は90%、実ものは熟した実がある）
// 小さい株を引き抜く：1回目は確認、4秒以内にもう一度で抜く（収穫と同じ動作。売り物にはならない）
 // 位置は applyTankGeom() で水槽に合わせる
 // ミミズコンポスト（台の上の左端）
// 画面上の点 → 絵の中の座標
// その場所にある株（なければ null）
const flicks = [], bugFall = [], knocks = [];
// 水槽のガラスをトントン：お腹の空いた魚は「餌かな」と寄ってきて、満腹の魚はおどろいて逃げる
const W = 800; let H = 480, sceneTopY = 214;
// 棚の段が増えるぶん、絵を上に伸ばす
function sceneExtra() { return 0; }
// 魚の眠さ（0〜1）：20時から眠くなり、22〜4時はぐっすり、6時に目が覚める
function sleepLv(S) { const h = hourOf(S) + (speed ? acc : 0); if (h >= 22 || h < 4) return 1; if (h >= 20) return (h - 20) / 2; if (h < 6) return (6 - h) / 2; return 0; }
const VIEW = { scale: 1, left: 0, top: 0, userLeft: null, mx: 0, my: 0, myB: 0 };
let rotateDismissed = false; try { rotateDismissed = sessionStorage.getItem('aqp-rot') === '1'; } catch (e) {}
function checkOrientation() { // スマホの縦持ち：横向きをすすめる（一度「このままで」を押したらそのセッションでは出さない）
  const el = $('rotate'); if (!el) return;
  const portrait = innerHeight > innerWidth, phone = Math.min(innerWidth, innerHeight) < 600 && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
  el.hidden = !(portrait && phone) || rotateDismissed;
}
function fit() { // 絵を画面いっぱいに（短い辺に合わせて拡大し、はみ出す分は水槽が真ん中に来るように寄せる）
  const vw = window.innerWidth, vh = window.innerHeight, dpr = Math.min(vw * vh > 2.5e6 ? 1.5 : 2, window.devicePixelRatio || 1);
  // 横長（16:9 など 5:3 より横に広い）の画面では高さに合わせ、足りない横幅ぶんは部屋の壁と床を左右に描き足す（上下を切らない）
  // 画面の比率が絵（5:3）と違うとき：横長なら高さに合わせて左右に部屋を描き足す。縦長なら幅に合わせて上（天井）と下（床の手前）を描き足す。どちらも切らない
  const wide = vw / vh > W / H;
  const sc = wide ? vh / H : vw / W;
  VIEW.mx = wide ? Math.ceil((vw / sc - W) / 2) : 0;                       // 左右に足す幅（絵の単位）
  VIEW.my = wide ? 0 : Math.ceil((vh / sc - H) * 0.42);                     // 上に足す高さ（残りは下に）。水槽が画面の少し上に来るように
  VIEW.myB = wide ? 0 : Math.ceil(vh / sc - H) - VIEW.my;                   // 下に足す高さ
  const cw = (W + VIEW.mx * 2) * sc, ch = (H + VIEW.my + VIEW.myB) * sc;
  const minL = Math.min(0, vw - cw), minT = Math.min(0, vh - ch);
  let left = wide ? (vw - cw) / 2 : (VIEW.userLeft != null ? VIEW.userLeft : vw / 2 - 560 * sc); left = Math.min(0, Math.max(minL, left)); // 指で動かしていなければ水槽を真ん中に
  let top = Math.min(0, Math.max(minT, vh / 2 - 300 * sc));
  VIEW.scale = sc; VIEW.left = left; VIEW.top = top;
  const st = $('stage'); st.style.left = left + 'px'; st.style.top = top + 'px'; st.style.width = cw + 'px'; st.style.height = ch + 'px';
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.height = ch + 'px';
  ctx.setTransform(sc * dpr, 0, 0, sc * dpr, VIEW.mx * sc * dpr, VIEW.my * sc * dpr); // 原点は絵の左上（足し幅ぶんずらす）
  const hd = $('top'); if (hd) document.documentElement.style.setProperty('--hdr', hd.offsetHeight + 'px');
  placeHandle(); checkOrientation();
}
// 縦持ちなどで絵が横にはみ出すとき、指やマウスで横に動かせる（餌袋のドラッグや株のタップとは別。動かしたらタップ扱いにしない）
const LP = { timer: null, fired: false };
window.addEventListener('resize', fit);

function lerpC(a, b, t) { // '#rrggbb'
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = (pa >> 16) + (((pb >> 16) - (pa >> 16)) * t), g = ((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * t), bl = (pa & 255) + (((pb & 255) - (pa & 255)) * t);
  return `rgb(${r | 0},${g | 0},${bl | 0})`;
}

// 水槽の中の棒状水温計：吸盤でガラスに付ける。赤い液柱の高さで読む（目盛りは10〜40℃、5℃ごとに数字）
// デジタル水温計：水槽のふちに表示器、センサーのコードが水の中へ。数字で0.1℃まで読める
// 壁の温湿度計：丸い2連（上が温度、下が湿度）。針で読む

// ルーペ：ハイドロコーンの表面を拡大して、2種類の硝化菌が働く様子を見せる（実際には目に見えない）
// 茶＝ニトロソモナス（アンモニア→亜硝酸）、紫＝ニトロスピラ（亜硝酸→硝酸）
// ルーペの位置：画面の右上に必ず全部見えるように（シーンの見えている範囲から決める）。ベッドの右寄りの粒をのぞく

window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
