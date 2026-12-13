// ===== そぎ落とし（2026-12-07 相談の決定）：お店の整理・問題で時計を止める・留守の巻き戻し・BSFの場面 =====
// ---- お店：おすすめ廃止・一般名・1行説明・本編/練習で品ぞろえを変える ----
const SHOP_NM = {
  air: ['エアポンプ 小', 'エア 1.5L/分。水槽1本ぶん'], air7: ['エアポンプ 中', 'エア 3.5L/分。90cmに十分'], lp40: ['エアポンプ 大', 'エア 40L/分。屋外タンク用'],
  airstone: ['エアストーン', '泡の出口を1つ増やす（最大3）'], heater: ['ヒーター', '水を温める。温度は −＋ で'], pump: ['水中ポンプ', '壊れたら買い直す。出力は −＋ で'], circ: ['サーキュレーター', '葉に風を当てて蒸れを防ぐ'],
  fan: ['冷却ファン', '水面に風を当てて冷やす'], siphon: ['底の掃除ホース', '底のフンを水ごと吸い出す'], timer: ['コンセントタイマー', 'LEDを決まった時間だけ点ける'],
  led: ['植物育成LED', '日照不足を補う'], shell: ['牡蠣殻', '入れておくとpHが下がりにくい'], phmeter: ['デジタルpH計', 'pHをいつでも読める'], dometer: ['溶存酸素計', '水の酸素をいつでも読める'],
  thermo: ['ガラス水温計', '安い。目盛りを読む'], thermod: ['デジタル水温計', '水温を数字で読む'], scope: ['顕微鏡', '培地の菌をのぞく（想像図）'],
  ato: ['自動給水バルブ', '減った水を自動で足す'], shade: ['遮光シート', '水槽の苔を減らす'], uv: ['UV殺菌灯', 'アオコと白濁を減らす'],
  vallis: ['水草（細い葉）', '魚の隠れ場所になる'], anubias: ['水草（丸い葉）', '魚の隠れ場所になる'], cover: ['流木', '魚の隠れ家になる'],
  pollinator: ['電動受粉器', 'トマトの実つきを助ける'],
  wellcool: ['井戸水クーラー', '地下水で冷やす。冷たさは土地しだい'], curtain: ['保温カーテン', '夜だけ閉じて暖房代を減らす'], heatpump: ['ヒートポンプ加温機', '水を温める電気が3分の1ほどに'],
  bedled: ['育成LED（ベッド1台）', '150W・タイマー付き。冬の光を補う。付けたベッドだけ'],
  feed: ['餌 200g', '浮く餌'], feed2: ['餌 2kg', '浮く餌'], feed10k: ['餌 10kg', '浮く餌・業務用'], feedfe: ['鉄入りの餌 500g', '鉄を少し足せる浮く餌'],
  strip: ['試験紙 25枚', 'pH・KH・亜硝酸・硝酸'], nh3: ['アンモニア試薬', '約20回分'], fetest: ['鉄の試薬', '約20回分'],
  k2co3: ['炭酸カリウム 500g', 'pHとKHを上げる'], k2co3big: ['炭酸カリウム 5kg', 'pHとKHを上げる・本編向け'], lime: ['消石灰 2kg', 'KHとカルシウム。効きが強い'], limebig: ['消石灰 20kg', 'KHとカルシウム。本編向け'], shellbig: ['牡蠣殻 10kg', '入れておくとpHが下がりにくい'], fe: ['鉄キレート', '水に溶かして鉄を足す'], spray: ['鉄の葉面散布液', '葉に吹きかける。約20回'],
  nails: ['鉄釘', '沈めると少しずつ鉄が出る'], dechlor: ['カルキ抜き', '水換えに使う。30回分'], starter: ['バクテリアの素', '立ち上げを早める'],
  goldfish: ['金魚 1匹', '約5g'], goldfish5: ['金魚 5匹', 'オスメス混合・約5g'], tilapia5: ['ティラピア稚魚 5匹', 'オスメス混合・約3g'], tilapiaM: ['ティラピア稚魚 5匹', 'オスだけ・増えない'],
  tilapia10: ['ティラピア稚魚 10匹', '約3g。暖かい水が好き'], trout10: ['ニジマス稚魚 10匹', '約30g（中くらいまで育てたもの）。冷たい水が好き'], catfish10: ['ナマズ稚魚 10匹', '約4g。丈夫'],
  bed: ['栽培ベッド増設', '苗4株ぶん増える'], tank120: ['120cm水槽', '約240Lに引越し'],
};
const SHOP_OFF = new Set(['tank120', 'feedsink', 'phctl', 'helper', 'robot', 'market', 'restaurant', 'net', 'predator', 'wormbin', 'outdoor', 'feeder', 'pondfeeder']);
const SHOP_MAIN_OFF = new Set(['lime', 'shell', 'k2co3', 'thermo', 'thermod', 'cover', 'vallis', 'anubias', 'heater', 'air', 'air7', 'airstone', 'tank120', 'bed', 'goldfish', 'goldfish5', 'tilapia5', 'tilapiaM', 'shade', 'feed', 'fan', 'led', 'timer']); // 本編のタイマーは育成LEDとセット
const SHOP_PRO_OFF = new Set(['limebig', 'shellbig', 'k2co3big', 'feed10k', 'tilapia10', 'trout10', 'catfish10', 'lp40', 'wellcool', 'curtain', 'heatpump', 'bedled']);
function shopAvail(it) { if (it.soon || SHOP_OFF.has(it.id) || !SHOP_NM[it.id]) return false; return isMain(S) ? !SHOP_MAIN_OFF.has(it.id) : !SHOP_PRO_OFF.has(it.id); }
SHOP_TABS.length = 0; SHOP_TABS.push(['消耗品', '餌と消耗品'], ['機材', '機材'], ['生き物', '魚']);
{ const _h = shopItemHtml; shopItemHtml = function (it) { const n = SHOP_NM[it.id]; if (!n) return _h(it); return _h({ ...it, what: n[0], name: n[1], fish: false, note: '', needRep: 0 }); }; }
shopPane = function () {
  if (!SHOP_TABS.some(t => t[0] === shopTab)) shopTab = '消耗品';
  const tabs = `<div class="tabs" role="tablist">${SHOP_TABS.map(([k, n]) => `<button class="tab" role="tab" data-a="shoptab" data-id="${k}" aria-selected="${shopTab === k}">${n}</button>`).join('')}</div>`;
  const L = SHOP.filter(x => shopAvail(x) && (shopTab === '機材' ? (x.cat === '機材' || x.cat === '拡張') : x.cat === shopTab));
  return tabs + `<div class="shop2">${L.map(shopItemHtml).join('')}</div>`;
};
{ const st = document.createElement('style'); st.textContent = `#cd-vis canvas[hidden]{display:none!important}.shop2 .item{min-height:62px;align-items:center}.shop2 .item .tx b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.shop2 .item .w{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.shop2 .item .w .brand{font-size:inherit;color:inherit;opacity:1}`; document.head.appendChild(st); }
// 古いセーブの片付け（アルバイト・ロボット・自動pH・虫よけを外す。エアの強さは100%に）
function trimMigrate() { if (!S) return; delete S.omakase; if (S.setup) { delete S.setup.auto; delete S.setup.autoOn; } // 外した「おまかせ」の印（2026-12-13） if (S.hold) { S.hold = null; S.spd = 'rt'; } // 前の版の「止まっています」は実時間に直す
  for (const k of ['helper', 'robot', 'phctl', 'net']) if (S.eq[k]) S.eq[k] = false; if (S.eq.wormbin && isMain(S)) S.eq.wormbin = false; if (isMain(S) && !S.bsf) S.bsf = { food: 0, larvae: 0, act: 0 };
  if (isMain(S) && !S.bedLed) { S.bedLed = Array(S.slots || 1).fill(false); if (S.eq.led) S.bedLed[0] = true; } } // 前の版で本編に練習用LEDを買っていたら、ベッド1台ぶんに直す
// ---- 問題が起きたら実時間に落とす（止めはしない。時間はゆっくり流れ続け、決めるのは自分）2026-12-08 ----
function holdOn(msg) {
  setSpeed(RT); save();
  if (!CARDS.on) { toast(msg); return; }
  holdShow(msg);
}
function holdOff() { S.hold = null; save(); const el = document.getElementById('cd-hold'); if (el) el.hidden = true; if (typeof cardsRender === 'function') cardsRender(true); }
let HOLDT = 0;
function holdShow(msg) {
  const el = document.getElementById('cd-hold'); if (!el) return;
  el.textContent = '⚠ ' + msg; // 5秒だけ出す。実時間になったことは速さボタンでも分かる
  el.hidden = false; el.onclick = () => { el.hidden = true; }; clearTimeout(HOLDT); HOLDT = setTimeout(() => { el.hidden = true; }, 5000);
  if (typeof cardsRender === 'function') cardsRender(true);
}
// ---- 留守のあいだの巻き戻し：閉じていた時間ぶん進める。魚は弱っても死なない。問題が出たらそこで巻き戻しをやめて実時間に（最大14日） ----
function catchUp() {
  if (!S || !S.savedAt || S.hold || S.over) return;
  const sec = (Date.now() - S.savedAt) / 1000; if (!(sec > 60)) return;
  const ms = mainSpeed(S.spd), rate = ms ? (ms[0] === 'rt' ? 0 : ms[1]) : S.spd === 'ff2' ? FF2 : S.spd === 'ff' ? FF : isMain(S) ? FF : RT, /* 本編の一時停止中に閉じたら進めない。前の版の名前は1×で */ n = Math.min(24 * 14, Math.floor(sec * rate)); if (n < 1) return;
  const t0 = S.t; let stop = null;
  S.safe = true;
  try { for (let i = 0; i < n; i++) { const before = S.log[0]; tick(S); if (S.log[0] !== before && S.log[0].kind === 'bad') { stop = S.log[0].msg; break; } if (S.fish.some(f => !f.dead && f.hp < 70)) { stop = '魚が弱っています'; break; } if (S._askStop) { S._askStop = false; stop = 'ロボが聞いています'; break; } } }
  finally { S.safe = false; }
  const d = S.t - t0; addLog(S, `留守のあいだ ${d >= 24 ? Math.floor(d / 24) + '日' : ''}${d % 24 ? d % 24 + '時間' : ''}進んだ${stop ? '。問題が出たので実時間にしました' : ''}`, stop ? 'bad' : 'good');
  if (stop) { setSpeed(RT); setTimeout(() => holdShow(stop), 300); }
  save(); renderAll(true);
}
trimMigrate();
try { catchUp(); } catch (e) { console.warn(e); }
addEventListener('pagehide', () => { try { save(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { save(); } catch (e) {} } else { try { catchUp(); } catch (e) {} } });
