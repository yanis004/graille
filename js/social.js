'use strict';
/* =====================================================================
   Graille social : profils publics, abonnements, commentaires,
   notifications, classement du mois et liens à partager.

   Chargé après cloud.js et avant app.js : ce fichier ne fait que déclarer.
   Rien ne tourne au chargement, tout est appelé plus tard par app.js.
   ===================================================================== */

/* ---------- qui est qui ---------- */
const people = () => S.people || [];
const follows = () => S.follows || [];
const comments = () => S.comments || [];
/* le pseudo affiché : le tien tel que tu l'as écrit, celui des autres protégé (voir other() dans cloud.js) */
const dn = x => x.id === S.uid ? S.me.pseudo : other(x.p);
const personById = id => people().find(x => x.id === id);
const nameOf = id => id && id === S.uid ? S.me.pseudo : personById(id) ? dn(personById(id)) : 'un grailleur';
const idOf = p => (S.uid && p === S.me.pseudo) ? S.uid : people().find(x => dn(x) === p)?.id || null;
const logsBy = p => S.logs.filter(l => who(l) === p);
const listsBy = p => S.lists.filter(x => (x.owner === 'moi' ? S.me.pseudo : x.owner) === p);
const followers = id => follows().filter(f => f.b === id);
const followingOf = id => follows().filter(f => f.a === id);
const iFollow = id => !!S.uid && follows().some(f => f.a === S.uid && f.b === id);
const cmtsOf = rv => comments().filter(c => c.rv === rv);
/* la couleur d'un grailleur : la sauce de sa moyenne */
const ringOf = p => sauce(mean(logsBy(p).map(l => l.note).filter(Boolean)))?.c || '';
const avOf = (p, cls = '') => av(p, cls, ringOf(p));
function ago(t) {
  const d = new Date(t); if (isNaN(d)) return '';
  const s = (Date.now() - d) / 1000;
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 172800) return 'hier';
  if (s < 604800) return `il y a ${Math.floor(s / 86400)} j`;
  return dfmt(iso(d));
}
const since = t => { const d = new Date(t); return isNaN(d) ? '' : `Membre depuis ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
/* une seule fenêtre sociale à la fois : on remplace au lieu d'empiler */
function only(dl) { document.querySelectorAll('dialog[open]').forEach(d => { if (d !== dl) d.close(); }); }

/* ---------- profil public ---------- */
let curU = null, uMore = 8, uFL = '';
function openUser(p) {
  if (!p) return;
  if (p !== curU) { uMore = 8; uFL = ''; }
  curU = p; only($('dU')); drawUser();
  if (!$('dU').open) $('dU').showModal();
  $('dU').scrollTop = 0;
}
function followBtn(id) {
  const on = iFollow(id);
  return `<button class="${on ? 'ghost' : 'cta'} fol" data-follow="${esc(id)}" aria-pressed="${on}">${on ? 'Abonné' : 'Suivre'}</button>`;
}
function drawUser() {
  const p = curU, id = idOf(p), x = id && personById(id), me = p === S.me.pseudo;
  const L = logsBy(p);
  if (!L.length && !x && !me) { $('dU').close(); toast('Ce grailleur n’existe plus'); return; }
  const notes = L.map(l => l.note).filter(Boolean), m = mean(notes), s = sauce(m), P = persona(L);
  const top = (me ? S.me.top : x?.top || []).map(i => i && resto(i)).filter(Boolean);
  const own = new Set(me ? S.me.badges || [] : x?.badges || []), bd = BADGES.filter(b => own.has(b.id));
  const nFer = id ? followers(id).length : 0, nIng = id ? followingOf(id).length : 0;
  const R = [...L].sort((a, b) => b.date.localeCompare(a.date)), Ls = listsBy(p);
  const sub = [x?.since ? since(x.since) : '', L.length ? P.title : ''].filter(Boolean);
  $('uT').textContent = p;
  $('uB').innerHTML = `<div class="uh">${av(p, 'xl', s ? s.c : '')}<div class="uhi">
      <h3>${esc(p)}</h3>
      ${sub.length ? `<div class="mute small">${sub.map(esc).join(' · ')}</div>` : ''}
      ${CLOUD && id ? `<div class="ufo"><button class="tl" data-ufl="ers" aria-pressed="${uFL === 'ers'}"><b>${nFer}</b> abonné${nFer > 1 ? 's' : ''}</button><button class="tl" data-ufl="ing" aria-pressed="${uFL === 'ing'}"><b>${nIng}</b> abonnement${nIng > 1 ? 's' : ''}</button></div>` : ''}
      <div class="act">${me ? '<button class="ghost" data-gome>Modifier mon profil</button>' : CLOUD && id ? followBtn(id) : ''}${!CLOUD || id ? `<button class="ghost" data-link="u/${esc(encodeURIComponent(p))}" data-lt="${esc(p)} sur Graille">Partager</button>` : ''}</div>
    </div></div>
    ${uFL ? `<div class="ufl">${peopleChips(uFL === 'ers' ? followers(id).map(f => f.a) : followingOf(id).map(f => f.b), uFL === 'ers' ? 'Pas encore d’abonné.' : 'Ne suit personne pour l’instant.')}</div>` : ''}
    <div class="stats">${statRow([[L.length, 'repas'], [new Set(L.map(l => l.rid)).size, 'restos différents'], [fmt(m), 'moyenne', m], [L.filter(l => l.like).length, 'coups de cœur']])}</div>
    ${P.traits.length && L.length ? `<div class="trs">${P.traits.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    <h4>Top 4</h4>${top.length ? `<div class="t4 ut4">${top.map(r => `<div class="slot">${sw(r)}</div>`).join('')}</div>` : '<p class="mute small">Pas encore de top 4.</p>'}
    <div class="two">
      <div><h4>Répartition</h4>${hist(notes)}</div>
      <div><h4>Badges <span class="mute small">${bd.length} sur ${BADGES.length}</span></h4>${bd.length ? `<div class="umd">${bd.map(b => { const c = SAUCES[b.t].c; return `<span class="md" style="--s:${c};--si:${ink(c)}" title="${esc(b.n)} : ${esc(b.d)}" aria-label="${esc(b.n)}">${b.g}</span>`; }).join('')}</div>` : '<p class="mute small">Pas encore de badge.</p>'}</div>
    </div>
    <h4>Critiques</h4>
    <div class="ufd">${R.slice(0, uMore).map(l => rev(l, true)).join('') || '<p class="mute">Pas encore de repas noté.</p>'}</div>
    ${R.length > uMore ? `<button class="ghost umore" data-umore>Voir plus (${R.length - uMore})</button>` : ''}
    ${Ls.length ? `<h4 class="ulh">Listes</h4><div class="lists">${Ls.map(listCard).join('')}</div>` : ''}`;
}
function peopleChips(ids, empty) {
  const N = ids.map(nameOf);
  return N.length ? N.map(n => `<button class="chip pch" data-u="${esc(n)}">${avOf(n)}${esc(n)}</button>`).join('') : `<p class="mute small">${empty}</p>`;
}

/* ---------- s'abonner ---------- */
function toggleFollow(id, btn) {
  if (!CLOUD || !id || id === S.uid) return;
  if (needAuth('Connecte-toi pour suivre ce grailleur', () => openUser(nameOf(id)))) return;
  S.follows ||= [];
  const i = S.follows.findIndex(f => f.a === S.uid && f.b === id), on = i < 0;
  if (on) S.follows.push({ a: S.uid, b: id, at: new Date().toISOString() }); else S.follows.splice(i, 1);
  save(); cFollow(id, on); renderAll();
  if (on) { buzz(10); if (btn) { const [x, y] = centerOf(btn); burst(x, y, { colors: [ringOf(nameOf(id)) || '#f28a2e', ...SEEDS], n: 10, spread: 50, host: btn.closest('dialog') }); } }
  toast(on ? `Tu suis ${nameOf(id)}` : `Tu ne suis plus ${nameOf(id)}`);
}

/* ---------- commentaires ---------- */
let curC = null;
function openCmts(id) {
  if (!S.logs.some(l => l.id === id)) return;
  curC = id; only($('dC')); drawCmts();
  if (!$('dC').open) $('dC').showModal();
  if (matchMedia('(hover:hover)').matches && ME) setTimeout(() => $('cmt').focus(), 80);
}
function drawCmts() {
  const l = S.logs.find(x => x.id === curC);
  if (!l) { $('dC').close(); return; }
  const C = cmtsOf(curC).sort((a, b) => a.at.localeCompare(b.at)), mod = ADMIN || l.user === 'moi';
  $('cT').textContent = C.length ? plural(C.length, 'commentaire') : 'Commentaires';
  $('cB').innerHTML = rev(l, true);
  $('cL').innerHTML = C.map(c => { const n = nameOf(c.u), mineC = c.u === S.uid; return `<div class="cm${mineC ? ' me' : ''}" id="cm-${esc(c.id)}"><button class="tl who" data-u="${esc(n)}" tabindex="-1" aria-hidden="true">${avOf(n)}</button><div><div class="cmh"><button class="tl who" data-u="${esc(n)}"><b>${esc(n)}</b></button><span class="mute small">${ago(c.at)}</span>${ME && (mineC || mod) ? `<button class="lk cdel" data-cdel="${esc(c.id)}" aria-label="Effacer ce commentaire" title="Effacer">×</button>` : ''}</div><p>${esc(c.txt)}</p></div></div>`; }).join('') || '<p class="mute small cm0">Pas encore de commentaire. Lance la discussion.</p>';
  $('cmlink').dataset.link = 'c/' + encodeURIComponent(curC);
}
function sendCmt(e) {
  e.preventDefault();
  const txt = $('cmt').value.trim().slice(0, 500), rv = curC;
  if (!txt || !rv) { $('cmt').focus(); return; }
  if (needAuth('Connecte-toi pour commenter', () => openCmts(rv))) return;
  const c = { id: 'c' + uid(), rv, u: S.uid, txt, at: new Date().toISOString() };
  (S.comments ||= []).push(c); save();
  $('cmt').value = ''; cmtSize();
  cComment(c); renderAll(); buzz(8);
  requestAnimationFrame(() => { const el = $('cm-' + c.id); if (el) { el.classList.add('new'); el.scrollIntoView({ block: 'nearest', behavior: RM.matches ? 'auto' : 'smooth' }); } });
}
function delCmt(id) {
  const i = comments().findIndex(c => c.id === id); if (i < 0) return;
  const [gone] = S.comments.splice(i, 1); save(); cDelComment(id); renderAll();
  toast('Commentaire effacé', gone.u === S.uid ? () => { S.comments.splice(i, 0, gone); save(); cComment(gone); renderAll(); } : null);
}
/* la zone de texte grandit avec le message */
function cmtSize() {
  const t = $('cmt'); t.style.height = 'auto';
  const h = t.scrollHeight + t.offsetHeight - t.clientHeight;
  t.style.height = Math.min(h, 160) + 'px'; t.style.overflowY = h > 160 ? 'auto' : 'hidden';
  $('cmgo').disabled = !t.value.trim();
}

/* ---------- notifications ---------- */
const NSK = 'graille_nseen';
const seenAt = () => { try { return (JSON.parse(localStorage.getItem(NSK)) || {})[S.uid] || ''; } catch (e) { return ''; } };
function markSeen() { try { const o = JSON.parse(localStorage.getItem(NSK)) || {}; o[S.uid] = new Date().toISOString(); localStorage.setItem(NSK, JSON.stringify(o)); } catch (e) {} }
function notifs() {
  if (!CLOUD || !S.uid) return [];
  const me = S.uid, lg = id => S.logs.find(l => l.id === id), N = [];
  const mineIds = new Set(mine().map(l => l.id)), first = new Map();
  comments().filter(c => c.u === me).forEach(c => { if (!first.has(c.rv) || c.at < first.get(c.rv)) first.set(c.rv, c.at); });
  for (const f of followers(me)) N.push({ at: f.at, u: f.a, k: 'fol', t: 's’est abonné à toi' });
  for (const k of S.nlk || []) { const l = lg(k.rv), r = l && resto(l.rid); if (r) N.push({ at: k.at, u: k.u, k: 'like', rv: k.rv, t: `a aimé ton avis sur ${r.nom}` }); }
  for (const k of S.nll || []) { const x = S.lists.find(y => y.id === k.l); if (x) N.push({ at: k.at, u: k.u, k: 'list', l: k.l, t: `a aimé ta liste « ${x.nom} »` }); }
  for (const c of comments()) {
    if (c.u === me) continue;
    const l = lg(c.rv), r = l && resto(l.rid); if (!r) continue;
    if (mineIds.has(c.rv)) N.push({ at: c.at, u: c.u, k: 'cmt', rv: c.rv, t: `a commenté ton avis sur ${r.nom}`, q: c.txt });
    else if (first.has(c.rv) && c.at > first.get(c.rv)) N.push({ at: c.at, u: c.u, k: 'cmt', rv: c.rv, t: `a aussi commenté l’avis de ${who(l)} sur ${r.nom}`, q: c.txt });
  }
  return N.filter(n => n.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 60);
}
let NL = [];
function paintBell() {
  const b = $('bell'); if (!b) return;
  b.hidden = !(CLOUD && ME);
  if (b.hidden) return;
  const s = seenAt(), n = notifs().filter(x => x.at > s).length;
  $('belln').textContent = n > 9 ? '9+' : n; $('belln').hidden = !n;
  b.setAttribute('aria-label', n ? `Notifications, ${plural(n, 'nouveauté')}` : 'Notifications');
  b.classList.toggle('ring', !!n);
}
function openNotifs() {
  if (!ME) return;
  const s = seenAt(); NL = notifs();
  $('nB').innerHTML = NL.length ? NL.map((x, i) => { const n = nameOf(x.u); return `<button class="nt${x.at > s ? ' new' : ''}" data-nk="${i}">${avOf(n)}<span><span><b>${esc(n)}</b> ${esc(x.t)}</span>${x.q ? `<span class="nq">« ${esc(x.q.length > 90 ? x.q.slice(0, 88) + '…' : x.q)} »</span>` : ''}<span class="mute small">${ago(x.at)}</span></span><i class="nk ${x.k}" aria-hidden="true"></i></button>`; }).join('')
    : '<div class="n0"><p><b>Rien de neuf pour l’instant.</b></p><p class="mute small">Les j’aime, les commentaires et tes nouveaux abonnés arrivent ici.</p></div>';
  only($('dNo')); if (!$('dNo').open) $('dNo').showModal();
  markSeen(); paintBell();
}
function goNotif(i) {
  const x = NL[i]; if (!x) return;
  $('dNo').close();
  if (x.k === 'fol') openUser(nameOf(x.u)); else if (x.k === 'list') openList(x.l); else openCmts(x.rv);
}

/* ---------- les grailleurs du mois ---------- */
let ldSig = '';
function renderLeaders() {
  const d = new Date(); d.setDate(d.getDate() - 30);
  const c = iso(d); let L = S.logs.filter(l => l.date >= c), all = false;
  if (!L.length) { L = S.logs; all = true; }
  const by = new Map();
  L.forEach(l => { const p = who(l), e = by.get(p) || { p, n: 0, notes: [], r: new Set() }; e.n++; if (l.note) e.notes.push(l.note); e.r.add(l.rid); by.set(p, e); });
  const T = [...by.values()].sort((a, b) => b.n - a.n || b.r.size - a.r.size || a.p.localeCompare(b.p, 'fr')).slice(0, 5);
  const h = T.length ? T.map((e, i) => { const m = mean(e.notes), s = sauce(m), id = idOf(e.p), me = e.p === S.me.pseudo; return `<li style="--i:${i}"><button class="ldc" data-u="${esc(e.p)}" style="--s:${s ? s.c : 'var(--line)'}"><span class="ldr">${i + 1}</span>${av(e.p, 'lg', s ? s.c : '')}<span class="ldt"><b>${esc(e.p)}${me ? ' <span class="mute">(toi)</span>' : ''}</b><span class="small mute">${plural(e.n, 'repas')} · ${plural(e.r.size, 'resto')}</span>${m ? `<span class="ldm">${chip(m)}</span>` : ''}</span></button>${CLOUD && id && !me ? followMini(id) : ''}</li>`; }).join('')
    : '<li class="emp3">Personne n’a encore graillé. <button class="tl" data-log>Prends la première place</button></li>';
  $('ldbs').textContent = all ? 'Les plus gros grailleurs depuis le début.' : 'Ceux qui ont le plus graillé ces 30 derniers jours.';
  if (h !== ldSig) { ldSig = h; $('ldb').innerHTML = h; }
}
const followMini = id => { const on = iFollow(id); return `<button class="fmi" data-follow="${esc(id)}" aria-pressed="${on}" aria-label="${on ? 'Ne plus suivre' : 'Suivre'} ${esc(nameOf(id))}" title="${on ? 'Abonné' : 'Suivre'}">${on ? '✓' : '+'}</button>`; };

/* ---------- fil : tout le monde ou mes abonnements ---------- */
let FEEDM = 'all';
function feedLogs() {
  const on = CLOUD && !!ME;
  $('ffm').hidden = !on; if (!on) FEEDM = 'all';
  document.querySelectorAll('[data-ff]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ff === FEEDM));
  let L = S.logs.filter(l => l.txt);
  if (FEEDM === 'fol') { const f = new Set(followingOf(S.uid).map(x => x.b)); L = S.logs.filter(l => f.has(l.u)); }
  return L;
}
const feedEmpty = () => FEEDM === 'fol'
  ? (followingOf(S.uid).length ? '<p class="mute emp3">Les grailleurs que tu suis n’ont encore rien noté.</p>' : '<p class="mute emp3">Tu ne suis personne pour l’instant. Clique sur un pseudo, ou trouve des grailleurs dans le classement juste en dessous.</p>')
  : '<p class="mute emp3">Pas encore de critique. <button class="tl" data-log>Écris la première</button></p>';

/* ---------- ton profil, version publique ---------- */
function socialLine() {
  if (!CLOUD || !S.uid) return '';
  const a = followers(S.uid).length, b = followingOf(S.uid).length;
  return `<button class="ghost" data-u="${esc(S.me.pseudo)}">Voir mon profil public</button><span class="mute small">${plural(a, 'abonné')} · ${plural(b, 'abonnement')}</span>`;
}

/* ---------- liens à partager : #u/pseudo, #r/resto, #l/liste, #c/avis ---------- */
let LASTV = 'accueil', PEND = null;
function deepLink() {
  const m = /^#([urlc])\/(.+)$/.exec(location.hash); if (!m) return false;
  let v = m[2]; try { v = decodeURIComponent(v); } catch (e) {}
  history.replaceState(null, '', location.pathname + location.search + '#' + LASTV);
  PEND = [m[1], v]; setTimeout(tryDeep, 0);
  return true;
}
function tryDeep() {
  if (!PEND) return;
  const [k, v] = PEND;
  const ok = k === 'u' ? (logsBy(v).length || idOf(v)) : k === 'r' ? resto(v) : k === 'l' ? S.lists.some(x => x.id === v) : S.logs.some(l => l.id === v);
  /* lien ouvert avant la première lecture de la base : on attend */
  if (!ok && CLOUD && !lastPull && sb) return;
  PEND = null;
  if (!ok) { toast('Ce lien ne mène plus nulle part'); return; }
  if (k === 'u') openUser(v); else if (k === 'c') openCmts(v);
  else { only(null); k === 'r' ? openResto(v) : openList(v); }
}
async function shareLink(path, title) {
  const url = location.origin + location.pathname + '#' + path;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ title: title || 'Graille', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Lien copié'); }
  catch (e) { toast(url); }
}

/* ---------- clics ---------- */
/* en capture : un resto ou une liste ouvert depuis une fenêtre sociale la referme d'abord */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-r],[data-list]');
  if (t && t.closest('#dU,#dC,#dNo')) only(null);
}, true);
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if ('u' in d) { e.preventDefault(); openUser(d.u); return; }
  if ('follow' in d) { toggleFollow(d.follow, t); return; }
  if ('cmt' in d) { if (t.closest('#dC') && d.cmt === curC) { $('cmt').focus(); return; } openCmts(d.cmt); return; }
  if ('cdel' in d) { delCmt(d.cdel); return; }
  if ('ufl' in d) { uFL = uFL === d.ufl ? '' : d.ufl; drawUser(); return; }
  if ('umore' in d) { uMore += 12; drawUser(); return; }
  if ('gome' in d) { only(null); go('profil'); return; }
  if ('link' in d) { shareLink(d.link, d.lt); return; }
  if ('notif' in d) { openNotifs(); return; }
  if ('nk' in d) { goNotif(+d.nk); return; }
  if ('ff' in d) { if (FEEDM === d.ff) return; FEEDM = d.ff; vt(renderHome); return; }
});
document.addEventListener('submit', e => { if (e.target.id === 'fCm') sendCmt(e); });
document.addEventListener('input', e => { if (e.target.id === 'cmt') cmtSize(); });
document.addEventListener('keydown', e => {
  /* Entrée envoie, Maj + Entrée passe à la ligne */
  if (e.target.id === 'cmt' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('fCm').requestSubmit(); }
});
