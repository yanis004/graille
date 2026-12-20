/* =====================================================================
   Espace admin : enseignes, restos proposés par les membres, avis, listes.
   La page ne s'affiche qu'aux comptes admin. La vraie protection est dans
   la base (supabase/schema.sql) : un autre compte se fait refuser tout ça.
   ===================================================================== */
const AT = { tab: 'att', q: '', n: 60 };
const STN = { ok: 'Visible', attente: 'En attente', masque: 'Masqué' };
let AE = null, aeTwin = '';

function renderAdmin(force) {
  const v = $('v-admin');
  if (!v || (v.hidden && !force) || !ADMIN || !ADM) return;
  const R = ADM.restos, V = ADM.reviews, Ls = ADM.lists, wait = R.filter(r => r.st === 'attente');
  /* les avis signalés, du plus signalé au moins signalé */
  const sig = new Map(); for (const x of ADM.reports || []) { const s = sig.get(x.review_id) || []; s.push(x); sig.set(x.review_id, s); }
  const flagged = V.filter(x => sig.has(x.id)).sort((a, b) => sig.get(b.id).length - sig.get(a.id).length);
  const wk = iso(new Date(Date.now() - 7 * 864e5));
  $('adst').innerHTML = statRow([
    [ADM.members.length, 'membres'], [R.filter(r => r.st === 'ok').length, 'enseignes visibles'],
    [wait.length, 'à valider'], [flagged.length, 'avis signalés'], [V.length, 'avis'], [V.filter(x => x.date >= wk).length, 'avis cette semaine'], [Ls.length, 'listes']
  ]);
  const tabs = [['att', 'À valider', wait.length], ['sig', 'Signalés', flagged.length], ['ens', 'Enseignes', R.length], ['avis', 'Avis', V.length], ['lst', 'Listes', Ls.length]];
  $('adt').innerHTML = tabs.map(([k, t, n]) => `<button class="chip" type="button" data-adt="${k}" aria-pressed="${AT.tab === k}">${t}<span class="adn${(k === 'att' || k === 'sig') && n ? ' hot' : ''}">${n}</span></button>`).join('');
  $('adq').placeholder = { att: 'Chercher un resto proposé', sig: 'Chercher dans les avis signalés', ens: 'Chercher une enseigne ou une ville', avis: 'Chercher dans les avis, un pseudo, un resto', lst: 'Chercher une liste ou un pseudo' }[AT.tab];

  const q = norm(AT.q), has = (...s) => !q || s.some(x => norm(x).includes(q));
  const cnt = new Map(); for (const x of V) cnt.set(x.resto_id, (cnt.get(x.resto_id) || 0) + 1);
  const nomOf = new Map(R.map(r => [r.id, r.nom]));
  let rows, empty;
  if (AT.tab === 'att' || AT.tab === 'ens') {
    const src = AT.tab === 'att' ? wait.sort((a, b) => b.at.localeCompare(a.at)) : [...R].sort((a, b) => (a.st === 'ok') - (b.st === 'ok') || a.nom.localeCompare(b.nom, 'fr'));
    rows = src.filter(r => has(r.nom, r.ville, r.type, ADM.who.get(r.by))).map(r => adResto(r, cnt.get(r.id) || 0));
    empty = AT.tab === 'att' ? 'Rien à valider. Les restos proposés par les membres arriveront ici.' : 'Aucune enseigne ne correspond.';
  } else if (AT.tab === 'sig') {
    rows = flagged.filter(x => has(x.txt, x.pseudo, x.cmd, nomOf.get(x.resto_id))).map(x => adRev(x, nomOf.get(x.resto_id), sig.get(x.id)));
    empty = 'Aucun avis signalé. Quand un membre signale un avis, il arrive ici.';
  } else if (AT.tab === 'avis') {
    rows = [...V].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
      .filter(x => has(x.txt, x.pseudo, x.cmd, nomOf.get(x.resto_id))).map(x => adRev(x, nomOf.get(x.resto_id)));
    empty = 'Aucun avis ne correspond.';
  } else {
    rows = [...Ls].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).filter(x => has(x.nom, x.descr, x.pseudo)).map(adList);
    empty = 'Aucune liste ne correspond.';
  }
  $('adl').innerHTML = rows.length
    ? rows.slice(0, AT.n).join('') + (rows.length > AT.n ? `<button class="ghost admore" type="button" data-amore>Afficher plus (${rows.length - AT.n} de plus)</button>` : '')
    : `<p class="emp3 mute">${empty}</p>`;
}

function adResto(r, n) {
  const c = CATS[r.type] || CATS.Burger, by = r.by ? ADM.who.get(r.by) : '', id = esc(r.id);
  const meta = [r.type, r.prix, r.ville, plural(n, 'avis'), by && `proposé par ${by}`, r.st === 'attente' && r.at && `le ${dfmt(r.at.slice(0, 10))}`].filter(Boolean);
  const name = r.st === 'ok' && resto(r.id) ? `<button class="tl" type="button" data-r="${id}">${esc(r.nom)}</button>` : `<b>${esc(r.nom)}</b>`;
  const del = n ? `Supprimer (et ses ${plural(n, 'avis')})` : 'Supprimer';
  const act = r.st === 'attente'
    ? `<button class="cta" type="button" data-ast="${id}" data-to="ok">Valider</button><button class="ghost" type="button" data-aedit="${id}">Modifier</button><button class="x" type="button" data-adel="${id}" data-ask="Refuser : sûr ?">Refuser</button>`
    : `<button class="ghost" type="button" data-aedit="${id}">Modifier</button>${r.st === 'ok' ? `<button class="ghost" type="button" data-ast="${id}" data-to="masque">Masquer</button>` : `<button class="ghost" type="button" data-ast="${id}" data-to="ok">Afficher</button>`}<button class="x" type="button" data-adel="${id}" data-ask="Supprimer : sûr ?">${del}</button>`;
  return `<div class="adr">${LOGOS.has(r.id) ? logo(r, "ads") : `<span class="ads" style="--a:${c.a};--b:${c.b}" aria-hidden="true"></span>`}<div class="adm">${name}<span class="small mute">${meta.map(esc).join(' · ')}</span>${Number.isFinite(r.lat) ? `<a class="small" href="https://www.openstreetmap.org/?mlat=${r.lat}&amp;mlon=${r.lon}#map=18/${r.lat}/${r.lon}" target="_blank" rel="noopener">Voir où il est</a>` : ''}</div><span class="adst ${r.st}">${STN[r.st]}</span><div class="act">${act}</div></div>`;
}

const RAISONS = { insulte: 'insultant', faux: 'faux avis', spam: 'pub ou spam', autre: 'autre' };
function adRev(x, nom, reps) {
  const M = cleanMedia(x.media), txt = String(x.txt || '');
  const th = M.map(m => { const u = m.k === 'img' ? m.url : m.still || (m.k === 'gif' ? m.url : ''); return u ? `<a href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="Ouvrir le média"><img src="${esc(u)}" alt="" loading="lazy"></a>` : ''; }).join('');
  const meta = [dfmt(okDate(x.date)), x.mode, x.cmd, M.length && plural(M.length, 'média')].filter(Boolean);
  return `<div class="adr rv0">${sq(+x.note || 0)}<div class="adm"><b>${esc(nom || 'Resto inconnu')} <span class="mute">par ${esc(x.pseudo)}</span></b><span class="small mute">${meta.map(esc).join(' · ')}</span>${txt ? `<p>${esc(txt.length > 280 ? txt.slice(0, 280) + '…' : txt)}</p>` : ''}${th ? `<div class="adth">${th}</div>` : ''}${reps ? `<span class="adsig">Signalé ${reps.length} fois : ${Object.entries(reps.reduce((o, r) => (o[r.raison] = (o[r.raison] || 0) + 1, o), {})).map(([k, n]) => esc(RAISONS[k] || k) + (n > 1 ? ` (${n})` : '')).join(', ')}</span>` : ''}</div><div class="act">${reps ? `<button class="ghost" type="button" data-aign="${esc(x.id)}">Garder l’avis</button>` : ''}<button class="x" type="button" data-adelv="${esc(x.id)}" data-ask="Supprimer : sûr ?">Supprimer</button></div></div>`;
}

function adList(x) {
  const n = (x.items || []).length, d = String(x.descr || '');
  return `<div class="adr rv0"><span class="ads lst" aria-hidden="true"></span><div class="adm"><b>${esc(x.nom)} <span class="mute">par ${esc(x.pseudo)}</span></b><span class="small mute">${plural(n, 'resto')}${x.likes ? ` · ♥ ${x.likes}` : ''}</span>${d ? `<p>${esc(d.length > 200 ? d.slice(0, 200) + '…' : d)}</p>` : ''}</div><div class="act"><button class="x" type="button" data-adell="${esc(x.id)}" data-ask="Supprimer : sûr ?">Supprimer</button></div></div>`;
}

/* les suppressions demandent un second clic */
function sure(t) {
  if (t.dataset.sure) return true;
  const o = t.textContent; t.dataset.sure = '1'; t.textContent = t.dataset.ask || 'Sûr ?'; t.classList.add('sure');
  setTimeout(() => { if (t.isConnected && t.dataset.sure) { delete t.dataset.sure; t.textContent = o; t.classList.remove('sure'); } }, 3500);
  return false;
}
const busy = t => { t.disabled = true; t.closest('.adr')?.classList.add('busy'); };

function openAE(id) {
  const r = id ? ADM.restos.find(x => x.id === id) : null;
  AE = r ? r.id : null; aeTwin = '';
  $('aeT').textContent = r ? 'Modifier l’enseigne' : 'Nouvelle enseigne';
  $('aego').textContent = r ? 'Enregistrer' : 'Ajouter';
  $('aen').value = r?.nom || ''; $('aet').value = r?.type || 'Burger'; $('aep').value = r?.prix || '€';
  $('aev').value = r ? r.ville : ''; $('aes').value = r?.st || 'ok'; $('aeerr').textContent = '';
  $('dE').showModal(); setTimeout(() => $('aen').focus(), 60);
}

if (CLOUD) {
  $('aet').innerHTML = TYPES.map(t => `<option>${t}</option>`).join('');
  $('adq').addEventListener('input', () => { AT.q = $('adq').value; AT.n = 60; renderAdmin(); });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-adt],[data-ast],[data-aedit],[data-adel],[data-adelv],[data-adell],[data-amore],[data-aign]');
    if (!t || !ADMIN || !ADM) return;
    const d = t.dataset;
    if ('adt' in d) { AT.tab = d.adt; AT.q = ''; AT.n = 60; $('adq').value = ''; renderAdmin(); return; }
    if ('amore' in d) { AT.n += 60; renderAdmin(); return; }
    if ('aedit' in d) { openAE(d.aedit || null); return; }
    if ('aign' in d) { busy(t); aIgnore(d.aign); return; }
    if ('ast' in d) {
      const r = ADM.restos.find(x => x.id === d.ast); if (!r) return;
      busy(t);
      aStatut(r.id, d.to, { ok: r.st === 'attente' ? `${r.nom} validé : visible par tous` : `${r.nom} de nouveau visible`, masque: `${r.nom} masqué` }[d.to]);
      return;
    }
    if (!sure(t)) return;
    busy(t);
    if ('adel' in d) aDelResto(d.adel);
    else if ('adelv' in d) aDelReview(d.adelv);
    else if ('adell' in d) aDelList(d.adell);
  });
  $('fAE').addEventListener('submit', async e => {
    e.preventDefault();
    const nom = $('aen').value.trim().slice(0, 60); if (!nom) return;
    const base = AE ? ADM.restos.find(x => x.id === AE) : null;
    const twin = ADM.restos.find(x => x.id !== AE && norm(x.nom) === norm(nom));
    if (twin && aeTwin !== twin.id) { aeTwin = twin.id; $('aeerr').textContent = `« ${twin.nom} » existe déjà (${STN[twin.st].toLowerCase()}). Clique encore pour l’ajouter quand même.`; return; }
    const r = { ...(base || {}), id: base ? base.id : 'u' + uid(), nom, type: $('aet').value, prix: $('aep').value, ville: $('aev').value.trim().slice(0, 40) || (base ? 'Indépendant' : 'Chaîne'), st: $('aes').value };
    $('aego').disabled = true;
    await aSaveResto(r, !base);
    $('aego').disabled = false; $('dE').close();
  });
}
