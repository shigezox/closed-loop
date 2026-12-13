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
  bind(); bindPan(); setSpeed(speed); renderAll(true);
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
function cycleSpeed() { const i = SPEEDS.indexOf(speed); setSpeed(SPEEDS[(i + 1) % SPEEDS.length]); } // 段階は時計の下の札に出る（トーストは時計に重なるので出さない）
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
function alertCard(title, msg) { // 閉じるまで消えない
  const c = $('alertcard');
  c.innerHTML = `<div class="lb">${title}</div><p>${msg}</p><div class="row"><button class="btn" data-a="alertclose">閉じる</button><button class="btn primary" data-a="alertgo">閉じて再開</button></div>`;
  c.hidden = false;
}
const BUY_TIP = { feedfe: 'ironways', spray: 'ironways', nails: 'ironways', air7: 'aeration', lp40: 'aeration', shell: 'shell', phctl: 'shell', pondfeeder: 'feeding', tank90: 'bigtank', tank120: 'bigtank', shade: 'greenwater', uv: 'greenwater', helper: 'labor', robot: 'robot', fetest: 'iron', ato: 'ato', cover: 'cover', tilapia5: 'tilapiaBreed', tilapiaM: 'tilapiaBreed', goldfish5: 'breeding', air: 'aeration', heater: 'heater', fan: 'cooling', led: 'led', net: 'net', predator: 'biocontrol', pollinator: 'pollination', nh3: 'freenh3', k2co3: 'potassium', fe: 'iron', dechlor: 'chlorine', starter: 'bacteria', tank60: 'temp', bed: 'hydroton', phmeter: 'ph', feeder: 'feeding', market: 'channel', strip: 'ph', pump: 'pump' };
let tipShown = null;
function showTip(id) { // 自動の解説カードは出さない（説明なしで分かる見た目を目指す）。見た印だけ残す
  if (!S.seenTips) S.seenTips = {};
  if (id) S.seenTips[id] = 1;
  return;
  if (!id || S.seenTips[id]) return;
  const t = TIPS.find(x => x.id === id); if (!t) return;
  if (tipShown && !$('tipcard').hidden) return; // 表示中は次の機会に
  S.seenTips[id] = 1; tipShown = id;
  const short = t.b.split('。').filter(Boolean).slice(0, 2).join('。') + '。';
  const c = $('tipcard');
  c.innerHTML = `<div class="lb">豆知識</div><div class="tt">${t.t}</div><p>${short}</p><div class="row"><button class="btn" data-a="tip" data-id="${t.id}">詳しく</button><button class="btn" data-a="tipclose">閉じる</button></div>`;
  c.hidden = false;
}
function act(fn, okMsg) {
  const r = fn();
  if (r) toast(r); else if (okMsg) toast(okMsg); else if (S.log[0]) toast(S.log[0].msg);
  renderAll(true); save();
}

// ---- 操作の受け付け（委譲） ----
function bind() {
  try { const v = localStorage.getItem('aqp-sound'); if (v === '0') SFX.on = false; } catch (e) {}
  document.addEventListener('pointerdown', () => SFX.init(), { capture: true });
  $('toast').addEventListener('click', () => { $('toast').hidden = true; });
  bindDrag(); bindPick();
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#smenu')) closeMenu(); }, { capture: true });
  $('speed').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setSpeed(spOf(b)); });
  $('dock').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.getAttribute('aria-pressed') === 'true' ? closeSheets() : openSheet(b.dataset.pane); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, i = +b.dataset.i, id = b.dataset.id;
    if (b.closest('#smenu') && !['sellask', 'uproot', 'tip'].includes(a)) setTimeout(closeMenu, 0);
    const A = {
      feed1: () => act(() => feed(S, 0.2), '餌をひとつまみ（0.2g）'),
      feed3: () => act(() => feed(S, 0.6), '餌を3つまみ（0.6g）'),
      feed5: () => act(() => feed(S, 5), 'どっさり5g！'),
      strip: () => act(() => testStrip(S), '試験紙で測りました'),
      nh3: () => act(() => testNH3(S), 'アンモニアを測りました'),
      fetest: () => act(() => testFe(S), '鉄を測りました'),
      top: () => act(() => topOff(S), '足し水しました'),
      change: () => act(() => waterChange(S), '水を1/4換えました'),
      vac: () => act(() => vacuumGravel(S), '底のフンを吸い出しました（水も1割入れ替え）'),
      drain: () => act(() => drainSludge(S), '分離層を排泥しました'),
      scraps: () => act(() => addScraps(S), '野菜くずを入れました。ミミズが食べて堆肥になります'),
      castings: () => act(() => spreadCastings(S), 'ミミズ堆肥50gをベッドにまきました（カリウム・鉄・微量要素）'),
      potash: () => act(() => dosePotash(S), '炭酸カリウムを1g入れました'),
      iron: () => act(() => doseIron(S), '鉄キレートを0.4g入れました'),
      spray: () => { act(() => sprayIron(S), '葉に鉄をスプレーしました（3日ほど効きます）'); showTip('ironways'); },
      starter: () => act(() => doseStarter(S), '硝化菌スターターを入れました'),
      pick: () => act(() => pickPests(S), 'アブラムシを手で取りました'),
      pollen: () => act(() => pollinate(S), 'トマトの花を揺らして受粉させました（2日間有効）'),
      corpse: () => act(() => removeCorpses(S), '死骸を回収しました'),
      sellfish: () => openFishPicker(),
      sellone: () => { act(() => sellFishById(S, id)); if (!$('picker').hidden) openFishPicker(); },
      sellask: () => { if (MENU.sellId === id) { MENU.sellId = null; act(() => sellFishById(S, id)); closeMenu(); } else { MENU.sellId = id; if (MENU.rebuild) MENU.rebuild(); } },
      goequip: () => { tankTab = 'equip'; openSheet('tank'); },
      tanktab: () => { tankTab = id; renderAll(true); const b = $('tankBody'); if (b) { b.scrollTop = 0; if (b.parentElement) b.parentElement.scrollTop = 0; } },
      goshop: () => { shopTab = 'all'; openSheet('shop'); },
      closesheet: () => closeSheets(),
      rotateok: () => { rotateDismissed = true; try { sessionStorage.setItem('aqp-rot', '1'); } catch (e) {} checkOrientation(); },
      sheet: () => openSheet(id),
      shoptab: () => { shopTab = id; renderAll(true); },
      recview: () => { recView = id || ''; renderAll(true); },
      snd: () => { SFX.init(); SFX.setOn(!SFX.on); if (SFX.on) SFX.click(); try { localStorage.setItem('aqp-sound', SFX.on ? '1' : '0'); } catch (e) {} renderAll(true); },
      watermenu: () => { $('wchip').hidden = true; if (WCHIP.q) waterMenu(WCHIP.q); },
      focusplant: () => { closeSheets(); S.touched.plant = false; toast('株をタップするとアブラムシを取れます'); },
      sellbig: () => { act(() => sellBigFish(S)); openFishPicker(); },
      sepEggs: () => { act(() => separateEggs(S), '卵を隔離ケースに移しました。親に食べられずに孵ります'); showTip('breeding'); },
      cull: () => { act(() => cullFry(S)); showTip('stocking'); },
      harvest: () => { const sp = S.plants[i] && S.plants[i].sp; if (!plantCanH(i)) return pullPlant(i); act(() => harvest(S, i)); showTip(sp && PLANT[sp] ? sp : 'channel'); },
      picker: () => openPicker(i),
      pickclose: () => { $('picker').hidden = true; },
      plantSp: () => { $('picker').hidden = true; act(() => plant(S, i, id), PLANT[id].name + 'の苗を植えました'); showTip(id); },
      uproot: () => { if (confirmKey === 'u' + i) { confirmKey = null; act(() => uproot(S, i), '抜きました'); } else { confirmKey = 'u' + i; renderAll(true); } },
      buy: () => { const r = buy(S, id); act(() => r); if (!r) { SFX.buy(); showTip(BUY_TIP[id]); if (id === 'helper') openHelperDays(); } else SFX.click(); },
      helperdays: () => { S.helperDays = Math.max(1, Math.min(5, i)); $('picker').hidden = true; addLog(S, `アルバイトは週${S.helperDays}回（月〜${['月', '火', '水', '木', '金'][S.helperDays - 1]}の10時）に来てもらうことにしました。`, 'info'); renderAll(true); save(); },
      helperdaysPlus: () => { S.helperDays = Math.max(1, Math.min(5, helperDays(S) + i)); renderAll(true); save(); },
      heat: () => { S.heaterSet = Math.max(18, Math.min(30, S.heaterSet + i)); renderAll(true); },
      fan: () => { S.fanSet = Math.max(22, Math.min(30, S.fanSet + i)); renderAll(true); },
      feeder: () => { const g = S.feederG, st = v => v < 0.5 ? 0.05 : v < 2 ? 0.1 : v < 10 ? 0.5 : 1; const step = i > 0 ? st(g) : st(Math.max(0.05, g - 0.001)); S.feederG = Math.max(0, Math.min(feederMax(S), Math.round((g + i * step) * 100) / 100)); renderAll(true); },
      refill: () => act(() => refillFeeder(S), '給餌器に餌を補充しました'),
      airpow: () => { S.airPower = Math.max(0.25, Math.min(1, (S.airPower || 1) + i * 0.25)); renderAll(true); },
      phset: () => { S.phSet = Math.max(6.4, Math.min(7.6, Math.round(((S.phSet || 7.0) + i * 0.1) * 10) / 10)); renderAll(true); },
      helperFeed: () => { S.helperFeed = !S.helperFeed; renderAll(true); },
      led: () => { S.ledOn = !S.ledOn; renderAll(true); },
      ledfrom: () => { S.ledFrom = ((S.ledFrom ?? 0) + i + 24) % 24; renderAll(true); },
      ledto: () => { S.ledTo = ((S.ledTo ?? 0) + i + 24) % 24; renderAll(true); },
      channel: () => { S.channel = id; renderAll(true); },
      autop: () => { autoPause = !autoPause; renderAll(true); },
      reset: () => { if (confirmKey === 'reset') { confirmKey = null; S = newGame(); addLog(S, '最初からやり直しました。', 'info'); save(); renderAll(true); } else { confirmKey = 'reset'; renderAll(true); } },
      cancel: () => { confirmKey = null; renderAll(true); },
      tipclose: () => { $('tipcard').hidden = true; },
      trend: () => { trendOpen = !trendOpen; try { localStorage.setItem('aq_trend', trendOpen ? '1' : '0'); } catch (e) {} renderAll(true); },
      feedcalc: () => { // 答えの数字は出さない。本物と同じ材料と手順だけ
        const alive = S.fish.filter(f => !f.dead), W = alive.reduce((a, f) => a + f.w, 0), nT = alive.filter(f => f.sp === 'tilapia').length;
        const area = (S.bedL / 10 * 0.035);
        alertCard('餌の目安の出し方（答えは自分で）', `<b>① 魚ベース</b>　いまの魚：${alive.length}匹・総体重 約${W.toFixed(0)}g・水温 ${S.T.toFixed(1)}℃。<br>
          1日の餌＝総体重 × 率。率は1匹の大きさで変わる${nT ? '（ティラピア）' : '（金魚）'}：<br>
          ${nT ? '〜5g 10〜15%／5〜20g 6〜8%／20〜100g 4〜5%／100〜300g 2.5〜3%／300g〜 1.5〜2%' : '夏 1〜2%／春秋 0.5〜1%／冬はごく少なく'}。<br>
          水温で補正：${nT ? '26〜30℃で満額、22℃で半分、18℃以下はほぼ食べない' : '20℃以上で満額、15℃で半分、10℃以下はほぼ食べない'}。これを朝夕2回に分ける。<br><br>
          <b>② 野菜ベース</b>　栽培面積 約${area.toFixed(3)}㎡（ハイドロコーン ${S.bedL}L）。メディアベッドの目安は 1㎡あたり1日 60〜100g。<br><br>
          <b>③ 菌ベース（本当の上限）</b>　数字では見えない。立ち上げ中や魚を足した直後は①より必ず少なくし、試験紙でアンモニアか亜硝酸が出たら半分に。5分で食べきる量、食べ残しが底に残らない量が合格。<br><br>
          3つのうちいちばん小さい所に合わせる。`);
      },
      noop: () => {},
      gofin: () => { recView = 'fin'; openSheet('rec'); },
      finrange: () => { finRange = +id; renderAll(true); },
      alertclose: () => { $('alertcard').hidden = true; },
      alertgo: () => { $('alertcard').hidden = true; setSpeed(1); },
      scopeoff: () => { S.scopeAt = null; closeMenu(); renderAll(true); save(); },
      helper: () => { S.helperOff = !S.helperOff; S.eq.helper = true; addLog(S, S.helperOff ? 'アルバイトをしばらく休みにしました。' : 'アルバイトにまた毎日来てもらうことにしました。', 'info'); renderAll(true); },
      robot: () => { S.robotOn = S.robotOn === false; renderAll(true); },
      circ: () => { S.circOff = !S.circOff; renderAll(true); save(); },
      uv: () => { S.uvOff = !S.uvOff; renderAll(true); save(); },
      autocrop: () => { S.autoCrop = id; renderAll(true); },
      diag: () => { diagOpen = !diagOpen; try { localStorage.setItem('aqp-diag', diagOpen ? '1' : '0'); } catch (e) {} renderAll(true); },
      cheat: () => { S.money += 100000; ledger(S, 'other', 100000); S.cheated = (S.cheated || 0) + 100000; addLog(S, 'テスト用に ¥100,000 を受け取りました。', 'info'); toast('¥100,000 を足しました'); renderAll(true); save(); },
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
function ago(t) { if (t == null) return ''; const h = S.t - t; return h < 24 ? `${h}時間前` : `${Math.floor(h / 24)}日前`; }

function renderAll(force) {
  if (force) { for (const k in cache) delete cache[k]; SCROLLING.t = 0; }
  const d = dateOf(S);
  const wx = { sunny: '晴れ', cloudy: 'くもり', rain: '雨', typhoon: '台風' }[S.weather];
  $('clock').textContent = `${d.y}年目 ${d.m}/${d.d} ${d.h}時 ${wx}`;
  const m = $('money'); m.textContent = yen(S.money); m.classList.toggle('neg', S.money < 0);
  { const led = S.led || {}; const inc = Object.keys(LEDGER.in).reduce((a, k) => a + (led[k] || 0), 0), out = Object.keys(LEDGER.out).reduce((a, k) => a + (led[k] || 0), 0), net = inc + out;
    const dd = $('mdelta'); dd.textContent = `今日 ${net >= 0 ? '+' : '−'}¥${Math.abs(Math.round(net)).toLocaleString()}`; dd.className = 'mdelta ' + (net > 0.5 ? 'up' : net < -0.5 ? 'down' : ''); }
  if (!$('smenu').hidden && MENU.rebuild) MENU.rebuild();
  const todo = todoItems();
  const nb = $('todoN'); nb.textContent = todo.length; nb.hidden = !todo.length;
  if (curSheet === 'todo') put('todoList', todoHtml(todo));
  if (curSheet === 'tank') { $('tankSub').textContent = `${tankWidthCm(S)}cm水槽・${S.cap}L`; put('tankBody', tankPane()); }
  if (curSheet === 'shop') { $('shopSub').textContent = `所持金 ${yen(S.money)}`; put('shopBody', shopPane()); }
  if (curSheet === 'rec') { const T = { fin: ['帳簿', '売上・小遣い・出費'], log: ['出来事', '新しい順'], goal: ['目標とこの先', ''], tips: ['豆知識', '用語と仕組み'], xfer: ['別の端末へ', '引き継ぎコード'], set: ['設定', ''] }[recView]; $('recTitle').textContent = T ? T[0] : '記録'; $('recSub').textContent = T ? T[1] : 'たまに見るもの'; $('recBack').hidden = !recView; put('recBody', recPane()); }
}
// ---- やること：状態から機械的に作る（助言ではなく、事実と1タップの作業） ----
function todoItems() {
  const out = [], alive = S.fish.filter(f => !f.dead), h = hourOf(S);
  const add = (cls, t, why, a, extra) => out.push(Object.assign({ cls, t, why, a }, extra || {}));
  if (S.fish.some(f => f.dead)) add('urgent', '死んだ魚を回収する', '放っておくとアンモニアが急増します', 'corpse', { go: '回収' });
  if (!hasThermo(S)) add('warn', '水温計がない', '水温が読めない。ガラス棒（安い）かデジタル（0.1℃）をお店で', 'goshop', { go: 'お店へ' });
  if (!S.pumpOk) add('urgent', 'ポンプが壊れている', 'ベッドに水が行かず、作物がしおれます', 'goshop', { go: 'お店へ' });
  if (S.eggs && !S.eggs.sep) add('urgent', '卵を隔離する', `約${S.eggs.n}個。親が食べてしまう前に`, 'sepEggs', { go: '隔離' });
  const t = S.test;
  { const B = feedBudget(S); if (B.over > 2 && S.fish.filter(f => !f.dead).length) add('warn', '魚の数に菌が追いついていない', '食欲どおりにやるとアンモニア・亜硝酸が跳ねる。試験紙で見ながら餌を絞る', 'feedcalc', { go: '目安の出し方' }); }
  if (t && S.t - t.t < 48 && t.no2 > 0.5) { if (t.wc) add('warn', `亜硝酸 ${t.no2}（水換え前の値）`, '水換えで下がったかは、測り直さないと分かりません', 'strip', { go: '測る' }); else add('urgent', `亜硝酸 ${t.no2}`, '魚に危ない値。水を換えると薄まります', 'change', { go: '水換え' }); }
  if (alive.length && !hasFeeder(S)) { const want = alive.reduce((s, f) => s + rationOf(f) * fishAppetite(S.T, f.sp), 0); if ((S.fedToday || 0) < want * 0.5 && h >= 7 && h < 21 && S.inv.feed >= 0.2) add('', '餌をやる', `今日はまだ ${(S.fedToday || 0).toFixed(1)}g。量は自分で決める（浮いた餌・底の食べ残し・試験紙で答え合わせ）`, 'feed1', { go: 'ひとつまみ' }); }
  if (hasFeeder(S) && alive.length) { const g = S.feederG; const days = g > 0 ? (S.feederStock || 0) / (g * 2) : 9; if (days < 1.5) add(days < 0.5 ? 'urgent' : 'warn', '給餌器に餌を補充する', `残り ${gStr(S.feederStock)}g（あと約${Math.max(0, days).toFixed(1)}日）`, 'refill', { go: '補充' }); if (feederShort(S)) add('warn', `給餌器の1回${feederMax(S)}gでは足りない`, `今の魚には1回 約${feederShort(S).toFixed(1)}g 必要`, 'goshop', { go: 'お店へ' }); }
  const ready = S.plants.map((p, i) => p ? [p, i] : null).filter(Boolean).filter(([p]) => { const P = PLANT[p.sp]; return P.type === 'fruit' ? p.ripe > 0 : p.g >= (P.type === 'cut' ? 0.9 : 1); });
  if (ready.length) { const [p, i] = ready[0]; add('good', `${ready.length}株が収穫どき`, `${PLANT[p.sp].short}：今売ると 約¥${salePrice(S, p)}`, 'harvest', { go: '収穫', i }); }
  const pest = S.plants.filter(p => p && p.pest > 0.12);
  if (pest.length) add(pest.some(p => p.pest > 0.5) ? 'urgent' : 'warn', `アブラムシ（${[...new Set(pest.map(p => PLANT[p.sp].short))].join('・')}）`, '株をタップすると手で取れます', 'focusplant', { go: '株へ' });
  if (!t || S.t - t.t > 24 * 4) add('', t ? `${Math.floor((S.t - t.t) / 24)}日間 水を測っていない` : 'まだ水を測っていない', 'pH・KH・亜硝酸・硝酸が分かります', S.inv.strip > 0 ? 'strip' : 'goshop', { go: S.inv.strip > 0 ? '試験紙で測る' : '試験紙を買う' });
  if (t && S.t - t.t < 72) {
    if (t.ph <= 6.4 || t.kh <= 1) add(t.ph <= 6.0 ? 'urgent' : 'warn', t.ph <= 6.4 ? `pHが落ちている（${t.ph.toFixed(1)}）` : 'KHが尽きかけている', '菌がアンモニアを分解するたびにKH（クッション）が減り、無くなるとpHが急落します', S.inv.k2co3 >= 1 ? 'potash' : 'goshop', { go: S.inv.k2co3 >= 1 ? '炭酸カリウム1g' : S.shell > 0 ? 'お店へ' : 'カキ殻を買う' });
    else if (t.kh <= 2 && !S.shell) add('', 'KHが薄くなってきた', `KH ${t.kh}°。カキ殻を沈めておくと、pHが7を切ったときだけ溶けて支えます`, 'goshop', { go: 'カキ殻を買う' });
  }
  if (S.vol < S.cap * 0.9) add('warn', isMain(S) ? 'サンプの水位が下がっている' : '水位が下がっている', `${(S.cap - S.vol).toFixed(1)}L 足りません`, 'top', { go: '足し水' });
  if (isMain(S) && S.sep) { const P = S.sep, d = Math.floor((S.t - P.lastDrain) / 24); if (P.rot > 0.3) add('urgent', '分離層が腐っている', `ヘドロ${Math.round(P.solids)}g。アンモニアが出て酸素が減る`, 'drain', { go: '排泥' }); else if (d >= 7 && P.solids >= 20) add('warn', `分離層の排泥（${d}日ぶり）`, `ヘドロ${Math.round(P.solids)}g。週1回が目安`, 'drain', { go: '排泥' }); }
  if (S.eq.wormbin && (S.castings || 0) >= 50) add('good', `ミミズ堆肥が ${(S.castings || 0).toFixed(0)}g できた`, 'ベッドにまくとカリウムと鉄が補えます', 'castings', { go: 'まく' });
  if (S.eq.wormbin && S.scrapsDay !== Math.floor(S.t / 24) && (S.wormFood || 0) < 100) add('', 'ミミズに野菜くずを', '餌が切れるとミミズが減ります（1日1回）', 'scraps', { go: '入れる' });
  if ((S.waste || 0) > 0.5) add('warn', (S.wFood || 0) > (S.wPoop || 0) ? '底に食べ残しが溜まっている' : '底にフンが溜まっている', `フン${(S.wPoop || 0).toFixed(1)}g・食べ残し${(S.wFood || 0).toFixed(1)}g。腐るとアンモニアに`, S.eq.siphon ? 'vac' : 'goshop', { go: S.eq.siphon ? '吸い出す' : '掃除ホースを買う' });
  const empty = S.plants.findIndex((p, i) => !p && i < S.slots);
  if (empty >= 0 && S.money >= 80) add('', 'ベッドに空きがある', '苗を植えると約40日で収穫', 'picker', { go: '植える', i: empty });
  if (alive.length && S.inv.feed < 20) add('warn', '餌の在庫が少ない', `残り ${S.inv.feed.toFixed(0)}g`, 'goshop', { go: '餌を買う' });
  const tila = alive.filter(f => f.sp === 'tilapia');
  if (tila.length && S.T < 17 && !S.eq.heater) add('urgent', 'ティラピアに水が冷たい', `${tempRead(S) != null ? tempRead(S).toFixed(1) + '℃。' : ''}12℃を切ると死にます`, 'goshop', { go: 'ヒーターを買う' });
  return out;
}
function todoHtml(items) {
  if (!items.length) return `<p class="empty">いまやることはありません。早送りで日を進めるか、水槽を眺めましょう。</p>`;
  return items.map(it => `<div class="task ${it.cls}"><b>${it.t}</b><button class="go" data-a="${it.a}"${it.i != null ? ` data-i="${it.i}"` : ''}>${it.go}</button><div class="why">${it.why}</div></div>`).join('');
}
// ---- 水槽の様子：数字＋横棒＋言葉。未測定は「測る」。下に作物と設備 ----
function tankPane() {
  const diag = `<details class="tip" style="margin-top:8px"><summary>詳しい診断を見る</summary>${coachInner()}${diagnosis()}</details>`;
  const tabs = `<div class="tabs" role="tablist" style="margin-bottom:8px">${[['look', '様子'], ['crop', '作物'], ['equip', '設備']].map(([k, n]) => `<button class="tab" role="tab" data-a="tanktab" data-id="${k}" aria-selected="${tankTab === k}">${n}</button>`).join('')}</div>`;
  if (tankTab === 'crop') return tabs + `<h2>作物（ハイドロコーン ${S.bedL}L・${S.slots}株）</h2><div class="slots">${slots()}</div>`;
  if (tankTab === 'equip') return tabs + `<h2 id="equipSec">設備</h2>${equip()}`;
  return tabs + `<div class="status">${gauges()}</div>${diag}`;
}
// ---- お店：おすすめ3つ＋タブ ----
function recommend() {
  const r = [];
  if (S.inv.strip <= 0) r.push('strip');
  if (S.inv.feed < 60) r.push('feed');
  if (S.inv.dechlor <= 2) r.push('dechlor');
  if (S.plants.some((p, i) => !p && i < S.slots)) r.push('lettuce');
  if (!S.eq.air && S.fish.filter(f => !f.dead).length >= 4) r.push('air');
  if (!S.eq.heater && (outdoorT(S) < 12 || S.fish.some(f => f.sp === 'tilapia'))) r.push('heater');
  if ((S.waste || 0) > 0.4 && !S.eq.siphon) r.push('siphon');
  if (S.test && S.test.kh <= 2 && !S.shell) r.push('shell');
  if (!hasFeeder(S) && S.fish.filter(f => !f.dead).length >= 4) r.push('feeder');
  return [...new Set(r)].map(id => SHOP.find(x => x.id === id)).filter(Boolean).slice(0, 3);
}
const SHOP_TABS = [['all', 'おすすめ'], ['消耗品', '餌と消耗品'], ['機材', '機材'], ['生き物', '魚と苗'], ['販路', '販路と人手']];
function shopPane() {
  const tabs = `<div class="tabs" role="tablist">${SHOP_TABS.map(([k, n]) => `<button class="tab" role="tab" data-a="shoptab" data-id="${k}" aria-selected="${shopTab === k}">${n}</button>`).join('')}</div>`;
  let items;
  if (shopTab === 'all') { const rec = recommend(); items = (rec.length ? `<div class="reco">いまのおすすめ</div>` + rec.map(shopItemHtml).join('') : '') + `<div class="reco" style="margin-top:6px">すべて</div>` + SHOP.filter(x => !x.soon).map(shopItemHtml).join(''); }
  else if (shopTab === '機材' || shopTab === '消耗品') items = shopGrouped(SHOP.filter(x => !x.soon && (shopTab === '機材' ? (x.cat === '機材' || x.cat === '拡張') : x.cat === '消耗品')));
  else items = SHOP.filter(x => shopTab === '機材' ? (x.cat === '機材' || x.cat === '拡張') : shopTab === '販路' ? (x.cat === '販路' || x.cat === '人手') : x.cat === shopTab).map(shopItemHtml).join('') + (shopTab === '生き物' ? `<div class="item"><div class="tx"><b>錦鯉／チョウザメ</b><div class="w">家庭の水槽には大きすぎます。段階②「ハウス」の1トン水槽から。</div></div></div>` : '');
  return tabs + items;
}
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

function gaugeCls(v, good, warn) { // good=[lo,hi] warn=[lo,hi]
  if (v >= good[0] && v <= good[1]) return 'good';
  if (v >= warn[0] && v <= warn[1]) return 'warn';
  return 'bad';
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
function tube(color, known) {
  return SVG(26, 74, `<path d="M7 4 h12 v54 a6 6 0 0 1 -12 0 z" fill="var(--bg)" stroke="var(--line)"/>
    ${known ? `<path d="M8 28 h10 v30 a5 5 0 0 1 -10 0 z" fill="${color}"/>` : `<text x="13" y="48" text-anchor="middle" font-size="14" fill="var(--mute)">?</text>`}
    <rect x="5" y="2" width="16" height="4" rx="1" fill="var(--line)"/>`);
}
// 7日の推移：水温は常時、pHはpH計があれば線、試験紙・試薬は点。帯は目標の範囲。開閉は覚える
let trendOpen = (() => { try { return localStorage.getItem('aq_trend') !== '0'; } catch (e) { return true; } })();
function spark(title, pts, band, rng, fmt, unit) { // pts: [[hAgo(0..168), v]]
  const W = 300, Hh = 44, L = 34, x = h => L + (1 - h / 168) * (W - L - 4), y = v => Hh - 4 - (Math.max(rng[0], Math.min(rng[1], v)) - rng[0]) / (rng[1] - rng[0]) * (Hh - 10);
  let s = `<rect x="${L}" y="${y(band[1])}" width="${W - L - 4}" height="${Math.max(1, y(band[0]) - y(band[1]))}" fill="rgba(120,200,150,.14)"/>`;
  for (let d = 1; d < 7; d++) s += `<line x1="${x(d * 24)}" x2="${x(d * 24)}" y1="4" y2="${Hh - 4}" stroke="var(--line)" stroke-width="1"/>`;
  const line = pts.filter(p => p[1] != null);
  if (line.length > 1 && pts.length > 20) s += `<polyline fill="none" stroke="#9fd3c7" stroke-width="1.3" points="${line.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}"/>`;
  else line.forEach(p => { s += `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="2.2" fill="#9fd3c7"/>`; });
  if (line.length > 1 && pts.length <= 20) s += `<polyline fill="none" stroke="#9fd3c7" stroke-width=".8" stroke-dasharray="2 2" points="${line.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}"/>`;
  const last = line.length ? line[line.length - 1][1] : null;
  s += `<text x="0" y="${Hh / 2 + 4}" font-size="10" fill="var(--gl-mute)">${title}</text>`;
  s += `<text x="${W}" y="10" font-size="9" text-anchor="end" fill="var(--gl-mute)">${rng[1]}${unit}</text><text x="${W}" y="${Hh - 2}" font-size="9" text-anchor="end" fill="var(--gl-mute)">${rng[0]}${unit}</text>`;
  if (!line.length) s += `<text x="${(L + W) / 2}" y="${Hh / 2 + 4}" font-size="9.5" text-anchor="middle" fill="var(--gl-mute)">まだ測っていない</text>`;
  return `<svg viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}" role="img" aria-label="${title}の7日の推移${last != null ? `、最新 ${fmt(last)}` : ''}">${s}</svg>`;
}
function trendPanel() {
  if (!trendOpen) return `<div class="trend"><button class="linkb" data-a="trend">▸ 7日の推移を見る</button></div>`;
  const H = S.hist || { T: [], ph: [] }, n = H.T.length, agoH = i => n - 1 - i;
  const tl = (S.testLog || []).filter(r => S.t - r.t <= 168), nl = (S.nh3Log || []).filter(r => S.t - r.t <= 168);
  const pt = (log, k) => log.map(r => [S.t - r.t, r[k]]);
  const parts = [
    spark('水温', H.T.map((v, i) => [agoH(i), v]), [22, 28], [10, 34], v => v + '℃', '℃'),
    spark('pH', hasPhMeter(S) ? H.ph.map((v, i) => [agoH(i), v]) : pt(tl, 'ph'), [6.6, 7.4], [5.5, 8.5], v => v, ''),
    spark('アンモニア', pt(nl, 'v'), [0, 0.25], [0, 5], v => v + 'mg/L', ''),
    spark('亜硝酸', pt(tl, 'no2'), [0, 0.5], [0, 10], v => v + 'mg/L', ''),
    spark('硝酸', pt(tl, 'no3'), [20, 80], [0, 250], v => v + 'mg/L', ''),
    spark('KH', pt(tl, 'kh'), [3, 6], [0, 20], v => v + '°', ''),
  ];
  return `<div class="trend"><button class="linkb" data-a="trend">▾ 7日の推移を隠す</button><p class="fine" style="margin:2px 0 4px">左が7日前、右が今。帯は目標の範囲。水温は温度計で常時${hasPhMeter(S) ? '、pHはpH計で常時' : ''}。試験紙・試薬は測った点だけ（点がなければ何も分からない）</p>${parts.join('')}</div>`;
}
function gauges() { // 左カラム「いまの状態」：アイコン無しの一覧。色の帯で良し悪し、古い測定値は薄く
  const out = [];
  const stale = t => t != null && S.t - t > 24 * 3;
  const h = title => out.push(`<div class="sh">${title}</div>`);
  // bar: [lo, hi, good[a,b], warn[c,d], value]（value が null なら未測定＝目印なし）
  const barHtml = bar => {
    if (!bar) return '<span class="nobar"></span>';
    const [lo, hi, good, warn, val] = bar, pc = x => Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100)).toFixed(1);
    const wz = warn ? `<i class="wz" style="left:${pc(warn[0])}%;width:${(pc(warn[1]) - pc(warn[0])).toFixed(1)}%"></i>` : '';
    const gz = good ? `<i class="gz" style="left:${pc(good[0])}%;width:${(pc(good[1]) - pc(good[0])).toFixed(1)}%"></i>` : '';
    return `<span class="bar${val == null ? ' unk' : ''}">${wz}${gz}<i class="mk" style="left:${pc(val == null ? lo : val)}%"></i></span>`;
  };
  const WORD = { good: 'よい', warn: '注意', bad: '危ない' };
  const MEAS = { 'pH': 'strip', 'KH（緩衝力）': 'strip', '亜硝酸': 'strip', '硝酸': 'strip', 'アンモニア': 'nh3', '鉄': 'fetest' };
  const g = (k, bar, v, cls, tipT, label) => {
    const unk = bar && bar[4] == null && MEAS[k];
    const name = `<span class="sk">${label || k.replace(/（.*）/, '')}${TIP_OF[k] ? `<span class="q" data-a="tip" data-id="${TIP_OF[k]}" role="button" title="説明">?</span>` : ''}</span>`;
    if (unk) { out.push(`<div class="sr"><!-- 未測定 -->${name}<span class="unkt">まだ測っていません</span><button class="meas" data-a="${MEAS[k]}">測る</button></div>`); return; }
    let word = cls ? WORD[cls] : '';
    if (k === '硝酸' && bar && bar[4] != null) word = bar[4] < 10 ? '肥料が足りない' : bar[4] <= 100 ? 'ちょうどよい' : bar[4] <= 250 ? '多め' : '魚に多すぎ';
    if (k === 'KH（緩衝力）' && bar && bar[4] != null) word = bar[4] < 3 ? 'pHが落ちやすい' : bar[4] <= 10 ? 'ちょうどよい' : '高め';
    if ((k === '亜硝酸' || k === 'アンモニア') && bar && bar[4] != null) word = bar[4] <= 0.5 ? (bar[4] === 0 ? '出ていない' : '少し') : bar[4] <= 1 ? '魚に負担' : '魚に危険';
    const vd = cls ? `<span class="vd ${cls}">${word}</span>` : '';
    out.push(`<div class="sr ${cls || ''}${stale(tipT) ? ' stale' : ''}" title="${k}${stale(tipT) ? '（3日以上前の測定）' : ''}">${name}${barHtml(bar)}<span class="sv">${v}${vd}${tipT != null ? `<small>${ago(tipT)}に測定${(t && t.wc && tipT === t.t) || (nh && nh.wc && tipT === nh.t) ? '・水換え前' : ''}</small>` : ''}</span></div>`);
  };
  const t = S.test, nh = S.nh3Test;
  h('温度');
  { const tr = tempRead(S); if (tr == null) g('水温', [0, 36, [18, 26], [10, 29], 0], '—<small>水温計がない</small>', ''); else g('水温', [0, 36, [18, 26], [10, 29], tr], tr.toFixed(1) + '℃', gaugeCls(tr, [18, 26], [10, 29])); }
  g('室温', [0, 36, null, null, roomT(S)], roomT(S).toFixed(1) + '℃', '');
  g('湿度', [0, 100, null, null, roomRH(S)], roomRH(S).toFixed(0) + '%', '');
  g('外気', [-10, 40, null, null, outdoorT(S)], outdoorT(S).toFixed(1) + '℃', '');
  h('水質');
  if (hasPhMeter(S)) g('pH（計器）', [5, 9, [6.6, 7.4], [6.2, 7.8], pH(S)], pH(S).toFixed(1), gaugeCls(pH(S), [6.6, 7.4], [6.2, 7.8]), null, 'pH <small>計器</small>');
  else g('pH', [5, 9, [6.6, 7.4], [6.2, 7.8], t ? t.ph : null], t ? t.ph.toFixed(1) : '？', t ? gaugeCls(t.ph, [6.6, 7.4], [6.2, 7.8]) : '', t && t.t);
  if (S.eq.dometer) g('酸素', [0, 12, [6, 12], [4, 12], S.DO], S.DO.toFixed(1) + '<small>mg/L</small>', gaugeCls(S.DO, [6, 12], [4, 12]), null, '酸素 <small>計器</small>');
  g('KH（緩衝力）', [0, 16, [3, 10], [1, 15], t ? t.kh : null], t ? t.kh + '°' : '？', t ? gaugeCls(t.kh, [3, 10], [1, 15]) : '', t && t.t);
  g('アンモニア', [0, 2, [0, 0.5], [0, 1], nh ? nh.v : null], nh ? String(nh.v) : '？', nh ? gaugeCls(nh.v, [0, 0.5], [0, 1]) : '', nh && nh.t);
  g('亜硝酸', [0, 2, [0, 0.5], [0, 1], t ? t.no2 : null], t ? String(t.no2) : '？', t ? gaugeCls(t.no2, [0, 0.5], [0, 1]) : '', t && t.t);
  g('硝酸', [0, 300, [10, 100], [0, 250], t ? t.no3 : null], t ? String(t.no3) : '？', t ? gaugeCls(t.no3, [10, 100], [0, 250]) : '', t && t.t);
  if (S.inv.fetest > 0 || S.feTest) { const fe = S.feTest; g('鉄', [0, 3, [0.3, 2], [0.15, 3], fe ? fe.v : null], fe ? String(fe.v) : '？', fe ? gaugeCls(fe.v, [0.3, 2], [0.15, 3]) : '', fe && fe.t); }
  { const capA = bioCap(S), need = S.nInAvg || 0, okA = S.aob >= need * 1.1, okB = S.nob >= need * 1.1;
    g('硝化菌', [0, 1.5, [1.1, 1.5], [0.7, 1.5], need < 1 ? null : Math.min(S.aob, S.nob) / Math.max(1, need)], need < 1 ? '待機' : okA && okB ? '十分' : '育成中', need < 1 ? '' : okA && okB ? 'good' : 'warn'); }
  out.push(trendPanel());
  h('魚');
  const alive = S.fish.filter(f => !f.dead);
  const avgHp = alive.length ? alive.reduce((a, f) => a + f.hp, 0) / alive.length : 0;
  g('魚', [0, 100, [80, 100], [45, 100], alive.length ? avgHp : null], alive.length + '匹', alive.length ? gaugeCls(avgHp, [80, 100], [45, 100]) : 'bad', null, '魚の元気');
  g('魚の重さ', [0, Math.max(1, S.vol * 10), [0, S.vol * 5], [0, S.vol * 8], fishBiomass(S)], alive.length ? `${fishBiomass(S) >= 1000 ? (fishBiomass(S) / 1000).toFixed(2) + 'kg' : fishBiomass(S).toFixed(0) + 'g'}<small>平均${(fishBiomass(S) / alive.length).toFixed(fishBiomass(S) / alive.length < 10 ? 1 : 0)}g</small>` : '0g', '', null, '総重量');
  h('ベッド・在庫');
  g('光（ベッド）', [0, 800, [200, 600], [100, 800], totalPPFD(S)], String(Math.round(totalPPFD(S))) + '<small>µmol</small>', '', null, '光');
  g('餌の在庫', [0, 500, [100, 500], [30, 500], S.inv.feed], S.inv.feed.toFixed(0) + 'g', '', null, '餌');
  if (S.inv.feedS > 0) g('沈む餌', [0, 500, [100, 500], [30, 500], S.inv.feedS], S.inv.feedS.toFixed(0) + 'g', '', null, '餌');
  h('水槽の底（貴重な情報源：多すぎ・少なすぎが先に出る）');
  const wf = S.wFood || 0, wp = S.wPoop || 0, fl = S.food || 0, sc = Math.max(1, S.cap / 40);
  g('浮いている餌', [0, 2 * sc, [0, 0.1 * sc], [0, 0.3 * sc], fl], fl.toFixed(2) + 'g', fl > 0.3 * sc ? 'bad' : fl > 0.1 * sc ? 'warn' : '');
  g('底の食べ残し', [0, 3 * sc, [0, 0.2 * sc], [0, 0.5 * sc], wf], wf.toFixed(2) + 'g', wf > 0.5 * sc ? 'bad' : wf > 0.2 * sc ? 'warn' : '');
  g('底のフン', [0, 3 * sc, [0, 0.5 * sc], [0, 1.0 * sc], wp], wp.toFixed(2) + 'g', wp > 1.0 * sc ? 'bad' : wp > 0.5 * sc ? 'warn' : '');
  return out.join('');
}

const TIP_OF = { '魚の重さ': 'feedratio', '硝化菌': 'bacteria', '室温': 'temp', '外気': 'temp', '水温': 'temp', '水量': 'evap', 'pH（計器）': 'ph', 'pH': 'ph', 'KH（緩衝力）': 'kh', 'アンモニア': 'nh3', '鉄': 'iron', '亜硝酸': 'no2', '硝酸': 'no3', '魚': 'goldfish', '光（ベッド）': 'ppfd', '餌の在庫': 'feeding', '浮いている餌': 'feedbudget', '底の食べ残し': 'siphon', '底のフン': 'siphon', '評判': 'channel' };
// ---- 総合診断（いまの状態を項目ごとに評価） ----
let diagOpen = true;
try { diagOpen = localStorage.getItem('aqp-diag') !== '0'; } catch (e) {}
function dliToday() { // 今日1日の光の合計（mol/m²/日）の見込み
  const base = S.t - hourOf(S); let sum = 0;
  for (let h = 0; h < 24; h++) sum += totalPPFD(Object.assign({}, S, { t: base + h })) * 3600 / 1e6;
  return sum;
}
function diagnosis() {
  const rows = [];
  const R = (k, cls, text, tip) => rows.push(`<div class="dg ${cls}"${tip ? ` data-a="tip" data-id="${tip}"` : ''}><span class="dot"></span><b>${k}</b><span>${text}</span></div>`);
  const alive = S.fish.filter(f => !f.dead);
  const t = S.test, nh = S.nh3Test;
  // 水質（測った範囲で）
  if (!t) R('水質', 'warn', 'まだ測っていない', 'cycle');
  else {
    const bad = [], warn = [];
    if (t.no2 >= 1) bad.push('亜硝酸'); else if (t.no2 >= 0.5) warn.push('亜硝酸');
    if (nh && nh.v >= 1) bad.push('アンモニア'); else if (nh && nh.v >= 0.5) warn.push('アンモニア');
    if (t.ph <= 6.0 || t.ph >= 8.0) bad.push('pH'); else if (t.ph <= 6.4 || t.ph >= 7.6) warn.push('pH');
    if (t.kh <= 1) bad.push('KH'); else if (t.kh < 3) warn.push('KH');
    if (t.no3 >= 250) warn.push('硝酸が多い');
    const age = S.t - t.t > 72 ? `（${Math.floor((S.t - t.t) / 24)}日前の値）` : '';
    if (bad.length) R('水質', 'bad', bad.join('・') + 'が危険' + age, bad[0] === 'pH' || bad[0] === 'KH' ? 'kh' : bad[0] === '亜硝酸' ? 'no2' : 'nh3');
    else if (warn.length) R('水質', 'warn', warn.join('・') + 'に注意' + age, 'ph');
    else R('水質', 'good', '安定' + age + (nh ? '' : '（アンモニアは未測定）'), 'cycle');
  }
  // 酸素（魚の様子から）
  if (!alive.length) R('酸素', '', '魚がいない');
  else if (S.DO < 3.2) R('酸素', 'bad', '鼻上げしている', 'gasp');
  else if (S.DO < 5) R('酸素', 'warn', '魚が少し息苦しそう', 'do');
  else R('酸素', 'good', '魚は落ち着いている' + (S.eq.air ? `（エア${airKla(S) < 0.2 ? 'が水量に対して弱い' : airKla(S) < 0.45 ? 'やや弱め' : ''}）` : '（エアなし）'), 'aeration');
  // ろ過の余力：魚の食べる量に対して、ベッドのバクテリアが分解できる量
  const feedDay = alive.reduce((a, f) => a + rationOf(f), 0);
  const load = feedDay * 32 / (bioCap(S));
  if (!alive.length) R('ろ過の余力', '', '負荷なし');
  else if (load > 1) R('ろ過の余力', 'bad', `足りない（${Math.round(load * 100)}%）魚が多すぎる`, 'stocking');
  else if (load > 0.7) R('ろ過の余力', 'warn', `ぎりぎり（${Math.round(load * 100)}%）`, 'bacteria');
  else R('ろ過の余力', 'good', `余裕あり（${Math.round(load * 100)}%）`, 'bacteria');
  { const capA = bioCap(S);
    R('硝化菌', '', `<span style="color:#9a6a2a">■茶＝ニトロソモナス（アンモニア→亜硝酸） ${Math.round(Math.min(1, S.aob / capA) * 100)}%</span>　<span style="color:#7a4fb8">■紫＝ニトロスピラ（亜硝酸→硝酸） ${Math.round(Math.min(1, S.nob / (capA * 1.2)) * 100)}%</span>`, 'bacteria'); }
  // 魚
  if (alive.length) {
    const hp = alive.reduce((a, f) => a + f.hp, 0) / alive.length;
    const hungry = alive.filter(f => f.sat < 0.25 && fishAppetite(S.T, f.sp) > 0.2).length;
    const dens = fishBiomass(S) / S.vol;
    const notes = [];
    if (hungry > alive.length / 2) notes.push('お腹を空かせている');
    if (S.waste > 0.25) notes.push('餌が多すぎ');
    if (dens > 8) notes.push('過密');
    const fry = alive.filter(f => f.w < 2).length;
    const cls = hp < 45 || dens > 8 ? 'bad' : hp < 80 || notes.length ? 'warn' : 'good';
    const big = alive.reduce((a, f) => f.w > a.w ? f : a, alive[0]);
    const bigN = bigFish(S).length, bigY = bigFish(S).reduce((a, f) => a + fishPrice(f), 0);
    R('魚', cls, `${alive.length}匹${bigN ? `・出荷サイズ${bigN}匹（約¥${bigY.toLocaleString()}）` : ''}・合計${fishBiomass(S).toFixed(0)}g・平均${(fishBiomass(S) / alive.length).toFixed(1)}g・元気${Math.round(hp)}・一番大きい${FISH[big.sp || 'goldfish'].name} ${fishLen(big).toFixed(0)}cm（${big.w.toFixed(0)}g）・1Lあたり${dens.toFixed(1)}g${fry ? `・稚魚${fry}` : ''}${notes.length ? '・' + notes.join('・') : ''}`, notes.includes('過密') ? 'stocking' : 'feeding');
  } else R('魚', 'bad', 'いない（作物の肥料が作られない）', 'feedratio');
  // 作物：育ちを止めている一番の原因
  const ps = S.plants.filter(Boolean);
  if (!ps.length) R('作物', 'warn', `空き${S.slots}株`, 'lettuce');
  else {
    const dli = dliToday(), no3 = C.no3(S) * N_TO_NO3, ph = pH(S);
    const feEff = C.fe(S) * Math.max(0.25, Math.min(1, 1 - (ph - 6.8) * 0.7));
    const lim = {};
    for (const p of ps) {
      const P = PLANT[p.sp];
      const f = { 光: Math.min(1, dli / P.dli), 温度: plantTempF(P, S.T), pH: plantPhF(P, ph), '肥料（硝酸）': Math.min(1, (no3 + C.tan(S) * N_TO_NO3 * 0.5) / 12), 鉄: 0.35 + 0.65 * Math.min(1, feEff / 0.8), 害虫: 1 - p.pest * 0.7 };
      const [k, v] = Object.entries(f).sort((a, b) => a[1] - b[1])[0];
      if (v < 0.85) lim[k] = (lim[k] || 0) + 1;
    }
    const ready = ps.filter(p => (PLANT[p.sp].type !== 'fruit' && p.g >= 1) || p.ripe > 0).length;
    const worst = Object.entries(lim).sort((a, b) => b[1] - a[1])[0];
    const tipOf = { pH: 'ph', 光: 'dli', 温度: 'temp', '肥料（硝酸）': 'feedratio', 鉄: 'iron', 害虫: 'aphid' };
    const txt = `${ps.length}/${S.slots}株${ready ? `・収穫できる${ready}` : ''}・` + (worst ? `育ちを止めている原因：${worst[0]}` : 'よく育っている') + `（今日の光 ${dli.toFixed(0)} mol）`;
    R('作物', worst ? 'warn' : 'good', txt, worst ? tipOf[worst[0]] : 'dli');
  }
  // 水温と季節の見通し
  const m = dateOf(S).m, outMean = CLIMATE[S.climate].mean - CLIMATE[S.climate].amp * Math.cos(2 * Math.PI * (dayOfYear(S) + 30 - 22) / 365);
  const tl = alive.some(f => f.sp === 'tilapia');
  const tcls = (tl && S.T < 20) || S.T < 8 || S.T > 30 ? 'bad' : S.T < 15 || S.T > 27 ? 'warn' : 'good';
  R('水温', tcls, `${tempRead(S) == null ? '（水温計なし）' : tempRead(S).toFixed(1) + '℃'}・1か月後の外の平均 約${outMean.toFixed(0)}℃` + (outMean < 10 && !S.eq.heater ? '（ヒーターが要りそう）' : outMean > 26 && !S.eq.fan && !isMain(S) ? '（冷却ファンが要りそう）' : isMain(S) && S.mainFish === 'trout' && outMean > 16 && !S.eq.wellcool ? '（このままだとニジマスには暑くなる）' : ''), 'temp');
  // お金：今月の電気代のペース
  const d = dateOf(S).d, elecDay = S.stats.elecMonth / Math.max(1, d - 1 + hourOf(S) / 24);
  R('お金', S.money < 0 ? 'bad' : S.money < 2000 ? 'warn' : 'good', `電気代 1日約${Math.round(elecDay)}円（月${Math.round(elecDay * 30).toLocaleString()}円ペース）・売上累計 ${yen(S.stats.earned)}・評判${Math.floor(S.rep)}`, 'elec');
  // 透明度
  const cl = S.cloud || 0, gr = S.green || 0;
  R('透明度', cl > 0.35 || gr > 0.5 ? 'bad' : cl > 0.12 || gr > 0.2 || (S.rust || 0) > 0.3 ? 'warn' : 'good', (S.rust || 0) > 0.3 && cl <= 0.12 && gr <= 0.2 ? '錆色（鉄釘の錆。水換えで薄まる）' : cl > 0.12 ? `白く濁っている（漂う細菌が増えすぎ）` + (gr > 0.2 ? '・緑がかっている' : '') : gr > 0.2 ? '緑色（アオコ。窓の光と硝酸で増える）' : '澄んでいる', cl > 0.12 ? 'cloudy' : 'greenwater');
  // 人手
  if (S.eq.helper || S.eq.robot) {
    const last = S.helperLast != null ? { at: (d => `${d.m}/${d.d} ${d.h}時`)(dateOf({ t: S.helperLast })) } : null;
    R('人手', S.eq.helper && S.helperOff && !S.eq.robot ? 'warn' : 'good', S.eq.robot ? '人型ロボットが作業中（8・9・10・17時）' : S.helperOff ? 'アルバイトは休み中（設備と設定で呼び戻せます）' : `アルバイトが毎日10時に来ます${last ? '・前回 ' + last.at.replace(/^\d+年目 /, '') : ''}`, 'labor');
  }
  // 在庫
  const feedDays = feedDay > 0 ? S.inv.feed / feedDay : 999;
  const low = [];
  if (feedDays < 10) low.push(`餌あと${Math.floor(feedDays)}日`);
  if (S.inv.strip <= 2) low.push(`試験紙${S.inv.strip}枚`);
  if (S.inv.dechlor <= 3 && !S.eq.ato) low.push(`カルキ抜き${S.inv.dechlor}回`);
  R('在庫', low.length ? 'warn' : 'good', low.length ? low.join('・') : `餌はあと${feedDays > 365 ? '1年以上' : Math.floor(feedDays) + '日'}分`, 'feeding');
  return `<div class="diag">${rows.join('')}</div>` + `<div class="zones"><div class="zhint">ストライクゾーン：濃い色＝いちばん好き／薄い色＝我慢できる／点線＝全員の重なる所</div>${feedZones()}${tempZones()}${phZones()}</div>`;
}
// 餌の記録：答え（ちょうどいい量）は出さない。本物で見られるものだけ——あげた量、浮いている食べ残し、底の餌カス、試験紙の結果
function feedZones() {
  const alive = S.fish.filter(f => !f.dead), today = S.fedToday || 0, yest = S.fedYesterday || 0;
  const ctlBtns = `<button class="btn" data-a="feeder" data-i="-1" aria-label="1回の量を減らす">−</button><span class="num">1回 ${S.feederG < 10 ? S.feederG.toFixed(2) : S.feederG.toFixed(0)}g</span><button class="btn" data-a="feeder" data-i="1" aria-label="1回の量を増やす">＋</button>`;
  if (!alive.length) return hasFeeder(S) ? `<div class="phz"><div class="phzh">餌</div><div class="fzctl"><span class="fzl">魚がいません。給餌器の餌はすべて腐ります。</span>${ctlBtns}</div></div>` : '';
  const t = S.test, nh = S.nh3Test, floating = S.food || 0, bottom = S.wFood || 0;
  const sign = [];
  if (floating > 0.15) sign.push(`<b class="ng">浮いた食べ残し ${floating.toFixed(2)}g</b>（5分で食べきれていない）`);
  if (bottom > 0.3) sign.push(`<b class="ng">底の餌カス ${bottom.toFixed(2)}g</b>`);
  if (nh && S.t - nh.t < 72 && nh.v >= 0.5) sign.push(`<b class="ng">アンモニア ${nh.v}</b>（${ago(nh.t)}）`);
  if (t && S.t - t.t < 72 && t.no2 >= 0.5) sign.push(`<b class="ng">亜硝酸 ${t.no2}</b>（${ago(t.t)}）`);
  const read = sign.length ? `多すぎのサイン：${sign.join('・')}。<b>量を半分に</b>` : (!t && !nh ? 'まだ水を測っていない。餌の多い少ないは試験紙で分かる' : '多すぎのサインは出ていない。足りているかは魚の寄り方と育ちで見る');
  const ctl = hasFeeder(S)
    ? `<div class="fzctl"><span class="fzl"><i class="sw"></i>給餌器 1日 ${(Math.min(feederMax(S), S.feederG) * 2).toFixed(2)}g（8時・17時）　残り${gStr(S.feederStock)}g</span>${ctlBtns}</div>`
    : `<div class="fzctl"><span class="fzl">手でやる：ひとつまみ0.2g。5分で食べきる量が目安</span><button class="btn" data-a="feed1">ひとつまみ（0.2g）</button></div>`;
  return `<div class="phz"><div class="phzh">餌 <small class="fine">量は自分で決める。<button class="linkb" data-a="feedcalc">目安の出し方</button></small></div>
    <div class="fzctl"><span class="fzl">今日 ${today.toFixed(1)}g　昨日 ${yest.toFixed(1)}g　魚 ${alive.length}匹・総体重 ${alive.reduce((a, f) => a + f.w, 0).toFixed(0)}g</span></div>
    <div class="fzctl"><span class="fzl">${read}</span></div>${ctl}</div>`;
}
// 水温のストライクゾーン：魚・硝化菌・作物の好みと、今の水温
function tempZones() {
  const lo = 0, hi = 40, X0 = 62, X1 = 332, x = v => X0 + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (X1 - X0);
  const alive = S.fish.filter(f => !f.dead);
  const sps = [...new Set(alive.map(f => f.sp || 'goldfish'))];
  const FT = { goldfish: [[4, 31], [18, 26]], tilapia: [[18, 34], [24, 32]] };
  const rowsZ = (sps.length ? sps : ['goldfish']).map(k => [FISH[k].name, FT[k][0], FT[k][1], '#e0702a']);
  rowsZ.push(['硝化菌', [10, 36], [24, 32], '#9a6a2a']);
  const crops = [...new Set(S.plants.filter(Boolean).map(p => p.sp))];
  (crops.length ? crops : ['lettuce']).slice(0, 4).forEach(k => { const P = PLANT[k]; rowsZ.push([P.short + '*', [P.tMin, P.tMax], P.tOpt, '#3f8f3a']); });
  let s = '';
  rowsZ.forEach(([name, ok, best, col], i) => {
    const y = 14 + i * 15;
    s += `<text x="0" y="${y + 8}" font-size="10" fill="var(--ink)">${name}</text>`;
    s += `<rect x="${X0}" y="${y}" width="${X1 - X0}" height="9" rx="2.5" fill="var(--line)" opacity=".45"/>`;
    s += `<rect x="${x(ok[0])}" y="${y}" width="${x(ok[1]) - x(ok[0])}" height="9" rx="2.5" fill="${col}" opacity=".3"/>`;
    s += `<rect x="${x(best[0])}" y="${y}" width="${x(best[1]) - x(best[0])}" height="9" rx="2.5" fill="${col}" opacity=".85"/>`;
  });
  const H = rowsZ.length * 15;
  // 全員の「好き」が重なる所、なければ「我慢できる」が重なる所
  let cLo = Math.max(...rowsZ.map(r => r[2][0])), cHi = Math.min(...rowsZ.map(r => r[2][1])), kind = '全員が好き';
  if (cLo > cHi) { cLo = Math.max(...rowsZ.map(r => r[1][0])); cHi = Math.min(...rowsZ.map(r => r[1][1])); kind = '妥協ゾーン'; }
  if (cLo <= cHi) {
    s += `<rect x="${x(cLo)}" y="12" width="${Math.max(2, x(cHi) - x(cLo))}" height="${H + 4}" fill="none" stroke="var(--ink)" stroke-dasharray="3 2" rx="2"/>`;
    s += `<text x="${(x(cLo) + x(cHi)) / 2}" y="${H + 28}" font-size="9.5" text-anchor="middle" fill="var(--ink)">${kind} ${cLo}〜${cHi}℃</text>`;
  } else s += `<text x="${(X0 + X1) / 2}" y="${H + 28}" font-size="9.5" text-anchor="middle" fill="var(--bad)">全員が我慢できる水温がない組み合わせ</text>`;
  for (let v = 0; v <= 40; v += 10) s += `<text x="${x(v)}" y="${H + 28}" font-size="9" text-anchor="middle" fill="var(--mute)">${cLo <= cHi && Math.abs(x(v) - (x(cLo) + x(cHi)) / 2) < 55 ? '' : v}</text>`;
  const nx = x(S.T);
  s += `<line x1="${nx}" x2="${nx}" y1="10" y2="${H + 18}" stroke="var(--bad)" stroke-width="2"/>`;
  s += `<text x="${nx}" y="8" font-size="10" text-anchor="middle" fill="var(--bad)">今 ${tempRead(S) != null ? tempRead(S).toFixed(1) + '℃' : '？'}</text>`;
  const cx2 = x(cropT(S)), cy0 = 14 + (rowsZ.length - Math.min(4, (crops.length ? crops : ['lettuce']).length)) * 15 - 2;
  s += `<line x1="${cx2}" x2="${cx2}" y1="${cy0}" y2="${H + 18}" stroke="#3f8f3a" stroke-width="2" stroke-dasharray="3 2"/>`;
  s += `<text x="${cx2}" y="${H + 28}" font-size="9" text-anchor="middle" fill="#3f8f3a">作物 ${cropT(S).toFixed(1)}℃</text>`;
  return `<div class="phz"><div class="phzh">温度のストライクゾーン <small class="fine">＊作物は「気温6：水温4」で感じる温度（緑の点線）</small></div>
    <svg viewBox="0 0 340 ${H + 32}" width="100%" role="img" aria-label="魚・硝化菌・作物それぞれの好きな水温の範囲と、いまの水温">${s}</svg></div>`;
}
// pHのストライクゾーン：魚・硝化菌・作物の好みと、今のpH
function phZones() {
  const lo = 5.5, hi = 8.5, X0 = 62, X1 = 332, x = p => X0 + (p - lo) / (hi - lo) * (X1 - X0);
  const alive = S.fish.filter(f => !f.dead), tl = alive.some(f => f.sp === 'tilapia'), gf = alive.some(f => f.sp !== 'tilapia') || !tl;
  const fishOk = tl && !gf ? [6.5, 9] : [6.5, 8.0], fishBest = tl && !gf ? [7.0, 8.5] : [7.0, 7.8];
  const rowsZ = [
    ['魚', fishOk, fishBest, '#e0702a', tl && !gf ? 'ティラピア' : '金魚'],
    ['硝化菌', [6.5, 8.5], [7.2, 8.0], '#9a6a2a', '6.5を切ると働きが鈍る'],
  ];
  const crops = [...new Set(S.plants.filter(Boolean).map(p => p.sp))];
  (crops.length ? crops : ['lettuce']).slice(0, 4).forEach(k => { const P = PLANT[k]; rowsZ.push([P.short, [P.ph[0], P.ph[3]], [P.ph[1], P.ph[2]], '#3f8f3a', '']); });
  let s = '';
  rowsZ.forEach(([name, ok, best, col, note], i) => {
    const y = 14 + i * 15;
    s += `<text x="0" y="${y + 8}" font-size="10" fill="var(--ink)">${name}</text>`;
    s += `<rect x="${X0}" y="${y}" width="${X1 - X0}" height="9" rx="2.5" fill="var(--line)" opacity=".45"/>`;
    s += `<rect x="${x(Math.max(lo, ok[0]))}" y="${y}" width="${x(Math.min(hi, ok[1])) - x(Math.max(lo, ok[0]))}" height="9" rx="2.5" fill="${col}" opacity=".3"/>`;
    s += `<rect x="${x(best[0])}" y="${y}" width="${x(Math.min(hi, best[1])) - x(best[0])}" height="9" rx="2.5" fill="${col}" opacity=".85"/>`;
  });
  // 3者の妥協ゾーン
  s += `<rect x="${x(6.8)}" y="12" width="${x(7.0) - x(6.8)}" height="${rowsZ.length * 15 + 4}" fill="none" stroke="var(--ink)" stroke-dasharray="3 2" rx="2"/>`;
  s += `<text x="${(x(6.8) + x(7.0)) / 2}" y="${rowsZ.length * 15 + 28}" font-size="9.5" text-anchor="middle" fill="var(--ink)">妥協ゾーン 6.8〜7.0</text>`;
  for (let p = 6; p <= 8; p++) s += `<text x="${x(p)}" y="${rowsZ.length * 15 + 28}" font-size="9" text-anchor="middle" fill="var(--mute)">${p === 7 ? '' : p}</text>`;
  // 今のpH
  const now = hasPhMeter(S) ? pH(S) : S.test ? S.test.ph : null;
  if (now != null) {
    const nx = x(Math.max(lo, Math.min(hi, now)));
    s += `<line x1="${nx}" x2="${nx}" y1="10" y2="${rowsZ.length * 15 + 18}" stroke="var(--bad)" stroke-width="2"/>`;
    s += `<text x="${nx}" y="8" font-size="10" text-anchor="middle" fill="var(--bad)">今 ${now.toFixed(1)}</text>`;
  }
  return `<div class="phz"><div class="phzh">pHのストライクゾーン</div>
    <svg viewBox="0 0 340 ${rowsZ.length * 15 + 32}" width="100%" role="img" aria-label="魚・硝化菌・作物それぞれの好きなpHの範囲と、いまのpH">${s}</svg></div>`;
}
function tipsPane() {
  return `<p class="fine">計器の名前や「詳しく」を押しても、ここに飛べます。</p>` + TIP_CATS.map(c => `<div class="tipcat">${c}</div>` + TIPS.filter(t => t.cat === c).map(t =>
    `<details class="tip" id="tip-${t.id}"${tipOpen === t.id ? ' open' : ''}><summary>${t.t}</summary><p>${t.b}</p>${t.game ? `<p class="gm"><b>ゲームでは</b>　${t.game}</p>` : ''}</details>`).join('')).join('');
}
function coachInner() {
  const alive = S.fish.filter(f => !f.dead);
  const dead = S.fish.some(f => f.dead);
  const leafReady = S.plants.find(p => p && PLANT[p.sp].type !== 'fruit' && p.g >= 1);
  const tomatoRipe = S.plants.some(p => p && p.ripe > 0);
  const pests = S.plants.some(p => p && p.pest > 0.12);
  const yellow = S.plants.some(p => p && p.yellow > 0.35);
  const hasTomato = S.plants.some(p => p && PLANT[p.sp].type === 'fruit' && p.g >= 1);
  const T = (b, t) => `<b>${b}</b> ${t}`;
  if (dead) return T('死骸が沈んでいます。', '放っておくと腐ってアンモニアが急増します。「死骸を回収」を。');
  if (!S.pumpOk) return T('ポンプが止まっています。', 'ベッドに水が回らず、作物もバクテリアも弱ります。ショップで買い直しを。');
  if (S.outage) return T('停電中。', 'ポンプもエアも止まっています。魚の酸素と作物の水切れに注意。');
  if (S.vol < S.cap * 0.82) return T('水位が下がっています。', '蒸発した分を「足し水」で戻しましょう（カルキ抜きを忘れずに）。');
  if (alive.length && S.DO < 3.2) return T('金魚が水面で口をパクパクさせています（鼻上げ）。', '酸素不足です。エアポンプを入れるか、食べ残しを減らしましょう。');
  const tila = alive.filter(f => f.sp === 'tilapia');
  if (S.eggs && !S.eggs.sep) return T('金魚が卵を産みました！', '金魚の親は自分の卵を食べてしまいます。「卵を隔離する」で隔離ケースに移すと、たくさん孵ります。');
  if (tila.length && S.T < 17) return T('ティラピアには寒すぎます。', '熱帯の魚なので、16℃を下回ると食べなくなり、12℃を切ると死にます。ヒーターを24℃以上に。');
  if (S.bullies && alive.some(f => f.sp === 'goldfish')) return T('ティラピアのオスが金魚を追い回しています。', '縄張り意識の強いオスに、金魚がヒレをかじられて弱っていきます。ウィローモスで逃げ場を作るか、オスを売るか、金魚を減らしましょう。');
  if (alive.length >= 30 || fishBiomass(S) / S.vol > 8) return T('過密です。', '魚が多すぎて、バクテリアも酸素も追いつかなくなります。大きい魚を売るか、小さい魚を間引きましょう。');
  if (S.ich && S.ich.on) return T('白点病が出ています。', (typeof ichSp === 'function' && ichSp(S) === 'trout' ? 'ニジマスは加温で治せません。水温を10〜16℃で揺らさずに保つと、2週間ほどで治ります。' : 'ヒーターを28℃に設定すると白点虫が早く離れて治りやすくなります。') + `治療の進み ${Math.round(S.ich.cure * 100)}%`);
  if ((S.cloud || 0) > 0.3) return T('水が白く濁っています。', '有機物（食べ残し・フン）に対して、ろ材に住む菌がまだ育っていないと、水中を漂う細菌が一気に増えて白く濁ります。餌を減らせば数日で澄みます。水換えで一時的に薄まりますが、換えすぎると立ち上げが遅れます。');
  if ((S.green || 0) > 0.5) return T('水が緑色です（アオコ）。', '窓の光が水槽に当たり、硝酸を肥料に植物プランクトンが増えています。昼は酸素を出しますが、夜は酸素を使うので明け方に酸欠になりがち。水槽に光を当てない工夫を。');
  if (hasFeeder(S) && (S.feederStock || 0) <= 0.01 && alive.length) return T('自動給餌器が空です。', '「給餌器に餌を補充」を押してください。アルバイトやロボットがいれば、来たときに補充してくれます。');
  if (hasFeeder(S) && alive.length) {
    const B = feedBudget(S), rec = B.rec * 0.5;
    if (B.limit === 'bact' && B.over > 1.5 && S.feederG > rec * 1.3) return T('魚の数に対して、菌がまだ追いついていません。', '魚の食欲から出した量をそのままやると、アンモニアと亜硝酸が数日で跳ね上がります。本物と同じく、試験紙でアンモニアか亜硝酸が出たら量を半分に。魚は数日食べなくても死にません。<button class="linkb" data-a="feedcalc">目安の出し方</button>');
    if (feederShort(S)) return T(`自動給餌器の1回${feederMax(S)}gでは足りません。`, `魚が大きくなり、今は1回 約${feederShort(S).toFixed(1)}g 必要です。小型の給餌器は1回${feederMax(S)}gが上限なので、魚が痩せていきます。池用の大型給餌器にするか、餌袋から手で足しましょう。`);
    if (S.feederG > rec * 1.8 + 0.05) return T('自動給餌の量が多すぎるようです。', `設定は1回 ${S.feederG.toFixed(2)}g。底に食べ残しが残るなら多すぎのサインです。魚の総体重と水温から目安を出し直してみましょう。<button class="linkb" data-a="feedcalc">目安の出し方</button>`);
  }
  if (hasFeeder(S) && !alive.length) return T('魚がいないのに自動給餌器が動いています。', '餌が全部腐ります。魚を入れるまで「設備」で量を0にしましょう。');
  { const load = alive.reduce((a, f) => a + rationOf(f), 0) * 32 / (bioCap(S));
    if (alive.length && load > 0.9) return T(`ろ過が追いつかなくなりそうです（${Math.round(load * 100)}%）。`, '魚が大きくなって、ベッドの菌が分解できる量を超えかけています。超えるとアンモニアと亜硝酸が一気に上がります。大きい魚を売る・栽培ベッドを増やす・餌を控える、のどれかを。'); }
  if (S.waste > 0.5) return T('底にフンと食べ残しが溜まっています。', `腐るとアンモニアと酸欠のもと。${S.eq.siphon ? '掃除ホースで吸い出しましょう（水を長押し）。' : '普通の水槽と同じで、掃除ホースで吸い出す手入れが要ります。'}餌は魚が食べきれる量だけに。`);
  if (!S.test || S.t - S.test.t > 24 * 4) return T('しばらく水を測っていません。', '「試験紙で測る」でpH・亜硝酸・硝酸を確認しましょう。見えない変化が一番こわい。');
  if (S.test.no2 >= 1) {
    // 菌の働きを止めている原因を、見えている情報から挙げる
    const why = [];
    if (S.test.kh <= 1 || S.test.ph <= 6.6) why.push(`pHが低い（${S.test.ph}・KH ${S.test.kh}）→ 炭酸カリウムでKHを3〜4に`);
    if (S.T < 20) why.push(`水温が低い（${S.T.toFixed(0)}℃）→ ヒーターで24〜26℃に`);
    if (S.nh3Test && S.nh3Test.v >= 1) why.push('アンモニアが多くて菌が邪魔されている → 餌を減らす');
    if (S.waste > 0.25) why.push('食べ残しが多い → 餌を減らす');
    if (!S.eq.air) why.push('エアポンプがない（菌も酸素が要る）');
    if (S.test.wc) return T('水換えの後、まだ測っていません。', '表示の亜硝酸は水換え前の値です。1/4換えると濃さは3/4になりますが、試験紙の目盛り（0・0.5・1・3・5・10）は粗いので、3が2.3になっても「3」と読めることがあります。菌が追いつくまでは数時間でまた湧いてくるので、換えた直後に測り、半日後にもう一度測ると流れが分かります。');
    const danger = S.test.no2 >= 5 ? '魚が危ないので、まず水換え（1/4）を何回か。' : '';
    return T('亜硝酸が出ています。', danger + (why.length ? '菌の働きを止めている原因：<br>・' + why.join('<br>・') : '立ち上げ中のサインです。亜硝酸を硝酸に変える菌が育つまでもう少し。餌を控えめに。'));
  }
  if (S.test.ph <= 6.4) return T('pHが下がっています。', '硝化菌はアンモニアを分解するたびに水の緩衝力（KH）を使います。炭酸カリウムで戻しましょう（入れすぎると今度はアンモニアの毒性が上がります）。' + (S.shell > 0 || S.eq.phctl ? '' : '毎回が大変なら、カキ殻を沈めておくか、pHコントローラーで自動化できます。'));
  if (S.test.ph >= 7.8) return T('pHが高めです。', 'pHが高いとアンモニアの毒性が上がり、作物は鉄を吸いにくくなります。炭酸カリウムは控えましょう。');
  if (yellow) return T('葉が黄色くなっています。', '鉄不足です。魚の餌だけでは鉄が足りないので、鉄キレートを少し入れましょう。');
  if (pests) return T('アブラムシが付いています。', '魚がいるので農薬は使えません。絵の中の株をタップ（クリック）すると、その株の虫を少しずつ取れます。まとめて取るなら「アブラムシを手で取る」、放っておけるのは天敵のハチ（コレマンアブラバチ）です。');
  if (leafReady) return T(`収穫できる${PLANT[leafReady.sp].short}があります。`, PLANT[leafReady.sp].type === 'cut' ? '摘んでもまた伸びてきます。' : '育ちすぎると、とう立ちして品質が落ちます。');
  if (tomatoRipe) return T('トマトが熟しています。', '8日ほどで落ちてしまうので早めに収穫を。');
  if (hasTomato && !S.eq.pollinator && !S.pollen) return T('トマトの花が咲いています。', '室内にはハチがいないので、花を揺らして受粉させないと実が付きにくいです。');
  if (alive.length && S.T < 10) return T('水が冷たく、金魚はほとんど食べません。', '餌は控えめに。食べ残しは腐ります。レタスは寒さに強いですが、光が足りないと育ちません。');
  if (S.test.no3 >= 250) return T('硝酸が溜まりすぎています。', `魚の出す肥料に対して、作物の吸う量が足りません。作物を増やす・魚を減らす・水換えで薄める、のどれかを。作物が育っていないなら、総合診断の「育ちを止めている原因」（鉄・光・水温など）を見てください。400mg/Lを超えると魚が弱り始めます。`);
  if (S.test.no3 < 10 && S.plants.filter(Boolean).length >= 3) return T('硝酸（作物の肥料）が少なめです。', '魚が少ないと作物は育ちません。魚を増やすか、餌を少し増やしましょう。ただし増やしすぎるとバクテリアが追いつきません。');
  if (!S.milestones.cycle) return T('立ち上げ中。', '餌は1日に2〜3つまみ。数日おきに水を測って、亜硝酸が出て、やがて消えるまで待ちましょう。');
  const tp = TIPS[Math.floor(S.t / 24) % TIPS.length];
  return T('順調です。', `時間を早めて育てましょう。<br>今日の豆知識「${tp.t}」${tp.b.split('。')[0]}。<button class="linkb" data-a="tip" data-id="${tp.id}">続き</button>`);
}


function slots() {
  return S.plants.map((p, i) => {
    if (!p) return `<div class="slot"><div class="nm">空き</div><div class="meta">ハイドロコーンに苗を挿す</div>
      <div class="row"><button class="btn primary" data-a="picker" data-i="${i}">作物を選んで植える</button></div></div>`;
    const P = PLANT[p.sp];
    const pct = Math.min(100, Math.floor(p.g * 100));
    let st = `生育 ${pct}%・品質 ${Math.round(p.q)}`;
    if (P.type === 'fruit' && p.g >= 1) st = `実 ${p.fruits.length}・熟 ${p.ripe}・品質 ${Math.round(p.q)}`;
    if (P.type === 'cut' && p.g >= 0.9) st += '・摘みどき';
    const flags = [];
    if (p.pest > 0.12) flags.push('アブラムシ');
    if (p.yellow > 0.35) flags.push('葉が黄色');
    if (p.bolted || (P.bolt && p.g > 1.25)) flags.push('とう立ち');
    if (cropT(S) > P.tMax || cropT(S) < P.tMin) flags.push(cropT(S) > P.tMax ? '暑すぎ' : '寒すぎ');
    if (p.hp < 60) flags.push('弱っている');
    const canH = P.type === 'fruit' ? p.ripe > 0 : p.g >= (P.type === 'cut' ? 0.9 : 0.6);
    const price = P.type === 'fruit' ? (p.ripe > 0 ? `今売ると 約¥${salePrice(S, p)}（${p.ripe}個）` : `熟したら1個 約¥${salePrice(S, Object.assign({}, p, { ripe: 1 }))}`)
      : canH ? `今売ると 約¥${salePrice(S, p)}${p.g < 1 ? `（100%まで待つと約¥${salePrice(S, p, 1)}）` : ''}` : `育つと 約¥${salePrice(S, p, 1)}`;
    const u = confirmKey === 'u' + i;
    return `<div class="slot"><div class="nm">${P.name}</div><div class="bar"><i style="width:${P.type === 'fruit' && p.g >= 1 ? 100 : pct}%"></i></div>
      <div class="meta">${st}${flags.length ? '・<span style="color:var(--warn)">' + flags.join('・') + '</span>' : ''}</div>
      <div class="meta price">${price}</div>
      <div class="row"><button class="btn" data-a="harvest" data-i="${i}">${canH ? '収穫' : u ? '本当に抜く' : '抜く（売り物にならない）'}</button>${u ? `<button class="btn" data-a="cancel">やめる</button>` : ''}</div></div>`;
  }).join('');
}

function phMini(r) { // 5.5〜9のpH帯に好み範囲と今の値
  const lo = 5.5, hi = 9, X = p => 2 + (Math.max(lo, Math.min(hi, p)) - lo) / (hi - lo) * 116;
  const now = hasPhMeter(S) ? pH(S) : S.test ? S.test.ph : null;
  return `<svg class="phmini" viewBox="0 0 120 14" width="120" height="14" aria-hidden="true"><rect x="2" y="4" width="116" height="6" rx="2" fill="var(--line)" opacity=".5"/>
    <rect x="${X(r[0])}" y="4" width="${X(r[3]) - X(r[0])}" height="6" rx="2" fill="var(--good)" opacity=".35"/><rect x="${X(r[1])}" y="4" width="${X(r[2]) - X(r[1])}" height="6" rx="2" fill="var(--good)"/>
    ${[6, 7, 8].map(p => `<line x1="${X(p)}" x2="${X(p)}" y1="10" y2="13" stroke="var(--mute)"/>`).join('')}
    ${now != null ? `<line x1="${X(now)}" x2="${X(now)}" y1="1" y2="13" stroke="var(--bad)" stroke-width="2"/>` : ''}</svg>`;
}
function fishCard(sp) {
  const I = FISH_INFO[sp]; if (!I) return '';
  return `<dl class="feat"><dt>水温</dt><dd>${I.temp}</dd><dt>pH</dt><dd>${I.ph[1]}〜${I.ph[2]}（${I.ph[0]}〜${I.ph[3]}）${phMini(I.ph)}</dd><dt>育ち</dt><dd>${I.growth}</dd><dt>売れる</dt><dd>${I.sell}</dd><dt>繁殖</dt><dd>${I.breed}</dd></dl><div class="w">${I.note}</div>`;
}
function openFishPicker() {
  const alive = S.fish.filter(f => !f.dead).sort((a, b) => b.w - a.w);
  const big = bigFish(S), bigYen = big.reduce((a, f) => a + fishPrice(f), 0);
  const rows = alive.map(f => { const sp = fishSp(f), ok = !(f.brood > 0), ship = f.w >= sp.sellMinW;
    return `<div class="frow ${ship ? 'ship' : ''}"><span class="fn">${sp.name}<small>${f.sex === 'm' ? 'オス' : 'メス'}${f.brood > 0 ? '・子育て中' : ''}${f.hp < 60 ? '・弱っている' : ''}</small></span><span class="fw">${f.w < 10 ? f.w.toFixed(1) : f.w.toFixed(0)}g・${fishLen(f).toFixed(0)}cm</span><span class="fp">¥${fishPrice(f).toLocaleString()}<small>${fishPriceLabel(f)}</small></span><button class="btn" data-a="sellone" data-id="${f.id}" ${ok ? '' : 'disabled'}>売る</button></div>`; }).join('');
  const c = $('picker');
  c.innerHTML = `<div class="pk-head"><b>魚を売る</b><span>出荷サイズ：金魚40g・ティラピア250g以上。小さい魚は安く、稚魚は稚魚の値段です</span><button class="btn" data-a="pickclose">閉じる</button></div>
    <div class="frow head"><span class="fn">${alive.length}匹</span><span class="fw">合計 ${fishBiomass(S).toFixed(0)}g</span><span class="fp"></span>${big.length ? `<button class="btn primary" data-a="sellbig">出荷サイズ${big.length}匹をまとめて売る ¥${bigYen.toLocaleString()}</button>` : '<span class="fine">出荷サイズの魚はまだいません</span>'}</div>
    <div class="flist">${rows || '<p class="fine">魚がいません。</p>'}</div>`;
  c.hidden = false;
}
function openHelperDays() { // 雇うとき：週に何回来てもらうか
  const c = $('picker');
  c.innerHTML = `<div class="pk-head"><b>アルバイトは週に何回？</b><span>時給¥${WAGE.toLocaleString()}・1回あたり最低1時間。月曜から数えてその日数、10時に来ます</span></div>
    <div class="row2" style="padding:10px 12px 14px;gap:8px;flex-wrap:wrap">${[1, 2, 3, 4, 5].map(n => `<button class="btn ${n === 3 ? 'primary' : ''}" data-a="helperdays" data-i="${n}" style="min-width:96px">週${n}回<small>月 約¥${(WAGE * n * 4.3).toLocaleString(undefined, { maximumFractionDigits: 0 })}〜</small></button>`).join('')}</div>`;
  c.hidden = false;
}
function openPicker(i) {
  const known = hasPhMeter(S) || S.test;
  const ph = hasPhMeter(S) ? pH(S) : S.test ? S.test.ph : null;
  const typeL = { head: '一株丸ごと収穫', cut: '摘んでもまた伸びる', fruit: '実を何度も収穫' };
  const cards = Object.entries(PLANT).map(([k, P]) => {
    const tf = plantTempF(P, S.T), pf = ph != null ? plantPhF(P, ph) : null;
    const fit = v => v >= 0.85 ? '<span class="ok">◎</span>' : v >= 0.6 ? '<span class="mid">○</span>' : v > 0.2 ? '<span class="ng">△</span>' : '<span class="ng">×</span>';
    const sell = P.type === 'fruit' ? `1個 約¥${P.price}（ご近所）` : `1回 約¥${P.price}（ご近所）`;
    return `<div class="pcard"><div class="ph"><b>${P.name}</b><span>${typeL[P.type]}</span></div>
      <dl class="feat"><dt>収穫まで</dt><dd>約${P.days}日〜（LEDあり・適温のとき）</dd><dt>売値</dt><dd>${sell}</dd>
      <dt>好きな水温</dt><dd>${P.tOpt[0]}〜${P.tOpt[1]}℃（${P.tMin}〜${P.tMax}℃）　今の水温 ${fit(tf)}</dd>
      <dt>好きなpH</dt><dd>${P.ph[1]}〜${P.ph[2]}（${P.ph[0]}〜${P.ph[3]}）${phMini(P.ph)}${pf != null ? ' 今のpH ' + fit(pf) : ''}</dd>
      <dt>光</dt><dd>1日 ${P.dli} mol ほど${P.dli >= 18 ? '（たくさん要る）' : P.dli <= 11 ? '（少なくてよい）' : ''}</dd></dl>
      <div class="w">${P.note}</div>
      <button class="btn primary" data-a="plantSp" data-id="${k}" data-i="${i}" ${S.money < seedCost(S, k) ? 'disabled' : ''}>${plantNOf(S, k) > 1 ? `ベッドに${plantNOf(S, k)}株植える` : '苗を植える'} ¥${seedCost(S, k).toLocaleString()}</button></div>`;
  }).join('');
  const c = $('picker');
  c.innerHTML = `<div class="pk-head"><b>何を植えますか？</b><span>今の水温 ${tempRead(S) == null ? '？（水温計なし）' : tempRead(S).toFixed(1) + '℃'}・pH ${ph != null ? ph.toFixed(1) : '？（測ると相性が出ます）'}</span><button class="btn" data-a="pickclose">閉じる</button></div><div class="pk-list">${cards}</div>`;
  c.hidden = false;
}
function shopItemHtml(it) {
    let right;
    if (it.eq && S.eq[it.eq]) right = `<span class="owned">設置済み</span>`;
    else if (it.repair && S.pumpOk) right = `<span class="owned">動いている</span>`;
    else if (it.tank && S.cap >= it.tank) right = `<span class="owned">引越し済み</span>`;
    else if (it.soon) right = `<span class="owned">準備中</span>`;
    else if (it.air && S.eq.air && AIR_MODELS[it.air].lpm <= airModel(S).lpm) right = `<span class="owned">${AIR_MODELS[it.air].lpm === airModel(S).lpm ? '使用中' : '大きいのを使用中'}</span>`;
    else if (it.stone && S.eq.air && airStones(S) >= 3) right = `<span class="owned">3個入っている</span>`;
    else if (it.plant && plantN(S)[it.plant] >= 4) right = `<span class="owned">4つ植えている</span>`;
    else if (it.nails && (S.nails || 0) >= 3) right = `<span class="owned">3握り沈めている</span>`;
    else if (it.bed && S.bedExp >= maxBedExp(S)) right = `<span class="owned">置き場所なし</span>`;
    else if (it.cover && coverN(S) >= 3) right = `<span class="owned">3本入っている</span>`;
    else if (it.shell && (S.shell || 0) > (shellMax(S) - 1) * 1000) right = `<span class="owned">${shellMax(S)}袋入っている</span>`;
    else if (it.channel && S.channels[it.channel]) right = S.channel === it.channel ? `<span class="owned">利用中</span>` : `<button class="btn" data-a="channel" data-id="${it.channel}">切り替え</button>`;
    else {
      const lack = S.money < it.price || (it.needRep && S.rep < it.needRep);
      right = `<span class="pr">${it.price ? yen(it.price) : '無料'}</span><button class="btn" data-a="buy" data-id="${it.id}" ${lack ? 'disabled' : ''}>${it.channel ? '契約' : '買う'}</button>`;
    }
    const inv = it.inv ? `・在庫 ${(+S.inv[it.inv[0]]).toFixed(it.inv[0] === 'fe' ? 1 : 0)}${it.feedFe ? `（うち鉄入り ${Math.round(S.inv.feedFe || 0)}g）` : ''}` : it.nails ? `・沈めている ${S.nails || 0}握り` : it.cover ? `・入っている ${coverN(S)}本` : it.plant ? `・入っている ${plantN(S)[it.plant]}` : it.shell ? `・入っている ${Math.ceil((S.shell || 0) / 1000)}袋` : '';
    const pred = it.predator && S.predator ? `・活動中 あと${Math.ceil(S.predator / 24)}日` : '';
    const fi = it.fish ? fishCard(it.sp || 'goldfish') : '';
    const gen = it.what && !it.fish && !it.channel && it.cat !== '人手'; // 何の道具かを先に。商品名はその下に小さく
    return `<div class="item">${icon(SHOP_ICON[it.id])}<div class="tx"><b>${gen ? it.what : it.name}</b><div class="w">${gen ? `<span class="brand">${it.name}</span>　` : it.what}${inv}${pred}${it.note ? '　' + it.note : ''}${it.needRep ? `（評判${it.needRep}以上）` : ''}</div>${fi}</div>${right}</div>`;
}
function shop() { return SHOP.map(shopItemHtml).join(''); }
// 機材と消耗品は用途ごとに見出しを付けて並べる
const SHOP_GROUPS = [
  ['空気（エアポンプ）', ['air', 'air7', 'lp40', 'airstone']], ['水を回す', ['pump']], ['温度', ['thermo', 'thermod', 'heater', 'fan', 'circ']], ['光', ['led', 'timer', 'shade']],
  ['餌やり', ['feeder', 'pondfeeder']], ['水の管理・測る道具', ['siphon', 'ato', 'uv', 'phmeter', 'dometer', 'phctl', 'scope']], ['水槽の中（隠れ家・水草）', ['cover', 'vallis', 'anubias']],
  ['作物を守る・実らせる', ['net', 'pollinator', 'wormbin']], ['広げる', ['bed', 'tank120', 'outdoor']],
  ['餌', ['feed', 'feed2', 'feedsink', 'feedfe']], ['水を測る', ['strip', 'nh3', 'fetest']], ['pHとKH', ['k2co3', 'shell']], ['鉄', ['fe', 'spray', 'nails']], ['水づくり', ['dechlor', 'starter']], ['虫対策', ['predator']],
];
function shopGrouped(list) {
  const used = new Set(), out = [];
  for (const [g, ids] of SHOP_GROUPS) { const xs = ids.map(id => list.find(x => x.id === id)).filter(Boolean); if (!xs.length) continue; xs.forEach(x => used.add(x)); out.push(`<div class="reco" style="margin-top:10px">${g}</div>` + xs.map(shopItemHtml).join('')); }
  const rest = list.filter(x => !used.has(x)); if (rest.length) out.push(`<div class="reco" style="margin-top:10px">そのほか</div>` + rest.map(shopItemHtml).join(''));
  return out.join('');
}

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
const fishAnim = {};
function helperNext(S) { const d = Math.floor(S.t / 24) % 7, n = helperDays(S); if (d < n) return S.t % 24 < 10 ? '今日10時に来る' : '今日は来た'; return `次は${7 - d}日後`; }
function animRate() { return speed >= 6 ? 2.2 : speed > 1 ? 1.5 : 1; } // 早送りの速さに合わせて、魚・餌・フンの動きを速める（ゲームの時間ほどではない）
function gStr(g) { g = g || 0; return g > 0 && g < 10 ? g.toFixed(1) : g.toFixed(0); }
let pellets = [], lastFeedInv = null, puffs = [], pelletDropX = null, scatterFx = null, splashes = [], poops = [];
// 餌袋のドラッグ＆ドロップ
const BAG = { x: 112, y: 416, w: 56, h: 62 }; // 立てて置いた餌のパウチ（台の上）
const DRAG = { on: false, x: 0, y: 0, over: false };
const TANK_RECT = { x: 330, y: 250, w: 440, h: 190 };
// 水槽の見た目の大きさ：120cm水槽を今までの大きさ（幅440）とし、45cmはその6割ほど。台の上・中央寄せで、ベッドは水槽の長さに合わせる
function inWater(p) { return p.x >= TANK_RECT.x && p.x <= TANK_RECT.x + TANK_RECT.w && p.y >= TANK_RECT.y - 10 && p.y <= TANK_RECT.y + TANK_RECT.h; }
function placeHandle() {
  const hd = $('feedhandle'); if (!hd) return;
  const extra = sceneExtra();
  const TW = W + (VIEW.mx || 0) * 2, ox = VIEW.mx || 0, TH = H + (VIEW.my || 0) + (VIEW.myB || 0), oy = VIEW.my || 0;
  hd.style.left = (BAG.x - 6 + ox) / TW * 100 + '%'; hd.style.top = (BAG.y - 8 + extra + oy) / TH * 100 + '%'; hd.style.width = (BAG.w + 12) / TW * 100 + '%'; hd.style.height = (BAG.h + 12) / TH * 100 + '%';
}
// ===== 絵の中をタップ → その場に小さなメニュー（作業はボタン一覧ではなく、物をさわって行う） =====
const MENU = { rebuild: null, sellId: null };
const WCHIP = { q: null, t: null };
function showWaterChip(q) { // 水をタップしたあと数秒だけ、水槽のふちに「水槽の作業 …」を出す（長押しや右クリックを知らなくても届く）
  const c = $('wchip'); WCHIP.q = { x: TANK_RECT.x + TANK_RECT.w / 2, y: TANK_RECT.y + 40 };
  const s = sceneToScreen({ x: TANK_RECT.x + TANK_RECT.w / 2, y: TANK_RECT.y - 6 });
  c.style.left = Math.max(70, Math.min(innerWidth - 70, s.x)) + 'px'; c.style.top = Math.max(60, s.y) + 'px'; c.hidden = false;
  clearTimeout(WCHIP.t); WCHIP.t = setTimeout(() => { c.hidden = true; }, 4000);
}
function sceneToScreen(p) { const r = cv.getBoundingClientRect(), TW = W + 2 * (VIEW.mx || 0), TH = H + (VIEW.my || 0) + (VIEW.myB || 0); return { x: r.left + (p.x + (VIEW.mx || 0)) / TW * r.width, y: r.top + (p.y + (VIEW.my || 0) + sceneExtra()) / TH * r.height }; }
function sceneMenu(title, items, q) {
  const m = $('smenu'); items = items.filter(Boolean);
  if (!items.length) { m.hidden = true; return; }
  const html = `<div class="smh">${title}</div>` + items.map(it => `<button class="btn sm ${it.cls || ''}" data-a="${it.a}"${it.i != null ? ` data-i="${it.i}"` : ''}${it.id ? ` data-id="${it.id}"` : ''}${it.dis ? ' disabled' : ''}>${it.label}${it.sub ? `<small>${it.sub}</small>` : ''}</button>`).join('');
  const wasOpen = !m.hidden;
  if (wasOpen && m.dataset.html === html) return;          // 中身が同じなら作り直さない（押している最中にボタンが消えないように）
  m.innerHTML = html; m.dataset.html = html;
  m.hidden = false;
  if (wasOpen) return;                                      // 開いたままの更新は位置を動かさない
  const s = sceneToScreen(q), vw = innerWidth, vh = innerHeight;
  m.style.left = Math.max(8, Math.min(vw - m.offsetWidth - 8, s.x - m.offsetWidth / 2)) + 'px';
  m.style.top = Math.max(8, Math.min(vh - m.offsetHeight - 8, s.y - m.offsetHeight - 16)) + 'px';
}
function closeMenu() { const m = $('smenu'); if (m) m.hidden = true; MENU.rebuild = null; MENU.sellId = null; }
function fishAt(sx, sy) {
  let best = null, bd = 1e9;
  for (const f of S.fish) { const a = fishAnim[f.id]; if (!a || !a.len) continue; const d = Math.hypot((sx - a.x) / (a.len * 0.6), (sy - a.y) / (a.len * 0.35)); if (d < 1 && d < bd) { bd = d; best = f; } }
  return best;
}
function emptySlotAt(sx, sy) {
  for (let i = 0; i < S.slots; i++) { if (S.plants[i]) continue; const B = BEDS[Math.floor(i / 4)]; if (!B) continue; const cx = B.x + B.w * ((i % 4) + 0.5) / 4, base = B.y + 2; if (Math.abs(sx - cx) < B.w / 8 && sy > base - 60 && sy < base + 14) return i; }
  return null;
}
const inRect = (q, x, y, w, h) => q.x >= x && q.x <= x + w && q.y >= y && q.y <= y + h;
// 株が収穫できる状態か（葉物は生育60%以上、摘み菜は90%、実ものは熟した実がある）
function plantCanH(i) { const p = S.plants[i]; if (!p) return false; const P = PLANT[p.sp]; return P.type === 'fruit' ? p.ripe > 0 : p.g >= (P.type === 'cut' ? 0.9 : 0.6); }
// 小さい株を引き抜く：1回目は確認、4秒以内にもう一度で抜く（収穫と同じ動作。売り物にはならない）
function pullPlant(i) {
  const p = S.plants[i]; if (!p) return;
  if (confirmKey === 'u' + i && performance.now() - (pullPlant.t || 0) < 4000) { confirmKey = null; act(() => uproot(S, i), `${PLANT[p.sp].short}を抜きました（売り物にはなりません）`); return; }
  confirmKey = 'u' + i; pullPlant.t = performance.now(); toast(PLANT[p.sp].type === 'fruit' ? '熟した実がまだ無い。もう一度引っぱると株ごと抜きます' : 'まだ小さい。もう一度引っぱると抜きます（売り物にはなりません）'); renderAll(true);
}
function fishMenu(f, q) {
  const build = () => {
    if (!S.fish.includes(f)) return closeMenu();
    const sp = fishSp(f), ask = MENU.sellId === f.id;
    if (f.dead) return sceneMenu(`${sp.name}（死んでいる）`, [{ a: 'corpse', label: '死骸を回収する', sub: '放っておくとアンモニアが増える', cls: 'primary' }], q);
    sceneMenu(`${sp.name} ${f.sex === 'm' ? 'オス' : 'メス'}・${f.w < 10 ? f.w.toFixed(1) : f.w.toFixed(0)}g・${fishLen(f).toFixed(0)}cm・元気${Math.round(f.hp)}`, [
      { a: 'feed1', label: '餌をひとつまみ', sub: `0.2g・在庫${S.inv.feed.toFixed(0)}g`, dis: S.inv.feed < 0.2 },
      { a: 'sellask', id: f.id, label: ask ? `本当に売る（¥${fishPrice(f).toLocaleString()}）` : `この魚を売る ¥${fishPrice(f).toLocaleString()}`, sub: ask ? 'もう一度押すと売ります' : fishPriceLabel(f), dis: f.brood > 0, cls: ask ? 'primary' : '' },
      { a: 'tip', id: isFood(f) ? 'tilapia' : 'goldfish', label: 'この魚について' },
    ], q);
  };
  MENU.rebuild = build; build();
}
function drawerShown() { const d = document.getElementById('drawer'); return !!d && getComputedStyle(d).display !== 'none'; }
function waterMenu(q) {
  const build = () => {
    const dead = S.fish.some(f => f.dead), fry = S.fish.filter(f => !f.dead && f.w < 2).length;
    sceneMenu(`水槽 ${S.vol.toFixed(1)}/${S.cap}L${tempRead(S) != null ? '・' + tempRead(S).toFixed(1) + '℃' : ''}`, [
      dead ? { a: 'corpse', label: '死骸を回収する', cls: 'primary' } : null,
      S.eggs && !S.eggs.sep ? { a: 'sepEggs', label: '卵を隔離する', sub: `約${S.eggs.n}個・親が食べる前に`, cls: 'primary' } : null,
      ...(drawerShown() ? [] : [ // PCでは右の付箋に同じ道具があるので、黒メニューには出さない（重なって邪魔）
      { a: 'strip', label: '試験紙で測る', sub: `pH・KH・亜硝酸・硝酸／残り${S.inv.strip}枚`, dis: S.inv.strip <= 0 },
      (S.inv.nh3test > 0 || S.nh3Test) ? { a: 'nh3', label: 'アンモニアを測る', sub: `残り${S.inv.nh3test}回`, dis: S.inv.nh3test <= 0 } : null,
      (S.inv.fetest > 0 || S.feTest) ? { a: 'fetest', label: '鉄を測る', sub: `残り${S.inv.fetest || 0}回`, dis: !(S.inv.fetest > 0) } : null,
      { a: 'top', label: '足し水', sub: `${Math.max(0, S.cap - S.vol).toFixed(1)}L・カルキ抜き${S.inv.dechlor}回` },
      { a: 'change', label: '水を1/4換える', sub: 'アンモニア・亜硝酸を薄める' },
      S.eq.siphon ? { a: 'vac', label: '底のフンを吸い出す', sub: `掃除ホース・フン${(S.wPoop || 0).toFixed(1)}g＋食べ残し${(S.wFood || 0).toFixed(1)}g・水も1割出る`, cls: (S.waste || 0) > 0.5 ? 'primary' : '' } : (S.waste || 0) > 0.3 ? { a: 'goshop', label: 'フンが溜まっている（掃除ホースをショップで）' } : null,
      S.inv.k2co3 >= 1 ? { a: 'potash', label: '炭酸カリウム 1g', sub: `KH+${(40 / S.vol).toFixed(2)}・残り${S.inv.k2co3.toFixed(0)}g` } : null,
      S.inv.fe >= 0.4 ? { a: 'iron', label: '鉄キレート 0.4g', sub: `残り${S.inv.fe.toFixed(1)}g` } : null,
      S.inv.starter > 0 ? { a: 'starter', label: '硝化菌スターター', sub: `残り${S.inv.starter}本` } : null,
      ]),
      fry >= 6 ? { a: 'cull', label: '小さい魚を間引く', sub: `2g未満の稚魚 ${fry}匹` } : null,
      S.fish.some(f => !f.dead) ? { a: 'sellfish', label: '魚をまとめて売る', sub: '一覧から選ぶ' } : null,
    ], q);
  };
  MENU.rebuild = build; build();
}
function sceneTap(q) {
  if (Math.hypot(q.x - 358, q.y - (sceneTopY - 180)) < 24) { cycleSpeed(); return; } // 壁の時計：クリックで早送りの段階を切り替える
  if (typeof MAG !== 'undefined' && MAG.on && Math.hypot(q.x - MAG.x, q.y - MAG.y) < MAG.r) { magOff(); return; }
  if (S.eq.scope && S.scopeAt != null) { const P = lensPos(); if (Math.hypot(q.x - P.x, q.y - P.y) < P.r) return sceneMenu('顕微鏡（培地の粒の表面・想像図）', [{ a: 'tip', id: 'lens', label: '見方' }, { a: 'scopeoff', label: 'しまう' }], q); }
  const bd = BADGES.find(b => Math.hypot(q.x - b.x, q.y - b.y) < 13);
  if (bd) { const info = bd.info; MENU.rebuild = null; return sceneMenu(info.title, [{ a: 'noop', label: info.why, cls: 'why' }, ...(info.items || [])], q); }
  const f = fishAt(q.x, q.y);
  if (f) { S.touched.fish = true; return fishMenu(f, q); }
  const e = emptySlotAt(q.x, q.y);
  if (e != null) return openPicker(e);
  if (typeof equipTap === 'function' && equipTap(q)) return; // 機材は本体を触って切り替える（黒メニューは出さない）
  if (!drawerShown() && S.eq.wormbin && inRect(q, WORM_RECT.x - 6, WORM_RECT.y - 10, WORM_RECT.w + 12, WORM_RECT.h + 14)) { S.touched.worm = true; return sceneMenu(`ミミズコンポスト・堆肥 ${(S.castings || 0).toFixed(0)}g・未分解 ${(S.wormFood || 0).toFixed(0)}g`, [
    { a: 'castings', label: '堆肥50gをベッドにまく', sub: 'カリウム・鉄・微量要素がゆっくり出る', dis: (S.castings || 0) < 50, cls: (S.castings || 0) >= 50 ? 'primary' : '' },
    { a: 'scraps', label: '台所の野菜くずを入れる', sub: '1日1回・約150g', dis: S.scrapsDay === Math.floor(S.t / 24) },
    { a: 'tip', id: 'compost', label: 'ミミズコンポストについて' }], q); }
  if (inWater(q)) { tankKnock(q); S.touched.water = true; showWaterChip(q); }
}
const FEEDER_RECT = { x: 560, y: 226, w: 36, h: 24 }; // 位置は applyTankGeom() で水槽に合わせる
const WORM_RECT = { x: 36, y: 392, w: 58, h: 48 }; // ミミズコンポスト（台の上の左端）
// 画面上の点 → 絵の中の座標
function sceneFromEvent(e) { const r = cv.getBoundingClientRect(), TW = W + (VIEW.mx || 0) * 2, TH = H + (VIEW.my || 0) + (VIEW.myB || 0); return { x: (e.clientX - r.left) / r.width * TW - (VIEW.mx || 0), y: (e.clientY - r.top) / r.height * TH - (VIEW.my || 0) - sceneExtra() }; }
// その場所にある株（なければ null）
function plantAt(sx, sy) {
  let best = null, bd = 1e9;
  for (let i = 0; i < S.plants.length; i++) {
    const p = S.plants[i]; if (!p) continue;
    const B = BEDS[Math.floor(i / 4)]; if (!B) continue; const cx = B.x + B.w * ((i % 4) + 0.5) / 4, base = B.y + 2;
    const hgt = PLANT[p.sp].type === 'fruit' ? 20 + 175 * Math.min(1, p.g) : 20 + 85 * Math.min(1.4, p.g);
    if (Math.abs(sx - cx) <= 32 && sy <= base + 8 && sy >= base - hgt - 20) { const d = Math.abs(sx - cx); if (d < bd) { bd = d; best = i; } }
  }
  return best;
}
const flicks = [], bugFall = [], knocks = [];
// 水槽のガラスをトントン：お腹の空いた魚は「餌かな」と寄ってきて、満腹の魚はおどろいて逃げる
function tankKnock(q) {
  const now = performance.now() / 1000;
  knocks.push({ x: q.x, y: q.y, t0: now });
  SFX.knock();
  let came = 0, fled = 0;
  for (const f of S.fish) {
    if (f.dead) continue; const a = fishAnim[f.id]; if (!a) continue;
    const d = Math.hypot(a.x - q.x, a.y - q.y); if (d > 260) continue;
    const hungry = f.sat < 0.7 && fishAppetite(S.T, f.sp) > 0.2 && f.hp > 30 && sleepLv(S) < 0.8;
    if (hungry) { a.mode = 'come'; a.modeUntil = now + 3.5 + Math.random(); a.tx = q.x; a.hy = Math.max(TANK_RECT.y + 24, Math.min(TANK_RECT.y + TANK_RECT.h - 20, q.y)); a.vx = Math.sign(q.x - a.x || 1) * Math.abs(a.vx); came++; }
    else { a.mode = 'startle'; a.modeUntil = now + 0.7 + Math.random() * 0.4; a.dartBoost = 4.5; a.vx = Math.sign(a.x - q.x || 1) * Math.abs(a.vx); a.hy = a.y + (a.y > q.y ? 28 : -28); fled++; }
  }
  S.stats.knocks = (S.stats.knocks || 0) + 1;
  if (S.stats.knocks === 1) toast('トントン。お腹が空いた魚は寄ってきて、満腹の魚はおどろいて逃げます。');
  else if (S.stats.knocks % 10 === 0 && fled) toast('叩きすぎると魚が落ち着きません。ほどほどに。');
}
function bindPick() {
  cv.addEventListener('click', e => {
    if (DRAG.on) return;
    const q = sceneFromEvent(e);
    if (BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13)) { sceneTap(q); return; }
    const i = plantAt(q.x, q.y);
    if (i == null) { sceneTap(q); return; }
    const pl = S.plants[i], P = PLANT[pl.sp]; S.touched.plant = true;
    if (pl.pest <= 0.01) { if (!bindPick.hinted) { bindPick.hinted = true; toast('株は上に引っぱると収穫（小さいうちは抜くだけ）。アブラムシが付いたらタップで取れる'); } return; } // 黒メニューは出さない
    pl.pest *= 0.72; if (pl.pest < 0.015) pl.pest = 0;
    S.stats.picked = (S.stats.picked || 0) + 1;
    flicks.push({ x: q.x, y: q.y, t0: performance.now() / 1000 });
    for (let k = 0; k < 7; k++) bugFall.push({ x: q.x + (Math.random() - 0.5) * 22, y: q.y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 40, vy: -25 - Math.random() * 35, life: 1 });
    SFX.pick();
    if (pl.pest === 0) toast(`${P.short}のアブラムシを取りきりました。`);
    renderAll(true); save();
  });
  cv.addEventListener('mousemove', e => { const q = sceneFromEvent(e), i = plantAt(q.x, q.y); cv.style.cursor = (i != null && S.plants[i].pest > 0.01) || Math.hypot(q.x - 358, q.y - (sceneTopY - 180)) < 24 ? 'pointer' : 'default'; });
}
function bindDrag() {
  const hd = $('feedhandle'); if (!hd) return;
  const toScene = sceneFromEvent;
  hd.addEventListener('pointerdown', e => {
    if (S.inv.feed < 0.2) { toast('餌がありません。ショップで買えます。'); return; }
    S.touched.bag = true; hd.setPointerCapture(e.pointerId); DRAG.on = true; Object.assign(DRAG, toScene(e)); DRAG.over = false; SFX.init(); e.preventDefault();
  });
  hd.addEventListener('pointermove', e => { if (!DRAG.on) return; Object.assign(DRAG, toScene(e)); DRAG.over = inWater(DRAG); });
  const end = e => {
    if (!DRAG.on) return; DRAG.on = false;
    const p = toScene(e);
    if (inWater(p)) { pelletDropX = p.x; S.stats.dragFeeds = (S.stats.dragFeeds || 0) + 1; act(() => feed(S, 0.2), '餌をひとつまみ（0.2g）'); SFX.plop(3); }
  };
  hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', () => { DRAG.on = false; });
  hd.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pelletDropX = TANK_RECT.x + TANK_RECT.w / 2; act(() => feed(S, 0.2), '餌をひとつまみ（0.2g）'); SFX.plop(3); } });
}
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
const PAN = { on: false, x0: 0, l0: 0, moved: false };
const LP = { timer: null, fired: false };
function longPress(e) { // 長押し・右クリック：水の上なら作業メニュー（トントンはしない）
  const q = sceneFromEvent(e);
  if (inWater(q) && fishAt(q.x, q.y) == null && !BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13)) { LP.fired = true; waterMenu(q); return true; }
  return false;
}
function bindPan() {
  cv.addEventListener('pointerdown', e => {
    if (DRAG.on) return; PAN.on = true; PAN.moved = false; PAN.x0 = e.clientX; PAN.l0 = VIEW.left; LP.fired = false;
    clearTimeout(LP.timer); if (e.button === 0) LP.timer = setTimeout(() => { if (PAN.on && !PAN.moved) longPress(e); }, 450);
  });
  window.addEventListener('pointermove', e => { if (!PAN.on || DRAG.on) return; const dx = e.clientX - PAN.x0; if (!PAN.moved && Math.abs(dx) < 8) return; PAN.moved = true; clearTimeout(LP.timer); VIEW.userLeft = PAN.l0 + dx; fit(); });
  const end = () => { PAN.on = false; clearTimeout(LP.timer); };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  cv.addEventListener('click', e => { if (PAN.moved || LP.fired) { e.stopImmediatePropagation(); PAN.moved = false; LP.fired = false; } }, true);
  cv.addEventListener('contextmenu', e => { if (longPress(e)) { e.preventDefault(); LP.fired = false; } });
}
window.addEventListener('resize', fit);

function lerpC(a, b, t) { // '#rrggbb'
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = (pa >> 16) + (((pb >> 16) - (pa >> 16)) * t), g = ((pa >> 8) & 255) + ((((pb >> 8) & 255) - ((pa >> 8) & 255)) * t), bl = (pa & 255) + (((pb & 255) - (pa & 255)) * t);
  return `rgb(${r | 0},${g | 0},${bl | 0})`;
}
const BEDS = [{ x: 340, y: 196, w: 420, tier: 0 }, { x: 24, y: 392, w: 286, tier: 1, above: 2 }, { x: 24, y: 300, w: 286, tier: 1, above: 3 }, { x: 24, y: 208, w: 286, tier: 1, above: 4 }, { x: 24, y: 116, w: 286, tier: 1 }];

// 水槽の中の棒状水温計：吸盤でガラスに付ける。赤い液柱の高さで読む（目盛りは10〜40℃、5℃ごとに数字）
// デジタル水温計：水槽のふちに表示器、センサーのコードが水の中へ。数字で0.1℃まで読める
// 壁の温湿度計：丸い2連（上が温度、下が湿度）。針で読む
function roomRH(S) { const base = { sunny: 45, cloudy: 60, rain: 80, typhoon: 90 }[S.weather] || 55, seas = 10 * Math.sin(2 * Math.PI * (dayOfYear(S) - 110) / 365), ac = acOn(S) ? -8 : 0; return Math.max(20, Math.min(95, base + seas + ac + Math.min(10, S.cap / 40 * 2))); }

// ルーペ：ハイドロコーンの表面を拡大して、2種類の硝化菌が働く様子を見せる（実際には目に見えない）
// 茶＝ニトロソモナス（アンモニア→亜硝酸）、紫＝ニトロスピラ（亜硝酸→硝酸）
// ルーペの位置：画面の右上に必ず全部見えるように（シーンの見えている範囲から決める）。ベッドの右寄りの粒をのぞく
function lensPos() {
  const rc = cv.getBoundingClientRect(), TW = W + (VIEW.mx || 0) * 2, k = rc.width / TW; // 画面px / シーン単位
  const toScene = (px, py) => ({ x: (px - rc.left) / k - (VIEW.mx || 0), y: (py - rc.top) / (rc.height / (H + (VIEW.my || 0) + (VIEW.myB || 0))) - (VIEW.my || 0) - sceneExtra() });
  const r = 54, hdr = (document.getElementById('top') || { offsetHeight: 44 }).offsetHeight || 44;
  const right = toScene(Math.min(innerWidth, rc.right) - 14, 0).x, top = toScene(0, Math.max(rc.top, 0) + hdr + 28).y;
  const B = BEDS[0], u = Math.max(0, Math.min(1, S.scopeAt == null ? 0.8 : S.scopeAt));
  const fx = B.x + 30 + u * (B.w - 60); // のぞいている粒（置いた場所）
  const x = Math.max(r + 6, Math.min(Math.min(right - r - 4, W - r - 6), fx + 30)), y = Math.max(r + 6, top + r);
  return { x, y: Math.min(y, B.y - r - 26), r, fx };
}

window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
