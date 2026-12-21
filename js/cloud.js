/* =====================================================================
   Graille en ligne : comptes, avis partagés et médias, via Supabase.

   La clé « publishable » ci-dessous est faite pour être publique : ce sont
   les règles de la base (supabase/schema.sql) qui protègent les données.
   Ne mets JAMAIS ici la clé « secret » ou « service_role ».
   Vide SUPA.url pour revenir au mode « tout reste dans le navigateur ».
   ===================================================================== */
const SUPA = { url: 'https://yqhqdbynuqfzhjpviwso.supabase.co', key: 'sb_publishable_oPrJWK1b_TUWttsi3-FiBg_2ZirOpDy' };
const CLOUD = !!SUPA.url;
/* adresse publique des fichiers envoyés : seuls les médias qui commencent par là sont acceptés */
const SBM = SUPA.url + '/storage/v1/object/public/media/';
/* l'adresse de contact affichée dans « Confidentialité et mentions légales » (vide : pas affichée) */
const CONTACT = 'graille.app@gmail.com';
/* retour d'un lien « mot de passe oublié » : on le repère avant que Supabase ne lise l'adresse */
const RECOV = /(^|[#&])type=recovery(&|$)/.test(location.hash), LINKERR = (/(^|[#&])error_code=([\w-]+)/.exec(location.hash) || [])[2] || '';
const sb = CLOUD && window.supabase ? window.supabase.createClient(SUPA.url, SUPA.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'graille_auth' } }) : null;
const CKEY = 'graille_c1', MIGK = 'graille_mig';
const PSEUDO = /^[A-Za-z0-9._-]{2,24}$/;
let ME = null;
/* l'espace admin : ADMIN dit si le compte l'est, ADM garde toute la base telle que l'admin la voit */
let ADMIN = false, ADM = null;

/* les messages d'erreur de Supabase, en français */
function cMsg(e) {
  const c = e?.code || '', m = String(e?.message || e || '');
  if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'E-mail ou mot de passe incorrect';
  if (c === 'user_already_exists' || c === 'email_exists' || /already registered/i.test(m)) return 'Un compte existe déjà avec cet e-mail : connecte-toi';
  if (c === 'weak_password' || /password should/i.test(m)) return 'Mot de passe trop court : 6 caractères minimum';
  if (c === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(m)) return 'Cette adresse e-mail n’est pas valide';
  if (/rate limit|too many/i.test(m) || c.startsWith('over_')) return 'Trop d’essais, réessaie dans quelques minutes';
  if (c === '23505') return 'Déjà pris';
  if (c === '42501') return 'pas autorisé';
  if (c === 'same_password') return 'C’est déjà ton mot de passe actuel';
  if (c === 'format') return 'Format pas accepté (photo JPEG, PNG, WebP, GIF ; vidéo MP4, WebM ou MOV)';
  if (/payload too large|exceeded the maximum/i.test(m)) return 'Fichier trop lourd : 50 Mo max';
  if (e instanceof TypeError || /fetch|network/i.test(m)) return 'pas de connexion internet';
  return m.slice(0, 120) || 'erreur inconnue';
}

/* ---------- lire toute la base ---------- */
async function cAll(mk) {
  const out = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await mk().range(i, i + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
const okDate = d => /^\d{4}-\d\d-\d\d$/.test(d) ? d : today();
const okCrit = c => { const o = {}; for (const [k] of CRIT) { const v = Math.round(+c?.[k]); if (v >= 1 && v <= 5) o[k] = v; } return o; };
/* un autre membre qui s'appellerait « moi » ne doit pas passer pour toi */
const other = p => p === 'moi' ? 'moi\u200b' : String(p);
let pulling = null, lastPull = 0, offTold = false;
/* un chargement qui traîne : une lueur passe sous la barre du haut */
const cPull = () => pulling ||= (() => {
  const t = setTimeout(() => document.documentElement.classList.add('sync'), 350);
  return doPull().finally(() => { clearTimeout(t); document.documentElement.classList.remove('sync'); pulling = null; });
})();
async function doPull() {
  if (!sb) return false;
  await CQ.catch(() => {});
  const mid = ME?.id || null;
  try {
    const [R, V, Ls, P, K, E, AD, PP, FW, CM, NK, NL] = await Promise.all([
      /* « * » : la page marche aussi avant que la colonne statut existe */
      cAll(() => sb.from('restos').select('*').order('id')),
      cAll(() => sb.from('reviews_feed').select('id,resto_id,user_id,note,coeur,crit,tags,mode,cmd,prix,txt,date,media,pseudo,likes').order('id')),
      cAll(() => sb.from('lists_feed').select('id,owner,nom,descr,items,pseudo,likes').order('id')),
      mid ? sb.from('profiles').select('pseudo,top,badges').eq('id', mid).maybeSingle().then(x => { if (x.error) throw x.error; return x.data; }) : null,
      mid ? cAll(() => sb.from('review_likes').select('review_id').eq('user_id', mid).order('review_id')) : [],
      mid ? cAll(() => sb.from('envies').select('resto_id,created_at').eq('user_id', mid).order('created_at', { ascending: false })) : [],
      mid ? sb.from('admins').select('user_id').eq('user_id', mid).maybeSingle().then(x => !x.error && !!x.data, () => false) : false,
      /* le côté social : profils publics, abonnements, commentaires (vides tant que la base n'est pas à jour) */
      cAll(() => sb.from('profiles').select('id,pseudo,top,badges,created_at').order('id')).catch(() => []),
      cAll(() => sb.from('follows').select('follower,followee,created_at').order('created_at')).catch(() => []),
      cAll(() => sb.from('comments').select('id,review_id,user_id,txt,created_at').order('created_at')).catch(() => []),
      /* pour les notifications : qui a aimé mes avis et mes listes */
      mid ? cAll(() => sb.from('review_likes').select('review_id,user_id,created_at,reviews!inner(user_id)').eq('reviews.user_id', mid).order('created_at')).catch(() => []) : [],
      mid ? cAll(() => sb.from('list_likes').select('list_id,user_id,created_at,lists!inner(owner)').eq('lists.owner', mid).order('created_at')).catch(() => []) : []
    ]);
    const [Pr, Rp] = AD ? await Promise.all([
      cAll(() => sb.from('profiles').select('id,pseudo,created_at').order('id')).catch(() => []),
      cAll(() => sb.from('reports').select('review_id,user_id,raison,created_at').order('created_at')).catch(() => [])
    ]) : [[], []];
    if ((ME?.id || null) !== mid) return false;
    const liked = new Set(K.map(k => k.review_id)), same = S.uid === mid;
    const all = R.map(r => ({ id: r.id, nom: r.nom, type: CATS[r.type] ? r.type : 'Burger', prix: r.prix, ville: r.ville, by: r.created_by, ...(r.lat != null && r.lon != null ? { lat: +r.lat, lon: +r.lon } : {}), ...(r.osm ? { osm: r.osm } : {}), st: ['attente', 'masque'].includes(r.statut) ? r.statut : 'ok', at: r.created_at || '' }));
    /* le site montre les restos validés, et ceux que tu as proposés tant qu'ils attendent */
    const restos = all.filter(r => r.st === 'ok' || (r.st === 'attente' && r.by === mid)).map(({ at, ...r }) => { if (r.st === 'ok') delete r.st; return r; });
    const ids = new Set(restos.map(r => r.id)), vids = new Set(V.filter(v => ids.has(v.resto_id)).map(v => v.id));
    ADMIN = !!AD;
    ADM = ADMIN ? { restos: all, reviews: V, lists: Ls, members: Pr, reports: Rp, who: new Map(Pr.map(p => [p.id, p.pseudo])) } : null;
    S = {
      v: 2, uid: mid, restos,
      logs: V.filter(v => ids.has(v.resto_id)).map(v => ({ id: v.id, rid: v.resto_id, u: v.user_id, user: v.user_id === mid ? 'moi' : other(v.pseudo), note: Math.min(5, Math.max(0, r2(+v.note || 0))), like: !!v.coeur, crit: okCrit(v.crit), tags: (v.tags || []).filter(t => TAGS.includes(t)), mode: MODES.includes(v.mode) ? v.mode : '', cmd: String(v.cmd || ''), prix: Math.max(0, +v.prix || 0), txt: String(v.txt || ''), date: okDate(v.date), media: cleanMedia(v.media), likes: Math.max(0, (v.likes || 0) - (liked.has(v.id) ? 1 : 0)) })),
      lists: Ls.map(x => ({ id: x.id, o: x.owner, owner: x.owner === mid ? 'moi' : other(x.pseudo), nom: String(x.nom), desc: String(x.descr || ''), items: (x.items || []).filter(i => ids.has(i)), likes: x.likes || 0 })),
      envies: E.map(e => e.resto_id).filter(i => ids.has(i)),
      liked: [...liked],
      /* les badges gagnés ici et pas encore envoyés ne doivent pas se rallumer */
      me: P ? { pseudo: P.pseudo, top: [0, 1, 2, 3].map(i => ids.has(P.top?.[i]) ? P.top[i] : null), badges: [...new Set([...(P.badges || []), ...(same ? S.me.badges || [] : [])])] }
        : same ? S.me : { pseudo: 'toi', top: [null, null, null, null], badges: [] },
      duel: S.duel,
      people: PP.map(p => ({ id: p.id, p: String(p.pseudo), top: (p.top || []).filter(i => ids.has(i)).slice(0, 4), badges: (p.badges || []).map(String), since: p.created_at || '' })),
      follows: FW.map(f => ({ a: f.follower, b: f.followee, at: f.created_at || '' })),
      comments: CM.filter(c => vids.has(c.review_id)).map(c => ({ id: c.id, rv: c.review_id, u: c.user_id, txt: String(c.txt || '').slice(0, 500), at: c.created_at || '' })),
      nlk: NK.filter(k => k.user_id !== mid).map(k => ({ rv: k.review_id, u: k.user_id, at: k.created_at || '' })),
      nll: NL.filter(k => k.user_id !== mid).map(k => ({ l: k.list_id, u: k.user_id, at: k.created_at || '' }))
    };
    save(); lastPull = Date.now(); offTold = false;
    if (location.hash === '#admin') route();
    renderAll(); paintAcct();
    return true;
  } catch (e) {
    console.warn('Graille', e);
    if (!offTold) { offTold = true; toast('Hors ligne : tu vois la dernière version gardée'); }
    return false;
  }
}

/* ---------- écrire : une file, pour que tout parte dans l'ordre ---------- */
let CQ = Promise.resolve();
function cw(fn, what) {
  if (!sb || !ME) return Promise.resolve(false);
  const p = CQ.then(fn).then(r => { if (r?.error) throw r.error; return true; })
    .catch(e => { console.warn('Graille', e); toast(`${what} pas enregistré : ${cMsg(e)}`); setTimeout(cPull, 400); return false; });
  CQ = p; return p;
}
const rowReview = l => ({ id: l.id, resto_id: l.rid, note: l.note || 0, coeur: !!l.like, crit: okCrit(l.crit), tags: (l.tags || []).filter(t => TAGS.includes(t)).slice(0, 10), mode: MODES.includes(l.mode) ? l.mode : '', cmd: String(l.cmd || '').slice(0, 120), prix: Math.min(9999, Math.max(0, +l.prix || 0)), txt: String(l.txt || '').slice(0, 4000), date: okDate(l.date), media: (l.media || []).filter(m => m.url) });
const rmLater = new Map();
function cSaveReview(l) { clearTimeout(rmLater.get(l.id)); rmLater.delete(l.id); return cw(() => sb.from('reviews').upsert(rowReview(l)), 'Avis'); }
function cDelReview(l) {
  const p = cw(() => sb.from('reviews').delete().eq('id', l.id), 'Suppression');
  /* les fichiers partent un peu plus tard, le temps de pouvoir annuler */
  const files = (l.media || []).flatMap(m => [m.url, m.still]).filter(u => u && u.startsWith(SBM + ME?.id + '/')).map(u => u.slice(SBM.length));
  if (files.length) rmLater.set(l.id, setTimeout(() => { rmLater.delete(l.id); sb.storage.from('media').remove(files).catch(() => {}); }, 12000));
  return p;
}
const cLike = (id, on) => cw(() => on ? sb.from('review_likes').upsert({ review_id: id }, { onConflict: 'review_id,user_id', ignoreDuplicates: true }) : sb.from('review_likes').delete().eq('review_id', id).eq('user_id', ME.id), 'J’aime');
const cEnvie = (rid, on) => cw(() => on ? sb.from('envies').upsert({ resto_id: rid }, { onConflict: 'user_id,resto_id', ignoreDuplicates: true }) : sb.from('envies').delete().eq('resto_id', rid).eq('user_id', ME.id), 'Envie');
const cSaveList = x => cw(() => sb.from('lists').upsert({ id: x.id, nom: String(x.nom).slice(0, 80), descr: String(x.desc || '').slice(0, 1000), items: x.items.slice(0, 100) }), 'Liste');
const cDelList = id => cw(() => sb.from('lists').delete().eq('id', id), 'Suppression');
const cFollow = (id, on) => cw(() => on ? sb.from('follows').upsert({ followee: id }, { onConflict: 'follower,followee', ignoreDuplicates: true }) : sb.from('follows').delete().eq('follower', ME.id).eq('followee', id), 'Abonnement');
const cComment = c => cw(() => sb.from('comments').insert({ id: c.id, review_id: c.rv, txt: c.txt }), 'Commentaire');
const cDelComment = id => cw(async () => { const x = await sb.from('comments').delete().eq('id', id).select('id'); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Suppression');
const rowResto = r => ({ id: r.id, nom: String(r.nom).slice(0, 60), type: CATS[r.type] ? r.type : 'Burger', prix: ['€', '€€', '€€€'].includes(r.prix) ? r.prix : '€', ville: String(r.ville || 'Indépendant').slice(0, 40), lat: Number.isFinite(r.lat) ? r.lat : null, lon: Number.isFinite(r.lon) ? r.lon : null, osm: r.osm || null });
/* un resto proposé par un membre attend la validation d'un admin */
const cResto = r => {
  r.by = ME?.id; if (!ADMIN) r.st = 'attente';
  return cw(async () => {
    const x = await sb.from('restos').insert(rowResto(r));
    if (x.error?.code === '23505' && r.osm) { toast('Ce resto a déjà été proposé par un membre : tu pourras le noter dès qu’il sera validé'); if ($('dG').open) $('dG').close(); setTimeout(cPull, 400); return {}; }
    return x;
  }, 'Resto');
};

/* ---------- espace admin (la base refuse tout ça à un compte qui n'est pas admin) ---------- */
const filesOf = media => (media || []).flatMap(m => [m.url, m.still]).filter(u => typeof u === 'string' && u.startsWith(SBM)).map(u => u.slice(SBM.length)).filter(p => /^[\w-]+\/[\w-]+\.[a-z0-9]{2,4}$/.test(p));
const aRm = files => files.length ? sb.storage.from('media').remove(files).catch(() => {}) : null;
function aw(fn, what, ok) { return cw(fn, what).then(r => { if (r && ok) toast(ok); cPull(); return r; }); }
function aSaveResto(r, isNew) {
  const row = { ...rowResto(r), statut: ['ok', 'attente', 'masque'].includes(r.st) ? r.st : 'ok' };
  if (isNew) return aw(() => sb.from('restos').insert(row), 'Enseigne', `${row.nom} ajouté`);
  const { id, ...patch } = row;
  return aw(async () => { const x = await sb.from('restos').update(patch).eq('id', id).select('id'); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Enseigne', 'Modifications enregistrées');
}
const aStatut = (id, st, ok) => aw(async () => { const x = await sb.from('restos').update({ statut: st }).eq('id', id).select('id'); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Statut', ok);
function aDelResto(id) {
  const files = ADM.reviews.filter(v => v.resto_id === id).flatMap(v => filesOf(v.media)), nom = ADM.restos.find(r => r.id === id)?.nom || 'Le resto';
  return aw(async () => { const x = await sb.from('restos').delete().eq('id', id).select('id'); if (!x.error && x.data?.length) aRm(files); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Suppression', `${nom} supprimé`);
}
function aDelReview(id) {
  const v = ADM.reviews.find(x => x.id === id), files = filesOf(v?.media);
  return aw(async () => { const x = await sb.from('reviews').delete().eq('id', id).select('id'); if (!x.error && x.data?.length) aRm(files); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Suppression', 'Avis supprimé');
}
/* classer les signalements d'un avis sans le supprimer */
const aIgnore = id => aw(async () => { const x = await sb.from('reports').delete().eq('review_id', id).select('review_id'); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Signalement', 'Signalement classé : l’avis reste');
const aDelList = id => aw(async () => { const x = await sb.from('lists').delete().eq('id', id).select('id'); return x.error ? x : x.data?.length ? x : { error: { code: '42501' } }; }, 'Suppression', 'Liste supprimée');
/* profil : le top 4 et les badges partent tout de suite, le pseudo après une pause de frappe */
let profT = 0, sentPseudo = null;
function cProfile(slow) {
  if (!sb || !ME) return;
  clearTimeout(profT);
  profT = setTimeout(() => {
    const patch = { top: S.me.top.map(x => x || null), badges: S.me.badges || [] };
    const p = S.me.pseudo;
    if (PSEUDO.test(p) && !/^(moi|toi)$/i.test(p) && p !== sentPseudo) patch.pseudo = p;
    cw(async () => {
      const r = await sb.from('profiles').update(patch).eq('id', ME.id);
      if (r.error?.code === '23505') { toast('Ce pseudo est déjà pris'); setTimeout(cPull, 400); return {}; }
      if (!r.error && patch.pseudo) sentPseudo = patch.pseudo;
      return r;
    }, 'Profil');
  }, slow ? 900 : 0);
}

/* ---------- médias : du navigateur vers le stockage en ligne ---------- */
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
async function cUp(path, blob) {
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
  if (error && !/exist|duplicate/i.test(error.message)) throw error;
  return SBM + path;
}
/* remplace les médias gardés dans IndexedDB par leur adresse en ligne */
async function cUpMedia(list) {
  const out = [];
  for (const m of list || []) {
    if (m.url) { out.push(m); continue; }
    const v = await mGet(m.id); if (!v?.b) continue;
    const ext = EXT[v.b.type]; if (!ext) throw Object.assign(new Error('format'), { code: 'format' });
    const url = await cUp(`${ME.id}/${m.id}.${ext}`, v.b);
    const still = v.s ? await cUp(`${ME.id}/${m.id}-s.jpg`, v.s) : '';
    out.push({ k: m.k, src: 'sb', url, still, w: m.w, h: m.h, ...(m.k === 'vid' ? { dur: m.dur } : {}) });
  }
  return out;
}

/* ---------- reprendre les avis faits avant les comptes (ou un fichier importé) ---------- */
function legacy() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (!o || o.v !== 2 || !Array.isArray(o.logs)) return null;
    const n = o.logs.filter(l => l.user === 'moi').length, k = (o.lists || []).filter(x => x.owner === 'moi').length;
    return n || k ? { o, n, k } : null;
  } catch (e) { return null; }
}
let migrating = false;
async function cMigrate(o, fromDevice) {
  if (!sb || !ME || migrating) return;
  migrating = true;
  try {
    toast('Envoi vers ton compte…');
    await cPull();
    const logs = (o.logs || []).filter(l => l.user === 'moi'), lists = (o.lists || []).filter(x => x.owner === 'moi');
    const need = new Set([...logs.map(l => l.rid), ...lists.flatMap(x => x.items || []), ...(o.envies || []), ...(o.me?.top || []).filter(Boolean)]);
    const map = {}, have = new Set(S.restos.map(r => r.id));
    for (const r of (o.restos || []).filter(r => need.has(r.id))) {
      if (have.has(r.id)) { map[r.id] = r.id; continue; }
      const same = r.osm && S.restos.find(x => x.osm === r.osm);
      if (same) { map[r.id] = same.id; continue; }
      const { error } = await sb.from('restos').insert(rowResto(r));
      if (!error || error.code === '23505') map[r.id] = r.id;
    }
    let mediaKo = 0;
    const rows = [];
    for (const l of logs) {
      if (!map[l.rid]) continue;
      let media = [];
      try { media = await cUpMedia(cleanMedia(l.media)); } catch (e) { mediaKo++; media = cleanMedia(l.media).filter(m => m.url); }
      rows.push(rowReview({ ...l, rid: map[l.rid], media }));
    }
    for (let i = 0; i < rows.length; i += 200) { const { error } = await sb.from('reviews').upsert(rows.slice(i, i + 200), { onConflict: 'id', ignoreDuplicates: true }); if (error) throw error; }
    const L = lists.map(x => ({ id: x.id, nom: String(x.nom).slice(0, 80), descr: String(x.desc || '').slice(0, 1000), items: (x.items || []).map(i => map[i]).filter(Boolean).slice(0, 100) }));
    if (L.length) { const { error } = await sb.from('lists').upsert(L, { onConflict: 'id', ignoreDuplicates: true }); if (error) throw error; }
    const E = (o.envies || []).map(i => map[i]).filter(Boolean).map(resto_id => ({ resto_id }));
    if (E.length) await sb.from('envies').upsert(E, { onConflict: 'user_id,resto_id', ignoreDuplicates: true });
    if (!S.me.top.some(Boolean)) S.me.top = [0, 1, 2, 3].map(i => map[o.me?.top?.[i]] || null);
    S.me.badges = [...new Set([...(S.me.badges || []), ...(o.me?.badges || []).filter(b => BADGES.some(x => x.id === b))])];
    await sb.from('profiles').update({ top: S.me.top, badges: S.me.badges }).eq('id', ME.id);
    if (fromDevice) try { localStorage.setItem(MIGK, ME.id); } catch (e) {}
    await cPull();
    toast(`${plural(rows.length, 'avis')} et ${plural(L.length, 'liste')} ajoutés à ton compte${mediaKo ? ` (${plural(mediaKo, 'média')} non envoyé${mediaKo > 1 ? 's' : ''})` : ''}`);
  } catch (e) { console.warn('Graille', e); toast(`Envoi interrompu : ${cMsg(e)}`); }
  finally { migrating = false; paintAcct(); }
}

/* ---------- comptes ---------- */
let AM = 'up', afterAuth = null;
/* bloque une action tant qu'on n'est pas connecté, et la reprend après */
function needAuth(why, then) {
  if (!CLOUD) return false;
  if (!sb) { toast('Hors ligne : impossible d’enregistrer pour l’instant'); return true; }
  if (ME) return false;
  openAuth(why, null, then); return true;
}
function openAuth(why, mode, then) {
  let seen = false; try { seen = !!localStorage.getItem('graille_seen'); } catch (e) {}
  AM = mode || (seen ? 'in' : 'up'); afterAuth = then || null;
  $('aWhy').textContent = why || 'Lire reste ouvert à tous. Avec un compte, tu notes, tu likes et tu retrouves tes avis partout.';
  paintAuth();
  document.querySelectorAll('dialog[open]').forEach(d => { if (d.id !== 'dA') d.close(); });
  if (!$('dA').open) $('dA').showModal();
  setTimeout(() => (AM === 'up' ? $('apseudo') : $('aemail')).focus(), 60);
}
function paintAuth() {
  const up = AM === 'up';
  $('aT').textContent = up ? 'Rejoins Graille' : 'Content de te revoir';
  $('apl').hidden = !up; $('apseudo').required = up;
  $('apass').autocomplete = up ? 'new-password' : 'current-password';
  $('aforgot').hidden = up;
  $('ago').textContent = up ? 'Créer mon compte' : 'Me connecter';
  document.querySelectorAll('[data-amode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.amode === AM));
  $('aerr').textContent = '';
}
async function submitAuth(e) {
  e.preventDefault();
  if (!sb) { $('aerr').textContent = 'Pas de connexion internet'; return; }
  const up = AM === 'up', email = $('aemail').value.trim(), password = $('apass').value, pseudo = $('apseudo').value.trim();
  const err = t => { $('aerr').textContent = t; $('ago').disabled = false; };
  if (up && !PSEUDO.test(pseudo)) return err('Pseudo : 2 à 24 caractères, lettres sans accent, chiffres, point, tiret ou _');
  if (up && /^(moi|toi)$/i.test(pseudo)) return err('Ce pseudo est réservé, choisis-en un autre');
  if (password.length < 6) return err('Mot de passe : 6 caractères minimum');
  $('ago').disabled = true; $('aerr').textContent = '';
  try {
    if (up) {
      const t = await sb.from('profiles').select('id').ilike('pseudo', pseudo.replace(/[\\%_]/g, '\\$&')).limit(1);
      if (t.data?.length) return err(`« ${pseudo} » est déjà pris`);
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { pseudo } } });
      if (error) return err(cMsg(error));
      if (!data.session) return err('Compte créé : ouvre le lien reçu par e-mail pour l’activer');
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return err(cMsg(error));
    }
  } catch (x) { return err(cMsg(x)); }
  try { localStorage.setItem('graille_seen', '1'); } catch (x) {}
  $('ago').disabled = false; $('fAuth').reset(); $('dA').close();
  toast(up ? `Bienvenue sur Graille, ${pseudo} !` : 'Connecté');
}
async function cLogout() {
  if (!sb) return;
  await sb.auth.signOut().catch(() => {});
  toast('Déconnecté');
}
/* l'état du compte : bouton du header, carte du profil */
function paintAcct() {
  if (!CLOUD) return;
  const b = $('accb'), lg = legacy(), mig = ME && lg && (() => { try { return localStorage.getItem(MIGK) !== ME.id; } catch (e) { return true; } })();
  b.innerHTML = ME ? av(S.me.pseudo, 'sm') : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
  b.setAttribute('aria-label', ME ? `Ton compte, ${S.me.pseudo}` : 'Se connecter'); b.title = ME ? S.me.pseudo : 'Se connecter';
  const wait = ADMIN ? ADM.restos.filter(r => r.st === 'attente').length + new Set((ADM.reports || []).map(x => x.review_id)).size : 0;
  const adm = ADMIN ? `<a class="ghost adg" href="#admin">Espace admin${wait ? ` <span class="adn">${wait}</span>` : ''}</a>` : '';
  $('pacct').innerHTML = ME
    ? `<div><b>Connecté${ADMIN ? ' · admin' : ''}</b><span class="mute small">${esc(ME.email || '')}</span></div><div class="act">${mig ? `<button class="cta" data-migrate>Ajouter mes ${plural(lg.n, 'avis')} de cet appareil</button>` : ''}${adm}<button class="ghost" data-logout>Se déconnecter</button><button class="x" data-delacct>Supprimer mon compte</button></div>`
    : `<div><b>Pas encore de compte</b><span class="mute small">Crée ton compte pour noter, liker et retrouver tes avis partout. Lire reste ouvert à tous.</span></div><div class="act"><button class="cta" data-auth="up">Créer un compte</button><button class="ghost" data-auth="in">Se connecter</button></div>`;
  $('pseudo').disabled = !ME;
  document.querySelectorAll('#top4 select').forEach(s => { s.disabled = !ME; });
}
/* à lancer une fois la page prête */
async function cStart() {
  if (!CLOUD) return;
  document.documentElement.classList.add('cloud');
  $('accb').hidden = false; $('pacct').hidden = false;
  $('fsub').textContent = 'Les dernières critiques de la communauté.';
  $('fnote').textContent = 'Enseignes réelles, avis de la communauté. Tes avis, listes et j’aime sont gardés dans ton compte.';
  $('pdata').textContent = 'Tes avis sont gardés dans ton compte Graille. Tu peux aussi en exporter une copie dans un fichier.';
  $('fAuth').addEventListener('submit', submitAuth);
  $('dA').addEventListener('click', e => { const m = e.target.closest('[data-amode]'); if (m) { AM = m.dataset.amode; paintAuth(); (AM === 'up' ? $('apseudo') : $('aemail')).focus(); } });
  paintAcct();
  if (!sb) { setTimeout(() => toast('Hors ligne : tu vois la dernière version gardée'), 900); return; }
  try { const { data } = await sb.auth.getSession(); const u = data.session?.user; ME = u ? { id: u.id, email: u.email } : null; } catch (e) { ME = null; }
  if (ME) sentPseudo = S.uid === ME.id ? S.me.pseudo : null;
  /* lien « mot de passe oublié » : on nettoie l'adresse, puis on demande le nouveau mot de passe */
  if (RECOV || LINKERR || /access_token=/.test(location.hash)) { history.replaceState(null, '', location.pathname + location.search + (RECOV && ME ? '#profil' : '#accueil')); route(); }
  if (RECOV && ME) setTimeout(() => { $('dPw').showModal(); setTimeout(() => $('pwn').focus(), 60); }, 500);
  else if (LINKERR) setTimeout(() => toast(LINKERR === 'otp_expired' ? 'Ce lien a expiré : redemande un e-mail « Mot de passe oublié »' : 'Ce lien ne marche plus : redemande un e-mail'), 700);
  sb.auth.onAuthStateChange((ev, session) => {
    const u = session?.user || null;
    if ((u?.id || null) === (ME?.id || null)) return;
    /* pas d'appel à Supabase directement dans ce rappel : on le décale */
    setTimeout(async () => {
      ME = u ? { id: u.id, email: u.email } : null; sentPseudo = null;
      if (!ME) { ADMIN = false; ADM = null; }
      paintAcct();
      await cPull();
      if (ME) {
        const lg = legacy(); let done = true; try { done = localStorage.getItem(MIGK) === ME.id; } catch (e) {}
        if (lg && !done) toast(`Tu as ${plural(lg.n, 'avis')} sur cet appareil : ajoute-les depuis ton profil`);
        const f = afterAuth; afterAuth = null; if (f) f();
      }
    }, 0);
  });
  await cPull();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lastPull > 60000) cPull(); });
  /* connecté et sur la page : on relit la base toutes les 3 minutes, pour la cloche */
  setInterval(() => { if (ME && document.visibilityState === 'visible' && Date.now() - lastPull > 170000) cPull(); }, 60000);
}

/* ---------- mot de passe oublié ---------- */
async function cForgot() {
  if (!sb) return;
  const email = $('aemail').value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) { $('aerr').textContent = 'Écris ton e-mail au-dessus, puis reclique sur « Mot de passe oublié ? »'; $('aemail').focus(); return; }
  $('aforgot').disabled = true;
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }).catch(e => ({ error: e }));
  $('aforgot').disabled = false;
  if (error) { $('aerr').textContent = cMsg(error); return; }
  $('aerr').textContent = '';
  toast('Si un compte existe avec cet e-mail, un lien vient de partir. Regarde aussi dans les spams.');
}
async function cNewPassword(e) {
  e.preventDefault();
  const p = $('pwn').value;
  if (p.length < 6) { $('pwerr').textContent = 'Mot de passe : 6 caractères minimum'; return; }
  $('pwgo').disabled = true; $('pwerr').textContent = '';
  const { error } = await sb.auth.updateUser({ password: p }).catch(x => ({ error: x }));
  $('pwgo').disabled = false;
  if (error) { $('pwerr').textContent = cMsg(error); return; }
  $('fPw').reset(); $('dPw').close(); toast('Mot de passe changé');
}

/* ---------- signaler un avis ---------- */
let repId = null;
function openReport(id) {
  if (needAuth('Connecte-toi pour signaler un avis', () => openReport(id))) return;
  repId = id; $('fRep').reset(); $('dRp').showModal();
}
async function cReport(e) {
  e.preventDefault();
  const raison = new FormData($('fRep')).get('rr'); if (!raison || !repId) return;
  $('rpgo').disabled = true;
  const { error } = await sb.from('reports').insert({ review_id: repId, raison }).then(x => x, x => ({ error: x }));
  $('rpgo').disabled = false; $('dRp').close();
  if (error?.code === '23505') toast('Tu as déjà signalé cet avis');
  else if (error) toast(`Signalement pas envoyé : ${cMsg(error)}`);
  else { toast('Merci, l’admin va regarder cet avis'); if (ADMIN) cPull(); }
}

/* ---------- supprimer son compte ---------- */
function openDelAcct() { if (!ME) return; $('fDelA').reset(); $('xerr').textContent = ''; $('dX').showModal(); }
async function cDeleteAccount(e) {
  e.preventDefault();
  if (!sb || !ME) return;
  if ($('xconf').value.trim().toUpperCase() !== 'SUPPRIMER') { $('xerr').textContent = 'Écris SUPPRIMER pour confirmer'; $('xconf').focus(); return; }
  $('xgo').disabled = true; $('xerr').textContent = '';
  try {
    await CQ.catch(() => {});
    /* d'abord les photos et vidéos, puis le compte : la base efface tout le reste avec lui */
    const { data: files, error: le } = await sb.storage.from('media').list(ME.id, { limit: 1000 });
    if (le) throw le;
    if (files?.length) { const { error: re } = await sb.storage.from('media').remove(files.map(f => `${ME.id}/${f.name}`)); if (re) throw re; }
    const { error } = await sb.rpc('delete_my_account');
    if (error) throw error;
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    try { localStorage.removeItem(MIGK); } catch (x) {}
    $('dX').close(); toast('Ton compte a été supprimé. À bientôt sur Graille.');
  } catch (x) { $('xerr').textContent = `Suppression impossible : ${cMsg(x)}`; }
  finally { $('xgo').disabled = false; }
}

/* ---------- confidentialité et mentions légales ---------- */
function openLegal() {
  $('jC').innerHTML = CONTACT ? `<b>Contact</b> : <a href="mailto:${esc(CONTACT)}">${esc(CONTACT)}</a>` : 'Tu gères toi-même tes données : export et suppression du compte sont dans ton profil, sans délai.';
  $('dJ').showModal(); $('dJ').scrollTop = 0;
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-report],[data-legal],[data-delacct],[data-forgot]'); if (!t) return;
  const d = t.dataset;
  if ('legal' in d) openLegal();
  else if ('report' in d) openReport(d.report);
  else if ('delacct' in d) openDelAcct();
  else if ('forgot' in d) cForgot();
});
/* (app.js n'est pas encore chargé ici : pas de $ au premier passage) */
if (CLOUD) {
  const g = id => document.getElementById(id);
  g('fRep').addEventListener('submit', cReport);
  g('fDelA').addEventListener('submit', cDeleteAccount);
  g('fPw').addEventListener('submit', cNewPassword);
}
