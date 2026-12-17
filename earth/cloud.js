// 預かり（2026-12-12）。スマホのブラウザは、別のアプリに切り替えている間に
// このページの localStorage を消すことがある（iPhone の Safari で実際に起きた）。
// 公開ページで開いたときだけ、セーブを Claude 側の「その人だけの置き場所」にも預けておき、
// 開いたときに端末のセーブが無ければ、預けておいたものから戻す。
// 置き場所は data/users/<その人のid>/save（本人以外は読めない）。中身は gzip＋base64 で縮める。
const CLOUD = { db: null, ref: null, ready: false, busy: false, lastAt: 0, note: '' };
async function cloudPack() {
  let stage = null; try { stage = localStorage.getItem('aq-stage'); } catch (e) { }
  const json = JSON.stringify({ S, stage });
  const st = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
  const u = new Uint8Array(await new Response(st).arrayBuffer());
  let bin = ''; for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  return btoa(bin);
}
async function cloudUnpack(z) {
  const bin = atob(z), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
async function cloudPush(force) {
  if (!CLOUD.ready || CLOUD.busy || typeof S !== 'object' || !S || S.v !== 1) return;
  const at = S.savedAt || 0; if (!force && at === CLOUD.lastAt) return;
  CLOUD.busy = true;
  try { const z = await cloudPack(); if (z.length < 240000) { await CLOUD.ref.set({ v: 1, at, z }); CLOUD.lastAt = at; } }
  catch (e) { } finally { CLOUD.busy = false; }
}
async function cloudRestore() {
  let snap = null;
  for (let i = 0; i < 3; i++) { try { snap = await CLOUD.ref.get(); if (!snap.metadata || !snap.metadata.fromCache) break; } catch (e) { snap = null; } await new Promise(r => setTimeout(r, 1500)); }
  if (!snap) return false; // 読めなかった：預け先を上書きしない
  if (snap.exists && !CLOUD_HAD_LOCAL && !(typeof TITLE === 'object' && TITLE.done)) { // 2026-12-17 タイトルから始めたあとは戻さない（預け先の読み込みが数秒遅れて、始めたばかりの新しいゲームを古いデータで上書きしていた）
    try {
      const d = snap.data(); const o = await cloudUnpack(d.z);
      if (o && o.S && o.S.v === 1) {
        S = o.S; if (o.stage) { try { localStorage.setItem('aq-stage', o.stage); } catch (e) { } }
        addLog(S, 'この端末にデータが残っていなかったので、預けておいたデータから戻しました。', 'info');
        try { catchUp(); } catch (e) { }
        save();
        if (typeof TITLE === 'object' && !TITLE.done) { TITLE.pick = null; try { titleOpen(); } catch (e) { } }
        renderAll(true);
      }
    } catch (e) { }
  }
  return true;
}
{
  let tries = 0;
  const hook = () => {
    if (!(window.claude && typeof window.claude.use === 'function')) { if (++tries < 60) setTimeout(hook, 1000); return; }
    Promise.all([window.claude.use('db'), window.claude.use('user')]).then(async ([db, user]) => {
      if (!db || !user) return;
      const uid = await user.id(); if (!uid) return;
      CLOUD.db = db; CLOUD.ref = db.collection('data/users/' + uid).doc('save');
      if (!(await cloudRestore())) return;
      CLOUD.ready = true; cloudPush(true);
    }).catch(() => { });
  };
  hook();
}
setInterval(() => { cloudPush(false); }, 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { try { save(); } catch (e) { } cloudPush(false); } });
window.addEventListener('pagehide', () => { try { save(); } catch (e) { } cloudPush(false); });
