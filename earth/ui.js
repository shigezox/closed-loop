// ===== 画面 =====
const SAVE_KEY = 'aquaponics-koubou-v1';
let lastLogHead = null;
const RT = 1 / 3600; // 実時間: 1秒＝1秒（1時間=1tick が 3600秒）
const FF = 2 / 15; // 早送り：1分で8時間（1日＝3分）。のぞく遊びの速さ
const FF2 = 6 / 5; // 最速：1日＝20秒（1週間＝2分20秒）。本編の季節をまたぐ用
const FF3 = 24 / 5; // 超速：1日＝5秒（本編・2026-12-09）
const FFX = FF * 3, FFX3 = FF * 9, FFX4 = FF * 30, FFX5 = FF * 90, FFX6 = FF * 180, FFX7 = FF * 360; // 1・3・9・30・90・180倍。180倍＝前の「次まで」（1日1秒） // 2×：1日＝1分30秒（2026-12-12 本編の速さを 一時停止／1×／2×／次の決断まで に）
const NEXT = 24; // 次まで：次に聞かれるまで1日＝1秒で飛ばす
const spOf = b => b.dataset.sp === 'rt' ? RT : b.dataset.sp === 'ff' ? FF : b.dataset.sp === 'ff2' ? FF2 : b.dataset.sp === 'ff3' ? FF3 : b.dataset.sp === 'next' ? NEXT : b.dataset.sp === 'ffx' ? FFX : b.dataset.sp === 'ffx3' ? FFX3 : b.dataset.sp === 'ffx4' ? FFX4 : b.dataset.sp === 'ffx5' ? FFX5 : b.dataset.sp === 'ffx6' ? FFX6 : b.dataset.sp === 'ffx7' ? FFX7 : +b.dataset.sp;
let S, speed = RT, acc = 0, tab = 'shop', autoPause = true, confirmKey = null, tipOpen = null;
const PERF = { q: 1, ms: 16, slow: 0 }; // 描画の軽さ：q は粒・泡・きらめきの数に掛ける倍率（1＝全部、0.5＝半分）。フレームが重い端末では自動で下げる
const nq = n => Math.max(1, Math.round(n * PERF.q));
const $ = id => document.getElementById(id);
const yen = n => (n < 0 ? '-¥' : '¥') + Math.abs(Math.round(n)).toLocaleString();

function load() {
  try { const s = localStorage.getItem(SAVE_KEY); if (s) { const o = JSON.parse(s); if (o && o.v === 1) return o; } } catch (e) {}
  return null;
}
function save() { try { S.savedAt = Date.now(); S.spd = speed === NEXT ? 'ff3' : spKey(speed); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }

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
    frame.at = (frame.at || now / 1000) + dt * animRate(); draw(frame.at); // 早送り中は動きも少し速く（ぱぱっと）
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
function speedLabel(v) { return v === RT ? '実時間' : v === FF ? '早送り' : v === FF2 ? '最速' : v === FF3 ? '超速' : v === NEXT ? '次まで' : '×' + v; }
function spKey(v) { return v === RT ? 'rt' : v === FF2 ? 'ff2' : v === FF3 ? 'ff3' : v === NEXT ? 'next' : v === FFX ? 'ffx' : v === FFX3 ? 'ffx3' : v === FFX4 ? 'ffx4' : v === FFX5 ? 'ffx5' : v === FFX6 ? 'ffx6' : v === FFX7 ? 'ffx7' : 'ff'; }
function cycleSpeed() { const i = SPEEDS.indexOf(speed); setSpeed(SPEEDS[(i + 1) % SPEEDS.length]); } // 段階は時計の下の札に出る（トーストは時計に重なるので出さない）
function setSpeed(v) {
  speed = v;
  document.querySelectorAll('#speed button').forEach(b => b.setAttribute('aria-pressed', String(spOf(b) === v)));
}
let toastT;
let hintOpen = false; try { hintOpen = localStorage.getItem('aqp-hint') === '1'; } catch (e) {}
// ---- ドックとシート（下から出る4枚） ----
let curSheet = null, recView = '', shopTab = 'all', tankTab = 'look';
function openSheet(name) { curSheet = name; document.querySelectorAll('.sheet').forEach(s => s.classList.toggle('open', s.id === 'sheet-' + name)); document.querySelectorAll('.dock button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pane === name))); closeMenu(); renderAll(true); }
function closeSheets() { curSheet = null; document.querySelectorAll('.sheet').forEach(s => s.classList.remove('open')); document.querySelectorAll('.dock button').forEach(b => b.setAttribute('aria-pressed', 'false')); }
function openAcc(name) { openSheet(name === 'menu' ? 'shop' : name); }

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
const CHART = {
  ph: [[6.0, '#e8c33a'], [6.4, '#d8c63c'], [6.8, '#a9c24a'], [7.2, '#5fae5a'], [7.6, '#3f9a8a'], [8.0, '#3c76a8'], [8.4, '#4b55a0']],
  fe: [[0, '#f4f2ee'], [0.1, '#f0dce6'], [0.25, '#e6bcd3'], [0.5, '#d48fb8'], [1, '#b35d99'], [2, '#7e3a7a']],
  nh4: [[0, '#e9d84c'], [0.25, '#cfd64e'], [0.5, '#a9cc55'], [1, '#7cbf62'], [3, '#3fa38a'], [5, '#2f7f95']],
  no2: [[0, '#f4f1ee'], [0.5, '#f3d6e2'], [1, '#eab4cd'], [3, '#d97aac'], [5, '#c3528f'], [10, '#94306f']],
  no3: [[0, '#f6f2ec'], [10, '#f6dccc'], [25, '#f0b8a6'], [50, '#e58b7c'], [100, '#cf5a57'], [250, '#a3303a']],
};
function chartColor(name, v) {
  const c = CHART[name];
  if (v <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (v <= c[i][0]) {
    const t = (v - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
    return lerpC(c[i - 1][1], c[i][1], t);
  }
  return c[c.length - 1][1];
}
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
function phBar(v, known) {
  const w = 96, x = p => 4 + (p - 6) / 2.4 * (w - 8);
  const stops = CHART.ph.map(([p, c]) => `<stop offset="${(p - 6) / 2.4}" stop-color="${c}"/>`).join('');
  const id = 'phg' + Math.random().toString(36).slice(2, 6);
  return SVG(w, 34, `<defs><linearGradient id="${id}">${stops}</linearGradient></defs>
    <rect x="4" y="8" width="${w - 8}" height="12" rx="3" fill="url(#${id})" opacity="${known ? 1 : 0.35}"/>
    <rect x="${x(6.6)}" y="22" width="${x(7.4) - x(6.6)}" height="3" fill="var(--good)"/>
    ${[6, 7, 8].map(p => `<text x="${x(p)}" y="33" text-anchor="middle" font-size="8" fill="var(--mute)">${p}</text>`).join('')}
    ${known ? `<path d="M${x(Math.max(6, Math.min(8.4, v)))} 7 l-4 -6 h8 z" fill="var(--ink)"/>` : ''}`);
}
function cushions(kh, known) {
  let s = '';
  const n = known ? Math.min(8, Math.round(kh)) : 0;
  for (let i = 0; i < 8; i++) s += `<rect x="${4 + i * 11}" y="${known ? 10 : 10}" width="9" height="14" rx="3" fill="${i < n ? (n <= 1 ? 'var(--bad)' : n < 3 ? 'var(--warn)' : 'var(--water)') : 'var(--line)'}" opacity="${known ? 1 : 0.5}"/>`;
  return SVG(96, 34, s + `<text x="4" y="33" font-size="8" fill="var(--mute)">クッション（酸を受け止める）</text>`);
}
function fishIcons(alive) {
  let s = '';
  alive.slice(0, 10).forEach((f, i) => {
    const c = f.hp >= 80 ? '#f26b1d' : f.hp >= 45 ? '#d9a14a' : '#9a9a9a';
    const x = 6 + (i % 5) * 18, y = 9 + Math.floor(i / 5) * 14;
    s += `<g transform="translate(${x},${y})"><ellipse cx="0" cy="0" rx="6" ry="3.6" fill="${c}"/><path d="M-5 0 l-5 -4 v8 z" fill="${c}"/></g>`;
  });
  if (alive.length > 10) s += `<text x="92" y="32" text-anchor="end" font-size="8" fill="var(--mute)">+${alive.length - 10}</text>`;
  return SVG(96, 34, s || `<text x="4" y="20" font-size="10" fill="var(--mute)">いない</text>`);
}
function lightMeter(sunP, ledP) {
  const w = 96, sc = v => Math.min(w - 8, v / 800 * (w - 8));
  return SVG(w, 34, `<rect x="4" y="10" width="${w - 8}" height="10" rx="3" fill="var(--line)"/>
    <rect x="4" y="10" width="${sc(sunP)}" height="10" rx="3" fill="var(--sun)"/>
    <rect x="${4 + sc(sunP)}" y="10" width="${Math.max(0, sc(sunP + ledP) - sc(sunP))}" height="10" fill="var(--led)"/>
    <line x1="${4 + sc(300)}" x2="${4 + sc(300)}" y1="7" y2="23" stroke="var(--ink)" stroke-dasharray="2 2"/>
    <text x="4" y="32" font-size="8" fill="var(--mute)">窓</text><text x="${4 + sc(300) + 3}" y="32" font-size="8" fill="var(--mute)">レタスに十分</text>`);
}
function feedBag(inv, left) {
  const fill = Math.min(1, inv / 200);
  let dots = '';
  for (let i = 0; i < Math.min(14, Math.ceil(left * 12)); i++) dots += `<rect x="${44 + (i % 7) * 7}" y="${24 - Math.floor(i / 7) * 4}" width="4" height="3" fill="#8a5a2b"/>`;
  return SVG(96, 34, `<path d="M6 6 h24 l2 24 h-28 z" fill="var(--bg)" stroke="var(--line)"/>
    <path d="M${6 - 2 * fill} ${30 - 24 * fill} h${24 + 4 * fill} l${2 - 2 * fill} ${24 * fill} h-28 z" fill="#c9893f"/>
    <line x1="40" x2="94" y1="29" y2="29" stroke="var(--line)"/>${dots}
    <text x="40" y="9" font-size="8" fill="var(--mute)">水中の食べ残し</text>`);
}
function stars(rep) {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const f = Math.max(0, Math.min(1, rep / 20 - i));
    s += `<g transform="translate(${10 + i * 18},16)"><path d="M0 -7 L2 -2 7 -2 3 1 4.5 6.5 0 3.3 -4.5 6.5 -3 1 -7 -2 -2 -2z" fill="var(--line)"/>
      <path d="M0 -7 L2 -2 7 -2 3 1 4.5 6.5 0 3.3 -4.5 6.5 -3 1 -7 -2 -2 -2z" fill="var(--sun)" clip-path="inset(0 ${(1 - f) * 100}% 0 0)" style="clip-path:inset(0 ${(1 - f) * 100}% 0 0)"/></g>`;
  }
  return SVG(96, 34, s);
}
function miniThermo(T) {
  const y = v => 24 - (Math.max(0, Math.min(36, v)) / 36) * 21;
  const col = T < 10 ? '#4a8fd6' : T > 29 ? '#e0452f' : '#e06a3a';
  return SVG(14, 32, `<rect x="4" y="1" width="6" height="25" rx="3" fill="var(--bg)" stroke="var(--line)"/><rect x="5.5" y="${y(T)}" width="3" height="${27 - y(T)}" fill="${col}"/><circle cx="7" cy="27" r="4.5" fill="${col}"/>`);
}
function miniTube(color, known) {
  return SVG(12, 32, `<path d="M2 2 h8 v24 a4 4 0 0 1 -8 0 z" fill="var(--bg)" stroke="var(--line)"/>${known ? `<path d="M3 12 h6 v14 a3 3 0 0 1 -6 0 z" fill="${color}"/>` : ''}`);
}
function swatch(color, known) {
  return SVG(14, 32, `<rect x="1" y="6" width="12" height="20" rx="3" fill="${known ? color : 'var(--bg)'}" stroke="var(--line)"/>`);
}
function miniCush(kh, known) {
  const n = known ? Math.min(4, Math.round(kh / 1.5)) : 0, c = !known ? 'var(--line)' : kh <= 1 ? 'var(--bad)' : kh < 3 ? 'var(--warn)' : 'var(--water)';
  let s = ''; for (let i = 0; i < 4; i++) s += `<rect x="1" y="${25 - i * 7}" width="12" height="5" rx="2" fill="${i < n ? c : 'var(--line)'}" opacity="${i < n ? 1 : 0.5}"/>`;
  return SVG(14, 32, s);
}
function miniBact(a, b, need) {
  const H = 26, y = v => 29 - Math.min(1, v) * H;
  const nl = need > 0.01 ? `<line x1="1" x2="17" y1="${y(need)}" y2="${y(need)}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="2 1"/>` : '';
  return SVG(18, 32, `<rect x="2" y="3" width="6" height="${H}" rx="2" fill="var(--line)"/><rect x="2" y="${y(a)}" width="6" height="${29 - y(a)}" rx="2" fill="#c98a3a"/>
    <rect x="10" y="3" width="6" height="${H}" rx="2" fill="var(--line)"/><rect x="10" y="${y(b)}" width="6" height="${29 - y(b)}" rx="2" fill="#8a5cc0"/>${nl}`);
}
function miniFish(hp, n) {
  const c = !n ? 'var(--line)' : hp >= 80 ? '#f26b1d' : hp >= 45 ? '#d9a14a' : '#9a9a9a';
  return SVG(18, 32, `<ellipse cx="11" cy="16" rx="6" ry="4" fill="${c}"/><path d="M6 16 l-5 -4 v8 z" fill="${c}"/>`);
}
function miniSun(led, p) {
  const c = led ? 'var(--led)' : p > 30 ? 'var(--sun)' : 'var(--line)';
  return SVG(16, 32, `<circle cx="8" cy="16" r="4.5" fill="${c}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<line x1="${8 + Math.cos(a) * 6.5}" y1="${16 + Math.sin(a) * 6.5}" x2="${8 + Math.cos(a) * 8}" y2="${16 + Math.sin(a) * 8}" stroke="${c}" stroke-width="1.4"/>`; }).join('')}`);
}
function miniBag(inv, left) {
  const f = Math.min(1, inv / 200);
  return SVG(16, 32, `<path d="M2 7 h12 l1 20 h-14 z" fill="var(--bg)" stroke="var(--line)"/><path d="M${2 - f} ${27 - 20 * f} h${12 + 2 * f} l${1 - f} ${20 * f} h-14 z" fill="#c9893f"/>${left > 0.25 ? '<circle cx="13" cy="5" r="3" fill="var(--warn)"/>' : ''}`);
}
function miniStar(rep) {
  return SVG(16, 32, `<path transform="translate(8,16)" d="M0 -7 L2 -2 7 -2 3 1 4.5 6.5 0 3.3 -4.5 6.5 -3 1 -7 -2 -2 -2z" fill="${rep >= 60 ? 'var(--sun)' : 'var(--mute)'}"/>`);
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
const COACH_TIP = [[/ろ過が追いつか/, 'stocking'], [/硝酸が溜まりすぎ/, 'feedratio'], [/給餌/, 'feeding'], [/白く濁/, 'cloudy'], [/緑色/, 'greenwater'], [/追い回/, 'mixing'], [/卵を産み/, 'breeding'], [/寒すぎ/, 'tilapia'], [/過密/, 'stocking'], [/死骸/, 'corpse'], [/ポンプ/, 'pump'], [/停電/, 'do'], [/水位/, 'evap'], [/鼻上げ/, 'gasp'], [/白点/, 'ich'], [/食べ残し/, 'feeding'], [/測って/, 'cycle'], [/亜硝酸/, 'no2'], [/pHが下/, 'kh'], [/pHが高/, 'freenh3'], [/黄色/, 'iron'], [/アブラムシ/, 'nopesticide'], [/収穫できる/, 'bolting'], [/トマトが熟/, 'tomato'], [/トマトの花/, 'pollination'], [/冷たく/, 'temp'], [/硝酸/, 'feedratio'], [/立ち上げ/, 'startup']];
function coach() {
  const html = coachInner();
  const head = (html.match(/<b>(.*?)<\/b>/) || [])[1] || '';
  const hit = COACH_TIP.find(([re]) => re.test(head));
  if (hit) showTip(hit[1]);
  const main = hit ? html + `<button class="linkb" data-a="tip" data-id="${hit[1]}">詳しく</button>` : html;
  return `<div>${main}</div><button class="diagbtn" data-a="diag" aria-expanded="${diagOpen}">${diagOpen ? '診断をたたむ' : '総合診断を見る'}</button>` + (diagOpen ? diagnosis() : '');
}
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

function actions() {
  const has = S.plants.some(p => p && PLANT[p.sp].type === 'fruit' && p.g >= 1) && !S.eq.pollinator;
  const dead = S.fish.some(f => f.dead);
  const big = bigFish(S).length;
  const fry = S.fish.filter(f => !f.dead && f.w < 2).length;
  const anyPest = S.plants.some(p => p && p.pest > 0);
  const B = (a, label, sub, opt = {}) => `<button class="btn ib ${opt.cls || ''}" data-a="${a}" ${opt.dis ? 'disabled' : ''}>${icon(ACTION_ICON[a])}<span>${label}<small>${sub}</small></span></button>`;
  const out = [];
  if (dead) out.push(B('corpse', '死骸を回収', '急いで', { cls: 'primary' }));
  out.push(B('feed1', '餌をひとつまみ', `0.2g・在庫${S.inv.feed.toFixed(0)}g`, { dis: S.inv.feed < 0.2, cls: dead ? '' : 'primary' }));
  if (hasFeeder(S)) out.push(B('refill', '給餌器に餌を補充', `残り ${gStr(S.feederStock)}/${feederCap(S)}g`, { cls: (S.feederStock || 0) < feederCap(S) * 0.2 ? 'primary' : '' }));
  out.push(B('strip', '試験紙で測る', `残り${S.inv.strip}枚`, { dis: S.inv.strip <= 0 }));
  if (S.inv.fetest > 0 || S.feTest) out.push(B('fetest', '鉄を測る', `残り${S.inv.fetest || 0}回`, { dis: !(S.inv.fetest > 0) }));
  if (S.inv.nh3test > 0 || S.nh3Test) out.push(B('nh3', 'アンモニアを測る', `残り${S.inv.nh3test}回`, { dis: S.inv.nh3test <= 0 }));
  out.push(B('top', '足し水', `${Math.max(0, S.cap - S.vol).toFixed(1)}L・カルキ抜き${S.inv.dechlor}回`));
  out.push(B('change', '水換え（1/4）', 'アンモニア・亜硝酸を薄める'));
  if (S.inv.k2co3 >= 1) out.push(B('potash', '炭酸カリウム 1g', `KH+${(40 / S.vol).toFixed(2)}・残り${S.inv.k2co3.toFixed(0)}g`));
  if (S.inv.fe >= 0.4) out.push(B('iron', '鉄キレート 0.4g', `残り${S.inv.fe.toFixed(1)}g`));
  if (S.inv.spray > 0) out.push(B('spray', '葉面散布（鉄）', `残り${S.inv.spray}回・黄色い葉の応急処置`));
  if (S.inv.starter > 0) out.push(B('starter', '硝化菌スターター', `残り${S.inv.starter}本`));
  out.push(B('pick', 'アブラムシを手で取る', S.pickCd ? `あと${S.pickCd}時間` : (anyPest ? '付いている' : '見回り'), { dis: S.pickCd > 0 }));
  if (has) out.push(B('pollen', 'トマトを受粉させる', S.pollen ? `有効あと${Math.ceil(S.pollen / 24)}日` : '花を揺らす'));
  if (S.eggs && !S.eggs.sep) out.push(B('sepEggs', '卵を隔離する', `約${S.eggs.n}個・親が食べる前に`, { cls: 'primary' }));
  if (S.fish.some(f => !f.dead)) out.push(B('sellfish', '魚を売る', big ? `出荷サイズ ${big}匹（約¥${bigFish(S).reduce((a, f) => a + fishPrice(f), 0).toLocaleString()}）` : '1匹ずつ選べる・小さい魚は安い'));
  if (fry >= 6) out.push(B('cull', '小さい魚を間引く', `2g未満の稚魚 ${fry}匹`));
  return out.join('');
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
function shellNet(sx, sy, k, seed) { // 赤いラッセル網の袋。中に白いカキ殻、上で口を縛る
  const cx = sx + 20, cy = sy + 7, rx = 21, ry = 11 * (0.55 + 0.45 * k), top = cy - ry;
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(cx + 2, cy + ry - 1, rx, 3, 0, 0, 7); ctx.fill();
  const bag = () => { ctx.beginPath(); ctx.moveTo(cx - 3, top - 4); ctx.bezierCurveTo(cx - rx - 2, top, cx - rx - 4, cy + ry, cx, cy + ry); ctx.bezierCurveTo(cx + rx + 4, cy + ry, cx + rx + 2, top, cx + 3, top - 4); ctx.closePath(); };
  ctx.save(); bag(); ctx.clip();
  for (let i = 0; i < 16 * k + 4; i++) { const r = (i * 0.618 + seed * 0.37) % 1, q = (i * 0.382 + seed * 0.21) % 1; ctx.fillStyle = i % 3 ? '#e8e4da' : i % 2 ? '#c9c2b4' : '#b8ad99'; ctx.beginPath(); ctx.ellipse(cx - rx + 4 + r * (rx * 2 - 8), top + 2 + q * (ry * 2 - 2), 4.5, 2.6, i * 1.3, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(120,110,95,.5)'; ctx.lineWidth = 0.5; ctx.stroke(); }
  ctx.strokeStyle = 'rgba(205,60,45,.85)'; ctx.lineWidth = 0.8; const st = 5.5; // ひし形の網目（左右の斜め糸を少したるませる）
  for (let d = -40; d <= 40; d += st) { ctx.beginPath(); for (let t = 0; t <= 1.0001; t += 0.1) { const yy = top - 4 + t * (ry * 2 + 6), xx = cx + d + (yy - cy) * 0.9 + Math.sin(t * Math.PI) * 1.2; t ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
    ctx.beginPath(); for (let t = 0; t <= 1.0001; t += 0.1) { const yy = top - 4 + t * (ry * 2 + 6), xx = cx + d - (yy - cy) * 0.9 - Math.sin(t * Math.PI) * 1.2; t ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(190,55,40,.95)'; ctx.lineWidth = 1.1; bag(); ctx.stroke();
  ctx.fillStyle = '#c23a2c'; ctx.fillRect(cx - 3, top - 7, 6, 4); ctx.strokeStyle = '#c23a2c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, top - 7); ctx.quadraticCurveTo(cx + 5, top - 12, cx + 8, top - 9); ctx.stroke(); // 縛った口
}
function animRate() { return speed >= 6 ? 2.2 : speed > 1 ? 1.5 : 1; } // 早送りの速さに合わせて、魚・餌・フンの動きを速める（ゲームの時間ほどではない）
function pickPellet(a, fi, n, x0, w) { // 魚ごとに「持ち場」をずらして、餌に全員が一か所へ固まらないように
  const lane = x0 + w * (fi + 0.5) / Math.max(1, n); let best = null, bd = 1e9;
  for (const p of pellets) { if (p.eaten) continue; const d = Math.abs(p.x - lane) * 0.7 + Math.abs(p.x - a.x) * 0.5 + (p.air ? 60 : 0); if (d < bd) { bd = d; best = p; } }
  return best;
}
function gStr(g) { g = g || 0; return g > 0 && g < 10 ? g.toFixed(1) : g.toFixed(0); }
let pellets = [], lastFeedInv = null, puffs = [], pelletDropX = null, scatterFx = null, splashes = [], poops = [];
const feederFx = { t0: -9, n: 0, left: 0 };
function drawWormBin(time) {
  if (!S.eq.wormbin) return;
  const { x, y, w, h } = WORM_RECT;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + w / 2 + 4, y + h + 1, w * 0.6, 4, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#2f3d33'); g.addColorStop(0.5, '#3f5245'); g.addColorStop(1, '#263129');
  for (let t = 0; t < 3; t++) { const ty = y + 6 + t * ((h - 6) / 3); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + 2, ty); ctx.lineTo(x + w - 2, ty); ctx.lineTo(x + w - 4, ty + (h - 6) / 3 - 1); ctx.lineTo(x + 4, ty + (h - 6) / 3 - 1); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 4, ty + (h - 6) / 3 - 2, w - 8, 1.5); } // 3段のトレー
  ctx.fillStyle = '#4a5e4f'; ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x + w, y + 7); ctx.lineTo(x + w - 6, y); ctx.lineTo(x + 6, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + 8, y + 1, w - 16, 1.5); // ふた
  ctx.fillStyle = '#1b2420'; for (let i = 0; i < 5; i++) ctx.fillRect(x + 10 + i * 9, y + 3, 3, 1.5); // 通気の穴
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(x + 10, y + h - 2, 5, 3); ctx.fillRect(x + w - 15, y + h - 2, 5, 3); // 脚
  ctx.fillStyle = '#7a8a7e'; ctx.fillRect(x + w - 14, y + h - 12, 6, 6); // 下の液肥の蛇口
  const c = Math.min(1, (S.castings || 0) / 200); if (c > 0.05) { ctx.fillStyle = `rgba(90,60,30,${0.5 + 0.5 * c})`; ctx.fillRect(x + 8, y + h - 14, (w - 16) * c, 3); } // 堆肥の量（下段）
}
function drawSpots(time) { // 「触れる物」の印：触るまで細い輪がゆっくり脈打つ。説明文の代わり
  if (!S.touched) S.touched = {};
  const spots = [];
  const f0 = S.fish.find(f => !f.dead && fishAnim[f.id]); if (f0 && !S.touched.fish) { const a = fishAnim[f0.id]; spots.push([a.x, a.y]); }
  const pi = S.plants.findIndex((p, i) => p && p.g >= 0.12); if (pi >= 0 && !S.touched.plant && BEDS[Math.floor(pi / 4)]) { const B = BEDS[Math.floor(pi / 4)]; spots.push([B.x + B.w * ((pi % 4) + 0.5) / 4, B.y - 40]); }
  if (!S.touched.bag) spots.push([BAG.x + BAG.w / 2, BAG.y + BAG.h / 2]);
  if (hasFeeder(S) && !S.touched.feeder) spots.push([FEEDER_RECT.x + FEEDER_RECT.w / 2, FEEDER_RECT.y + FEEDER_RECT.h / 2]);
  if (!S.touched.water) spots.push([TANK_RECT.x + TANK_RECT.w * 0.3, TANK_RECT.y + TANK_RECT.h * 0.55]);
  if (S.eq.wormbin && !S.touched.worm) spots.push([WORM_RECT.x + WORM_RECT.w / 2, WORM_RECT.y + WORM_RECT.h / 2]);
  for (const [x, y] of spots) {
    const t = (time * 0.7) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - t)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 6 + t * 16, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.stroke();
  }
}
function drawAirFx(time) { // ベッドの手前：空中を飛ぶ餌と、撒く手
  ctx.fillStyle = '#a8702f';
  for (const p of pellets) if (p.air) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin + time * 9); ctx.fillRect(-1.5, -1.2, 3, 2.4); ctx.restore(); }
  if (scatterFx && time - scatterFx.t0 < 0.7) drawScatterHand(scatterFx, time); else scatterFx = null;
}
// 餌袋のドラッグ＆ドロップ
const BAG = { x: 112, y: 416, w: 56, h: 62 }; // 立てて置いた餌のパウチ（台の上）
const DRAG = { on: false, x: 0, y: 0, over: false };
const TANK_RECT = { x: 330, y: 250, w: 440, h: 190 };
// 水槽の見た目の大きさ：120cm水槽を今までの大きさ（幅440）とし、45cmはその6割ほど。台の上・中央寄せで、ベッドは水槽の長さに合わせる
function tankGeom(S) {
  const cm = tankWidthCm(S), k = 0.58 + 0.42 * (cm - 45) / 75, hk = 0.72 + 0.28 * (k - 0.58) / 0.42;
  const w = Math.round(440 * k), h = Math.round(190 * hk), x = Math.round(550 - w / 2), y = 440 - h;
  return { x, y, w, h };
}
function applyTankGeom() {
  const g = tankGeom(S);
  if (TANK_RECT.w === g.w && TANK_RECT.x === g.x) return;
  Object.assign(TANK_RECT, g);
  BEDS[0].x = g.x + 10; BEDS[0].w = g.w - 20; BEDS[0].y = g.y - 54;
  FEEDER_RECT.x = Math.round(g.x + g.w * 0.52); FEEDER_RECT.y = g.y - 24;
  placeHandle();
}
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
function plantMenu(i, q) {
  const build = () => {
    const p = S.plants[i]; if (!p) return closeMenu();
    const P = PLANT[p.sp], canH = P.type === 'fruit' ? p.ripe > 0 : p.g >= (P.type === 'cut' ? 0.9 : 0.6);
    const pct = Math.min(100, Math.floor(p.g * 100));
    const price = P.type === 'fruit' ? (p.ripe > 0 ? `約¥${salePrice(S, p)}（${p.ripe}個）` : `熟した実はまだ無い`) : canH ? `約¥${salePrice(S, p)}${p.g < 1 ? `・100%で約¥${salePrice(S, p, 1)}` : ''}` : `育つと約¥${salePrice(S, p, 1)}`;
    const u = confirmKey === 'u' + i;
    sceneMenu(`${P.name}・生育${pct}%・品質${Math.round(p.q)}`, [
      { a: 'harvest', i, label: P.type === 'fruit' ? '熟した実を収穫' : P.type === 'cut' ? '摘んで出荷' : '収穫して出荷', sub: price, dis: !canH, cls: canH ? 'primary' : '' },
      p.pest > 0.01 ? { a: 'pick', label: 'アブラムシを手で取る', sub: '株を直接タップしても取れる' } : null,
      S.inv.spray > 0 ? { a: 'spray', label: '葉に鉄をスプレー', sub: `残り${S.inv.spray}回${p.yellow > 0.2 ? '・葉が黄色い' : ''}` } : null,
      P.type === 'fruit' && p.g >= 1 && !S.eq.pollinator ? { a: 'pollen', label: 'トマトの花を揺らす（受粉）', sub: S.pollen ? `有効あと${Math.ceil(S.pollen / 24)}日` : '' } : null,
      { a: 'uproot', i, label: u ? '本当に抜く' : '抜く', sub: u ? 'もう一度押すと抜きます' : '' },
      { a: 'tip', id: p.sp, label: 'この作物について' },
    ], q);
  };
  MENU.rebuild = build; build();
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
function airStoneXs(x, w, ns) { return ns === 1 ? [x + w / 2] : ns === 2 ? [x + w * 0.36, x + w * 0.66] : [x + w * 0.3, x + w * 0.52, x + w * 0.72]; }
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
const TIER_Y = [392, 300, 208, 116];
let tankWY = 262;
const BEDS = [{ x: 340, y: 196, w: 420, tier: 0 }, { x: 24, y: 392, w: 286, tier: 1, above: 2 }, { x: 24, y: 300, w: 286, tier: 1, above: 3 }, { x: 24, y: 208, w: 286, tier: 1, above: 4 }, { x: 24, y: 116, w: 286, tier: 1 }];

function drawTank(time) {
  applyTankGeom();
  const { x, y, w, h } = TANK_RECT;
  const lvl = Math.max(0.1, Math.min(1, S.vol / S.cap));
  const wy = y + 12 + (1 - lvl) * (h - 12) * 1.6; tankWY = wy;
  tankBack(x, y, w, h, wy, time);
  if (S.eq.heater) drawHeater(x + 14, y, h);
  drawPump(x + w - 60, y + h - 40, time);
  if (!S.pumpOk) badge(x + w - 40, y + h - 56, 'bad', time, '!', { title: 'ポンプ：故障', why: 'ポンプが壊れて水が回っていません。ベッドに水が行かず作物がしおれ、ろ材の菌も弱ります。', items: [{ a: 'goshop', label: 'ポンプを買い直す', cls: 'primary' }] }); // ポンプの故障
  if (hasFeeder(S)) { // 自動給餌器：ふちに掛けた小箱。透明のホッパーに餌が見え、落とす口が水面の上
    const R = FEEDER_RECT, lv = Math.max(0, Math.min(1, (S.feederStock || 0) / feederCap(S)));
    ctx.fillStyle = '#2b3338'; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(R.x, R.y, R.w, 2);
    ctx.fillStyle = 'rgba(200,220,230,.35)'; ctx.fillRect(R.x + 4, R.y + 4, R.w - 8, R.h - 10);                                   // 透明ホッパー
    ctx.fillStyle = '#c9893f'; ctx.fillRect(R.x + 4, R.y + 4 + (R.h - 10) * (1 - lv), R.w - 8, (R.h - 10) * lv);                   // 中の餌
    ctx.fillStyle = '#1b2226'; ctx.fillRect(R.x + R.w / 2 - 4, R.y + R.h, 8, 4);                                                    // 落とし口
    { const spin = time - feederFx.t0 < 1.6 ? (time - feederFx.t0) * 6 : 0;                                                            // 給餌中はドラムが回る
      ctx.save(); ctx.translate(R.x + R.w / 2, R.y + R.h - 2); ctx.rotate(spin); ctx.fillStyle = '#5b6871'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#2b3338'; ctx.fillRect(-4.5, -0.8, 9, 1.6); ctx.fillRect(-0.8, -4.5, 1.6, 9); ctx.restore(); }
    ctx.fillStyle = lv < 0.2 ? '#ef6b5a' : '#5cc27e'; ctx.beginPath(); ctx.arc(R.x + R.w - 5, R.y + R.h - 4, 1.4, 0, 7); ctx.fill(); // 残量ランプ
    if (lv >= 0.2 && feederShort(S)) badge(R.x + R.w / 2, R.y - 10, 'warn', time, '!', { title: '自動給餌器：量が足りない', why: `魚が大きくなり1回 約${feederShort(S).toFixed(1)}g 必要ですが、この給餌器は1回${feederMax(S)}gが上限です。足りない分だけ魚が痩せます。`, items: [{ a: 'goshop', label: '大型の給餌器をショップで', cls: 'primary' }, { a: 'feed1', label: '今は手で足す（ひとつまみ）' }] });
    if (lv < 0.2) badge(R.x + R.w / 2, R.y - 10, lv <= 0.01 ? 'bad' : 'warn', time, '!', { title: '自動給餌器：' + (lv <= 0.01 ? '空' : '残りわずか'), why: `餌が${lv <= 0.01 ? '空です。魚に餌が行きません' : `残り${gStr(S.feederStock)}gです`}。`, items: [{ a: 'refill', label: '餌を補充する', cls: 'primary', dis: S.inv.feed < 1 }, S.inv.feed < 1 ? { a: 'goshop', label: '餌を買う' } : null] });
  }
  ctx.strokeStyle = '#2b3d48'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + w - 40, y + h - 40); ctx.lineTo(x + w - 40, y - 52); ctx.lineTo(x + w - 70, y - 52); ctx.stroke();
  if (pumpRunning(S)) {
    ctx.strokeStyle = 'rgba(160,220,235,.8)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const yy = y - 44 + ((time * 40 + i * 14) % 40); ctx.beginPath(); ctx.moveTo(x + 30 + i * 6, y - 4); ctx.lineTo(x + 30 + i * 6, y + 4 + (yy - y + 44) * 0.2); ctx.stroke(); }
  }
  // エアストーン
  if (S.eq.air) {
    ctx.fillStyle = '#e9e5df'; ctx.fillRect(x + w / 2 - 14, y + h - 16, 28, 7);
    if (airRunning(S)) { // エアストーンの細かい泡：上がるほど広がり、ゆらゆら揺れる
      const ns = airStones(S), lpmEach = airLpm(S) / ns, span = Math.max(20, y + h - 18 - wy);
      const n = nq(30 + Math.min(150, lpmEach * 30));
      const xs = airStoneXs(x, w, ns);
      xs.forEach((sx, si) => {
        ctx.fillStyle = '#6f7a80'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx - 7, y + h - 21, 14, 5, 2) : ctx.rect(sx - 7, y + h - 21, 14, 5); ctx.fill(); // エアストーン本体
        ctx.strokeStyle = 'rgba(190,210,220,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + 7, y + h - 19); ctx.lineTo(x + w - 40, y + h - 19 - si * 2); ctx.stroke(); // チューブ
        for (let k = 0; k < n; k++) {
          const sp = 55 + (k * 37 % 40), prog = ((time * sp + k * 19.7 + si * 7) % span) / span, by = y + h - 18 - prog * span;
          const spread = 3 + prog * (10 + Math.min(30, lpmEach * 2)), bx = sx + Math.sin(k * 12.9 + si) * spread + Math.sin(time * 4 + k) * 1.2;
          const r = 0.5 + (k % 4) * 0.25 + prog * 0.4;
          ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.35 * (1 - prog)})`; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(sx, y + h - 18, 10, 4, 0, 0, 7); ctx.fill(); // 吹き出し口のもや
      });
    }
  }
  // ファン
  if (S.eq.fan) {
    ctx.fillStyle = '#d6dadc'; ctx.fillRect(x + w - 120, y - 6, 38, 30);
    ctx.save(); ctx.translate(x + w - 101, y + 9); if (S.fanOn) ctx.rotate(time * 20);
    ctx.fillStyle = '#4b585f'; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-2, 0, 4, 11); } ctx.restore();
  }
  // ウィローモス付きの流木（3本）
  drawDeco(x, y, w, h, time); // 流木・カキ殻・水草（好きな場所に置ける）
  // 鉄釘と錆
  if (S.nails > 0) {
    for (let i = 0; i < S.nails * 5; i++) { ctx.strokeStyle = i % 2 ? '#6b6b70' : '#8a5a3a'; ctx.lineWidth = 1.6; ctx.beginPath(); const nx = x + 190 + (i * 11 % 40), ny = y + h - 13 + (i % 3); ctx.moveTo(nx, ny); ctx.lineTo(nx + 10, ny - 1.5); ctx.stroke(); }
    ctx.fillStyle = `rgba(180,90,40,${Math.min(0.5, (S.rust || 0) * 0.6)})`; ctx.beginPath(); ctx.ellipse(x + 215, y + h - 12, 34, 5, 0, 0, 7); ctx.fill();
  }
  if ((S.rust || 0) > 0.03) { ctx.fillStyle = `rgba(200,110,50,${Math.min(0.35, S.rust * 0.35)})`; ctx.fillRect(x, Math.min(y + h - 4, wy), w, y + h - Math.min(y + h - 4, wy)); }
  // 金魚の卵（ベッドの根と水槽のすみ）
  if (S.eggs) {
    const n = Math.min(60, Math.ceil(S.eggs.n / 6));
    ctx.fillStyle = S.eggs.sep ? 'rgba(255,230,140,.4)' : 'rgba(255,226,120,.9)';
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x + 12 + (i * 13.7 % 60), y + 20 + (i * 29.3 % (h - 40)), 1.8, 0, 7); ctx.fill(); }
    if (S.eggs.sep) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '11px sans-serif'; ctx.fillText('卵は隔離ケースへ', x + 10, y + h - 20); }
  }
  // 底に溜まった餌の山
  const ground = y + h - 10;
  if (!(S.waste >= 0)) S.waste = 0;
  const dens = S.waste / Math.max(1, S.cap / 40); // 40Lあたりの量。大きい水槽ほど同じ量でも薄く広がる
  const pileH = Math.min(120, Math.max(0, Math.sqrt(dens) - 1.1) * 18); // 段階：①点々 → ②すみに吹き寄せ・まだら → ③一面の層 → ④綿カビ → ⑤ガスの泡
  const pileTop = px => {
    if (pileH < 0.5) return ground;
    const edge = Math.min(1, (px - x) / 70, (x + w - px) / 70);
    const bump = 0.72 + 0.16 * Math.sin(px * 0.045) + 0.12 * Math.sin(px * 0.13 + 1.7);
    return ground - pileH * bump * Math.sqrt(Math.max(0, edge));
  };
  if (S.waste > 0.02) {
    const pf0 = S.waste > 0 ? (S.wPoop || 0) / S.waste : 0;
    // ② まだら：流れの弱いところに薄い茶色のしみ（砂利が透けて見える）。量とともに数と濃さが増える
    if (dens > 0.35) { const m = Math.min(14, Math.floor((dens - 0.35) * 8) + 1), al = Math.min(0.55, 0.12 + (dens - 0.35) * 0.25);
      for (let i = 0; i < m; i++) { const u = (i * 0.618 + 0.11) % 1, px = x + 14 + u * (w - 28), rw = 10 + (i % 4) * 6 + Math.min(30, dens * 6);
        ctx.fillStyle = lerpC('#7a5226', '#38342c', pf0).replace('rgb', 'rgba').replace(')', `,${al})`); ctx.beginPath(); ctx.ellipse(px, ground - 1, rw, 2.2 + Math.min(3, dens), 0, 0, 7); ctx.fill(); } }
    // ② すみの吹き寄せ：ポンプの流れで左右のすみに小山ができる
    if (dens > 0.5) { const hh = Math.min(14, (dens - 0.5) * 9), ww = Math.min(w * 0.3, 26 + (dens - 0.5) * 40);
      [[x + 2, 1], [x + w - 2, -1]].forEach(([cx0, dir], k) => { const hk = hh * (k ? 0.7 : 1), wk = ww * (k ? 0.75 : 1);
        const g2 = ctx.createLinearGradient(0, ground - hk, 0, ground); g2.addColorStop(0, lerpC('#8a5a2b', '#3d3a33', pf0)); g2.addColorStop(1, lerpC('#3a2814', '#24221e', pf0));
        ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(cx0, ground); ctx.lineTo(cx0, ground - hk); ctx.quadraticCurveTo(cx0 + dir * wk * 0.45, ground - hk * 0.9, cx0 + dir * wk, ground); ctx.closePath(); ctx.fill(); }); }
    // ① 点々：砂利のすき間に粒。量に比例して増え、すみほど多い
    const n = nq(Math.min(160, Math.ceil(dens * 70)));
    for (let i = 0; i < n; i++) { const u = (i * 0.754877) % 1, b = u < 0.5 ? Math.pow(u * 2, 1.6) / 2 : 1 - Math.pow((1 - u) * 2, 1.6) / 2, px = x + 6 + b * (w - 12);
      ctx.fillStyle = i % 3 ? 'rgba(40,36,30,.75)' : '#9c6a33'; ctx.fillRect(px, ground - 1 - (i % 3), i % 3 ? 1.6 : 2.6, 1.6); }
  }
  if (pileH >= 0.5) { ctx.save(); ctx.globalAlpha = Math.min(1, pileH / 6); // ③ 一面の層は薄く現れて、だんだん濃く
    // 層：下はフンの暗い沈殿（細かい泥）、上に食べ残しの橙の粒が乗る。割合で色と粒の数が変わる
    const pf = S.waste > 0 ? (S.wPoop || 0) / S.waste : 0;
    const gr = ctx.createLinearGradient(0, ground - pileH, 0, ground);
    gr.addColorStop(0, lerpC(S.waste > 3 ? '#6e5a2c' : '#8a5a2b', '#3d3a33', pf)); gr.addColorStop(1, lerpC('#3a2814', '#24221e', pf));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, ground);
    for (let px = x; px <= x + w; px += 6) ctx.lineTo(px, pileTop(px));
    ctx.lineTo(x + w, ground); ctx.closePath(); ctx.fill();
    // フンの沈殿：細かい黒っぽい粒と、ちぎれた糸くず
    const np = nq(Math.min(220, Math.ceil((S.wPoop || 0) * 60)));
    for (let i = 0; i < np; i++) { const px = x + 6 + ((i * 29.3) % (w - 12)), py = pileTop(px) + 1 + ((i * 7) % Math.max(2, pileH * 0.9)); ctx.fillStyle = i % 4 ? 'rgba(40,36,30,.8)' : 'rgba(70,60,45,.8)'; ctx.fillRect(px, py, i % 5 ? 1.5 : 3, 1.2); }
    // 食べ残し：橙の粒（表面寄り）
    const n = nq(Math.min(260, Math.ceil((S.wFood || 0) * 30)));
    for (let i = 0; i < n; i++) {
      const px = x + 6 + ((i * 37.7) % (w - 12)), py = pileTop(px) + ((i * 13) % Math.max(2, pileH * 0.5));
      ctx.fillStyle = i % 3 ? '#9c6a33' : '#b77d3d'; ctx.fillRect(px, py, 3, 2.2);
    }
    // カビ（白い綿）
    if (dens > 2.5) {
      ctx.strokeStyle = 'rgba(240,240,232,.75)'; ctx.lineWidth = 1;
      const m = Math.min(90, Math.floor((dens - 2.5) * 8));
      for (let i = 0; i < m; i++) {
        const px = x + 10 + ((i * 61.3) % (w - 20)), py = pileTop(px), len = 4 + (i % 5) * 2 + Math.min(14, S.waste);
        ctx.beginPath(); ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + Math.sin(time * 1.3 + i) * 4, py - len / 2, px + Math.sin(time + i) * 3, py - len); ctx.stroke();
      }
    }
    // 腐敗ガスの泡
    if (dens > 5) {
      ctx.fillStyle = 'rgba(70,60,30,.55)';
      const m = Math.min(30, Math.floor(dens));
      for (let i = 0; i < m; i++) {
        const px = x + 20 + ((i * 89.1) % (w - 40)), py0 = pileTop(px);
        const span = Math.max(10, py0 - wy), yy = py0 - ((time * (14 + i % 7) + i * 31) % span);
        ctx.beginPath(); ctx.arc(px + Math.sin(time * 2 + i) * 3, yy, 1.5 + (i % 3), 0, 7); ctx.fill();
      }
    }
  ctx.restore(); }
  // 魚
  const alive = S.fish.slice().sort((p, q) => ((fishAnim[p.id] || {}).z || 1) - ((fishAnim[q.id] || {}).z || 1)); // 奥の魚から描く
  const top = wy + 10, bot = y + h - 16;
  // 酸欠の度合い（DO 4.5で兆し → 2で全員が鼻上げ）
  const gaspLv = S.outage || S.DO < 4.5 ? Math.max(0, Math.min(1, (4.5 - S.DO) / 2.5)) : 0;
  const ripples = [];
  const chasers = [];
  for (const f of S.fish) { const a = fishAnim[f.id]; if (a && a.chasing) chasers.push(a); }
  for (const f of alive) {
    let a = fishAnim[f.id];
    if (!a) a = fishAnim[f.id] = { x: x + 40 + Math.random() * (w - 80), y: top + Math.random() * (bot - top), vx: (Math.random() < .5 ? -1 : 1) * (12 + Math.random() * 14), ph: Math.random() * 6, z: 0.72 + Math.random() * 0.28 };
    const len = Math.max(7, fishLen(f) * (w / tankWidthCm(S)) / (isFood(f) ? 1.15 : 1.35)); // 水槽の幅(px)÷水槽の長さ(cm)＝1cmあたりの画素。体長(cm)をそのまま縮尺
    if (fishAnim[f.id]) fishAnim[f.id].len = len;
    if (!isFinite(a.y) || !isFinite(a.x)) { a.x = x + w / 2; a.y = top + 30; }
    { // 動きの記録：前のフレームからの移動量で泳ぐ速さを出し、尾の振り・向きの切り替え・エラ・背びれをなめらかに
      const fdt = Math.min(0.05, Math.max(0.001, time - (a.lt ?? time))); a.lt = time;
      const dyv = (a.y - (a.py ?? a.y)) / fdt;
      const mv = Math.hypot(a.x - (a.px ?? a.x), a.y - (a.py ?? a.y)) / fdt; a.px = a.x; a.py = a.y;
      a.pitch = (a.pitch || 0) + (Math.max(-0.35, Math.min(0.35, dyv / (len * 1.2))) - (a.pitch || 0)) * 0.1;
      a.sp01 = (a.sp01 ?? 0.3) + (Math.min(1, mv / (len * 0.9)) - (a.sp01 ?? 0.3)) * 0.12;
      a.wagPhase = (a.wagPhase || 0) + fdt * (f.dead ? 0 : (3 + 11 * a.sp01) * (a.mode === 'glide' ? 0.25 : 1));
      const dirNow = a.vx < 0 ? -1 : 1;
      if (dirNow !== (a.lastDir ?? dirNow)) { // 向きが変わった瞬間に「どう翻るか」を決める：驚き・突進・追いかけはヒラッと、のんびりの時はゆっくり体をひねる
        const quick = a.mode === 'dart' || a.mode === 'startle' || a.chasing || (a.dartBoost || 1) > 1.5 || a.mode === 'come';
        const r = Math.random();
        a.turnRate = quick ? 16 + r * 12 : r < 0.3 ? 9 + r * 10 : r < 0.75 ? 3.5 + r * 2 : 1.6 + r;
        a.turnKick = quick ? 0.5 + Math.random() * 0.35 : 0;   // 急旋回は体を大きく倒し、尾を一打ちする
        if (quick) a.wagPhase = (a.wagPhase || 0) + 1.2;
      }
      a.lastDir = dirNow;
      a.face = (a.face ?? dirNow) + (dirNow - (a.face ?? dirNow)) * Math.min(1, fdt * (a.turnRate || 7));
      a.turnKick = (a.turnKick || 0) * Math.max(0, 1 - fdt * 5);
      a.bank = Math.max(-0.75, Math.min(0.75, (a.pitch || 0) * 0.6 + (1 - Math.abs(a.face)) * (0.45 + (a.turnKick || 0) * 0.6)));
      a.gill = (a.gill || 0) + fdt * (1.6 + 3.5 * (1 - Math.min(1, S.DO / 6)) + 2 * a.sp01);
      const dTarget = (a.chasing || a.mode === 'dart' || a.mode === 'display' ? 1 : a.mode === 'hover' ? 0.7 : 0.35) * (1 - 0.5 * sleepLv(S));
      a.dorsal = (a.dorsal ?? 0.4) + (dTarget - (a.dorsal ?? 0.4)) * Math.min(1, fdt * 4);
    }
    if (f.dead) { a.y += (top - a.y) * 0.02; a.mode = null; badge(a.x, a.y - len * 0.5 - 12, 'bad', time, '!', { title: `${fishSp(f).name}：死んでいる`, why: `${f.deathWhy || '死んでしまいました'}。死骸はすぐ腐ってアンモニアが急増し、他の魚も危なくなります。`, items: [{ a: 'corpse', label: '死骸を回収する', cls: 'primary' }, { a: 'tip', id: 'corpse', label: '死骸の害について' }] }); }
    else {
      const act = Math.max(0.15, fishAppetite(S.T, f.sp)) * (f.hp > 40 ? 1 : 0.4) * animRate();
      const tough = ((f.id.charCodeAt(2) * 7 + f.id.charCodeAt(3)) % 100) / 100; // 魚ごとの我慢強さ
      const gasping = gaspLv > 0 && tough < gaspLv * 1.4;
      const hungry = fishAppetite(S.T, f.sp) > 0.2 && f.sat < 1.2 && f.hp > 30;
      // 底の食べ残しをつつく（浮いた餌が無いとき、魚ごとに時間をずらして）
      const forage = !gasping && hungry && !pellets.length && S.waste > 0.04 && sleepLv(S) < 0.5 && ((time * 0.09 + tough * 5) % 1) < 0.6;
      a.tilt = (a.tilt || 0) + ((gasping ? -(0.5 + 0.35 * gaspLv) : forage ? 0.75 : 0) - (a.tilt || 0)) * (forage ? 0.06 : 0.04);
      if (forage) {
        if (a.fx == null || Math.random() < 0.002) a.fx = x + 50 + ((tough * 977 + time * 3) % (w - 100));
        const dx = a.fx - a.x;
        if (Math.abs(dx) > 4) { a.vx = Math.sign(dx) * Math.abs(a.vx); a.x += a.vx * act / 60 * 1.2; }
        else a.x += Math.sin(time * 0.8 + a.ph) * 0.15;
        const dir = a.vx < 0 ? -1 : 1;
        const st = Math.sin(Math.max(0, a.tilt));
        const mx = a.x + dir * Math.cos(a.tilt) * len * 0.5;
        const peck = Math.max(0, Math.sin(time * 6 + a.ph * 3));
        const ty = pileTop(mx) - st * len * 0.5 - 1 - 6 * (1 - peck);
        a.y += (ty - a.y) * (Math.abs(a.y - ty) > 20 ? 0.03 : 0.2);
        if (peck > 0.97 && Math.abs(a.y - ty) < 3) SFX.peck();
        if (peck > 0.97 && Math.abs(a.y - ty) < 3 && puffs.length < 120) for (let k = 0; k < 3; k++) puffs.push({ x: mx + (Math.random() - 0.5) * 6, y: pileTop(mx) - 1, vx: (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 10, life: 1 });
        drawFish(a.x, a.y, len, dir, f, time + a.ph, a.tilt, peck > 0.8 ? 0.8 : 0.2);
        continue;
      }
      if (gasping) {
        a.x += a.vx * act / 60 * 0.18 + Math.sin(time * 1.7 + a.ph) * 0.15;
        if (a.x < x + 30 + len) { a.x = x + 30 + len; a.vx = Math.abs(a.vx); }
        if (a.x > x + w - 30 - len) { a.x = x + w - 30 - len; a.vx = -Math.abs(a.vx); }
        const ty = wy + Math.sin(-a.tilt) * len * 0.5 + 1 + Math.max(0, Math.sin(time * 2.3 + a.ph)) * 3;
        a.y += (ty - a.y) * 0.06;
        const dir = a.vx < 0 ? -1 : 1;
        const mx = a.x + dir * Math.cos(a.tilt) * len * 0.5;
        if (a.y - wy < len * 0.6) ripples.push({ x: mx, ph: a.ph, k: gaspLv });
        drawFish(a.x, a.y, len, dir, f, time + a.ph, a.tilt, 0.35 + 0.65 * Math.abs(Math.sin((time + a.ph) * 7)));
        continue;
      }
      // ティラピアのオスが金魚を追い回す／金魚は逃げる
      a.chasing = false;
      let chaseY = null, boost = 1;
      if (f.sp === 'tilapia' && f.sex === 'm' && f.w >= 100 && sleepLv(S) < 0.5 && ((time * 0.15 + tough * 3) % 1) < 0.3) {
        const gs = S.fish.filter(g => !isFood(g) && !g.dead && fishAnim[g.id]);
        if (gs.length) { const ga = fishAnim[gs[Math.floor(tough * 97) % gs.length].id]; a.vx = Math.sign(ga.x - a.x || 1) * Math.abs(a.vx); chaseY = ga.y; boost = 3.2; a.chasing = true; }
      }
      if (!isFood(f)) for (const c of chasers) if (Math.abs(c.x - a.x) < 60 && Math.abs(c.y - a.y) < 40) { a.vx = Math.sign(a.x - c.x || 1) * Math.abs(a.vx); boost = 3.5; chaseY = a.y + (a.y > c.y ? 25 : -25); }
      // 泳ぎ方のパターン：流す／その場でとどまる／ダッシュ／惰性で滑る。夜はゆっくり低いところで休む
      const sleep = sleepLv(S), night = sleep > 0.3;
      const yLo = top + len * (isFood(f) ? 0.58 : 0.45), yHi = bot - len * (isFood(f) ? 0.42 : 0.3);
      if (!a.mode || time > (a.modeUntil || 0)) {
        const r = Math.random();
        a.mode = night ? (r < 0.9 ? 'hover' : 'glide') : r < 0.5 ? 'cruise' : r < 0.74 ? 'hover' : r < 0.9 ? 'dart' : 'glide';
        a.modeUntil = time + (a.mode === 'dart' ? 0.5 + Math.random() * 0.5 : a.mode === 'glide' ? 1.2 + Math.random() * 1.5 : night ? 8 + Math.random() * 12 : 3 + Math.random() * 6);
        if (a.mode === 'dart') { a.dartBoost = 3.5; if (Math.random() < 0.4) a.vx = -a.vx; }
        if (a.mode === 'hover') a.hy = night ? yHi - Math.random() * (yHi - yLo) * (isFood(f) ? 0.08 : 0.35) : yLo + Math.random() * (yHi - yLo); // 夜：ティラピアは底で、金魚は低いところで休む
        // ティラピアは泡で遊ぶ：昼間、エアが出ていれば泡の柱へ行き、泡に乗って浮き上がってはくるっと落ちる
        if (f.sp === 'tilapia' && !night && airRunning(S) && f.hp > 50 && Math.random() < 0.22) {
          const xs = airStoneXs(x, w, airStones(S)); let bx = xs[0]; for (const q of xs) if (Math.abs(q - a.x) < Math.abs(bx - a.x)) bx = q;
          a.mode = 'bubble'; a.bx = bx + (Math.random() - 0.5) * 10; a.modeUntil = time + 4 + Math.random() * 5; a.bph = Math.random() * 6; a.rideY = bot - len * 0.6;
        }
      }
      // 白点病：体をこすりつけるように、ときどき横倒しで底へ突っ込む（フラッシング）
      if (S.ich && S.ich.on && a.mode !== 'flash' && Math.random() < 0.0015) { a.mode = 'flash'; a.modeUntil = time + 0.7; }
      // 大人のティラピアのオス同士：近づくと向き合ってヒレを広げる（にらみ合い）
      if (f.sp === 'tilapia' && f.sex === 'm' && f.w >= 100 && a.mode !== 'display' && sleep < 0.5 && Math.random() < 0.02) {
        const rival = S.fish.find(g => g !== f && !g.dead && g.sp === 'tilapia' && g.sex === 'm' && g.w >= 100 && fishAnim[g.id] && Math.abs(fishAnim[g.id].x - a.x) < 90 && Math.abs(fishAnim[g.id].y - a.y) < 50);
        if (rival) { a.mode = 'display'; a.modeUntil = time + 1.5 + Math.random(); a.rival = rival.id; const ra = fishAnim[rival.id]; ra.mode = 'display'; ra.modeUntil = a.modeUntil; ra.rival = f.id; }
      }
      let mult = a.mode === 'cruise' ? 1 : a.mode === 'hover' ? 0.1 : a.mode === 'bubble' ? (Math.abs(a.x - a.bx) > len * 0.3 ? 1.4 : 0.02) : a.mode === 'dart' || a.mode === 'startle' ? a.dartBoost : a.mode === 'glide' ? 0.35 : a.mode === 'display' ? 0.04 : a.mode === 'come' ? (Math.abs(a.x - a.tx) < len * 0.7 ? 0.03 : 3.2) : 2;
      a.mouth = a.mode === 'come' && Math.abs(a.x - a.tx) < len * 0.7 ? 0.5 + 0.5 * Math.sin(time * 9) : 0; // ガラスに口をつけて「餌ちょうだい」
      if (a.mode === 'dart' || a.mode === 'startle') a.dartBoost = Math.max(1, a.dartBoost - 0.07);
      if (a.mode !== 'come' && a.mode !== 'startle') mult *= 1 - 0.85 * sleep;
      if (a.mode === 'display') { const ra = fishAnim[a.rival]; if (ra) { a.vx = Math.sign(ra.x - a.x || 1) * Math.abs(a.vx); chaseY = ra.y + Math.sin(time * 3 + a.ph) * 3; } }
      // 金魚は群れたがる：近くの金魚と向きをそろえて少し寄る
      if (!isFood(f) && a.mode === 'cruise' && boost === 1 && sleep < 0.5) {
        let near = null, nd = 160;
        for (const g of S.fish) { if (g === f || g.dead || isFood(g)) continue; const ga = fishAnim[g.id]; if (!ga) continue; const d = Math.hypot(ga.x - a.x, ga.y - a.y); if (d < nd) { nd = d; near = ga; } }
        if (near && nd > 30 && Math.random() < 0.03) { a.vx = Math.sign(near.vx || 1) * Math.abs(a.vx); a.schoolY = near.y + (Math.random() - 0.5) * 30; }
      }
      if ((a.turnRate || 7) < 9) mult *= 0.3 + 0.7 * Math.abs(a.face ?? 1); // ゆっくり翻っている間は前に進まない
      a.x += a.vx * act / 60 * boost * mult;
      if (a.x < x + 30 + len) { a.x = x + 30 + len; a.vx = Math.abs(a.vx); }
      if (a.x > x + w - 30 - len) { a.x = x + w - 30 - len; a.vx = -Math.abs(a.vx); }
      if (a.mode === 'flash') { a.tilt = Math.sin(time * 26) * 0.9; chaseY = pileTop(a.x) - len * 0.4; boost = 2; }
      if (a.mode === 'bubble') { // 泡の柱に入ると泡に押されて浮き上がり、水面近くで体をひねって滑り落ち、また乗る
        if (Math.abs(a.x - a.bx) > len * 0.3) { a.vx = Math.sign(a.bx - a.x) * Math.abs(a.vx); a.tilt = 0; }
        else {
          const cyc = ((time * 0.55 + a.bph) % 1);                                   // 1周期 ≈ 1.8秒
          const up = cyc < 0.65 ? cyc / 0.65 : 1 - (cyc - 0.65) / 0.35;               // ゆっくり上がって、すっと落ちる
          a.rideY = Math.max(top + len * 0.6, bot - len * 0.6 - up * (bot - top - len * 1.2) * 0.8);
          a.tilt = (cyc < 0.65 ? -0.35 * up : 0.5 * (1 - up)) + Math.sin(time * 7 + a.bph) * 0.08; // 上がるときは頭を上げ、落ちるときは頭を下げる
          if (cyc > 0.62 && cyc < 0.7 && Math.random() < 0.25) a.vx = -a.vx;          // てっぺんでくるっと向きを変える
          a.mouth = cyc < 0.5 && Math.sin(time * 11) > 0.6 ? 0.6 : 0;                 // 泡をつつく
          chaseY = a.rideY + Math.sin(time * 9 + a.bph) * 2;
        }
      }
      if (chaseY != null) { a.y += (Math.max(top + len * (isFood(f) ? 0.58 : 0.45), Math.min(bot - len * (isFood(f) ? 0.42 : 0.3), chaseY)) - a.y) * 0.06; drawFish(a.x, a.y, len, a.vx < 0 ? -1 : 1, f, time * (boost > 1 ? 2 : 1) + a.ph, a.tilt || 0, 0); continue; }
      let ty = (a.mode === 'hover' || a.mode === 'come' || a.mode === 'startle') && a.hy != null ? a.hy : a.schoolY != null && a.mode === 'cruise' ? a.schoolY : top + 20 + ((Math.sin(time * 0.3 + a.ph) + 1) / 2) * (bot - top - 30);
      if (a.mode !== 'cruise') a.schoolY = null;
      const pel = hungry && pellets.length ? pickPellet(a, alive.indexOf(f), alive.length, x, w) : null;
      if (pel) { a.vx = Math.sign(pel.x - a.x || 1) * Math.abs(a.vx); ty = pel.y; a.x += a.vx * act / 30; }
      ty = Math.max(top + len * (isFood(f) ? 0.58 : 0.45), Math.min(ty, pileTop(a.x) - 4 - len * (isFood(f) ? 0.42 : 0.3))); // 大きい魚が底や水面からはみ出さない
      a.y += (ty - a.y) * (pel ? 0.05 : a.mode === 'hover' ? 0.02 : a.mode === 'come' || a.mode === 'startle' ? 0.06 : 0.01) + (a.mode === 'hover' ? Math.sin(time * 1.3 + a.ph) * 0.12 : 0);
      if (pel && Math.abs(pel.x - a.x) < len * 0.6 && Math.abs(pel.y - a.y) < 8) pel.eaten = true;
    }
    if (!f.dead) for (const g of alive) { if (g === f || g.dead) continue; const b = fishAnim[g.id]; if (!b || !b.len) continue; // 重なりすぎない：近い魚とは少し押し合う
      const dx = a.x - b.x, dy = a.y - b.y, rx = (len + b.len) * 0.32, ry = (len + b.len) * 0.16;
      if (Math.abs(dx) < rx && Math.abs(dy) < ry) { a.x += (dx >= 0 ? 1 : -1) * 0.5 * animRate(); a.y += (dy >= 0 ? 1 : -1) * 0.35 * animRate(); } }
    drawFish(a.x, a.y, len, a.vx < 0 ? -1 : 1, f, time + a.ph, a.tilt || 0, a.mouth || 0);
    // フン：よく食べている魚ほど出す。尻びれの後ろから細い糸が出て、しばらくぶら下がってから切れて沈む
    if (!f.dead && poops.length < 60 && Math.random() < 0.0006 * animRate() * (f.sat > 0.2 ? 1 : 0.15) * Math.min(1, len / 18 + 0.4)) {
      const dir = a.vx < 0 ? -1 : 1;
      poops.push({ fid: f.id, dx: -dir * len * 0.38, dy: len * 0.18, x: a.x - dir * len * 0.38, y: a.y + len * 0.18, L: 2 + len * 0.18, hang: 0.5 + Math.random() * 0.7, ph: Math.random() * 6, col: f.sp === 'tilapia' ? '#3b3a2e' : '#5a3f22' });
    }
  }
  // つついて舞い上がった食べ残し
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]; p.life -= 1 / 50; p.x += p.vx / 60; p.y += p.vy / 60; p.vy *= 0.96; p.vx *= 0.96;
    if (p.life <= 0) { puffs.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(120,85,40,${p.life * 0.8})`; ctx.fillRect(p.x, p.y, 2.2, 2.2);
  }
  // 鼻上げの波紋と、口から出る泡
  for (const r of ripples) {
    for (let j = 0; j < 2; j++) {
      const ph = ((time * 1.4 + r.ph + j * 0.5) % 1);
      ctx.strokeStyle = `rgba(235,250,255,${(1 - ph) * 0.8})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(r.x, wy, 3 + ph * 16, 1 + ph * 3, 0, 0, 7); ctx.stroke();
    }
    const bp = (time * 2 + r.ph) % 1;
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(r.x + Math.sin(r.ph) * 4, wy - 2 - bp * 6, 1.6 * (1 - bp) + 0.5, 0, 7); ctx.fill();
  }
  for (const id in fishAnim) if (!alive.some(f => f.id === id)) delete fishAnim[id];
  // 落ちていく餌
  const spawnAir = (n, sx, sy, spreadV, upV, sink) => { // 空中から落ちる餌：sx,sy から放射状に飛び出す。sink=沈む餌（浮かない・濃い色・底で待つ）
    for (let i = 0; i < n && pellets.length < 400; i++) pellets.push({ x: sx + (Math.random() - 0.5) * 6, y: sy, air: true, sink: !!sink, vx: (Math.random() - 0.5) * spreadV, vy: -upV * Math.random(), float: sink ? 0 : 0.3 + Math.random() * 1.2, sw: Math.random() * 6, spin: Math.random() * 6 });
  };
  if (lastFeedInv != null && S.refillG) lastFeedInv -= S.refillG; S.refillG = 0; // 給餌器への補充は水に落ちない
  if (lastFeedInv != null && S.inv.feed < lastFeedInv - 1e-6) {
    const g = lastFeedInv - S.inv.feed, n = Math.min(nq(400) - pellets.length, Math.ceil(g * 45 * Math.max(0.5, PERF.q)));
    const hx = pelletDropX != null ? Math.max(x + 30, Math.min(x + w - 30, pelletDropX)) : x + w * 0.5;
    scatterFx = { x: hx, y: wy - 30, t0: time };
    spawnAir(n, hx, wy - 24, 90 + Math.min(120, g * 20), 26);          // 手から「ぱらっ」と撒く
    pelletDropX = null;
  }
  lastFeedInv = S.inv.feed;
  if ((S.sinkDrop || 0) > 0) { // 沈む餌：浮かずにそのまま底へ
    const g = S.sinkDrop; S.sinkDrop = 0; const n = Math.min(nq(400) - pellets.length, Math.ceil(g * 45 * Math.max(0.5, PERF.q)));
    const hx = pelletDropX != null ? Math.max(x + 30, Math.min(x + w - 30, pelletDropX)) : x + w * 0.5;
    scatterFx = { x: hx, y: wy - 30, t0: time }; spawnAir(n, hx, wy - 24, 90 + Math.min(120, g * 20), 26, true); pelletDropX = null;
  }
  if ((S.feederDrop || 0) > 0) { // 自動給餌器：ドラムが回って口からこぼれ落ちる
    const R = FEEDER_RECT, g = S.feederDrop; S.feederDrop = 0;
    feederFx.t0 = time; feederFx.n = Math.ceil(g * 45); feederFx.left = feederFx.n;
    SFX.plop(2);
  }
  if (feederFx.left > 0 && time - feederFx.t0 < 1.6) { // 1.6秒かけてぱらぱらと
    const R = FEEDER_RECT, k = Math.min(feederFx.left, Math.ceil(feederFx.n / 40) + 1); feederFx.left -= k;
    spawnAir(k, R.x + R.w / 2, R.y + R.h + 4, 70, 6); // 水面に少し広がって落ちる
  }
  const AR = animRate();
  ctx.fillStyle = '#a8702f';
  for (let i = pellets.length - 1; i >= 0; i--) {
    const p = pellets[i];
    if (p.air) { // 空中：放物線で落ち、水面に当たると小さな輪
      p.vy += 420 * AR / 60; p.x += p.vx * AR / 60; p.y += p.vy * AR / 60; p.vx *= 0.985;
      if (p.y >= wy) { p.air = false; p.y = wy + 1; p.vy = 0; p.dx = (Math.random() - 0.5) * 1.4 + p.vx / 160; p.x = Math.max(x + 6, Math.min(x + w - 6, p.x)); splashes.push({ x: p.x, t0: time }); }
      continue; // 描くのは drawAirFx（ベッドより手前）
    }
    if (p.float > 0) { p.float -= 1 * AR / 60; p.x = Math.max(x + 6, Math.min(x + w - 6, p.x + (p.dx || 0) * AR)); p.dx = (p.dx || 0) * 0.995; } else { p.vy = Math.min(40, p.vy + 1.2 * AR); p.y += p.vy * AR / 60; p.x += Math.sin(time * 2 + p.sw) * 0.3; }
    if (p.eaten) { SFX.gulp(); pellets.splice(i, 1); continue; }
    if (p.y >= pileTop(p.x)) { if (!p.sink) { pellets.splice(i, 1); continue; } p.y = pileTop(p.x) - 0.5; p.rest = (p.rest || 0) + AR / 60; if (p.rest > 45) { pellets.splice(i, 1); continue; } } // 沈む餌は底でしばらく待つ（魚が降りて食べる）
    ctx.fillStyle = p.sink ? '#5b3b1c' : '#a8702f'; ctx.fillRect(p.x, p.y, 3, 2.4);
  }
  for (let i = poops.length - 1; i >= 0; i--) { // フンの動き：魚にぶら下がる → 切れて沈む → 底に着いたら消える（量は S.waste として別に計算済み）
    const q = poops[i];
    if (q.hang > 0) { q.hang -= 1 * AR / 60; const a2 = fishAnim[q.fid]; if (a2) { const dir = a2.vx < 0 ? -1 : 1; q.x = a2.x - dir * Math.abs(q.dx); q.y = a2.y + q.dy; } }
    else { q.y += 14 * AR / 60; q.x += Math.sin(time * 1.5 + q.ph) * 0.15; q.age = (q.age || 0) + 1 * AR / 60; }
    if (q.y >= pileTop(q.x) - 1 || (q.age || 0) > 6) { poops.splice(i, 1); continue; }
    ctx.strokeStyle = q.col; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath();
    for (let k = 0; k <= 4; k++) { const t = k / 4; ctx.lineTo(q.x + Math.sin(time * 3 + q.ph + t * 4) * 0.8 * (q.hang > 0 ? t : 1), q.y + t * q.L); }
    ctx.stroke(); ctx.lineCap = 'butt';
  }
  for (let i = splashes.length - 1; i >= 0; i--) { const s = splashes[i], a = (time - s.t0) / 0.5; if (a >= 1) { splashes.splice(i, 1); continue; } ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - a)})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(s.x, wy, 1 + a * 7, 0.5 + a * 2, 0, 0, 7); ctx.stroke(); }
  // 白濁とアオコ
  const top3 = Math.min(y + h - 4, wy);
  if ((S.cloud || 0) > 0.03) { ctx.fillStyle = `rgba(236,238,230,${Math.min(0.75, S.cloud * 0.9)})`; ctx.fillRect(x, top3, w, y + h - top3); }
  if ((S.green || 0) > 0.03) { ctx.fillStyle = `rgba(70,140,60,${Math.min(0.7, S.green * 0.8)})`; ctx.fillRect(x, top3, w, y + h - top3); }
  // 濁り
  const murk = Math.min(0.85, S.waste / 14);
  if (murk > 0.03) {
    const top2 = Math.min(y + h - 4, wy);
    ctx.fillStyle = `rgba(104,88,44,${murk})`; ctx.fillRect(x, top2, w, y + h - top2);
    ctx.fillStyle = `rgba(170,140,80,${Math.min(0.9, murk + 0.2)})`;
    const n = nq(Math.min(160, Math.floor(S.waste * 8)));
    for (let i = 0; i < n; i++) {
      const px = x + ((i * 47.3 + time * (3 + i % 4)) % w), py = top2 + ((i * 29.7 + Math.sin(time * 0.5 + i) * 6) % (y + h - top2));
      ctx.fillRect(px, py, 1.6, 1.6);
    }
    if (S.waste > 6) { ctx.fillStyle = `rgba(120,110,60,${Math.min(0.8, S.waste / 30)})`; ctx.fillRect(x, top2, w, 4); }
  }
  // UV殺菌灯（ポンプのそば）
  if (S.eq.uv) {
    const ux = x + w - 110, uy = y + h - 40;
    ctx.fillStyle = '#d9dee0'; ctx.fillRect(ux, uy, 40, 12); ctx.fillStyle = S.outage ? '#555' : '#b98cff'; ctx.fillRect(ux + 5, uy + 3, 30, 6);
    if (!S.outage) { const ug = ctx.createRadialGradient(ux + 20, uy + 6, 2, ux + 20, uy + 6, 30); ug.addColorStop(0, 'rgba(170,120,255,.35)'); ug.addColorStop(1, 'rgba(170,120,255,0)'); ctx.fillStyle = ug; ctx.fillRect(ux - 12, uy - 24, 64, 60); }
  }
  // pHコントローラーのセンサー
  if (S.eq.phctl) { ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 64, y - 30); ctx.lineTo(x + 64, y + 60); ctx.stroke(); ctx.fillStyle = '#2f3a40'; ctx.fillRect(x + 50, y - 44, 30, 16); ctx.fillStyle = '#bfe6c8'; ctx.font = '600 9px ui-monospace,monospace'; ctx.fillText(pH(S).toFixed(1), x + 55, y - 32); }
  // 遮光シート（窓側の側面と背面の黒いシート）
  if (S.eq.shade) { ctx.fillStyle = 'rgba(20,24,26,.88)'; ctx.fillRect(x - 6, y, 8, h); ctx.fillStyle = 'rgba(20,24,26,.35)'; ctx.fillRect(x, y, w, 6); }
  // 自動給水（蛇口からのホースと浮き球）
  if (S.eq.ato) {
    const fx = x + w - 150;
    ctx.strokeStyle = '#4c6b8a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W, y - 70); ctx.quadraticCurveTo(fx + 40, y - 80, fx, y - 8); ctx.lineTo(fx, y + 6); ctx.stroke();
    ctx.fillStyle = '#9aa7b0'; ctx.fillRect(fx - 5, y + 2, 10, 8);
    ctx.strokeStyle = '#9aa7b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, y + 8); ctx.lineTo(fx + 22, wy - 2); ctx.stroke();
    ctx.fillStyle = '#f2f2ee'; ctx.beginPath(); ctx.arc(fx + 24, wy, 6, 0, 7); ctx.fill();
    if (S.atoFlow || (S.vol < S.cap * 0.985 && speed > 0)) { ctx.strokeStyle = 'rgba(190,230,245,.85)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const yy = y + 10 + ((time * 60 + i * 9) % Math.max(10, wy - y - 10)); ctx.beginPath(); ctx.moveTo(fx - 1, yy); ctx.lineTo(fx - 1, yy + 5); ctx.stroke(); } }
  }
  tankSurface(x, w, wy, time);
  if (ledActive(S)) { ctx.fillStyle = 'rgba(230,120,255,.16)'; ctx.fillRect(x, wy - 1, w, 7); } // LEDの水面への映り込み
  tankGlass(x, y, w, h);
  if (S.eq.thermo) drawTankThermometer(x + 26, wy + 6, Math.min(110, h * 0.5));
  if (S.eq.thermod) drawDigitalThermo(x, y, w, wy);
}
// 水槽の中の棒状水温計：吸盤でガラスに付ける。赤い液柱の高さで読む（目盛りは10〜40℃、5℃ごとに数字）
function drawTankThermometer(tx, ty, len) {
  const T = Math.max(8, Math.min(42, S.T)), lo = 10, hi = 40, bulbR = 4.5, colTop = ty + 8, colBot = ty + len - bulbR * 2 - 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(tx + 1, colBot + bulbR + 2, 3, 2, 0, 0, 7); ctx.fill();
  // 吸盤
  ctx.fillStyle = 'rgba(220,230,235,.55)'; ctx.beginPath(); ctx.ellipse(tx, ty + 14, 6, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(200,210,215,.7)'; ctx.fillRect(tx - 1.5, ty + 10, 3, 6);
  // ガラス管（白い背板付き）
  ctx.fillStyle = 'rgba(250,250,247,.92)'; ctx.beginPath(); ctx.roundRect(tx - 5, ty, 10, len, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.roundRect(tx - 5, ty, 10, len, 4); ctx.stroke();
  // 目盛り
  ctx.strokeStyle = '#333'; ctx.fillStyle = '#333'; ctx.font = '500 5.5px ui-monospace,monospace'; ctx.textAlign = 'left';
  for (let d = lo; d <= hi; d += 1) { const yy = colBot - (d - lo) / (hi - lo) * (colBot - colTop), big = d % 10 === 0, mid = d % 5 === 0; ctx.lineWidth = big ? 0.9 : 0.5; ctx.beginPath(); ctx.moveTo(tx + 0.5, yy); ctx.lineTo(tx + (big ? 4 : mid ? 3 : 1.8), yy); ctx.stroke(); if (big) ctx.fillText(String(d), tx - 4.8, yy + 2); }
  // 液柱（赤）と球
  const yT = colBot - (T - lo) / (hi - lo) * (colBot - colTop);
  ctx.strokeStyle = '#d8342a'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx - 1.5, colBot + 2); ctx.lineTo(tx - 1.5, yT); ctx.stroke();
  ctx.fillStyle = '#d8342a'; ctx.beginPath(); ctx.arc(tx - 1.5, colBot + bulbR + 1, bulbR, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(tx - 3, colBot + bulbR - 0.5, 1.4, 0, 7); ctx.fill();
  // 緑の「適温」帯（22〜28℃）
  ctx.fillStyle = 'rgba(80,170,90,.35)'; ctx.fillRect(tx + 2.5, colBot - (28 - lo) / (hi - lo) * (colBot - colTop), 2, (28 - 22) / (hi - lo) * (colBot - colTop));
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tx - 3.5, ty + 6); ctx.lineTo(tx - 3.5, ty + len - 8); ctx.stroke(); // ガラスの照り
  ctx.restore();
}
// デジタル水温計：水槽のふちに表示器、センサーのコードが水の中へ。数字で0.1℃まで読める
function drawDigitalThermo(x, y, w, wy) {
  const bx = x + w - 92, by = y - 22, bw = 46, bh = 20;
  ctx.save();
  ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx + bw - 6, by + bh); ctx.quadraticCurveTo(bx + bw + 6, wy + 10, bx + bw - 2, wy + 42); ctx.stroke();
  ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.roundRect(bx + bw - 5, wy + 40, 6, 12, 2); ctx.fill(); // センサー
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.roundRect(bx + 1.5, by + 1.5, bw, bh, 3); ctx.fill();
  ctx.fillStyle = '#e9ebe6'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = '#c9d6c4'; ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8); // 液晶
  ctx.fillStyle = '#1d2a22'; ctx.font = '600 10px ui-monospace,monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText(S.T.toFixed(1), bx + bw - 10, by + bh / 2 + 0.5); ctx.font = '500 6px ui-monospace,monospace'; ctx.fillText('℃', bx + bw - 4, by + bh / 2);
  ctx.restore();
}
// 壁の温湿度計：丸い2連（上が温度、下が湿度）。針で読む
function roomRH(S) { const base = { sunny: 45, cloudy: 60, rain: 80, typhoon: 90 }[S.weather] || 55, seas = 10 * Math.sin(2 * Math.PI * (dayOfYear(S) - 110) / 365), ac = acOn(S) ? -8 : 0; return Math.max(20, Math.min(95, base + seas + ac + Math.min(10, S.cap / 40 * 2))); }
function drawWallThermo(cx, cy) {
  const dial = (y, r, lo, hi, v, label, unit, col, goodLo, goodHi) => {
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(cx + 1.5, y + 1.5, r + 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a3532'; ctx.beginPath(); ctx.arc(cx, y, r + 2, 0, 7); ctx.fill(); ctx.fillStyle = '#f7f3ea'; ctx.beginPath(); ctx.arc(cx, y, r, 0, 7); ctx.fill();
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = x => a0 + (x - lo) / (hi - lo) * (a1 - a0);
    ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, y, r - 4, ang(goodLo), ang(goodHi)); ctx.stroke(); // 快適帯
    ctx.strokeStyle = '#333'; ctx.fillStyle = '#333'; ctx.font = '500 4.5px system-ui,sans-serif'; ctx.textAlign = 'center';
    const n = (hi - lo) / 10;
    for (let k = 0; k <= n * 2; k++) { const val = lo + k * 5, a = ang(val), big = k % 2 === 0, lab = (val - lo) % ((hi - lo) / 2.5) === 0 || val === hi; ctx.lineWidth = big ? 0.9 : 0.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); ctx.lineTo(cx + Math.cos(a) * (r - (big ? 6 : 4)), y + Math.sin(a) * (r - (big ? 6 : 4))); ctx.stroke(); if (lab) ctx.fillText(String(val), cx + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10) + 1.6); }
    ctx.font = '500 4px system-ui,sans-serif'; ctx.fillStyle = '#777'; ctx.fillText(label, cx, y + r * 0.45);
    const a = ang(Math.max(lo, Math.min(hi, v)));
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 3, y - Math.sin(a) * 3); ctx.lineTo(cx + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(cx, y, 1.4, 0, 7); ctx.fill();
  };
  ctx.fillStyle = '#5a4a3c'; ctx.beginPath(); ctx.roundRect(cx - 21, cy - 23, 42, 88, 6); ctx.fill(); // 木の台座
  dial(cy, 17, -10, 40, roomT(S), '℃', '', 'rgba(80,170,90,.6)', 18, 28);
  dial(cy + 42, 17, 0, 100, roomRH(S), '%RH', '', 'rgba(80,140,200,.6)', 40, 70);
}

// ルーペ：ハイドロコーンの表面を拡大して、2種類の硝化菌が働く様子を見せる（実際には目に見えない）
// 茶＝ニトロソモナス（アンモニア→亜硝酸）、紫＝ニトロスピラ（亜硝酸→硝酸）
const LENS = { a: [], b: [], nh: [], no2: [], no3: [], spark: [], last: 0 };
function lensRand(r) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (r - 6); return { x: Math.cos(a) * d, y: Math.sin(a) * d }; }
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
function lensBg(r) {
  return layer('lensbg' + r) || null;
}
function drawLens(time) {
  const P = lensPos(), cx = P.x, cy = P.y, r = P.r, capA = bioCap(S);
  // のぞいている場所（ベッドの粒の表面）に小さな丸と、そこからの点線
  const B = BEDS[0], fx = P.fx, fy = B.y + 2;
  ctx.save(); ctx.strokeStyle = 'rgba(40,48,52,.55)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
  const a0 = Math.atan2(fy - cy, fx - cx); ctx.beginPath(); ctx.moveTo(cx + Math.cos(a0) * (r + 3), cy + Math.sin(a0) * (r + 3)); ctx.lineTo(fx, fy - 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(fx, fy, 8, 4, 0, 0, 7); ctx.stroke(); ctx.restore();
  const dt = Math.min(0.05, Math.max(0.001, time - (LENS.last || time))); LENS.last = time;
  // 菌の数：住みかいっぱいで約110匹、立ち上げ直後はほぼゼロ。差がひと目で分かるように線形で大きく振る
  const nA = Math.round(Math.min(1, S.aob / capA) * 110), nB = Math.round(Math.min(1, S.nob / (capA * 1.2)) * 110);
  while (LENS.a.length < nA) LENS.a.push(Object.assign(lensRand(r), { ph: Math.random() * 6, ang: Math.random() * 6, flash: 0 }));
  while (LENS.a.length > nA) LENS.a.pop();
  while (LENS.b.length < nB) LENS.b.push(Object.assign(lensRand(r), { ph: Math.random() * 6, ang: Math.random() * 6, flash: 0 }));
  while (LENS.b.length > nB) LENS.b.pop();
  // 水中の濃さに合わせて粒を出す
  // 粒の数は濃さに比例：アンモニア 1mg/L≒40粒（3で満杯）、亜硝酸 1mg/L≒30粒、硝酸 1mg/L≒1粒（100で満杯）
  const wantNH = Math.min(140, Math.round(C.tan(S) * N_TO_NH4 * 40)), wantNO2 = Math.min(140, Math.round(C.no2(S) * N_TO_NO2 * 30)), wantNO3 = Math.min(120, Math.round(C.no3(S) * N_TO_NO3));
  if (LENS.nh.length < wantNH && Math.random() < 0.5) LENS.nh.push(Object.assign(lensRand(r), { vx: 0, vy: 0 }));
  while (LENS.nh.length > wantNH + 4) LENS.nh.shift();
  if (LENS.no2.length < wantNO2 && Math.random() < 0.3) LENS.no2.push(Object.assign(lensRand(r), { vx: 0, vy: 0 }));
  while (LENS.no2.length > wantNO2 + 6) LENS.no2.shift();
  if (LENS.no3.length < wantNO3 && Math.random() < 0.5) LENS.no3.push(Object.assign(lensRand(r), { vx: 0, vy: 0 }));
  while (LENS.no3.length > wantNO3 + 4) LENS.no3.shift();
  const actA = S.actA || 0, actB = S.actB || 0;
  const step = (list, foods, act, onEat) => {
    for (const b of list) {
      b.ph += dt * (2 + act * 6); b.flash = Math.max(0, b.flash - dt * 2.5);
      let tx = null, best = 26 * 26;
      for (const m of foods) { const d = (m.x - b.x) ** 2 + (m.y - b.y) ** 2; if (d < best) { best = d; tx = m; } }
      if (tx && act > 0.05) {
        const a = Math.atan2(tx.y - b.y, tx.x - b.x); b.ang += (a - b.ang) * 0.1;
        b.x += Math.cos(a) * dt * (6 + act * 22); b.y += Math.sin(a) * dt * (6 + act * 22);
        if (best < 16 && Math.random() < act * 0.6) { foods.splice(foods.indexOf(tx), 1); b.flash = 1; onEat(b); }
      } else { b.ang += Math.sin(b.ph * 0.7) * dt; b.x += Math.cos(b.ang) * dt * 4; b.y += Math.sin(b.ang) * dt * 4; }
      const d = Math.hypot(b.x, b.y); if (d > r - 7) { b.x *= (r - 7) / d; b.y *= (r - 7) / d; b.ang += 2; }
    }
  };
  step(LENS.a, LENS.nh, actA, b => LENS.no2.push({ x: b.x + 3, y: b.y + 2, vx: Math.random() * 6 - 3, vy: Math.random() * 6 - 3 }));
  step(LENS.b, LENS.no2, actB, b => LENS.spark.push({ x: b.x, y: b.y, life: 1 }));
  for (const m of LENS.nh.concat(LENS.no2, LENS.no3)) { m.vx += (Math.random() - 0.5) * 12 * dt; m.vy += (Math.random() - 0.5) * 12 * dt; m.vx *= 0.97; m.vy *= 0.97; m.x += m.vx * dt * 4; m.y += m.vy * dt * 4; const d = Math.hypot(m.x, m.y); if (d > r - 5) { m.x *= (r - 5) / d; m.y *= (r - 5) / d; m.vx *= -1; m.vy *= -1; } }
  // ---- 描く ----
  ctx.save(); ctx.translate(cx, cy);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.save(); ctx.clip();
  ctx.drawImage(lensBg(r), -r, -r, 2 * r, 2 * r); // 焼いた粘土の表面（穴だらけ）＋ぬめり。形は1回だけ描く
  const sw = Math.sin(time * 0.6) * 3; ctx.fillStyle = 'rgba(150,215,205,.10)'; ctx.beginPath(); ctx.ellipse(sw, -r * 0.2, r * 0.9, r * 0.35, 0.3, 0, 7); ctx.fill(); // ゆっくり流れる水
  // バイオフィルム：菌が多いほど表面がぬめりで厚く覆われる（少ないと素焼きの地肌が見える）
  { const cov = Math.min(1, (S.aob + S.nob) / (capA * 2.2)); if (cov > 0.02) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(120,80,60,${0.42 * cov})`); g.addColorStop(1, `rgba(90,60,70,${0.28 * cov})`); ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.fillStyle = `rgba(150,110,90,${0.25 * cov})`; for (let k = 0; k < 9; k++) { const a = k * 0.7 + 1, d = r * (0.25 + 0.5 * ((k * 37) % 10) / 10); ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 10 + 8 * cov, 6 + 5 * cov, a, 0, 7); ctx.fill(); } } }
  // 硝酸（緑の小さな粒・たまっていくもの）
  for (const m of LENS.no3) { ctx.fillStyle = 'rgba(70,190,90,.75)'; ctx.beginPath(); ctx.arc(m.x, m.y, 1.4, 0, 7); ctx.fill(); }
  // アンモニア（青）と亜硝酸（ピンク）の粒
  for (const m of LENS.nh) { ctx.fillStyle = '#3f8fe0'; ctx.beginPath(); ctx.arc(m.x, m.y, 2.3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(m.x - 0.8, m.y - 1.4, 1, 1); }
  for (const m of LENS.no2) { ctx.fillStyle = '#e0559a'; ctx.beginPath(); ctx.arc(m.x, m.y, 2.1, 0, 7); ctx.fill(); }
  // 菌：体をくねらせ、しっぽ（べん毛）を振る。食べた瞬間に光る
  const bug = (b, col, curly) => {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang);
    if (b.flash > 0) { ctx.fillStyle = `rgba(255,255,200,${b.flash * 0.6})`; ctx.beginPath(); ctx.arc(0, 0, 7 + b.flash * 3, 0, 7); ctx.fill(); }
    ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = curly ? 2.6 : 3.4;
    ctx.beginPath();
    if (curly) { for (let k = 0; k <= 8; k++) { const xx = -5 + k * 1.3, yy = Math.sin(k * 1.2 + b.ph * 2) * 1.8; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } }
    else { const bend = Math.sin(b.ph * 2) * 1.2; ctx.moveTo(-4, bend); ctx.quadraticCurveTo(0, -bend, 4, bend); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,40,30,.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-5, 0);
    for (let k = 1; k <= 5; k++) ctx.lineTo(-5 - k * 1.6, Math.sin(k + b.ph * 4) * 1.5); ctx.stroke();
    ctx.restore();
  };
  { const sc = nA + nB > 90 ? 0.7 : nA + nB > 40 ? 0.85 : 1; // 多いときは少し小さく描いて密度で見せる
    for (const b of LENS.a) { ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc); ctx.translate(-b.x, -b.y); bug(b, '#7a4a1c', false); ctx.restore(); }
    for (const b of LENS.b) { ctx.save(); ctx.translate(b.x, b.y); ctx.scale(sc, sc); ctx.translate(-b.x, -b.y); bug(b, '#6a3fa8', true); ctx.restore(); } }
  // 硝酸（緑のきらめき）
  for (let i = LENS.spark.length - 1; i >= 0; i--) { const s = LENS.spark[i]; s.life -= dt * 1.4; s.y -= dt * 8; if (s.life <= 0) { LENS.spark.splice(i, 1); continue; } ctx.strokeStyle = `rgba(80,200,90,${s.life})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(s.x - 3, s.y); ctx.lineTo(s.x + 3, s.y); ctx.moveTo(s.x, s.y - 3); ctx.lineTo(s.x, s.y + 3); ctx.stroke(); }
  const vg = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,20,5,.45)'); ctx.fillStyle = vg; ctx.fillRect(-r, -r, 2 * r, 2 * r); // ふちが暗い（レンズの周辺減光）
  ctx.restore(); ctx.restore();
  // 柄（金属の首＋木の握り）。左下へ
  const hx = Math.cos(2.36), hy = Math.sin(2.36);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#59636a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx + hx * r, cy + hy * r); ctx.lineTo(cx + hx * (r + 12), cy + hy * (r + 12)); ctx.stroke();
  ctx.strokeStyle = '#5a3b22'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx + hx * (r + 12), cy + hy * (r + 12)); ctx.lineTo(cx + hx * (r + 42), cy + hy * (r + 42)); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,180,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + hx * (r + 14) - 2, cy + hy * (r + 14) - 2); ctx.lineTo(cx + hx * (r + 40) - 2, cy + hy * (r + 40) - 2); ctx.stroke(); ctx.lineCap = 'butt';
  // 枠：太い金属リング＋内側の細い影
  const rg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r); rg.addColorStop(0, '#8a959b'); rg.addColorStop(0.5, '#3a4246'); rg.addColorStop(1, '#22282b');
  ctx.strokeStyle = rg; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, r + 1.5, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, 7); ctx.stroke();
  // ガラスの照り返し
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r - 8, 3.7, 4.5); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.42, r * 0.38, r * 0.16, -0.6, 0, 7); ctx.fill();
  // 凡例（小さく）
  ctx.font = '600 9px system-ui,sans-serif'; ctx.textAlign = 'left'; let lx = cx - r + 2; const ly = cy + r + 15;
  [['#3f8fe0', 'アンモニア'], ['#e0559a', '亜硝酸'], ['#50c85a', '硝酸']].forEach(([c, t]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx + 3, ly - 3, 3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(30,36,40,.8)'; ctx.fillText(t, lx + 9, ly); lx += 12 + ctx.measureText(t).width + 6; });
}
function drawRobot(time) { // 人型ロボット：身長約1.7m。明るい外装パネル＋黒い関節と首・骨盤、のっぺりした黒い顔面。実機の人型ロボットの体つきに寄せる
  const on = S.robotOn !== false && !S.outage, busy = on && S.robotBusy;
  const x = 300, base = 440, Hm = 182; // px（身長）
  const sway = on ? Math.sin(time * 1.1) * 1.2 : 0, breathe = on ? Math.sin(time * 1.6) * 0.6 : 0;
  const panel = ctx.createLinearGradient(-30, 0, 30, 0); panel.addColorStop(0, '#cfd3d6'); panel.addColorStop(0.45, '#f1f3f4'); panel.addColorStop(1, '#b9bfc3');
  const dark = '#1b1f22', dark2 = '#30363a', glossy = '#0c0f12';
  const seg = (x0, y0, x1, y1, w0, w1, col) => { // 先細りの部位（丸い端）
    const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0 + nx * w0, y0 + ny * w0); ctx.lineTo(x1 + nx * w1, y1 + ny * w1); ctx.arc(x1, y1, w1, a + Math.PI / 2, a - Math.PI / 2, true); ctx.lineTo(x0 - nx * w0, y0 - ny * w0); ctx.arc(x0, y0, w0, a - Math.PI / 2, a + Math.PI / 2, true); ctx.closePath(); ctx.fill(); };
  const joint = (jx, jy, r) => { ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(jx, jy, r, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(jx - r * 0.3, jy - r * 0.3, r * 0.4, 0, 7); ctx.fill(); };
  ctx.save(); ctx.translate(x, base);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 1, 26, 5, 0, 0, 7); ctx.fill(); // 足元の影
  // ---- 脚（骨盤→ひざ→足首）。少し開いて立つ
  const hipY = -Hm * 0.50, kneeY = -Hm * 0.27, ankY = -Hm * 0.04;
  [[-1, 0], [1, 1]].forEach(([sd, k]) => {
    const hx = sd * 9, kx = sd * 10 + sway * 0.3, ax = sd * 11;
    seg(hx, hipY, kx, kneeY, 9, 7, dark2);                 // 太ももの内側（黒の下地）
    seg(hx + sd * 1, hipY + 4, kx + sd * 0.5, kneeY - 6, 7.5, 5.5, panel); // 太もものパネル
    joint(kx, kneeY, 6.5);
    seg(kx, kneeY, ax, ankY, 6, 4.5, dark2);
    seg(kx - sd * 0.5, kneeY + 6, ax - sd * 0.5, ankY - 4, 5, 3.5, panel);  // すねのパネル
    joint(ax, ankY, 4);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.roundRect(ax - 7 + sd * 3, ankY + 1, 15, 6, [3, 3, 2, 2]); ctx.fill(); // 足
    ctx.fillStyle = panel; ctx.beginPath(); ctx.roundRect(ax - 5 + sd * 3, ankY - 1, 11, 4, 2); ctx.fill();
  });
  // ---- 骨盤（黒）と腰のくびれ
  ctx.translate(sway, breathe);
  ctx.fillStyle = dark; ctx.beginPath(); ctx.roundRect(-13, hipY - 10, 26, 16, 6); ctx.fill();
  seg(0, hipY - 8, 0, hipY - 24, 8, 7, dark2);          // 腰（黒いしなる部分）
  // ---- 胴体（胸は広く、腰は細い）
  const chestTop = -Hm * 0.82, chestBot = hipY - 22;
  ctx.fillStyle = panel; ctx.beginPath(); ctx.moveTo(-24, chestTop + 6); ctx.quadraticCurveTo(-27, chestTop + 30, -13, chestBot); ctx.lineTo(13, chestBot); ctx.quadraticCurveTo(27, chestTop + 30, 24, chestTop + 6); ctx.quadraticCurveTo(0, chestTop - 2, -24, chestTop + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark2; ctx.beginPath(); ctx.moveTo(-9, chestTop + 34); ctx.lineTo(9, chestTop + 34); ctx.lineTo(8, chestBot - 1); ctx.lineTo(-8, chestBot - 1); ctx.closePath(); ctx.fill(); // 腹（黒いしなる部分）
  ctx.fillStyle = panel; ctx.beginPath(); ctx.roundRect(-5, chestTop + 36, 10, 10, 2); ctx.fill(); // 腹のパネル
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-18, chestTop + 20); ctx.quadraticCurveTo(0, chestTop + 26, 18, chestTop + 20); ctx.stroke(); // 胸板の分割線
  ctx.fillStyle = on ? (busy ? '#5fd0ff' : '#7fe0b0') : '#3a444a'; ctx.beginPath(); ctx.arc(0, chestTop + 16, 2, 0, 7); ctx.fill(); // 状態ランプ（小さく）
  // ---- 首と頭（黒い首、頭は白い殻に黒い顔面）
  const neckY = chestTop - 2, headCy = chestTop - 22, turn = on ? Math.sin(time * 0.5) * 2.5 : 0;
  seg(0, neckY + 2, 0, headCy + 8, 5, 4.5, dark);
  ctx.save(); ctx.translate(turn, 0);
  ctx.fillStyle = panel; ctx.beginPath(); ctx.ellipse(0, headCy, 13, 15, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, headCy, 13, 15, 0, 0, 7); ctx.clip(); ctx.fillStyle = glossy; ctx.beginPath(); ctx.roundRect(-4, headCy - 13, 18, 27, [9, 12, 12, 9]); ctx.fill(); ctx.restore(); // 顔面：前半分がつるんとした黒
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(5, headCy - 5, 3, 5, 0.3, 0, 7); ctx.fill(); // 顔面の照り
  ctx.restore();
  // ---- 腕：肩（黒い球）→上腕（パネル）→ひじ（黒）→前腕→手（黒・指5本）
  const shY = chestTop + 10;
  const arm = (sd, upA, loA, fingers) => {
    ctx.save(); ctx.translate(sd * 24, shY); joint(0, 0, 7.5); ctx.rotate(upA);
    seg(0, 0, 0, 34, 6, 5, dark2); seg(0, 4, 0, 30, 5, 4, panel);
    ctx.translate(0, 34); joint(0, 0, 5); ctx.rotate(loA);
    seg(0, 0, 0, 30, 4.5, 3.5, dark2); seg(0, 3, 0, 27, 3.6, 2.8, panel);
    ctx.translate(0, 30); ctx.fillStyle = dark; ctx.beginPath(); ctx.roundRect(-4.5, -1, 9, 10, 2); ctx.fill(); // 手のひら
    for (let f = 0; f < 4; f++) { const fx = -4 + f * 2.6, cur = fingers; ctx.strokeStyle = dark; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx, 8); ctx.lineTo(fx + cur * 1.5, 13); ctx.lineTo(fx + cur * 3, 15.5); ctx.stroke(); }
    ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-sd * 4.5, 2); ctx.lineTo(-sd * 7, 6 + fingers * 2); ctx.stroke(); // 親指
    ctx.restore();
  };
  // 作業中は右腕（画面では右側）をベッドや水槽へ伸ばす
  const reachU = busy === 3 ? -1.9 + Math.sin(time * 4) * 0.25 : busy === 1 ? -1.4 + Math.sin(time * 6) * 0.15 : busy === 2 ? -1.1 + Math.sin(time * 3) * 0.3 : 0.08 + Math.sin(time * 1.3) * 0.03;
  const reachL = busy ? -0.6 + Math.sin(time * 5) * 0.2 : 0.18;
  arm(-1, -0.1 - sway * 0.02, 0.22, busy ? 0.3 : 0.6);
  arm(1, reachU, reachL, busy ? 1 : 0.6);
  ctx.restore();
}
function drawNet(B) {
  const nb = Math.min(BEDS.length, Math.ceil(S.slots / 4)), aboveB = B.above != null && B.above < nb ? BEDS[B.above] : null;
  if (aboveB) { // 上に棚がある段：棚と棚の間に張った平らな網
    const shelfBottom = aboveB.y + 52, yTop = shelfBottom + 2, yBot = B.y + 6;
    ctx.save(); ctx.beginPath(); ctx.rect(B.x - 2, yTop, B.w + 4, yBot - yTop); ctx.clip();
    ctx.fillStyle = 'rgba(240,245,240,.16)'; ctx.fillRect(B.x - 2, yTop, B.w + 4, yBot - yTop);
    ctx.strokeStyle = 'rgba(250,252,250,.4)'; ctx.lineWidth = 0.6;
    for (let gx = B.x - 60; gx < B.x + B.w + 60; gx += 7) { ctx.beginPath(); ctx.moveTo(gx, yTop); ctx.lineTo(gx + 40, yBot); ctx.moveTo(gx + 40, yTop); ctx.lineTo(gx, yBot); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(250,252,250,.8)'; ctx.lineWidth = 1.4; ctx.strokeRect(B.x - 2, yTop, B.w + 4, yBot - yTop);
    return;
  }
  const top = B.y - (S.plants.slice(0, 4).some(p => p && PLANT[p.sp].type === 'fruit') && B === BEDS[0] ? 200 : 95);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(B.x - 4, B.y + 8);
  ctx.bezierCurveTo(B.x - 4, top, B.x + B.w + 4, top, B.x + B.w + 4, B.y + 8); ctx.closePath();
  ctx.fillStyle = 'rgba(240,245,240,.18)'; ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(250,252,250,.45)'; ctx.lineWidth = 0.7;
  for (let gx = B.x - 200; gx < B.x + B.w + 200; gx += 7) { ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx + 120, B.y + 10); ctx.moveTo(gx + 120, top); ctx.lineTo(gx, B.y + 10); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(250,252,250,.8)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(B.x - 4, B.y + 8); ctx.bezierCurveTo(B.x - 4, top, B.x + B.w + 4, top, B.x + B.w + 4, B.y + 8); ctx.stroke();
  for (const fx of [0.25, 0.5, 0.75]) { // 支柱
    const px = B.x + B.w * fx; ctx.strokeStyle = 'rgba(220,225,220,.6)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, B.y + 8); ctx.lineTo(px, top + (B.y - top) * 0.25 * Math.abs(fx - 0.5) * 4 + 2); ctx.stroke();
  }
}
function pestsDots(cx, cy, p, rx, ry) {
  if (p.pest <= 0.03) return;
  const t = performance.now() / 1000, pest = p.pest;
  // ベタベタの甘露とすす病（ひどいとき）
  if (pest > 0.45) {
    ctx.fillStyle = `rgba(40,40,30,${Math.min(0.35, (pest - 0.45) * 0.7)})`;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(cx + Math.sin(i * 4.1) * rx * 0.8, cy + Math.cos(i * 2.7) * ry * 0.8, 6, 3, i, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 8; i++) { const gl = (Math.sin(t * 2 + i * 3) + 1) / 2; if (gl > 0.7) ctx.fillRect(cx + Math.sin(i * 5.3) * rx, cy + Math.cos(i * 3.1) * ry, 1.6, 1.6); }
  }
  // 群れ：茎や葉の付け根に固まって、少しずつ動く
  const n = Math.ceil(pest * 110);
  const cols = ['#e3ee6a', '#f0e35a', '#cfe85a', '#b9d64a', '#2f3a22'];
  if (pest > 0.25) { ctx.fillStyle = `rgba(220,210,90,${Math.min(0.4, pest * 0.45)})`; for (let c = 0; c < 5; c++) { const ang = c * 1.26 + 0.4; ctx.beginPath(); ctx.ellipse(cx + Math.cos(ang) * rx * 0.7, cy + Math.sin(ang) * ry * 0.75, 10, 7, ang, 0, 7); ctx.fill(); } } // 吸われて黄ばむ
  for (let i = 0; i < n; i++) {
    const cl = i % 5, ang = cl * 1.26 + 0.4, crx = Math.cos(ang) * rx * 0.7, cry = Math.sin(ang) * ry * 0.75;
    const r = Math.sqrt((i / 5 % 22) / 22) * 9, a2 = i * 2.39996;
    const x = cx + crx + Math.cos(a2) * r + Math.sin(t * 0.6 + i) * 0.6, y = cy + cry + Math.sin(a2) * r * 0.8;
    const big = i % 7 === 0 ? 1.4 : 1, mummy = S.predator > 0 && i % 5 === 0;
    const bc = mummy ? '#c9a46a' : cols[i % 9 === 0 ? 4 : i % 4];
    const rg = ctx.createRadialGradient(x - 0.8 * big, y - 0.6 * big, 0.3, x, y, 2.6 * big); rg.addColorStop(0, lerpC(bc, '#ffffff', 0.45)); rg.addColorStop(1, bc);
    ctx.fillStyle = rg; ctx.strokeStyle = mummy ? 'rgba(90,60,20,.8)' : 'rgba(40,50,20,.75)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.ellipse(x, y, 2.6 * big, (mummy ? 2.2 : 1.8) * big, a2, 0, 7); ctx.fill(); ctx.stroke();
    if (mummy && i % 10 === 0) { ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(x - Math.cos(a2) * 1.6, y - Math.sin(a2) * 1.2, 0.9, 0, 7); ctx.fill(); } // ハチが出た穴
    if (big > 1 && !mummy) { // 脚と触角
      ctx.strokeStyle = 'rgba(30,40,15,.7)'; ctx.lineWidth = 0.45;
      for (let l = -1; l <= 1; l++) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a2 + 1.57) * 2 + Math.cos(a2) * l * 1.6, y + Math.sin(a2 + 1.57) * 1.6 + Math.sin(a2) * l * 1.2); ctx.lineTo(x + Math.cos(a2 + 1.57) * 4.2 + Math.cos(a2) * l * 2.4, y + Math.sin(a2 + 1.57) * 3.4 + Math.sin(a2) * l * 1.8); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a2) * 3.4, y + Math.sin(a2) * 2.4); ctx.lineTo(x + Math.cos(a2 + 0.5) * 6.5, y + Math.sin(a2 + 0.5) * 5); ctx.moveTo(x + Math.cos(a2) * 3.4, y + Math.sin(a2) * 2.4); ctx.lineTo(x + Math.cos(a2 - 0.5) * 6.5, y + Math.sin(a2 - 0.5) * 5); ctx.stroke();
    }
    if (i % 3 === 0) { ctx.fillStyle = 'rgba(20,30,10,.6)'; ctx.fillRect(x + Math.cos(a2) * 1.6, y + Math.sin(a2) * 1.1, 0.9, 0.9); }
  }
  // 羽のあるアブラムシ（有翅虫）：緑の洋ナシ形の体に、黒い頭と胸、体より長い透明な羽
  if (pest > 0.35) {
    const m = Math.ceil((pest - 0.35) * 12);
    for (let i = 0; i < m; i++) {
      const fx = cx + Math.sin(t * (0.35 + i * 0.07) + i * 2) * (rx + 12), fy = cy - ry - 4 + Math.cos(t * (0.5 + i * 0.06) + i) * (ry * 0.5 + 5);
      const dir = Math.cos(t * (0.35 + i * 0.07) + i * 2) >= 0 ? 1 : -1, flap = Math.sin(t * 18 + i) * 0.18;
      ctx.save(); ctx.translate(fx, fy); ctx.scale(dir * 1.25, 1.25);
      // 羽（左右2枚ずつ、斜め後ろに長く）
      ctx.fillStyle = 'rgba(235,245,245,.55)'; ctx.strokeStyle = 'rgba(80,90,90,.6)'; ctx.lineWidth = 0.35;
      for (const s of [-1, 1]) { ctx.save(); ctx.rotate(-0.35 + s * 0.12 + flap * s); ctx.beginPath(); ctx.ellipse(-4.2, -2.2, 4.6, 1.5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-0.5, -1.5); ctx.lineTo(-7.5, -2.6); ctx.stroke(); ctx.restore(); }
      // 体（洋ナシ形の腹は緑、頭と胸は黒っぽい）
      ctx.fillStyle = '#9cc63a'; ctx.beginPath(); ctx.ellipse(-1.6, 0.4, 2.4, 1.7, 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#2e3a1e'; ctx.beginPath(); ctx.ellipse(1.1, -0.2, 1.4, 1.1, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(2.6, -0.4, 0.8, 0, 7); ctx.fill();
      // 角状管（おしりの2本の突起）と触角
      ctx.strokeStyle = '#2e3a1e'; ctx.lineWidth = 0.45;
      ctx.beginPath(); ctx.moveTo(-3.2, 0.2); ctx.lineTo(-4.4, -0.8); ctx.moveTo(-3.1, 0.8); ctx.lineTo(-4.3, 0.4);
      ctx.moveTo(3, -0.8); ctx.quadraticCurveTo(5, -3.5, 6.5, -3); ctx.moveTo(3, -0.6); ctx.quadraticCurveTo(5.2, -2, 6.8, -1.2); ctx.stroke();
      ctx.restore();
    }
  }
  // 天敵のアブラバチ：株のまわりを小さく飛び回る
  if (S.predator > 0 && pest > 0.05) {
    for (let i = 0; i < 2; i++) {
      const wx = cx + Math.sin(t * (1.3 + i * 0.4) + i * 2.1) * (rx + 10), wy2 = cy - ry * 0.3 + Math.cos(t * (1.7 + i * 0.3) + i) * (ry * 0.7 + 6);
      ctx.fillStyle = `rgba(230,240,245,${0.5 + 0.4 * Math.sin(t * 50 + i)})`; ctx.beginPath(); ctx.ellipse(wx - 1.5, wy2 - 1.5, 2.6, 1, -0.5, 0, 7); ctx.ellipse(wx + 1.5, wy2 - 1.5, 2.6, 1, 0.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.ellipse(wx, wy2, 2.2, 0.9, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(wx + 2.2, wy2 - 0.3, 0.8, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2a2420'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(wx + 2.6, wy2 - 0.6); ctx.lineTo(wx + 5.5, wy2 - 2.6); ctx.moveTo(wx + 2.6, wy2 - 0.6); ctx.lineTo(wx + 5.8, wy2 - 1.2); ctx.stroke();
    }
  }
}

window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
