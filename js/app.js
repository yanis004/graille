'use strict';

/* Graille : site de notation de fast foods façon Letterboxd */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-5);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const KEY = 'graille_v2', OLD = 'graille_v1';

/* ---------- couleurs ---------- */
const CATS = {
  Burger:    { a: '#e9a23b', b: '#5a2a1b' },
  Tacos:     { a: '#f6d04d', b: '#a8642c' },
  Poulet:    { a: '#d98a1f', b: '#b3261e' },
  Kebab:     { a: '#f2ede1', b: '#e2502c' },
  Pizza:     { a: '#c63a24', b: '#f7efd9' },
  Sandwich:  { a: '#ef9aa0', b: '#9c5a24' },
  Asiatique: { a: '#2a1a12', b: '#f0c27a' }
};
const TYPES = Object.keys(CATS);
const NOFRIES = ['Pizza', 'Asiatique', 'Sandwich'];
const SAUCES = [
  { max: 1.5, n: 'Fade',        s: 'Mayo',      c: '#efe4c9', r: '½ à 1½' },
  { max: 2.5, n: 'Ça passe',    s: 'Moutarde',  c: '#f2b705', r: '2 à 2½' },
  { max: 3.5, n: 'Bon',         s: 'Andalouse', c: '#f28a2e', r: '3 à 3½' },
  { max: 4.5, n: 'Lourd',       s: 'Samouraï',  c: '#e2502c', r: '4 à 4½' },
  { max: 5,   n: 'Masterclass', s: 'Harissa',   c: '#a3141b', r: '5' }
];
const CRIT = [['gout', 'Goût'], ['sauce', 'Sauce'], ['frites', 'Frites'], ['gen', 'Générosité'], ['accueil', 'Accueil'], ['prix', 'Prix']];
const TAGS_POS = ['Frites croustillantes', 'Portion de ouf', 'Sauce maison', 'Ouvert tard', 'Service rapide', 'Pas cher'];
const TAGS_NEG = ['Trop salé', 'Attente longue', 'Commande fausse', 'Arrivé froid'];
const TAGS = [...TAGS_POS, ...TAGS_NEG];
const MODES = ['Sur place', 'À emporter', 'Livraison'];

const lum = h => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
const ink = h => lum(h) > 0.6 ? '#151311' : '#fdf8f0';
const fmt = n => n ? n.toFixed(1).replace('.', ',') : '–';
const eur = n => n ? Number(n).toFixed(2).replace('.', ',').replace(',00', '') + ' €' : '';
const r2 = n => Math.round(n * 2) / 2;
const sauce = n => { if (!n) return null; const r = r2(n); return SAUCES.find(s => r <= s.max) || SAUCES[4]; };
const stars = n => n ? '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '') : '';
const chip = n => { const s = sauce(n); return s ? `<span class="sc" style="--s:${s.c};--si:${ink(s.c)}" title="Sauce ${s.s}">${fmt(n)} · ${s.n}</span>` : '<span class="sc" style="--s:transparent;--si:var(--mute)">Pas noté</span>'; };
const sq = n => { const s = sauce(n); return `<span class="sq" style="--s:${s ? s.c : 'var(--line)'};--si:${s ? ink(s.c) : 'var(--mute)'}"${s ? ` title="${s.n}, sauce ${s.s}"` : ''}>${fmt(n)}</span>`; };
const MO3 = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dfmt = s => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MO3[m - 1]} ${y}`; };
/* recherche sans accents ni ponctuation : « mcdonalds » trouve « McDonald’s » */
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const plural = (n, w) => `${n} ${w}${n > 1 && !/[sx]$/.test(w) ? 's' : ''}`;

/* ---------- effets ---------- */
const RM = matchMedia('(prefers-reduced-motion: reduce)');
/* petite vibration sur téléphone (Android), rien ailleurs */
const buzz = (p = 8) => { if (RM.matches) return; try { navigator.vibrate?.(p); } catch (e) {} };
function burst(x, y, { colors = ['#d7261e'], n = 12, spread = 70, shape = 'dot', host } = {}) {
  if (RM.matches) return;
  host = host || document.body;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.className = 'pt ' + shape;
    p.style.background = colors[i % colors.length];
    host.appendChild(p);
    const a = Math.random() * Math.PI * 2, d = spread * (.45 + Math.random() * .55);
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d - spread * .35, rot = (Math.random() - .5) * 720;
    p.animate([
      { transform: `translate(${x}px,${y}px) translate(-50%,-50%) rotate(0)`, opacity: 1 },
      { transform: `translate(${x + dx}px,${y + dy}px) translate(-50%,-50%) rotate(${rot / 2}deg)`, opacity: 1, offset: .55 },
      { transform: `translate(${x + dx * 1.15}px,${y + dy + 70}px) translate(-50%,-50%) rotate(${rot}deg) scale(.5)`, opacity: 0 }
    ], { duration: 750 + Math.random() * 450, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove();
  }
}
function countUp(root) {
  root.querySelectorAll('[data-cu]').forEach(el => {
    const to = +el.dataset.cu, from = +(el.dataset.from || 0), dec = el.dataset.dec === '1', end = el.textContent;
    if (RM.matches || from === to) return;
    const show = v => dec ? v.toFixed(1).replace('.', ',') : String(Math.round(v));
    const t0 = performance.now(), D = 900;
    const tick = t => { const k = Math.min(1, (t - t0) / D), e = 1 - (1 - k) ** 3; el.textContent = k < 1 ? show(from + (to - from) * e) : end; if (k < 1) requestAnimationFrame(tick); };
    el.textContent = show(from); requestAnimationFrame(tick);
  });
}
function bumpAll(sel) { document.querySelectorAll(sel).forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }); }
const vt = f => (document.startViewTransition && !RM.matches && !$('v-explorer').hidden) ? document.startViewTransition(f) : f();
const SEEDS = ['#f6e3b4', '#fffaf0', '#efd9a5'];

/* ---------- données d'exemple ---------- */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seed() {
  const R = [["McDonald’s", 'Burger', '€', 3], ['Burger King', 'Burger', '€', 3], ['KFC', 'Poulet', '€', 3.5], ['O’Tacos', 'Tacos', '€', 3], ['Five Guys', 'Burger', '€€', 4], ['Domino’s', 'Pizza', '€', 3], ['Subway', 'Sandwich', '€', 2.5], ['Popeyes', 'Poulet', '€', 4], ['Big Fernand', 'Burger', '€€', 4], ['Kebab du coin', 'Kebab', '€', 3.5], ['Pitaya', 'Asiatique', '€€', 3.5], ['Pizza Hut', 'Pizza', '€', 2.5], ['Quick', 'Burger', '€', 3], ['Chamas Tacos', 'Tacos', '€', 3.5], ['Taco Bell', 'Tacos', '€', 3], ['Sushi Shop', 'Asiatique', '€€€', 3.5], ['Bagelstein', 'Sandwich', '€€', 3.5], ['Le Snack de la gare', 'Kebab', '€', 4], ['Black & White Burger', 'Burger', '€€', 4]];
  const BIAS = { 0: { prix: .6, gout: -.4 }, 2: { frites: -.6, gout: .4 }, 3: { gen: 1.2, accueil: -.6, prix: .4 }, 4: { prix: -1.6, frites: 1 }, 7: { gout: .6, sauce: .4 }, 8: { prix: -1, gout: .6 }, 9: { sauce: 1, prix: 1, frites: -.4 }, 12: { frites: .4 }, 15: { prix: -1.5 }, 17: { sauce: 1.3, prix: 1.1, accueil: .6 }, 18: { prix: -.8, gout: .5 } };
  const USERS = ['lea_mange', 'sami.frites', 'nora_b', 'yass.grill', 'tom_croque', 'ines.sauce', 'mehdi_tacos', 'clara.miam', 'bilal_snack', 'jade.frite', 'rayan.crispy', 'lou_burger'];
  const TXT_G = ['Frites croustillantes de ouf, rien à redire.', 'La sauce maison change tout, je reviens la semaine pro.', 'Rapport qualité prix imbattable pour un menu étudiant.', 'Valeur sûre. Jamais déçu.', 'Meilleure graille du quartier, sans débat.', 'Personnel adorable, ils m’ont rajouté des frites.', 'Ouvert tard et toujours chaud, ça sauve des soirées.', 'Enfin un endroit où la viande a du goût.'];
  const TXT_B = ['Vingt minutes d’attente pour un menu, c’est non.', 'Les portions ont rétréci, ça se voit et ça se sent.', 'Trop gras, regretté à 2h du mat.', 'Commande fausse, il manquait la boisson.', 'Trop cher pour ce que c’est, honnêtement.', 'Livraison arrivée froide, la note en prend un coup.', 'Correct, sans plus. Je ne ferais pas le détour.'];
  const TXT_T = { Burger: ['Fromage qui coule comme il faut, steak bien saisi.', 'Pain brioché tout écrasé dans le sac.'], Tacos: ['Sauce fromagère généreuse, viande bien grillée.', 'Le tacos pèse une tonne mais il est tiède au milieu.'], Poulet: ['Panure croustillante, poulet juteux, parfait.', 'Les tenders étaient secs ce soir.'], Kebab: ['Viande grillée à la broche, sauce blanche maison.', 'Pain réchauffé, salade fatiguée.'], Pizza: ['Fromage qui file, pâte bien cuite.', 'Pâte molle au milieu, garniture radine.'], Sandwich: ['Pain frais, garniture généreuse.', 'Deux tranches qui se battent en duel.'], Asiatique: ['Riz parfait, poisson frais.', 'Bowl copieux mais un peu fade.'] };
  const CMD = { Burger: ['Menu double cheese', 'Le classique + frites', 'Burger bacon, frites patate douce'], Tacos: ['Tacos M deux viandes', 'Tacos L cordon bleu tenders', 'Tacos XL sauce fromagère'], Poulet: ['Bucket 8 tenders', 'Menu wings épicées', 'Burger poulet croustillant'], Kebab: ['Grec frites sauce blanche', 'Galette samouraï', 'Assiette kebab complète'], Pizza: ['Pizza 4 fromages', 'Margherita + boisson', 'Grande pizza chorizo'], Sandwich: ['Jambon beurre', 'Bagel saumon', 'Sub poulet teriyaki'], Asiatique: ['Bowl saumon avocat', 'Pad thaï poulet', 'Box 12 makis'] };
  const rand = rng(42), pick = a => a[Math.floor(rand() * a.length)], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const restos = R.map(([nom, type, prix], i) => ({ id: 'r' + i, nom, type, prix, ville: (i === 9 || i === 17) ? 'Indépendant' : 'Chaîne' }));
  const logs = [];
  restos.forEach((r, i) => {
    const base = R[i][3], b = BIAS[i] || {}, n = 4 + Math.floor(rand() * 8);
    for (let j = 0; j < n; j++) {
      const mood = (rand() - .5) * 2.2, note = clamp(r2(base + mood), .5, 5), good = note >= 3, crit = {};
      for (const [k] of CRIT) {
        if (k === 'frites' && NOFRIES.includes(r.type)) continue;
        if (rand() < .2) continue;
        crit[k] = clamp(Math.round(base + mood * .7 + (b[k] || 0) + (rand() - .5) * 1.4), 1, 5);
      }
      const d = new Date(); d.setDate(d.getDate() - Math.floor(rand() * rand() * 75) - 1);
      const lo = { '€': 8, '€€': 13, '€€€': 20 }[r.prix];
      const tags = rand() < .6 ? [...new Set([pick(good ? TAGS_POS : TAGS_NEG), pick(good ? TAGS_POS : TAGS_NEG)])].slice(0, 1 + Math.floor(rand() * 2)) : [];
      const txt = rand() < .15 ? '' : rand() < .4 ? TXT_T[r.type][good ? 0 : 1] : pick(good ? TXT_G : TXT_B);
      logs.push({ id: 's' + logs.length, rid: r.id, user: pick(USERS), note, like: note >= 4.5 && rand() < .8, crit, tags, mode: pick(MODES), cmd: pick(CMD[r.type]), prix: Math.round((lo + rand() * lo * .6) * 10) / 10, txt, date: iso(d), likes: Math.floor(rand() ** 2 * 64) });
    }
  });
  const lists = [
    { id: 'l1', owner: 'yass.grill', nom: 'Spécial 3h du mat’', desc: 'Ouverts tard, chauds, et pas besoin de réfléchir.', items: ['r17', 'r9', 'r0', 'r2', 'r12'], likes: 341 },
    { id: 'l2', owner: 'nora_b', nom: 'Les tacos qui valent le trajet', desc: 'Du plus généreux au plus raisonnable. La sauce fromagère est non négociable.', items: ['r3', 'r13', 'r14'], likes: 212 },
    { id: 'l3', owner: 'lou_burger', nom: 'Burgers premium sans se ruiner', desc: 'Quand t’as envie de mieux qu’un menu à 9 balles, sans finir à découvert.', items: ['r4', 'r8', 'r18', 'r12'], likes: 158 },
    { id: 'l4', owner: 'clara.miam', nom: 'Midi rapide entre deux cours', desc: 'Moins de 15 minutes de la commande à la dernière bouchée.', items: ['r6', 'r16', 'r10', 'r5'], likes: 96 }
  ];
  return { v: 2, restos, logs, lists, envies: [], liked: [], me: { pseudo: 'toi', top: [null, null, null, null] } };
}

/* en ligne (js/cloud.js) : on part de la dernière copie gardée de la base, sinon des seules chaînes.
   Hors ligne : les données d'exemple */
const SK = CLOUD ? CKEY : KEY;
const blank = () => ({ v: 2, uid: null, restos: seed().restos.filter(r => r.id !== 'r9' && r.id !== 'r17'), logs: [], lists: [], envies: [], liked: [], me: { pseudo: 'toi', top: [null, null, null, null], badges: [] } });
let S;
try { S = JSON.parse(localStorage.getItem(SK)); } catch (e) { S = null; }
if (CLOUD && (!S || S.v !== 2 || !Array.isArray(S.restos))) S = blank();
else if (!S || S.v !== 2 || !Array.isArray(S.restos)) {
  S = seed();
  try {
    const o = JSON.parse(localStorage.getItem(OLD));
    if (o && Array.isArray(o.restos)) {
      o.restos.filter(r => String(r.id).startsWith('u')).forEach(r => S.restos.push({ id: String(r.id), nom: String(r.nom || 'Sans nom'), type: CATS[r.type] ? r.type : 'Burger', prix: '€', ville: String(r.ville || 'Indépendant') }));
      (o.logs || []).filter(l => l.user === 'moi' && S.restos.some(r => r.id === l.rid)).forEach(l => S.logs.push({ id: String(l.id || uid()), rid: l.rid, user: 'moi', note: +l.note || 0, like: !!l.like, crit: {}, tags: [], mode: '', cmd: String(l.cmd || ''), prix: 0, txt: String(l.txt || ''), date: /^\d{4}-\d\d-\d\d$/.test(l.date) ? l.date : today(), likes: 0 }));
    }
  } catch (e) {}
}
/* renvoie false si le navigateur refuse (stockage plein) */
const save = () => { try { localStorage.setItem(SK, JSON.stringify(S)); return true; } catch (e) { return false; } };
save();

/* ---------- calculs ---------- */
const resto = id => S.restos.find(r => r.id === id);
const cat = r => CATS[r.type] || CATS.Burger;
const logsOf = id => S.logs.filter(l => l.rid === id);
const mine = () => S.logs.filter(l => l.user === 'moi');
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const avg = id => mean(logsOf(id).map(l => l.note).filter(Boolean));
const critAvg = (id, k) => mean(logsOf(id).map(l => l.crit?.[k]).filter(Boolean));
const recent = (id, days) => { const d = new Date(); d.setDate(d.getDate() - days); const c = iso(d); return logsOf(id).filter(l => l.date >= c).length; };
const sortedRestos = () => [...S.restos].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
const ini = s => (s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase();
const av = (name, cls = '', ring = '') => `<span class="av ${cls}"${ring ? ` style="--ring:${ring}"` : ''}>${esc(ini(name))}</span>`;
const who = l => l.user === 'moi' ? S.me.pseudo : l.user;
const colOf = id => sauce(avg(id))?.c || 'var(--line)';

/* ---------- briques ---------- */
/* les logos des enseignes de départ (dossier logos/) : ils restent la propriété de leurs marques */
const LOGOS = new Set(['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r10', 'r11', 'r12', 'r13', 'r14', 'r15', 'r16']);
/* sans logo : un monogramme aux couleurs du type de resto */
const logo = (r, cls = '') => !r ? '' : LOGOS.has(r.id) ? `<img class="lgo ${cls}" src="logos/${r.id}.webp" alt="" width="128" height="128" loading="lazy" decoding="async" draggable="false">` : cls === 'xs' ? '' : `<span class="lgo mono ${cls}" style="--a:${cat(r).a};--b:${cat(r).b};--ai:${ink(cat(r).a)}" aria-hidden="true">${esc(ini(r.nom))}</span>`;
function sw(r, tag = 'button', cls = '') {
  const a = avg(r.id), s = sauce(a), c = cat(r);
  const at = tag === 'button' ? ` data-r="${esc(r.id)}" aria-label="${esc(r.nom)}, ${s ? fmt(a) + ' sur 5, ' + s.n : 'pas encore noté'}"` : ' aria-hidden="true"';
  return `<${tag} class="sw ${cls}${s ? '' : ' nn'}"${at} style="--s:${s ? s.c : 'var(--line)'};--si:${s ? ink(s.c) : 'var(--mute)'}${s ? '' : `;--ca:${c.a};--cb:${c.b}`}"><span class="c">${logo(r)}<b${cls === 'big' ? ` data-cu="${a}" data-dec="1"` : ''}>${fmt(a)}</b><i>${s ? `${s.n} · ${s.s}` : 'Pas encore noté'}</i></span><span class="l"><strong>${esc(r.nom)}</strong><em><span class="cd" style="--a:${c.a};--b:${c.b}"></span>${esc(r.type)} · ${esc(r.prix || '€')} · ${logsOf(r.id).length} avis</em></span></${tag}>`;
}
const card = (r, named) => `<div class="pc"${named ? ` style="view-transition-name:g-${r.id.replace(/[^\w-]/g, '')}"` : ''}>${sw(r)}</div>`;
function rev(l, withResto) {
  const r = resto(l.rid); if (!r) return '';
  const name = who(l), liked = S.liked.includes(l.id), n = (l.likes || 0) + (liked ? 1 : 0), s = sauce(l.note), nc = CLOUD ? cmtsOf(l.id).length : 0;
  return `<article class="rv">${sq(l.note)}<div>
    <div class="rvh">${withResto ? `<button class="tl" data-r="${esc(r.id)}">${logo(r, 'xs')}${esc(r.nom)}</button><span class="mute">par</span>` : ''}<button class="tl who" data-u="${esc(name)}">${avOf(name)}<b>${esc(name)}</b></button><span class="mute small">· ${dfmt(l.date)}${l.mode ? ' · ' + esc(l.mode) : ''}</span></div>
    <div class="rvm"><span class="st">${stars(l.note)}</span>${s ? `<span class="small mute">${s.n}</span>` : ''}${l.like ? '<span class="hrt" title="Coup de cœur">♥</span>' : ''}</div>
    ${l.cmd ? `<div class="small mute">${esc(l.cmd)}${l.prix ? ' · ' + eur(l.prix) : ''}</div>` : ''}
    ${l.txt ? `<p>${esc(l.txt)}</p>` : ''}
    ${mediaGrid(l, s)}
    ${l.tags?.length ? `<div class="tg">${l.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="rva"><button class="lk" data-like="${esc(l.id)}" aria-pressed="${liked}" aria-label="J’aime cette critique">♥ ${n}</button>${CLOUD ? `<button class="lk cm" data-cmt="${esc(l.id)}" aria-label="${nc ? plural(nc, 'commentaire') : 'Commenter'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7 0 0 1-10.6 6.4L4 19.5l1.6-4.3A7 7 0 0 1 4.5 11.5 7.5 7 0 0 1 20 11.5z"/></svg>${nc || ''}</button>` : ''}${l.user === 'moi' ? `<button class="lk shr" data-share="${esc(l.id)}" aria-label="Partager cet avis en image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>Partager</button>` : CLOUD ? `<button class="lk rep" data-report="${esc(l.id)}" aria-label="Signaler cet avis" title="Signaler"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4.5M5 4.5h11l-2 4 2 4H5"/></svg></button>` : ''}</div></div></article>`;
}
function listCard(x) {
  const rs = x.items.map(resto).filter(Boolean), own = x.owner === 'moi' ? S.me.pseudo : x.owner, k = Math.min(5, rs.length);
  return `<button class="lc" data-list="${esc(x.id)}"><span class="mf">${rs.slice(0, 5).map((r, i) => `<span style="--s:${colOf(r.id)};--i:${i};--n:${k}"></span>`).join('')}</span><b>${esc(x.nom)}</b><span class="small mute">${esc(own)} · ${rs.length} resto${rs.length > 1 ? 's' : ''}${x.likes ? ` · ♥ ${x.likes}` : ''}</span></button>`;
}
const hist = notes => {
  const c = Array.from({ length: 10 }, (_, i) => notes.filter(n => n === (i + 1) / 2).length), mx = Math.max(1, ...c);
  return `<div class="hist">${c.map((v, i) => `<i style="--i:${i};height:${Math.max(3, v / mx * 100)}%;background:${sauce((i + 1) / 2).c}" title="${stars((i + 1) / 2)} : ${v}"></i>`).join('')}</div><div class="hl"><span>½ mayo</span><span>5 harissa</span></div>`;
};
const statRow = items => items.map(([n, t, x]) => `<div><b>${esc(n)}</b><span>${t}</span>${x ? chip(x) : ''}</div>`).join('');

/* ---------- accueil ---------- */
const F = { type: '', sauce: -1 };
let fanSig = '', kpSig = '', tickSig = '';
const kpPrev = {};
function fanPicks() {
  const L = S.logs.filter(l => l.note && resto(l.rid)).sort((a, b) => b.date.localeCompare(a.date));
  return SAUCES.map(s => L.find(l => sauce(l.note) === s)).filter(Boolean);
}
/* base encore vide : l'éventail montre l'échelle des sauces et invite à noter */
const fanDemo = () => SAUCES.map((s, i) => { const v = [1, 2.5, 3.5, 4.5, 5][i]; return `<button class="fc demo" data-log style="--i:${i};--n:5;--s:${s.c};--si:${ink(s.c)};z-index:${i + 1}" aria-label="Exemple : ${fmt(v)}, ${s.n}. Noter un repas"><span class="c"><span class="fst">${stars(v)}</span><b>${fmt(v)}</b><i>${s.n} · ${s.s}</i></span><span class="l"><strong>Ta prochaine graille</strong><em>Exemple</em></span></button>`; }).join('');
function renderFan() {
  const T = fanPicks(), n = T.length;
  $('fcap').textContent = !n ? 'Pas encore de notes : la tienne ouvrira le bal.' : CLOUD ? 'Les dernières notes de la communauté, de la mayo à la harissa.' : 'Les dernières notes, de la mayo à la harissa. Enseignes réelles, avis d’exemple.';
  const h = !n ? fanDemo() : T.map((l, i) => { const r = resto(l.rid), s = sauce(l.note); return `<button class="fc" data-r="${esc(r.id)}" style="--i:${i};--n:${n};--s:${s.c};--si:${ink(s.c)};z-index:${i + 1}" aria-label="${esc(who(l))} a mis ${fmt(l.note)} à ${esc(r.nom)}"><span class="c"><span class="fst">${stars(l.note)}</span><b data-cu="${l.note}" data-dec="1">${fmt(l.note)}</b><i>${s.n} · ${s.s}</i></span><span class="l"><strong>${esc(r.nom)}</strong><em>par ${esc(who(l))}</em></span></button>`; }).join('');
  if (h !== fanSig) { fanSig = h; $('fan').innerHTML = h; countUp($('fan')); }
  const K = [['restos', S.restos.length], ['avis', S.logs.length], ['listes', S.lists.length]];
  const kp = K.map(([t, v]) => `<div><b data-cu="${v}" data-from="${kpPrev[t] ?? 0}">${v}</b><span>${t}</span></div>`).join('');
  if (kp !== kpSig) { kpSig = kp; $('kp').innerHTML = kp; countUp($('kp')); K.forEach(([t, v]) => kpPrev[t] = v); }
}
function renderTicker() {
  const h = S.logs.filter(l => l.note).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14).map(l => { const r = resto(l.rid); return r ? `<span class="ti">${sq(l.note)}<button class="tl who" data-u="${esc(who(l))}" tabindex="-1"><b>${esc(who(l))}</b></button><span>a noté</span><button class="tl" data-r="${esc(r.id)}" tabindex="-1">${esc(r.nom)}</button><span>${stars(l.note)}</span>${l.like ? '<span class="hrt">♥</span>' : ''}</span>` : ''; }).join('');
  if (h !== tickSig) { tickSig = h; $('tk').innerHTML = h + h.replace(/<span class="ti">/g, '<span class="ti" aria-hidden="true">'); }
  $('tk').closest('.tick').hidden = !h;
}
function renderHome() {
  renderFan(); renderTicker();
  $('pop').innerHTML = [...S.restos].sort((a, b) => recent(b.id, 14) - recent(a.id, 14) || avg(b.id) - avg(a.id)).slice(0, 10).map(r => card(r)).join('');
  const seenT = new Set();
  $('feed').innerHTML = feedLogs().sort((a, b) => b.date.localeCompare(a.date)).filter(l => !l.txt || (!seenT.has(l.txt) && seenT.add(l.txt))).slice(0, 6).map(l => rev(l, true)).join('') || feedEmpty();
  renderLeaders();
  $('lt3').innerHTML = S.lists.filter(x => x.owner !== 'moi').sort((a, b) => b.likes - a.likes).slice(0, 4).map(listCard).join('') || '<p class="mute emp3">Pas encore de liste partagée. <button class="tl" data-newlist>Crée la première</button></p>';
  if (SM.last && !SM.spinning) drawSres();
}

/* ---------- explorer ---------- */
function syncChips() {
  document.querySelectorAll('[data-chip]').forEach(b => b.setAttribute('aria-pressed', b.dataset.chip === F.type));
  document.querySelectorAll('[data-sf]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sf === F.sauce));
}
function renderExplorer() {
  syncChips();
  const q = norm($('q').value), p = $('fp').value, s = $('fs').value;
  const L = S.restos.filter(r => (!F.type || r.type === F.type) && (!p || r.prix === p) && (F.sauce < 0 || sauce(avg(r.id)) === SAUCES[F.sauce]) && norm(r.nom + ' ' + r.type).includes(q));
  const by = { note: (a, b) => avg(b.id) - avg(a.id), pop: (a, b) => logsOf(b.id).length - logsOf(a.id).length, hot: (a, b) => recent(b.id, 14) - recent(a.id, 14), nom: (a, b) => a.nom.localeCompare(b.nom, 'fr') }[s] || (() => 0);
  L.sort(by);
  const active = F.type || F.sauce >= 0 || p || q;
  $('ecount').innerHTML = `${plural(L.length, 'resto')}${active ? ' · <button class="tl" data-clrf>Tout effacer</button>' : ''}`;
  $('grid').innerHTML = L.length ? L.map(r => card(r, true)).join('') : `<p class="mute">Rien trouvé. ${q ? '<button class="tl" data-spot>Ajoute ce resto</button>' : '<button class="tl" data-clrf>Effacer les filtres</button>'}</p>`;
}

/* ---------- journal ---------- */
let lastNew = null;
/* 53 semaines, une case par jour, colorée par la meilleure note du jour */
function heatmap(L) {
  const by = {};
  L.forEach(l => { const e = by[l.date] || (by[l.date] = { n: 0, best: 0 }); e.n++; e.best = Math.max(e.best, l.note || 0); });
  const end = new Date(); end.setHours(12, 0, 0, 0);
  const d = new Date(end); d.setDate(d.getDate() - 52 * 7 - (end.getDay() + 6) % 7);
  let h = '', i = 0, lastM = -1, active = 0, run = 0, best = 0;
  for (; d <= end; d.setDate(d.getDate() + 1), i++) {
    const e = by[iso(d)], mo = d.getMonth(), lbl = `${d.getDate()} ${MOIS[mo]}`;
    if (i % 7 === 0 && mo !== lastM) { lastM = mo; if (!(i === 0 && d.getDate() > 14)) h += `<span class="m" style="--c:${i / 7}">${MO3[mo]}</span>`; }
    if (e) { active++; best = Math.max(best, ++run); const s = sauce(e.best); h += `<i style="--s:${s ? s.c : 'var(--mute)'}" title="${lbl} : ${e.n} repas${e.best ? ', meilleure note ' + fmt(e.best) : ''}"></i>`; }
    else { run = 0; h += `<i class="z" title="${lbl}"></i>`; }
  }
  return { h: `<div class="hg">${h}</div>`, active, best };
}
function renderJournal() {
  const L = mine(), notes = L.map(l => l.note).filter(Boolean), m = mean(notes);
  $('jst').innerHTML = statRow([[L.length, 'repas loggés'], [eur(L.reduce((a, l) => a + (+l.prix || 0), 0)) || '0 €', 'dépensés'], [fmt(m), 'note moyenne', m], [L.filter(l => l.like).length, 'coups de cœur']]);
  const hm = heatmap(L);
  $('jhm').innerHTML = hm.h;
  $('jhs').textContent = L.length ? `${plural(hm.active, 'jour')} avec une graille · record : ${plural(hm.best, 'jour')} d’affilée` : 'Chaque jour noté prend la couleur de ta meilleure note';
  $('jhm').scrollLeft = $('jhm').scrollWidth;
  $('jh').innerHTML = hist(notes);
  if (!L.length) { $('jl').innerHTML = '<div class="emp2"><p>Ton journal est vide. Ton prochain grec mérite une note.</p><button class="cta" data-log>Logger ton premier repas</button></div>'; return; }
  const seen = new Set(), re = new Set();
  for (const l of [...L].sort((a, b) => a.date.localeCompare(b.date))) { if (seen.has(l.rid)) re.add(l.id); seen.add(l.rid); }
  let cur = '', h = '';
  for (const l of [...L].sort((a, b) => b.date.localeCompare(a.date))) {
    const r = resto(l.rid); if (!r) continue;
    const [y, mo, d] = l.date.split('-').map(Number), k = `${MOIS[mo - 1]} ${y}`;
    if (k !== cur) { cur = k; h += `<h3 class="mo">${k}</h3>`; }
    const s = sauce(l.note);
    h += `<div class="dy${l.id === lastNew ? ' new' : ''}"><div class="dd">${d}</div>${sq(l.note)}
      <div><button class="tl dn" data-r="${esc(r.id)}">${esc(r.nom)}</button>
      <div class="rvm"><span class="st">${stars(l.note)}</span>${s ? `<span class="small mute">${s.n}</span>` : ''}${l.like ? '<span class="hrt" title="Coup de cœur">♥</span>' : ''}${re.has(l.id) ? '<span class="mute small" title="Tu y étais déjà allé">↻ re graille</span>' : ''}</div>
      <div class="small mute">${esc([l.cmd, l.mode].filter(Boolean).join(' · '))}</div>${mStrip(l)}</div>
      <div class="dpx">${eur(l.prix)}</div>
      <div class="da"><button class="x" data-share="${esc(l.id)}">Partager</button><button class="x" data-edit="${esc(l.id)}">Modifier</button><button class="x" data-del="${esc(l.id)}">Supprimer</button></div></div>`;
  }
  $('jl').innerHTML = h;
}

/* ---------- listes + profil ---------- */
function renderListes() {
  const E = S.envies.map(resto).filter(Boolean), my = S.lists.filter(x => x.owner === 'moi'), co = S.lists.filter(x => x.owner !== 'moi');
  $('env').innerHTML = E.length ? E.map(r => card(r)).join('') : '<p class="mute">Ajoute des restos ici depuis leur fiche, bouton « + À graille ».</p>';
  $('myl').innerHTML = my.length ? my.map(listCard).join('') : '<p class="mute">Pas encore de liste. Lance la tienne, genre « Mes 5 grecs préférés ».</p>';
  $('col').innerHTML = co.map(listCard).join('');
}
function renderProfil() {
  if (document.activeElement !== $('pseudo')) $('pseudo').value = S.me.pseudo;
  const L = mine(), m = mean(L.map(l => l.note).filter(Boolean)), s = sauce(m);
  $('pav').innerHTML = av(S.me.pseudo, 'xl', s ? s.c : '');
  $('pfo').innerHTML = socialLine();
  $('pring').textContent = s ? `Ta couleur : ${s.s.toLowerCase()}, ta moyenne est à ${fmt(m)}` : 'Note ton premier repas pour avoir ta couleur';
  const types = {};
  L.forEach(l => { const r = resto(l.rid); if (r) types[r.type] = (types[r.type] || 0) + 1; });
  const fav = Object.entries(types).sort((a, b) => b[1] - a[1])[0];
  $('pst').innerHTML = statRow([[L.length, 'repas'], [new Set(L.map(l => l.rid)).size, 'restos différents'], [S.lists.filter(x => x.owner === 'moi').length, 'listes'], [fav ? fav[0] : '–', 'type préféré']]);
  const opts = sortedRestos();
  $('top4').innerHTML = S.me.top.map((id, i) => { const r = id && resto(id); return `<div class="slot">${r ? sw(r) : '<span class="emp" aria-hidden="true"></span>'}<select data-top="${i}" aria-label="Favori ${i + 1}"><option value="">Choisir…</option>${opts.map(x => `<option value="${esc(x.id)}"${x.id === id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></div>`; }).join('');
  $('phist').innerHTML = hist(L.map(l => l.note).filter(Boolean));
  const R = L.filter(l => l.txt).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  $('pfeed').innerHTML = R.length ? R.map(l => rev(l, true)).join('') : '<p class="mute">Tes critiques écrites apparaîtront ici.</p>';
  renderBadges(); renderDNA(); renderDex();
}

/* ---------- badges ---------- */
/* t : niveau de difficulté, donne la couleur de la sauce. p() renvoie [progression, objectif] */
const BADGES = [
  { id: 'first', t: 0, g: '1', n: 'Première bouchée', d: 'Logger ton premier repas', p: () => [mine().length, 1] },
  { id: 'spot', t: 0, g: '+', n: 'Découvreur', d: 'Ajouter un spot', p: () => [S.restos.filter(r => CLOUD ? S.uid && r.by === S.uid : String(r.id).startsWith('u')).length, 1] },
  { id: 'dur', t: 1, g: '½', n: 'Dent dure', d: 'Oser une note fade', p: () => [mine().filter(l => l.note && l.note <= 1.5).length, 1] },
  { id: 'ten', t: 1, g: '10', n: 'Habitué', d: 'Logger 10 repas', p: () => [mine().length, 10] },
  { id: 'eco', t: 1, g: '€', n: 'Petit budget', d: '5 repas à moins de 10 €', p: () => [mine().filter(l => l.prix && l.prix < 10).length, 5] },
  { id: 'plume', t: 2, g: '✎', n: 'Plume', d: 'Écrire 5 critiques', p: () => [mine().filter(l => l.txt).length, 5] },
  { id: 'photo', t: 2, g: '◉', n: 'Paparazzi du grec', d: 'Ajouter 3 photos', p: () => [mine().reduce((n, l) => n + (l.media || []).filter(m => m.k === 'img').length, 0), 3] },
  { id: 'gif', t: 1, g: 'GIF', n: 'Réaction en GIF', d: 'Mettre un GIF dans un avis', p: () => [mine().filter(l => l.media?.some(m => m.k === 'gif')).length, 1] },
  { id: 'video', t: 2, g: '▶', n: 'Caméra embarquée', d: 'Poster la vidéo d’un repas', p: () => [mine().filter(l => l.media?.some(m => m.k === 'vid')).length, 1] },
  { id: 'duel', t: 2, g: 'VS', n: 'Duelliste', d: 'Trancher 20 duels', p: () => [S.duel?.n || 0, 20] },
  { id: 'regr', t: 2, g: '↻', n: 'Re graille', d: 'Retourner 3 fois au même resto', p: () => { const c = {}; mine().forEach(l => c[l.rid] = (c[l.rid] || 0) + 1); return [Math.max(0, ...Object.values(c)), 3]; } },
  { id: 'dex', t: 3, g: '◆', n: 'Collectionneur', d: '10 cartes au Graillédex', p: () => [new Set(mine().map(l => l.rid)).size, 10] },
  { id: 'list', t: 3, g: '☰', n: 'Curateur', d: 'Une liste d’au moins 5 restos', p: () => [Math.max(0, ...S.lists.filter(x => x.owner === 'moi').map(x => x.items.length)), 5] },
  { id: 'hari', t: 3, g: '5', n: 'Chasseur de harissa', d: 'Mettre 3 notes masterclass', p: () => [mine().filter(l => l.note === 5).length, 3] },
  { id: 'types', t: 4, g: '7', n: 'Tour du monde', d: `Goûter les ${TYPES.length} types de resto`, p: () => [new Set(mine().map(l => resto(l.rid)?.type).filter(Boolean)).size, TYPES.length] },
  { id: 'fifty', t: 4, g: '50', n: 'Estomac d’acier', d: 'Logger 50 repas', p: () => [mine().length, 50] }
];
const earned = b => (S.me.badges || []).includes(b.id);
function renderBadges() {
  const n = BADGES.filter(earned).length;
  $('pbc').textContent = `${n} sur ${BADGES.length}`;
  $('pbdg').innerHTML = BADGES.map(b => {
    const [v, max] = b.p(), on = earned(b), c = SAUCES[b.t].c;
    return `<div class="bd${on ? ' on' : ''}"><span class="md" style="--s:${c};--si:${ink(c)}" aria-hidden="true">${b.g}</span><b>${esc(b.n)}</b><span class="small mute">${on ? esc(b.d) : `${Math.min(v, max)}/${max} · ${esc(b.d)}`}</span>${on ? '' : `<span class="pg" aria-hidden="true"><i style="width:${Math.min(1, v / max) * 100}%;background:${c}"></i></span>`}</div>`;
  }).join('');
}
const bq = [];
let bOn = false;
/* silent : au démarrage, on range les badges déjà mérités sans fêter */
function checkBadges(silent) {
  S.me.badges = Array.isArray(S.me.badges) ? S.me.badges : [];
  const fresh = BADGES.filter(b => !earned(b) && (([v, max]) => v >= max)(b.p()));
  if (!fresh.length) return;
  fresh.forEach(b => S.me.badges.push(b.id)); save(); if (CLOUD) cProfile();
  if (silent) return;
  bq.push(...fresh);
  if (!bOn) { bOn = true; setTimeout(nextBadge, 900); }
}
function nextBadge() {
  const b = bq.shift(), el = $('bpop');
  if (!b) { bOn = false; return; }
  const c = SAUCES[b.t].c;
  $('bpM').textContent = b.g; $('bpM').style.cssText = `--s:${c};--si:${ink(c)}`;
  $('bpT').textContent = b.n; $('bpD').textContent = b.d;
  el.classList.remove('out'); el.hidden = false; layer(el); buzz([20, 60, 30]);
  setTimeout(() => { const [x, y] = centerOf($('bpM')); burst(x, y, { colors: [c, ...SEEDS], n: 18, spread: 80, host: el }); }, 620);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); try { el.hidePopover?.(); } catch (e) {} nextBadge(); }, 340); }, 3800);
}
/* passe un élément au premier plan, au dessus des fenêtres ouvertes */
function layer(el) { if (!el.showPopover) return; try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch (e) {} }

function renderAll() { if (typeof renderAdmin === 'function') renderAdmin(); checkBadges(); renderHome(); renderFoot(); renderExplorer(); renderJournal(); renderListes(); renderProfil(); if ($('dR').open) drawResto(); if ($('dL').open) drawList(); if ($('dD').open && !duelBusy) drawDuel(); if (MAP && EM === 'map') { drawPlaces(); if (selId) pickPlace(selId); } if (CLOUD) paintAcct(); paintBell(); if ($('dU').open) drawUser(); if ($('dC').open) drawCmts(); if (PEND) tryDeep(); }

/* ---------- fiche resto ---------- */
let curR = null, rsort = 'date', frT;
function openResto(id) {
  if (!resto(id)) return;
  curR = id; $('rB').classList.add('fresh'); drawResto(); countUp($('rB'));
  clearTimeout(frT); frT = setTimeout(() => $('rB').classList.remove('fresh'), 1600);
  if (!$('dR').open) $('dR').showModal(); $('dR').scrollTop = 0;
}
function drawResto() {
  const r = resto(curR); if (!r) return;
  const L = logsOf(curR), a = avg(curR), env = S.envies.includes(curR), my = S.lists.filter(x => x.owner === 'moi');
  const sorted = [...L].sort(rsort === 'pop' ? (x, y) => (y.likes || 0) - (x.likes || 0) : (x, y) => y.date.localeCompare(x.date));
  const me = L.filter(l => l.user === 'moi'), mm = mean(me.map(l => l.note).filter(Boolean));
  const sim = S.restos.filter(x => x.type === r.type && x.id !== r.id).sort((x, y) => avg(y.id) - avg(x.id)).slice(0, 4);
  $('rT').textContent = r.nom;
  $('rB').innerHTML = `<div class="fi"><div>${sw(r, 'span', 'big')}</div><div>
      <div class="mute small">${esc(r.type)} · ${esc(r.ville)} · ${esc(r.prix)}</div>
      <h3>${esc(r.nom)}</h3>
      <div class="rvm"><span class="st">${stars(r2(a))}</span>${chip(a)}</div>
      <div class="small mute">${L.length} avis · ${L.filter(l => l.like).length} coups de cœur</div>
      ${r.st === 'attente' ? '<div class="wait small">En attente de validation : visible par toi seul pour l’instant</div>' : ''}
      ${me.length ? `<div class="you small">Tu y es allé ${me.length} fois${mm ? ` · ta moyenne ${chip(mm)}` : ''}</div>` : ''}
      <div class="act"><button class="cta" data-log="${esc(r.id)}">Noter</button><button class="ghost" data-envie="${esc(r.id)}" aria-pressed="${env}">${env ? '✓ À graille' : '+ À graille'}</button><button class="ghost" data-link="r/${esc(encodeURIComponent(r.id))}" data-lt="${esc(r.nom)} sur Graille">Partager</button></div>
      ${orderLinks(r)}
      ${Number.isFinite(r.lat) ? `<button class="tl onm" data-onmap="${esc(r.id)}">Voir sur la carte</button>` : ''}
      <div class="act">${my.length ? `<select id="alSel" aria-label="Choisir une liste">${my.map(x => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}</select><button class="ghost" data-addlist="${esc(r.id)}">Ajouter à la liste</button>` : `<button class="tl" data-newlist="${esc(r.id)}">Créer une liste avec ce resto</button>`}</div>
    </div></div>
    <div class="two">
      <div><h4>Critère par critère</h4>${CRIT.map(([k, t], i) => { const v = critAvg(curR, k), s = sauce(v); return `<div class="cb"><span>${t}</span><span class="tr"><i style="--i:${i};width:${v / 5 * 100}%;background:${s ? s.c : 'transparent'}"></i></span><b>${fmt(v)}</b></div>`; }).join('')}</div>
      <div><h4>Répartition des notes</h4>${hist(L.map(l => l.note).filter(Boolean))}</div>
    </div>
    ${sim.length ? `<h4>Dans le même genre</h4><div class="grid sim">${sim.map(x => `<div class="pc">${sw(x)}</div>`).join('')}</div>` : ''}
    <div class="rh"><h4>Critiques</h4><select id="rsort" aria-label="Trier les critiques"><option value="date"${rsort === 'date' ? ' selected' : ''}>Plus récentes</option><option value="pop"${rsort === 'pop' ? ' selected' : ''}>Plus aimées</option></select></div>
    ${sorted.map(l => rev(l, false)).join('') || '<p class="mute">Personne n’a encore noté ce resto. Sois le premier.</p>'}`;
}

/* ---------- liste ---------- */
let curL = null, pendingRid = null;
function openList(id) { curL = id; drawList(); if (!$('dL').open) $('dL').showModal(); }
function drawList() {
  const x = S.lists.find(l => l.id === curL); if (!x) { $('dL').close(); return; }
  const own = x.owner === 'moi', name = own ? S.me.pseudo : x.owner, rs = x.items.map(resto).filter(Boolean);
  $('lT').textContent = x.nom;
  $('lB').innerHTML = `<div class="rvh"><button class="tl who" data-u="${esc(name)}">${avOf(name)}<b>${esc(name)}</b></button><span class="mute">· ${rs.length} resto${rs.length > 1 ? 's' : ''}${x.likes ? ` · ♥ ${x.likes}` : ''}</span><button class="x lshr" data-link="l/${esc(encodeURIComponent(x.id))}" data-lt="${esc(x.nom)} sur Graille">Partager</button></div>
    ${x.desc ? `<p>${esc(x.desc)}</p>` : ''}
    <div class="grid" style="margin-top:20px">${rs.map((r, i) => `<div class="pc"><span class="rk">${i + 1}</span>${sw(r)}${own ? `<button class="x" data-rm="${esc(r.id)}" style="margin-top:8px">Retirer</button>` : ''}</div>`).join('')}</div>
    ${rs.length ? '' : '<p class="mute">Liste vide. Ajoute des restos depuis leur fiche.</p>'}
    ${own ? '<p style="margin-top:24px"><button class="x" data-dellist>Supprimer la liste</button></p>' : ''}`;
}

/* ---------- formulaire de repas ---------- */
/* ---------- médias : 4 photos, 1 GIF, 1 vidéo par avis ----------
   Les fichiers vont dans IndexedDB (des centaines de Mo possibles),
   l'avis ne garde que des références { k, id } dans le localStorage. */
/* recherche de GIF : colle ici une clé gratuite créée sur developers.giphy.com */
const GIPHY_KEY = 'vqD2dBbQ0SAuW4tSbtWU1YP0ZhuvGMtK';
const MAXP = 4, MO = 2 ** 20, MAXGIF = 15 * MO, MAXVID = (CLOUD ? 50 : 100) * MO;
const GURL = /^https:\/\/(media\d*|i)\.giphy\.com\/[^\s"'<>\\]+$/;
const KINDS = ['img', 'gif', 'vid'];
let dbP;
const idb = () => dbP ||= new Promise((ok, ko) => {
  const q = indexedDB.open('graille', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('media');
  q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error);
});
async function mTx(mode, fn) {
  const d = await idb();
  return new Promise((ok, ko) => { const t = d.transaction('media', mode), r = fn(t.objectStore('media')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ko(t.error); });
}
const mPut = (id, v) => mTx('readwrite', s => s.put(v, id));
const mGet = id => mTx('readonly', s => s.get(id));
const mKeys = () => mTx('readonly', s => s.getAllKeys());
const mDel = ids => mTx('readwrite', s => { ids.forEach(id => s.delete(id)); });
const dataBlob = u => fetch(u).then(r => r.blob());
const blobData = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsDataURL(b); });
/* une adresse blob: par fichier, gardée pour la session */
const MURL = new Map();
function mUrl(id, still) {
  const k = still ? id + ':s' : id;
  if (!MURL.has(k)) {
    const p = mGet(id).then(v => { const b = v && (still ? v.s || v.b : v.b); if (!b) throw new Error('absent'); return URL.createObjectURL(b); });
    p.catch(() => MURL.delete(k)); MURL.set(k, p);
  }
  return MURL.get(k);
}
/* les balises [data-mid] reçoivent leur fichier dès qu'elles arrivent dans la page */
let hydF = 0;
function hydrate() {
  hydF = 0;
  document.querySelectorAll('[data-mid]:not([data-h])').forEach(el => {
    el.dataset.h = '';
    mUrl(el.dataset.mid, 'still' in el.dataset).then(u => { el.src = u; }).catch(() => el.closest('.mt,.mp,.mvf')?.classList.add('gone'));
  });
}
new MutationObserver(() => { if (!hydF) hydF = requestAnimationFrame(hydrate); }).observe(document.body, { childList: true, subtree: true });

/* nettoie une liste de médias venue du brouillon ou d'un fichier importé */
function cleanMedia(a) {
  const out = [], n = { img: 0, gif: 0, vid: 0 }, lim = { img: MAXP, gif: 1, vid: 1 };
  for (const m of Array.isArray(a) ? a : []) {
    if (!m || typeof m !== 'object' || !KINDS.includes(m.k) || n[m.k] >= lim[m.k]) continue;
    const w = Math.min(20000, Math.max(0, Math.round(+m.w || 0))), h = Math.min(20000, Math.max(0, Math.round(+m.h || 0)));
    let x;
    /* fichier envoyé dans le stockage du site : seulement nos propres adresses */
    const sbOk = u => typeof u === 'string' && u.startsWith(SBM) && /^[\w-]+\/[\w-]+\.[a-z0-9]{2,4}$/.test(u.slice(SBM.length));
    if (m.src === 'sb') {
      if (!sbOk(m.url)) continue;
      x = { k: m.k, src: 'sb', url: m.url, still: sbOk(m.still) ? m.still : '', w, h }; if (m.k === 'vid') x.dur = Math.min(86400, Math.max(0, +m.dur || 0));
    } else if (m.k === 'gif' && typeof m.url === 'string') {
      if (!GURL.test(m.url)) continue;
      x = { k: 'gif', src: 'giphy', url: m.url, still: typeof m.still === 'string' && GURL.test(m.still) ? m.still : '', w, h, t: String(m.t ?? '').slice(0, 80) };
    } else if (typeof m.id === 'string' && /^m[a-z0-9]{1,39}$/.test(m.id)) {
      x = { k: m.k, id: m.id, w, h }; if (m.k === 'vid') x.dur = Math.min(86400, Math.max(0, +m.dur || 0));
    } else continue;
    n[m.k]++; out.push(x);
  }
  return out;
}

const durTxt = s => { s = Math.round(s || 0); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const mName = m => m.k === 'vid' ? 'la vidéo' : m.k === 'gif' ? 'le GIF' : 'la photo';
/* full : dans la visionneuse (GIF animé même en mouvement réduit, vidéo lisible) */
function mTag(m, full) {
  const still = !full && (m.k === 'vid' || (m.k === 'gif' && RM.matches));
  if (m.url && m.k === 'vid') return full ? `<video src="${esc(m.url)}" controls autoplay playsinline></video>` : `<img src="${esc(m.still || '')}" alt="Aperçu de la vidéo" loading="lazy">`;
  if (m.url) return `<img src="${esc(still && m.still ? m.still : m.url)}" alt="${m.k === 'img' ? 'Photo du repas' : esc(m.t || 'GIF')}"${full ? '' : ' loading="lazy"'} referrerpolicy="no-referrer">`;
  if (m.k === 'vid' && full) return `<video data-mid="${esc(m.id)}" controls autoplay playsinline></video>`;
  return `<img data-mid="${esc(m.id)}"${still ? ' data-still' : ''} alt="${m.k === 'vid' ? 'Aperçu de la vidéo' : m.k === 'gif' ? 'GIF' : 'Photo du repas'}"${full ? '' : ' loading="lazy"'}>`;
}
const mBadge = m => m.k === 'gif' ? '<span class="mbg">GIF</span>' : m.k === 'vid' ? `<span class="mbg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>${durTxt(m.dur)}</span>` : '';
/* à l'affichage : la vidéo d'abord, puis les photos, puis le GIF */
const KO = { vid: 0, img: 1, gif: 2 }, shown = l => [...(l.media || [])].sort((a, b) => KO[a.k] - KO[b.k]);
const mLabel = (m, i, n) => m.k === 'vid' ? `Lire la vidéo, ${durTxt(m.dur)}` : m.k === 'gif' ? 'Voir le GIF' : `Voir la photo${n > 1 ? ` ${i + 1} sur ${n}` : ''}`;
/* journal : une rangée de miniatures */
const mStrip = l => l.media?.length ? `<div class="mst">${shown(l).map((m, i) => `<button type="button" class="mt k-${m.k}" data-mv="${esc(l.id)}" data-mi="${i}" aria-label="${mLabel(m, i, l.media.length)}">${mTag(m)}${m.k === 'img' ? '' : `<span class="mbg">${m.k === 'gif' ? 'GIF' : durTxt(m.dur)}</span>`}</button>`).join('')}</div>` : '';
/* grille façon Twitter : 1 grand, 2 côte à côte, 1 + 2, 2 × 2, et « +N » au-delà */
function mediaGrid(l, sc) {
  const M = shown(l); if (!M.length) return '';
  const n = Math.min(4, M.length), one = M.length === 1 ? M[0] : null;
  const ar = one && one.w && one.h ? Math.min(16 / 9, Math.max(3 / 4, one.w / one.h)) : 0;
  const st = [ar ? `--ar:${ar.toFixed(3)}` : '', sc ? `--mc:${sc.c};--mi:${ink(sc.c)}` : ''].filter(Boolean).join(';');
  return `<div class="mg n${n}"${st ? ` style="${st}"` : ''}>${M.slice(0, 4).map((m, i) => `<button type="button" class="mt k-${m.k}" data-mv="${esc(l.id)}" data-mi="${i}" aria-label="${mLabel(m, i, M.length)}">${mTag(m)}${m.k === 'vid' ? '<span class="mplay" aria-hidden="true"></span>' : ''}${mBadge(m)}${i === 3 && M.length > 4 ? `<span class="more">+${M.length - 4}</span>` : ''}</button>`).join('')}</div>`;
}

/* visionneuse plein écran */
let VW = { M: [], i: 0, cap: '' };
function openViewer(lid, i) {
  const l = S.logs.find(x => x.id === lid); if (!l?.media?.length) return;
  const r = resto(l.rid);
  VW = { M: shown(l), i: Math.min(+i || 0, l.media.length - 1), cap: `${who(l)}${r ? ' · ' + r.nom : ''}` };
  drawViewer(); if (!$('dM').open) $('dM').showModal();
}
function drawViewer() {
  const { M, i } = VW, m = M[i];
  $('mvS').innerHTML = `<figure class="mvf k-${m.k}">${mTag(m, true)}</figure>`;
  $('mvC').textContent = M.length > 1 ? `${i + 1} / ${M.length}` : '';
  $('mvT').textContent = VW.cap;
  $('dM').classList.toggle('solo', M.length < 2);
}
const vGo = d => { if (VW.M.length < 2) return; VW.i = (VW.i + d + VW.M.length) % VW.M.length; drawViewer(); };
$('dM').addEventListener('close', () => { $('mvS').innerHTML = ''; });
$('dM').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); vGo(k); } });
$('dM').addEventListener('click', e => { if (e.target === $('dM') || e.target === $('mvS') || e.target.classList.contains('mvf')) $('dM').close(); });
{
  let p0 = null;
  $('mvS').addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('video')) p0 = [e.clientX, e.clientY]; });
  $('mvS').addEventListener('pointerup', e => {
    if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; p0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) vGo(dx < 0 ? 1 : -1);
    else if (dy > 90) $('dM').close();
  });
  $('mvS').addEventListener('pointercancel', () => { p0 = null; });
}

/* ---------- ajout des médias dans le formulaire ---------- */
const LF = { edit: null, rating: 0, crit: {}, tags: [], media: [] };
const cnt = k => LF.media.filter(m => m.k === k).length;
let mBusy = 0;
function paintMedia() {
  const M = LF.media;
  $('lphp').innerHTML = M.map((m, i) => `<div class="mp k-${m.k}">${mTag(m)}${mBadge(m)}<button type="button" class="mrm" data-rmm="${i}" aria-label="Retirer ${mName(m)}">×</button></div>`).join('') + '<div class="mp ld" role="status" aria-label="Chargement"><i></i></div>'.repeat(mBusy);
  $('lmc').innerHTML = M.length || mBusy ? `${cnt('img')}/${MAXP} photos · ${cnt('gif')}/1 GIF · ${cnt('vid')}/1 vidéo` : `Jusqu’à ${MAXP} photos, 1 GIF et 1 vidéo<span class="kbonly"> · glisse ou colle tes fichiers ici</span>`;
}
const within = (p, ms) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error('timeout')), ms))]);
const jpeg = (c, q = .82) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('canvas')), 'image/jpeg', q));
function paint(src, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.fillStyle = '#1a0a06'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height); return c;
}
/* photo : réduite à 1600 px en JPEG. GIF : gardé tel quel (il reste animé) + une image fixe */
async function fromImage(f, gif) {
  const u = URL.createObjectURL(f);
  try {
    const img = new Image(); img.src = u; await img.decode();
    const w = img.naturalWidth, h = img.naturalHeight, id = 'm' + uid();
    if (gif) { await mPut(id, { b: f, s: await jpeg(paint(img, w, h, 800), .8) }); return { k: 'gif', id, w, h }; }
    const c = paint(img, w, h, 1600);
    await mPut(id, { b: await jpeg(c) }); return { k: 'img', id, w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(u); }
}
/* vidéo : gardée telle quelle + une image d'aperçu prise vers la demi seconde */
async function fromVideo(f) {
  const u = URL.createObjectURL(f), v = document.createElement('video');
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
    await within(new Promise((ok, ko) => { v.onloadeddata = ok; v.onerror = () => ko(v.error); }), 20000);
    const dur = Number.isFinite(v.duration) ? v.duration : 0, t = Math.min(.5, dur / 3);
    if (t > 0) await within(new Promise(ok => { v.onseeked = ok; v.currentTime = t; }), 4000).catch(() => {});
    const w = v.videoWidth, h = v.videoHeight; if (!w || !h) throw new Error('video');
    const id = 'm' + uid();
    await mPut(id, { b: f, s: await jpeg(paint(v, w, h, 1000), .8) });
    return { k: 'vid', id, w, h, dur: Math.round(dur * 10) / 10 };
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); }
}
/* range un média : 4 photos max, et le GIF ou la vidéo remplacent l'ancien */
function putMedia(m, warn) {
  if (m.k === 'img') { if (cnt('img') < MAXP) LF.media.push(m); else warn.add(`${MAXP} photos max par avis`); return; }
  const i = LF.media.findIndex(x => x.k === m.k);
  if (i < 0) LF.media.push(m);
  else { LF.media[i] = m; warn.add(m.k === 'vid' ? '1 vidéo par avis : l’ancienne est remplacée' : '1 GIF par avis : l’ancien est remplacé'); }
}
let askedPersist = false;
async function addFiles(list) {
  const all = [...list], files = all.filter(f => /^(image|video)\//.test(f.type)), warn = new Set();
  if (!files.length) { if (all.length) toast('Seulement des photos, des GIF ou des vidéos'); return; }
  if (!('indexedDB' in window)) { toast('Ton navigateur ne permet pas de garder les médias'); return; }
  if (!askedPersist) { askedPersist = true; navigator.storage?.persist?.().catch(() => {}); }
  for (const f of files) {
    const k = f.type === 'image/gif' ? 'gif' : f.type.startsWith('video/') ? 'vid' : 'img';
    if (k === 'img' && cnt('img') >= MAXP) { warn.add(`${MAXP} photos max par avis`); continue; }
    if (k === 'gif' && f.size > MAXGIF) { warn.add('GIF trop lourd : 15 Mo max'); continue; }
    if (k === 'vid' && f.size > MAXVID) { warn.add(`Vidéo trop lourde : ${MAXVID / MO} Mo max`); continue; }
    mBusy++; paintMedia();
    try { putMedia(k === 'vid' ? await fromVideo(f) : await fromImage(f, k === 'gif'), warn); }
    catch (e) { warn.add(e?.name === 'QuotaExceededError' ? 'Stockage du navigateur plein' : k === 'vid' ? 'Ton navigateur ne sait pas lire cette vidéo' : 'Impossible de lire cette image'); }
    finally { mBusy--; paintMedia(); }
  }
  snap(); if (warn.size) toast([...warn].join(' · '));
}
$('lph').addEventListener('change', () => { const f = [...$('lph').files]; $('lph').value = ''; addFiles(f); });
$('lgf').addEventListener('change', () => { const f = [...$('lgf').files]; $('lgf').value = ''; if (f.length) { $('dF').close(); addFiles(f); } });
/* glisser-déposer et coller (Ctrl V) dans le formulaire, comme sur Discord */
{
  const G = $('dG'), box = $('lmb'), hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  G.addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); box.classList.add('drop'); } });
  G.addEventListener('dragleave', e => { if (!e.relatedTarget || !G.contains(e.relatedTarget)) box.classList.remove('drop'); });
  G.addEventListener('drop', e => { box.classList.remove('drop'); if (!e.dataTransfer?.files.length) return; e.preventDefault(); addFiles(e.dataTransfer.files); });
  G.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); addFiles(f); } });
}

/* ---------- sélecteur de GIF façon Discord / Twitter (GIPHY) ---------- */
const GTERMS = ['Miam', 'J’ai faim', 'Burger', 'Frites', 'Tacos', 'Pizza', 'Trop bon', 'Beurk', 'Chef', 'Repu'];
let gAb, gT, GRES = [];
/* la clé gratuite donne 100 appels par heure : une recherche déjà faite n'est pas refaite */
const GCACHE = new Map();
function openGif() {
  const on = !!GIPHY_KEY;
  $('gq').value = ''; $('gsr').hidden = $('gpc').hidden = !on; $('gpw').hidden = !on;
  if (on) { $('gpc').innerHTML = GTERMS.map(t => `<button type="button" class="chip" data-gt="${esc(t)}">${esc(t)}</button>`).join(''); gSearch(''); }
  else $('gpg').innerHTML = '<div class="gpe"><b>La recherche de GIF arrive bientôt</b><p class="mute small">En attendant, importe un GIF depuis ton appareil : il restera animé.</p></div>';
  $('dF').showModal();
  if (on && matchMedia('(hover:hover)').matches) $('gq').focus();
}
async function gSearch(q) {
  gAb?.abort(); const ab = gAb = new AbortController();
  const u = new URL(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}`);
  u.search = new URLSearchParams({ api_key: GIPHY_KEY, limit: 24, rating: 'pg-13', bundle: 'messaging_non_clips', ...(q ? { q, lang: 'fr' } : {}) });
  $('gpg').setAttribute('aria-busy', 'true');
  try {
    const ck = q.toLowerCase();
    let j = GCACHE.get(ck);
    if (!j) {
      const r = await fetch(u, { signal: ab.signal, referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error(r.status === 429 ? 'quota' : String(r.status));
      j = await r.json(); GCACHE.set(ck, j);
    }
    GRES = (Array.isArray(j.data) ? j.data : []).map(g => {
      const I = g.images || {}, p = I.fixed_width || {}, f = I.downsized_medium || I.original || {}, st = I.fixed_width_still || I.original_still || {};
      return { k: 'gif', src: 'giphy', url: f.url, prev: RM.matches && st.url ? st.url : p.webp || p.url, still: st.url || '', w: +f.width || +p.width || 1, h: +f.height || +p.height || 1, t: String(g.title || '').slice(0, 80) };
    }).filter(g => GURL.test(g.url || '') && GURL.test(g.prev || ''));
    $('gpg').innerHTML = GRES.length ? '<div class="gcol">' + GRES.map((g, i) => `<button type="button" class="gi" data-gp="${i}" style="aspect-ratio:${g.w}/${g.h}" aria-label="${esc(g.t || 'GIF')}"><img src="${esc(g.prev)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('') + '</div>' : `<p class="gpe mute">Aucun GIF pour « ${esc(q)} »</p>`;
    $('gpg').scrollTop = 0;
  } catch (e) { if (e.name !== 'AbortError') $('gpg').innerHTML = e.message === 'quota' ? '<p class="gpe mute">Trop de recherches de GIF cette heure ci. Réessaie un peu plus tard, ou importe un GIF de ton appareil.</p>' : '<p class="gpe mute">Impossible de charger les GIF. Vérifie ta connexion.</p>'; }
  finally { if (ab === gAb) $('gpg').removeAttribute('aria-busy'); }
}
$('gq').addEventListener('input', () => { clearTimeout(gT); gT = setTimeout(() => gSearch($('gq').value.trim()), 350); });
$('gq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(gT); gSearch($('gq').value.trim()); } });
function pickGif(i) {
  const g = GRES[i]; if (!g) return;
  const warn = new Set(); putMedia({ k: 'gif', src: 'giphy', url: g.url, still: g.still, w: g.w, h: g.h, t: g.t }, warn);
  $('dF').close(); paintMedia(); snap(); buzz(8);
  if (warn.size) toast([...warn].join(' · '));
}
function fillRestoSelect() { const v = $('lr').value; $('lr').innerHTML = sortedRestos().map(r => `<option value="${esc(r.id)}">${esc(r.nom)}</option>`).join(''); if (resto(v)) $('lr').value = v; }
function critRows() {
  $('lcr').innerHTML = CRIT.map(([k, t]) => `<div class="cr"><span>${t}</span><div class="dots" role="group" aria-label="${t}">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="dot" data-ck="${k}" data-cv="${v}" aria-label="${t} ${v} sur 5" aria-pressed="${(LF.crit[k] || 0) >= v}" style="--s:${SAUCES[v - 1].c};--d:${(v - 1) * 55}ms"></button>`).join('')}</div><span class="cv" id="cv-${k}">${LF.crit[k] ? SAUCES[LF.crit[k] - 1].n : '–'}</span></div>`).join('');
}
function tagRow() { $('ltg').innerHTML = TAGS.map(t => `<button type="button" class="chip" data-tag="${esc(t)}" aria-pressed="${LF.tags.includes(t)}">${esc(t)}</button>`).join(''); }
function paintStars(v) { const s = sauce(v); $('lsOn').style.width = v / 5 * 100 + '%'; $('lsOn').style.color = s ? s.c : 'var(--ink)'; }
function setRating(v) {
  LF.rating = Math.max(0, Math.min(5, v));
  paintStars(LF.rating);
  $('ls').setAttribute('aria-valuenow', LF.rating);
  $('ls').setAttribute('aria-valuetext', LF.rating ? `${fmt(LF.rating)} sur 5` : 'Pas noté');
  const s = sauce(LF.rating);
  $('lsTxt').innerHTML = s ? `${chip(LF.rating)} <span class="small mute">sauce ${s.s}</span>` : '<span class="mute small">Clique sur les étoiles</span>';
}
const setMode = m => document.querySelectorAll('[name=mode]').forEach(i => i.checked = i.value === m);
function resetLog() { $('fLog').reset(); LF.edit = null; LF.rating = 0; LF.crit = {}; LF.tags = []; LF.media = []; }
function openLog(rid, editId) {
  if (needAuth('Crée ton compte pour noter ce repas', () => openLog(rid, editId))) return;
  fillRestoSelect();
  if (editId) {
    const l = S.logs.find(x => x.id === editId); if (!l) return;
    Object.assign(LF, { edit: editId, rating: l.note || 0, crit: { ...(l.crit || {}) }, tags: [...(l.tags || [])], media: (l.media || []).map(m => ({ ...m })) });
    $('lr').value = l.rid; $('lc').value = l.cmd || ''; $('lp').value = l.prix || ''; $('ld').value = l.date; $('lt').value = l.txt || ''; $('ll').checked = !!l.like; setMode(l.mode || '');
    $('lgo').textContent = 'Mettre à jour'; $('lgT').textContent = 'Modifier ton repas';
  } else {
    if (LF.edit) resetLog();
    if (rid && resto(rid)) $('lr').value = rid;
    $('lgo').textContent = 'Enregistrer'; $('lgT').textContent = 'Noter un repas';
  }
  if (!$('ld').value) $('ld').value = today();
  setRating(LF.rating); critRows(); tagRow(); paintMedia();
  $('ldr').textContent = !editId && draftHas(readForm()) ? 'Brouillon repris' : '';
  if ($('dR').open) $('dR').close();
  if (!$('dG').open) $('dG').showModal();
}
const fromX = e => { const b = $('ls').getBoundingClientRect(); return Math.max(.5, Math.min(5, Math.ceil(((e.clientX - b.left) / b.width) * 10) / 2)); };
function rateFx(x, y, prev) {
  buzz(LF.rating === 5 ? [12, 40, 18] : 6);
  const s = sauce(LF.rating);
  if (s && s.n !== prev) { $('lsTxt').querySelector('.sc')?.classList.add('splat'); burst(x, y, { colors: [s.c], n: 7, spread: 40, host: $('dG') }); }
  if (LF.rating === 5) { const st = $('ls'); st.classList.remove('hot'); void st.offsetWidth; st.classList.add('hot'); burst(x, y, { colors: SEEDS, shape: 'seed', n: 22, spread: 120, host: $('dG') }); }
}
$('ls').addEventListener('pointermove', e => paintStars(fromX(e)));
$('ls').addEventListener('pointerleave', () => paintStars(LF.rating));
$('ls').addEventListener('click', e => { const prev = sauce(LF.rating)?.n, v = fromX(e); setRating(v === LF.rating ? 0 : v); rateFx(e.clientX, e.clientY, prev); snap(); });
$('ls').addEventListener('keydown', e => {
  const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[e.key];
  if (d) { e.preventDefault(); const prev = sauce(LF.rating)?.n; setRating(LF.rating + d); const b = $('ls').getBoundingClientRect(); rateFx(b.left + b.width * LF.rating / 5, b.top + b.height / 2, prev); snap(); }
  if (e.key === 'Home') { e.preventDefault(); setRating(0); } if (e.key === 'End') { e.preventDefault(); setRating(5); }
});
$('ll').addEventListener('change', () => { if ($('ll').checked) { const b = $('ll').getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, { colors: ['#d7261e', '#e2502c', '#f28a2e'], n: 12, spread: 55, host: $('dG') }); } });

let logBusy = false;
$('fLog').addEventListener('submit', async e => {
  e.preventDefault();
  const rid = $('lr').value; if (!resto(rid) || logBusy) return;
  if (needAuth('Connecte-toi pour enregistrer ce repas')) return;
  const data = { rid, note: LF.rating, like: $('ll').checked, crit: { ...LF.crit }, tags: [...LF.tags], mode: document.querySelector('[name=mode]:checked')?.value || '', cmd: $('lc').value.trim(), prix: Math.max(0, parseFloat(String($('lp').value).replace(',', '.')) || 0), txt: $('lt').value.trim(), date: $('ld').value || today(), media: LF.media.map(m => ({ ...m })) };
  /* en ligne : les photos et vidéos partent d'abord dans le stockage */
  if (CLOUD && data.media.some(m => !m.url)) {
    const b = $('lgo'), lbl = b.textContent; logBusy = true; b.disabled = true; b.textContent = 'Envoi des médias…';
    try { data.media = await cUpMedia(data.media); }
    catch (x) { toast(`Médias pas envoyés : ${cMsg(x)}`); return; }
    finally { logBusy = false; b.disabled = false; b.textContent = lbl; }
  }
  const was = LF.edit;
  let nl = null;
  if (was) { const l = S.logs.find(x => x.id === was); if (l) { Object.assign(l, data); delete l.photo; } lastNew = was; }
  else { nl = { id: uid(), user: 'moi', likes: 0, ...data }; S.logs.push(nl); lastNew = nl.id; }
  if (CLOUD) cSaveReview(nl || S.logs.find(x => x.id === was));
  try { localStorage.removeItem(DK); } catch (e) {}
  const ok = save();
  resetLog(); $('dG').close(); renderAll(); snap();
  if (nl) receipt(nl); else toast('Repas mis à jour');
  if (!ok) toast('Stockage du navigateur plein : le repas ne sera pas gardé après fermeture');
  setTimeout(() => { lastNew = null; }, 2500);
});
$('fSpot').addEventListener('submit', e => {
  e.preventDefault();
  const nom = $('an').value.trim(); if (!nom) return;
  const r = { id: 'u' + uid(), nom: nom.slice(0, 60), type: CATS[$('at').value] ? $('at').value : 'Burger', prix: $('ap').value, ville: $('av').value.trim().slice(0, 40) || 'Indépendant' };
  S.restos.push(r); if (CLOUD) cResto(r); save(); $('fSpot').reset(); $('dS').close(); renderAll(); snap();
  toast(r.st === 'attente' ? `${r.nom} proposé : visible par tous dès qu’il sera validé` : `${r.nom} ajouté`); openResto(r.id);
});
$('fNew').addEventListener('submit', e => {
  e.preventDefault();
  const nom = $('nn').value.trim(); if (!nom) return;
  const x = { id: 'm' + uid(), owner: 'moi', nom: nom.slice(0, 80), desc: $('nd').value.trim(), items: pendingRid ? [pendingRid] : [], likes: 0 };
  S.lists.push(x); if (CLOUD) cSaveList(x); save(); $('fNew').reset(); $('dN').close();
  const fromResto = pendingRid; pendingRid = null; renderAll(); snap();
  toast(`Liste « ${x.nom} » créée`);
  if (!fromResto) openList(x.id);
});
$('hs').addEventListener('submit', e => { e.preventDefault(); const [x, y] = centerOf($('hs').querySelector('.cta')); splashTo('explorer', x, y, { fast: true, sub: $('hq').value.trim() ? `Recherche : ${$('hq').value.trim()}` : undefined, apply: () => { $('q').value = $('hq').value; F.type = ''; F.sauce = -1; renderExplorer(); } }); });

/* ---------- ticket de caisse ---------- */
let rcT;
function receipt(l) {
  buzz([10, 50, 10, 50, 10]);
  const r = resto(l.rid); if (!r) return;
  const s = sauce(l.note), now = new Date();
  $('rp').innerHTML = `<div class="rl">${SAUCES.map(x => `<span style="background:${x.c}"></span>`).join('')}</div><div class="rr"><span>GRAILLE</span><span>n° ${String(mine().length).padStart(4, '0')}</span></div><div class="rr"><span>${dfmt(l.date)}</span><span>${pad(now.getHours())}:${pad(now.getMinutes())}</span></div><hr>
    <div><strong>${esc(r.nom)}</strong></div>${l.cmd ? `<div>${esc(l.cmd)}</div>` : ''}
    <div class="rr"><span>${stars(l.note) || 'Pas noté'}${l.like ? ' ♥' : ''}</span><span>${s ? esc(s.n) : ''}</span></div>
    <div class="rr"><span>${esc(l.mode || 'Repas')}</span><span>${eur(l.prix)}</span></div><hr><div class="rc">Merci, à la prochaine graille</div>`;
  const w = $('rslot'), el = $('rcpt');
  w.style.top = document.querySelector('header').offsetHeight + 'px'; w.hidden = false;
  el.classList.remove('print', 'out'); void el.offsetWidth; el.classList.add('print');
  clearTimeout(rcT);
  rcT = setTimeout(() => { el.classList.remove('print'); el.classList.add('out'); setTimeout(() => { w.hidden = true; }, 520); }, 3800);
  toast(`${r.nom} ajouté à ton journal`);
}

/* ---------- toast + annuler ---------- */
let undoFn = null, tT;
/* le toast passe en popover pour rester visible même quand une fenêtre est ouverte */
function hideToast() { const el = $('toast'); el.hidden = true; try { el.hidePopover?.(); } catch (e) {} }
function toast(msg, undo) { undoFn = undo || null; $('toastT').textContent = msg; $('toastU').hidden = !undo; $('toast').hidden = false; layer($('toast')); clearTimeout(tT); tT = setTimeout(hideToast, 5500); }
$('toastU').addEventListener('click', () => { if (undoFn) undoFn(); hideToast(); });

/* ---------- navigation ---------- */
const VIEWS = ['accueil', 'explorer', 'journal', 'listes', 'profil', 'admin'];
function route() {
  deepLink();
  let v = location.hash.slice(1); if (!VIEWS.includes(v)) v = 'accueil';
  /* l'espace admin ne s'ouvre qu'aux comptes admin (la base, elle, refuse le reste) */
  if (v === 'admin' && !(CLOUD && ADMIN)) v = 'accueil';
  if (v === 'admin' && typeof renderAdmin === 'function') renderAdmin(true);
  LASTV = v;
  document.querySelectorAll('.view').forEach(e => e.hidden = e.id !== 'v-' + v);
  document.querySelectorAll('nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + v ? 'page' : 'false'));
  scrollTo(0, 0); movePill();
  if (v === 'journal') $('jhm').scrollLeft = $('jhm').scrollWidth;
  if (v === 'explorer' && EM === 'map') requestAnimationFrame(() => MAP?.invalidateSize());
}
/* la pastille de verre glisse sous le lien de la page en cours */
/* en changeant de page, la pastille (et la lentille des onglets sur téléphone)
   s'étire comme une goutte : le bord avant part vite, l'arrière suit */
let pillR = null, lensR = null;
function place(el, a) { el.style.left = a.offsetLeft + 'px'; el.style.top = a.offsetTop + 'px'; el.style.width = a.offsetWidth + 'px'; el.style.height = a.offsetHeight + 'px'; return { l: a.offsetLeft, w: a.offsetWidth }; }
function moveLens() {
  const a = document.querySelector('.tabs a[aria-current=page]'), L = $('lens'); if (!L) return;
  if (!a || !a.offsetWidth) { L.style.opacity = '0'; lensR = null; return; }
  L.style.opacity = ''; const o = lensR; lensR = place(L, a);
  if (o && o.l !== lensR.l && !RM.matches) goo(L, o, lensR);
}
function movePill() {
  moveLens();
  const a = document.querySelector('header nav a[aria-current=page]'), p = $('pill'); p.style.opacity = a ? '' : '0'; if (!a) return;
  const o = pillR, n = pillR = place(p, a);
  if (!o || o.l === n.l || RM.matches) return;
  goo(p, o, n);
}
function goo(p, o, n) {
  if (!p.animate) return;
  const fwd = n.l > o.l, oR = o.l + o.w, nR = n.l + n.w;
  /* à mi-chemin : le bord avant est déjà arrivé, l'arrière n'a fait qu'un quart du trajet */
  const sl = fwd ? o.l + (n.l - o.l) * .25 : n.l, sr = fwd ? nR : oR + (nR - oR) * .25;
  p.animate([
    { left: o.l + 'px', width: o.w + 'px', transform: 'scale(1)' },
    { offset: .38, left: sl + 'px', width: (sr - sl) + 'px', transform: 'scale(1,.82)' },
    { offset: .75, left: (n.l + (fwd ? 3 : -3)) + 'px', width: n.w + 'px', transform: 'scale(1,1.04)' },
    { left: n.l + 'px', width: n.w + 'px', transform: 'scale(1)' }
  ], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)' });
}
function go(v) { if (location.hash !== '#' + v) location.hash = v; else route(); }
addEventListener('hashchange', route);
addEventListener('resize', movePill);
document.fonts?.ready.then(movePill);

/* ---------- pot de sauce : transition entre les pages ---------- */
const VS = { accueil: [0, 'Accueil'], explorer: [2, 'Explorer'], journal: [1, 'Mon journal'], listes: [3, 'Listes'], profil: [4, 'Profil'] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const curView = () => { const v = location.hash.slice(1); return VIEWS.includes(v) ? v : 'accueil'; };
function splatPath() {
  const n = 24, P = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = (i % 2 ? 50 : 60) + Math.random() * 18 + (Math.random() < .3 ? 30 : 0); P.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]); }
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], f = v => v.toFixed(1);
  let m = mid(P[n - 1], P[0]), d = `M${f(m[0])} ${f(m[1])}`;
  for (let i = 0; i < n; i++) { const q = mid(P[i], P[(i + 1) % n]); d += `Q${f(P[i][0])} ${f(P[i][1])} ${f(q[0])} ${f(q[1])}`; }
  return d + 'Z';
}
function streaks() {
  const W = innerWidth, H = 170; let h = `<rect x="0" y="${H - 2}" width="${W}" height="4"/>`;
  for (let x = -10; x < W; x += 26 + Math.random() * 60) {
    const w = 12 + Math.random() * 26, len = 20 + Math.random() * 130;
    h += `<rect x="${x.toFixed(0)}" y="${(H - len).toFixed(0)}" width="${w.toFixed(0)}" height="${(len + 4).toFixed(0)}" rx="${(w / 2).toFixed(0)}"/>`;
    if (Math.random() < .35) { const r = w * .32; h += `<circle cx="${(x + w / 2).toFixed(0)}" cy="${(H - len - r * 2.6).toFixed(0)}" r="${r.toFixed(1)}"/>`; }
  }
  $('streaks').setAttribute('viewBox', `0 0 ${W} ${H}`); $('streaks').innerHTML = h;
}
let splashing = false;
async function splashTo(view, x, y, opt = {}) {
  const apply = opt.apply || (() => {});
  if (splashing) return;
  if (RM.matches) { apply(); go(view); return; }
  splashing = true;
  buzz(12);
  const s = SAUCES[opt.sauce ?? VS[view][0]], fast = !!opt.fast, O = $('splash'), P = $('potfx'), B = $('blob'), C = $('curtain'), D = $('dropz');
  O.style.setProperty('--s', s.c); O.style.setProperty('--si', ink(s.c));
  $('ctT').textContent = opt.title || VS[view][1];
  $('ctS').textContent = opt.sub || `Sauce ${s.s.toLowerCase()}`;
  $('blobP').setAttribute('d', splatPath());
  P.classList.remove('open'); P.style.visibility = 'visible'; D.innerHTML = '';
  O.hidden = false;
  const at = `translate(${x - 48}px,${y - 48}px)`;
  try {
    await P.animate([{ transform: `${at} scale(.2) rotate(-25deg)`, opacity: 0 }, { transform: `${at} scale(1.12) rotate(6deg)`, opacity: 1, offset: .7 }, { transform: `${at} scale(1)`, opacity: 1 }], { duration: fast ? 220 : 320, easing: 'ease-out', fill: 'forwards' }).finished;
    P.classList.add('open');
    await P.animate([{ transform: `${at} scale(1)` }, { transform: `${at} scale(1.14,.8)` }, { transform: `${at} scale(.94,1.12)` }], { duration: fast ? 150 : 220, easing: 'ease-in-out', fill: 'forwards' }).finished;
    const ox = x, oy = y - 22, far = Math.max(Math.hypot(ox, oy), Math.hypot(innerWidth - ox, oy), Math.hypot(ox, innerHeight - oy), Math.hypot(innerWidth - ox, innerHeight - oy));
    const k = far / 46, bt = `translate(${ox - 100}px,${oy - 100}px)`;
    const grow = B.animate([{ transform: `${bt} scale(0) rotate(0deg)` }, { transform: `${bt} scale(${k * .18}) rotate(8deg)`, offset: .25 }, { transform: `${bt} scale(${k}) rotate(30deg)` }], { duration: fast ? 430 : 600, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    for (let i = 0; i < 18; i++) {
      const el = document.createElement('i'), sz = 8 + Math.random() * 34, a = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 380;
      el.style.width = el.style.height = sz + 'px'; D.appendChild(el);
      const tx = ox + Math.cos(a) * dist - sz / 2, ty = oy + Math.sin(a) * dist - sz / 2, deg = a * 180 / Math.PI;
      el.animate([{ transform: `translate(${ox - sz / 2}px,${oy - sz / 2}px) rotate(${deg}deg) scale(.3)` }, { transform: `translate(${(ox + tx) / 2}px,${(oy + ty) / 2}px) rotate(${deg}deg) scale(2.2,.7)`, offset: .5 }, { transform: `translate(${tx}px,${ty}px) rotate(${deg}deg) scale(1.3)` }], { duration: (fast ? 380 : 520) + Math.random() * 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    }
    P.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 120, fill: 'forwards' });
    await grow.finished;
    C.style.visibility = 'visible';
    B.getAnimations().forEach(a => a.cancel()); D.innerHTML = ''; P.style.visibility = 'hidden'; P.getAnimations().forEach(a => a.cancel());
    apply(); go(view);
    $('ctT').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'ease-out' });
    await sleep(fast ? 320 : 620);
    streaks();
    await C.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${innerHeight + 180}px)` }], { duration: fast ? 700 : 900, easing: 'cubic-bezier(.62,0,.5,1)', fill: 'forwards' }).finished;
  } finally {
    O.hidden = true; C.getAnimations().forEach(a => a.cancel()); C.style.visibility = 'hidden'; P.getAnimations().forEach(a => a.cancel()); P.classList.remove('open'); $('potBtn').classList.remove('open', 'gone');
    splashing = false;
  }
}
const centerOf = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
/* tire une sauce au hasard parmi celles qui ont des restos, et y emmène */
function pickSauce(x, y, onPick) {
  if (splashing) return;
  const counts = SAUCES.map(sc => S.restos.filter(r => sauce(avg(r.id)) === sc).length);
  const ok = SAUCES.map((_, i) => i).filter(i => counts[i] > 0);
  if (!ok.length) return;
  const i = ok[Math.floor(Math.random() * ok.length)], sc = SAUCES[i];
  onPick?.(sc);
  splashTo('explorer', x, y, { sauce: i, title: sc.n, sub: `${plural(counts[i], 'resto')} sauce ${sc.s.toLowerCase()}`, apply: () => { F.sauce = i; F.type = ''; $('q').value = ''; $('fp').value = ''; $('fs').value = 'note'; renderExplorer(); snap(); } });
}
$('potBtn').addEventListener('click', () => {
  const [x, y] = centerOf($('potBtn').querySelector('.potsvg'));
  pickSauce(x, y, sc => { $('potBtn').style.setProperty('--s', sc.c); $('potBtn').classList.add('open'); setTimeout(() => $('potBtn').classList.add('gone'), 60); });
});
let potI = 2;
setInterval(() => { if (splashing || RM.matches || $('v-accueil').hidden) return; potI = (potI + 1) % 5; $('potBtn').style.setProperty('--s', SAUCES[potI].c); }, 2400);

/* ======================================================================
   App installable (PWA) : icône sur l'écran d'accueil, plein écran, hors connexion
   ====================================================================== */
let instEv = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IK = 'graille_inst_off';
/* le service worker ne marche que servi en http(s), pas en ouvrant le fichier directement */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEv = e; paintInstall(); });
addEventListener('appinstalled', () => { instEv = null; paintInstall(); toast('Graille est installée, retrouve-la sur ton écran d’accueil'); });
const canInstall = () => !standalone() && (!!instEv || IOS);
function paintInstall() {
  const can = canInstall();
  document.querySelectorAll('.inst').forEach(el => { el.hidden = !can; });
  let off = false; try { off = localStorage.getItem(IK) === '1'; } catch (e) {}
  $('instb').hidden = !(can && PHONE.matches && !off);
}
async function install() {
  if (instEv) { const ev = instEv; instEv = null; ev.prompt(); try { await ev.userChoice; } catch (e) {} paintInstall(); }
  else if (IOS) $('dI').showModal();
}

/* ======================================================================
   Partager en image, format story 1080 × 1920 (avis, année, Graillédex)
   ====================================================================== */
const CW = 1080, CH = 1920;
const loadImg = (src, cors) => new Promise((ok, ko) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ko(new Error('img')); i.src = src; });
const fontsReady = () => Promise.all(['700 80px Unbounded', '700 80px Geist', '600 40px Geist', '500 36px Geist', '400 40px Geist'].map(f => document.fonts.load(f).catch(() => {})));
const shade = (h, k) => { const n = parseInt(h.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
const slug = s => norm(s).slice(0, 30) || 'graille';
function canvas() { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const x = c.getContext('2d'); x.textBaseline = 'alphabetic'; return [c, x]; }
/* coupe un texte en lignes de largeur w, avec « … » si ça déborde */
function lines(x, text, w, max) {
  const W = String(text).trim().split(/\s+/).filter(Boolean), out = [];
  let cur = '', i = 0;
  for (; i < W.length; i++) {
    const t = cur ? cur + ' ' + W[i] : W[i];
    if (!cur || x.measureText(t).width <= w) cur = t;
    else { out.push(cur); cur = W[i]; if (out.length === max) break; }
  }
  if (out.length < max) { if (cur) out.push(cur); i = W.length; }
  if (i < W.length) { let last = out[max - 1]; while (last && x.measureText(last + '…').width > w) last = last.slice(0, -1); out[max - 1] = last.trimEnd() + '…'; }
  return out;
}
function storyBg(x, c) {
  const g = x.createLinearGradient(0, 0, CW * .4, CH); g.addColorStop(0, shade(c, .12)); g.addColorStop(1, shade(c, -.38)); x.fillStyle = g; x.fillRect(0, 0, CW, CH);
  const r = x.createRadialGradient(CW * .15, CH * .08, 0, CW * .15, CH * .08, CW * .9); r.addColorStop(0, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, CW, CH);
}
function logoAt(x, X, Y, h, col) {
  SAUCES.forEach((s, i) => { x.beginPath(); x.roundRect(X + i * h * .42, Y, h * .3, h, h * .15); x.fillStyle = s.c; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.14)'; x.stroke(); });
  x.fillStyle = col; x.font = `700 ${Math.round(h * .95)}px Unbounded`; x.textBaseline = 'middle'; x.fillText('graille', X + 5 * h * .42 + h * .25, Y + h / 2 + 2); x.textBaseline = 'alphabetic';
}
/* une carte en verre : fond clair translucide, reflet en haut, liseré lumineux */
function glass(x, X, Y, W, H, R) {
  x.save(); x.shadowColor = 'rgba(20,6,4,.3)'; x.shadowBlur = 90; x.shadowOffsetY = 34;
  x.beginPath(); x.roundRect(X, Y, W, H, R); x.fillStyle = 'rgba(255,253,248,.93)'; x.fill(); x.restore();
  x.save(); x.beginPath(); x.roundRect(X, Y, W, H, R); x.clip();
  const g = x.createLinearGradient(0, Y, 0, Y + 320); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X, Y, W, 320); x.restore();
  x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.roundRect(X + 1.5, Y + 1.5, W - 3, H - 3, R); x.stroke();
}
function cover(x, img, X, Y, W, H, R) {
  const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
  x.save(); x.beginPath(); x.roundRect(X, Y, W, H, R); x.clip(); x.drawImage(img, X + (W - w) / 2, Y + (H - h) / 2, w, h); x.restore();
}
function starPath(x, cx, cy, R) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .45 : R; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); }
function drawStars(x, X, Y, note, c, R = 30) {
  for (let i = 0; i < 5; i++) {
    const cx = X + R + i * (R * 2 + 14), cy = Y - R, f = Math.max(0, Math.min(1, note - i));
    starPath(x, cx, cy, R); x.fillStyle = '#ece4d6'; x.fill();
    if (f > 0) { x.save(); x.beginPath(); x.rect(cx - R, cy - R, R * 2 * f, R * 2); x.clip(); starPath(x, cx, cy, R); x.fillStyle = c; x.fill(); x.restore(); }
  }
  return X + 5 * (R * 2 + 14);
}
function pillAt(x, X, Y, text, bg, fg) {
  x.font = '700 34px Geist'; const w = x.measureText(text).width + 44;
  x.beginPath(); x.roundRect(X, Y - 46, w, 60, 30); x.fillStyle = bg; x.fill(); x.fillStyle = fg; x.fillText(text, X + 22, Y - 4); return w;
}
async function cardPhoto(l) {
  const M = shown(l), m = M.find(v => v.k === 'img') || M[0]; if (!m) return null;
  try { return m.url ? await loadImg(m.still || m.url, true) : await loadImg(await mUrl(m.id, m.k !== 'img')); } catch (e) { return null; }
}
async function reviewCard(l, withPhoto = true) {
  const r = resto(l.rid), s = sauce(l.note), c = s ? s.c : '#d9cfbf', [cv, x] = canvas();
  await fontsReady();
  const img = withPhoto ? await cardPhoto(l) : null;
  storyBg(x, c); logoAt(x, 96, 118, 56, ink(c));
  const X = 72, W = CW - 144, P = 56, inner = W - P * 2;
  /* la carte prend la hauteur de son contenu, centrée dans la story */
  x.font = '700 76px Geist'; const NL = lines(x, r.nom, inner, 2);
  x.font = '400 42px Geist'; const TL = l.txt ? lines(x, `« ${l.txt} »`, inner, img ? 3 : 6) : [];
  const H = Math.max(1000, P + (img ? 600 : 420) + 40 + NL.length * 82 + 150 + (TL.length ? 40 + TL.length * 60 : 0) + 130 + P);
  const Y = Math.max(230, Math.round((CH - H) / 2));
  glass(x, X, Y, W, H, 64);
  let y = Y + P;
  if (img) { cover(x, img, X + P, y, inner, 600, 40); y += 600; }
  else {
    x.beginPath(); x.roundRect(X + P, y, inner, 420, 40); x.fillStyle = c; x.fill();
    x.fillStyle = ink(c); x.font = '700 210px Unbounded'; x.fillText(l.note ? fmt(l.note) : '–', X + P + 44, y + 290);
    x.font = '600 40px Geist'; x.fillText(s ? `${s.n} · ${s.s}` : 'Pas noté', X + P + 52, y + 370);
    y += 420;
  }
  x.fillStyle = '#1d1712'; x.font = '700 76px Geist';
  y += 40; for (const t of NL) { y += 82; x.fillText(t, X + P, y); }
  y += 54; x.font = '500 36px Geist'; x.fillStyle = '#8a7c6c'; x.fillText([r.type, r.prix, dfmt(l.date)].filter(Boolean).join(' · '), X + P, y);
  y += 96;
  if (l.note) { const e = drawStars(x, X + P, y, l.note, c); if (img && s) pillAt(x, e + 18, y + 4, `${fmt(l.note)} · ${s.n}`, c, ink(c)); }
  else { x.font = '500 36px Geist'; x.fillText('Pas encore noté', X + P, y); }
  if (l.txt) { y += 40; x.font = '400 42px Geist'; x.fillStyle = '#2b221b'; for (const t of TL) { y += 60; x.fillText(t, X + P, y); } }
  x.font = '600 36px Geist'; x.fillStyle = '#8a7c6c'; x.fillText(`par ${who(l)}${l.like ? '  ♥' : ''}`, X + P, Y + H - P);
  x.fillStyle = ink(c); x.font = '600 38px Geist'; x.textAlign = 'center'; x.fillText('Note tes fast-foods sur Graille', CW / 2, CH - 150); x.textAlign = 'start';
  return cv;
}
let WRAPD = null;
async function yearCard() {
  const D = WRAPD; if (!D) throw new Error('wrap');
  const c = D.S0.c, [cv, x] = canvas();
  await fontsReady();
  storyBg(x, c); logoAt(x, 96, 118, 56, ink(c));
  x.fillStyle = ink(c); x.font = '700 120px Unbounded'; x.fillText('Ta graille', 90, 400); x.fillText(String(YEAR), 90, 530);
  x.font = '500 40px Geist'; x.fillText(D.name, 96, 600);
  const X = 72, Y = 670, W = CW - 144, H = 1000, P = 48, gap = 24, tw = (W - P * 2 - gap) / 2;
  glass(x, X, Y, W, H, 64);
  const tile = (tx, ty, w, h, big, small, bg) => {
    x.beginPath(); x.roundRect(tx, ty, w, h, 36); x.fillStyle = bg || '#f3ede2'; x.fill();
    const fg = bg ? ink(bg) : '#1d1712'; x.fillStyle = fg; x.font = '700 64px Geist';
    const L = lines(x, big, w - 64, 1); x.fillText(L[0], tx + 32, ty + h - 70);
    x.font = '500 32px Geist'; x.globalAlpha = .7; x.fillText(small, tx + 32, ty + h - 26); x.globalAlpha = 1;
  };
  let ty = Y + P;
  tile(X + P, ty, tw, 210, String(D.n), 'repas', c); tile(X + P + tw + gap, ty, tw, 210, String(D.places), D.places > 1 ? 'restos' : 'resto');
  ty += 210 + gap;
  tile(X + P, ty, tw, 210, D.spent ? eur(D.spent) : '–', 'dépensés'); tile(X + P + tw + gap, ty, tw, 210, D.S0.s, 'sauce de l’année');
  ty += 210 + gap; tile(X + P, ty, W - P * 2, 200, D.fav, 'resto fétiche');
  ty += 200 + gap; tile(X + P, ty, W - P * 2, 200, D.title, 'personnalité');
  x.fillStyle = ink(c); x.font = '600 38px Geist'; x.textAlign = 'center'; x.fillText('Note tes fast-foods sur Graille', CW / 2, CH - 150); x.textAlign = 'start';
  return cv;
}
async function dexImage() {
  const D = dexData(), got = D.filter(d => d.tier >= 0), [cv, x] = canvas(), dark = '#2a0d0b';
  await fontsReady();
  storyBg(x, dark); logoAt(x, 96, 118, 56, '#fbefe9');
  x.fillStyle = '#fbefe9'; x.font = '700 104px Unbounded'; x.fillText('Mon', 90, 380); x.fillText('Graillédex', 90, 500);
  x.font = '700 150px Geist'; x.fillText(String(got.length), 90, 700); const w = x.measureText(String(got.length)).width;
  x.font = '500 52px Geist'; x.globalAlpha = .7; x.fillText(`/ ${D.length} cartes`, 110 + w, 700); x.globalAlpha = 1;
  x.beginPath(); x.roundRect(96, 750, CW - 192, 16, 8); x.fillStyle = 'rgba(255,255,255,.14)'; x.fill();
  x.beginPath(); x.roundRect(96, 750, Math.max(16, (CW - 192) * got.length / Math.max(1, D.length)), 16, 8); x.fillStyle = '#f28a2e'; x.fill();
  const cols = 5, gap = 20, cw = (CW - 192 - gap * (cols - 1)) / cols, chh = cw * 1.36, Y0 = 830, rows = Math.min(5, Math.ceil(D.length / cols));
  D.slice(0, cols * rows).forEach((d, i) => {
    const cx = 96 + (i % cols) * (cw + gap), cy = Y0 + Math.floor(i / cols) * (chh + gap);
    x.beginPath(); x.roundRect(cx, cy, cw, chh, 22);
    if (d.tier < 0) { x.fillStyle = 'rgba(255,255,255,.06)'; x.fill(); x.setLineDash([10, 8]); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.22)'; x.stroke(); x.setLineDash([]); x.fillStyle = 'rgba(255,255,255,.3)'; x.font = '700 64px Geist'; x.textAlign = 'center'; x.fillText('?', cx + cw / 2, cy + chh / 2 + 22); }
    else { const s = SAUCES[d.tier]; x.fillStyle = s.c; x.fill(); x.fillStyle = ink(s.c); x.font = '700 30px Geist'; x.textAlign = 'center'; x.fillText(lines(x, d.r.nom, cw - 20, 1)[0], cx + cw / 2, cy + chh - 24); x.font = '700 54px Unbounded'; x.fillText(d.best ? fmt(d.best) : '–', cx + cw / 2, cy + chh / 2 + 10); }
    x.textAlign = 'start'; x.font = '600 22px Geist'; x.fillStyle = d.tier < 0 ? 'rgba(255,255,255,.4)' : ink(SAUCES[d.tier].c); x.fillText('#' + d.no, cx + 16, cy + 36);
  });
  const ry = Math.min(CH - 230, Y0 + rows * (chh + gap) + 40);
  let rx = 96; x.font = '600 30px Geist';
  RAR.forEach((t, i) => { const n = got.filter(d => d.tier === i).length; if (!n) return; const txt = `${t} ${n}`, tw = x.measureText(txt).width + 70; if (rx + tw > CW - 96) return; x.beginPath(); x.roundRect(rx, ry - 38, tw, 54, 27); x.fillStyle = 'rgba(255,255,255,.1)'; x.fill(); x.beginPath(); x.arc(rx + 28, ry - 11, 9, 0, Math.PI * 2); x.fillStyle = SAUCES[i].c; x.fill(); x.fillStyle = '#fbefe9'; x.fillText(txt, rx + 48, ry); rx += tw + 14; });
  x.fillStyle = '#fbefe9'; x.font = '600 38px Geist'; x.textAlign = 'center'; x.fillText('Note tes fast-foods sur Graille', CW / 2, CH - 150); x.textAlign = 'start';
  return cv;
}
const toPng = c => new Promise((ok, ko) => { try { c.toBlob(b => b ? ok(b) : ko(new Error('png')), 'image/png'); } catch (e) { ko(e); } });
let SHR = null, spUrl = '';
async function openShare(make, name, text) {
  if (spUrl) { URL.revokeObjectURL(spUrl); spUrl = ''; }
  $('spI').removeAttribute('src'); $('spv').classList.add('ld'); $('spgo').hidden = true; SHR = null;
  if (!$('dP').open) $('dP').showModal();
  try {
    const b = await make(), f = new File([b], name, { type: 'image/png' });
    SHR = { f, text }; spUrl = URL.createObjectURL(b); $('spI').src = spUrl;
    $('spgo').hidden = !(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch (e) { $('dP').close(); toast('Impossible de créer l’image'); }
  finally { $('spv').classList.remove('ld'); }
}
function shareReview(id) {
  const l = S.logs.find(x => x.id === id), r = l && resto(l.rid); if (!r) return;
  /* une image d'un autre site sans autorisation bloque l'export : on refait la carte sans elle */
  openShare(async () => { try { return await toPng(await reviewCard(l)); } catch (e) { return toPng(await reviewCard(l, false)); } }, `graille-${slug(r.nom)}.png`, `${r.nom}${l.note ? ` : ${fmt(l.note)}/5` : ''} sur Graille`);
}
function spDownload() {
  if (!SHR) return;
  const a = document.createElement('a'); a.href = spUrl; a.download = SHR.f.name; document.body.appendChild(a); a.click(); a.remove();
  toast('Image enregistrée');
}
async function spShare() {
  if (!SHR) return;
  try { await navigator.share({ files: [SHR.f], title: 'Graille', text: SHR.text }); }
  catch (e) { if (e.name !== 'AbortError') spDownload(); }
}

/* ======================================================================
   Le Graillédex : une carte par resto goûté, la rareté vient de ta meilleure note
   ====================================================================== */
const RAR = ['Commune', 'Peu commune', 'Rare', 'Épique', 'Légendaire'];
function dexData() {
  const M = mine();
  return S.restos.map((r, i) => {
    const L = M.filter(l => l.rid === r.id), best = L.reduce((a, l) => Math.max(a, l.note || 0), 0);
    return { r, no: String(i + 1).padStart(3, '0'), n: L.length, best, tier: L.length ? Math.max(0, SAUCES.indexOf(sauce(best))) : -1 };
  });
}
function dexCard(d) {
  const { r, no, tier } = d;
  if (tier < 0) return `<button class="dxc off" data-r="${esc(r.id)}" aria-label="Carte ${no}, ${esc(r.nom)}, pas encore goûté"><span class="dxt"><span>#${no}</span></span><span class="dxq" aria-hidden="true">?</span><span class="dxb"><b>${esc(r.nom)}</b><small>Pas encore goûté</small></span></button>`;
  const s = SAUCES[tier], c = cat(r);
  return `<button class="dxc r${tier}" data-r="${esc(r.id)}" style="--s:${s.c};--si:${ink(s.c)}" aria-label="Carte ${no}, ${esc(r.nom)}, ${RAR[tier].toLowerCase()}"><span class="holo" aria-hidden="true"></span><span class="dxt"><span>#${no}</span><span>${RAR[tier]}</span></span><span class="dxa"><b>${d.best ? fmt(d.best) : '–'}</b><i>${s.s}</i></span><span class="dxb"><b>${esc(r.nom)}</b><small><span class="cd" style="--a:${c.a};--b:${c.b}"></span>${esc(r.type)} · ${plural(d.n, 'visite')}</small></span></button>`;
}
let dexSig = '';
function renderDex() {
  const D = dexData(), got = D.filter(d => d.tier >= 0), k = got.length, N = D.length;
  const cnt = RAR.map((_, t) => got.filter(d => d.tier === t).length);
  const h = `<div class="dexh"><div><h4>Ton Graillédex</h4><p class="mute small">Chaque resto goûté débloque sa carte. Sa rareté dépend de ta meilleure note : une harissa, c’est une légendaire.</p></div><div class="dexn"><b>${k}</b><span>/ ${N} cartes</span></div></div>
    <div class="dexbar" role="progressbar" aria-label="Cartes débloquées" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${k}"><i style="width:${N ? k / N * 100 : 0}%"></i></div>
    <div class="dexr">${RAR.map((t, i) => `<span style="--s:${SAUCES[i].c}"><i></i>${t}<b>${cnt[i]}</b></span>`).join('')}${k ? '<button class="ghost" data-dexshare>Partager</button>' : ''}</div>
    <div class="dexg">${D.map(dexCard).join('')}</div>`;
  if (h !== dexSig) { dexSig = h; $('pdex').innerHTML = h; }
}
/* la carte suit le pointeur et son reflet bouge, comme une vraie carte brillante */
if (matchMedia('(hover: hover)').matches) {
  $('pdex').addEventListener('pointermove', e => {
    const c = e.target.closest('.dxc:not(.off)'); if (!c || RM.matches) return;
    const b = c.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    c.style.setProperty('--rx', ((.5 - py) * 14).toFixed(2) + 'deg'); c.style.setProperty('--ry', ((px - .5) * 16).toFixed(2) + 'deg');
    c.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
  });
  $('pdex').addEventListener('pointerout', e => { const c = e.target.closest('.dxc'); if (c && !c.contains(e.relatedTarget)) ['--rx', '--ry', '--mx', '--my'].forEach(p => c.style.removeProperty(p)); });
}
function goDex() { go('profil'); setTimeout(() => $('pdex').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' }), 350); }

/* ======================================================================
   Mode soirée : le téléphone passe de main en main, chacun swipe,
   Graille trouve le resto qui met tout le monde d'accord
   ====================================================================== */
const PV = { step: 'setup', n: 3, names: [], type: '', prix: '', pool: [], p: 0, k: 0, votes: {} };
const pname = i => (PV.names[i] || '').trim() || `Joueur ${i + 1}`;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function partyPool() {
  const R = S.restos.filter(r => (!PV.type || r.type === PV.type) && (!PV.prix || (r.prix || '€').length <= PV.prix.length));
  return shuffle(R.map(r => ({ id: r.id, s: (avg(r.id) || 2.5) + (S.envies.includes(r.id) ? 1.5 : 0) + Math.random() * 1.6 })).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.id));
}
function openParty() { PV.step = 'setup'; drawParty(); if (!$('dV').open) $('dV').showModal(); }
function pvCard(id, cls) {
  const r = resto(id), a = avg(id), s = sauce(a), c = s ? s.c : '#d9cfbf';
  return `<div class="pvc ${cls}" style="--s:${c};--si:${ink(c)}"${cls === 'top' ? ' aria-live="polite"' : ' aria-hidden="true"'}><span class="pvst y" aria-hidden="true">Oui</span><span class="pvst n" aria-hidden="true">Non</span><span class="pvcc"><b>${fmt(a)}</b><i>${s ? `${s.n} · ${s.s}` : 'Pas encore noté'}</i></span><span class="pvcl"><strong>${esc(r.nom)}</strong><em>${esc(r.type)} · ${esc(r.prix)} · ${plural(logsOf(id).length, 'avis')}${S.envies.includes(id) ? ' · dans tes envies' : ''}</em></span></div>`;
}
const ICO_NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>', ICO_YES = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
function partyResult() { return PV.pool.map(id => { const v = PV.votes[id] || []; return { id, v, y: v.filter(Boolean).length }; }).sort((a, b) => b.y - a.y || avg(b.id) - avg(a.id)); }
function drawParty(focus) {
  const B = $('pvB'); B.dataset.step = PV.step;
  if (PV.step === 'setup') {
    B.innerHTML = `<div class="pvs">
      <p class="mute pvi">Le téléphone passe de main en main. Chacun dit oui ou non à 8 restos, et Graille trouve celui qui met tout le monde d’accord.</p>
      <div class="pvf"><span class="lbl">Vous êtes combien ?</span><div class="step"><button type="button" data-pvn="-1" aria-label="Un joueur de moins"${PV.n <= 2 ? ' disabled' : ''}>−</button><output aria-live="polite">${PV.n}</output><button type="button" data-pvn="1" aria-label="Un joueur de plus"${PV.n >= 8 ? ' disabled' : ''}>+</button></div></div>
      <div class="pvnames">${Array.from({ length: PV.n }, (_, i) => `<input data-pvname="${i}" value="${esc(PV.names[i] || '')}" placeholder="Joueur ${i + 1}" maxlength="16" autocomplete="off" aria-label="Prénom du joueur ${i + 1}">`).join('')}</div>
      <div class="pvf"><span class="lbl">Envie de quoi ?</span><div class="chips">${['', ...TYPES].map(t => `<button type="button" class="chip" data-pvt="${t}" aria-pressed="${PV.type === t}">${t || 'De tout'}</button>`).join('')}</div></div>
      <div class="pvf"><span class="lbl">Budget max</span><div class="chips">${['', '€', '€€', '€€€'].map(p => `<button type="button" class="chip" data-pvp="${p}" aria-pressed="${PV.prix === p}">${p || 'Peu importe'}</button>`).join('')}</div></div>
      <div class="act"><button type="button" class="cta" data-pvgo>C’est parti</button></div></div>`;
  } else if (PV.step === 'pass') {
    B.innerHTML = `<div class="pvpass"><span class="wk">Au tour de</span><b>${esc(pname(PV.p))}</b><p class="mute">Les autres, on ne regarde pas l’écran.</p><button type="button" class="cta" data-pvme>C’est moi, on y va</button><span class="small mute">Joueur ${PV.p + 1} sur ${PV.n}</span></div>`;
  } else if (PV.step === 'swipe') {
    const id = PV.pool[PV.k], nx = PV.pool[PV.k + 1];
    B.innerHTML = `<div class="pvsw"><div class="pvtop"><b>${esc(pname(PV.p))}</b><span class="pvprog" aria-label="Resto ${PV.k + 1} sur ${PV.pool.length}">${PV.pool.map((_, i) => `<i class="${i < PV.k ? 'd' : i === PV.k ? 'c' : ''}"></i>`).join('')}</span></div>
      <div class="pvstack">${nx ? pvCard(nx, 'back') : ''}${pvCard(id, 'top')}</div>
      <div class="pvbtn"><button type="button" class="pvno" data-pvv="0" aria-label="Non">${ICO_NO}</button><button type="button" class="pvyes" data-pvv="1" aria-label="Oui">${ICO_YES}</button></div>
      <p class="small mute kbonly pvk">Glisse la carte, ou <kbd>←</kbd> non · <kbd>→</kbd> oui</p></div>`;
  } else {
    const R = partyResult(), w = R[0], r = resto(w.id), perfect = w.y === PV.n;
    B.innerHTML = !w.y ? `<div class="pvres"><span class="wk">Verdict</span><b class="pvbig">Personne n’est chaud</b><p class="mute">Aucun resto n’a eu de oui. Changez les filtres et relancez.</p><div class="act"><button type="button" class="cta" data-pvagain>Rejouer</button><button type="button" class="ghost" data-pvset>Changer les réglages</button></div></div>`
      : `<div class="pvres"><span class="wk">${perfect ? 'Match parfait' : 'Le resto de la soirée'}</span>
        <div class="pvwin">${sw(r, 'span', 'big')}</div>
        <p class="pvsub">${perfect ? `Tout le monde a dit oui à <b>${esc(r.nom)}</b>.` : `<b>${w.y} oui sur ${PV.n}</b> pour ${esc(r.nom)}.`}</p>
        <div class="act"><button type="button" class="cta" data-r="${esc(r.id)}">Voir la fiche</button></div>
        ${orderLinks(r)}
        <ol class="pvrank">${R.slice(0, 5).map(x => `<li>${sq(avg(x.id))}<span>${esc(resto(x.id).nom)}</span><span class="pvdots">${Array.from({ length: PV.n }, (_, i) => `<i class="${x.v[i] ? 'y' : ''}" title="${esc(pname(i))} : ${x.v[i] ? 'oui' : 'non'}"></i>`).join('')}</span><b>${x.y}/${PV.n}</b></li>`).join('')}</ol>
        <div class="act"><button type="button" class="ghost" data-pvagain>Rejouer</button><button type="button" class="x" data-pvset>Changer les réglages</button></div></div>`;
  }
  (B.querySelector(focus) || B.querySelector('[data-pvme],.pvyes,.pvres .cta'))?.focus({ preventScroll: true });
}
let pvBusy = false;
function pvVote(yes, from) {
  if (PV.step !== 'swipe' || pvBusy) return;
  const id = PV.pool[PV.k], card = $('pvB').querySelector('.pvc.top');
  (PV.votes[id] ||= [])[PV.p] = !!yes; buzz(yes ? [8, 30, 8] : 6);
  pvBusy = true;
  const done = () => {
    pvBusy = false; PV.k++;
    if (PV.k >= PV.pool.length) { PV.k = 0; PV.p++; PV.step = PV.p >= PV.n ? 'done' : 'pass'; }
    drawParty();
    if (PV.step === 'done') { const R = partyResult(); if (R[0].y === PV.n) { const b = $('pvB').querySelector('.pvwin'); if (b) { const [x, y] = centerOf(b); burst(x, y, { colors: SAUCES.map(s => s.c), n: 46, spread: 170, host: $('dV') }); buzz([12, 40, 18, 40, 24]); } } }
  };
  if (!card || RM.matches) { done(); return; }
  card.classList.add(yes ? 'gy' : 'gn');
  const d = yes ? 1 : -1;
  card.animate([{ transform: from || 'none' }, { transform: `translate(${d * 130}%, -6%) rotate(${d * 22}deg)`, opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'forwards' }).finished.then(done, done);
}
{
  const B = $('pvB'); let st = null;
  B.addEventListener('pointerdown', e => {
    const c = e.target.closest('.pvc.top'); if (!c || pvBusy) return;
    st = { c, x: e.clientX, y: e.clientY, dx: 0 }; c.setPointerCapture(e.pointerId); c.classList.add('drag');
  });
  B.addEventListener('pointermove', e => {
    if (!st) return; st.dx = e.clientX - st.x; const dy = (e.clientY - st.y) * .25;
    st.c.style.transform = `translate(${st.dx}px, ${dy}px) rotate(${st.dx / 18}deg)`;
    st.c.style.setProperty('--y', Math.max(0, Math.min(1, st.dx / 110))); st.c.style.setProperty('--n', Math.max(0, Math.min(1, -st.dx / 110)));
  });
  const end = () => {
    if (!st) return; const { c, dx } = st; st = null; c.classList.remove('drag');
    if (Math.abs(dx) > 100) pvVote(dx > 0, c.style.transform);
    else { c.animate([{ transform: c.style.transform || 'none' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.4,.5,1)' }); c.style.transform = ''; c.style.setProperty('--y', 0); c.style.setProperty('--n', 0); }
  };
  B.addEventListener('pointerup', end); B.addEventListener('pointercancel', end);
}
$('dV').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  if ('pvn' in d) { PV.n = Math.min(8, Math.max(2, PV.n + +d.pvn)); drawParty(`[data-pvn="${d.pvn}"]:not(:disabled),[data-pvn]:not(:disabled)`); return; }
  if ('pvt' in d) { PV.type = d.pvt; drawParty(`[data-pvt="${d.pvt}"]`); return; }
  if ('pvp' in d) { PV.prix = d.pvp; drawParty(`[data-pvp="${d.pvp}"]`); return; }
  if ('pvgo' in d || 'pvagain' in d) {
    PV.pool = partyPool();
    if (PV.pool.length < 2) { toast('Pas assez de restos avec ces filtres'); return; }
    Object.assign(PV, { p: 0, k: 0, votes: {}, step: 'pass' }); drawParty(); return;
  }
  if ('pvme' in d) { PV.step = 'swipe'; drawParty(); return; }
  if ('pvv' in d) { pvVote(d.pvv === '1'); return; }
  if ('pvset' in d) { PV.step = 'setup'; drawParty(); }
});
$('dV').addEventListener('input', e => { const i = e.target.dataset?.pvname; if (i != null) PV.names[+i] = e.target.value; });
$('dV').addEventListener('keydown', e => {
  if (PV.step !== 'swipe' || e.target.closest('input')) return;
  const k = { ArrowRight: 1, ArrowLeft: 0 }[e.key]; if (k != null) { e.preventDefault(); pvVote(k === 1); }
});

/* ======================================================================
   La carte : les vrais fast-foods autour de toi, données OpenStreetMap
   (Leaflet chargé à la demande, fond OpenStreetMap, adresses Photon, lieux Overpass)
   ====================================================================== */
const GEOK = 'graille_geo', PARIS = { lat: 48.8566, lon: 2.3522, z: 14 };
/* plusieurs serveurs publics : si l'un est en panne ou trop lent, on passe au suivant */
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
let MAP = null, TILES = null, PINS = null, MEPIN = null, PLACES = [], selId = null, ovAb = null, lastBB = '', EM = 'list', wantSel = null;
const lastGeo = () => { try { const g = JSON.parse(localStorage.getItem(GEOK)); if (g && Number.isFinite(g.lat) && Number.isFinite(g.lon)) return { lat: g.lat, lon: g.lon, z: Math.min(18, Math.max(3, +g.z || 14)) }; } catch (e) {} return PARIS; };
const saveGeo = () => { if (!MAP) return; const c = MAP.getCenter(); try { localStorage.setItem(GEOK, JSON.stringify({ lat: +c.lat.toFixed(5), lon: +c.lng.toFixed(5), z: MAP.getZoom() })); } catch (e) {} };
/* tuiles OpenStreetMap, teintées en CSS (mayo le jour, harissa la nuit) : pas de clé à fournir */
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
function syncMapTheme() { $('map').classList.toggle('night', isDark()); }
let llP;
const loadLeaflet = () => llP ||= new Promise((ok, ko) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/vendor/leaflet.css';
  document.head.insertBefore(l, document.querySelector('link[href="css/style.css"]'));
  const s = document.createElement('script'); s.src = 'js/vendor/leaflet.js';
  s.onload = () => ok(window.L); s.onerror = () => { llP = null; s.remove(); ko(new Error('leaflet')); };
  document.head.appendChild(s);
});
const CUIS = [[/burger/, 'Burger'], [/kebab|doner|döner|shawarma|turkish|lebanese|greek|gyros/, 'Kebab'], [/pizza/, 'Pizza'], [/chicken|fried/, 'Poulet'], [/tacos|mexican|burrito/, 'Tacos'], [/sushi|asian|chinese|japanese|thai|vietnamese|noodle|ramen|korean|indian/, 'Asiatique'], [/sandwich|bagel|bakery|baguette|crepe|hot_dog/, 'Sandwich']];
const typeOf = c => (CUIS.find(([re]) => re.test(String(c).toLowerCase())) || [0, 'Sandwich'])[1];
function mapStatus(t, busy) { $('mapt').textContent = t; $('mapst').classList.toggle('busy', !!busy); }
const bbOf = () => { const b = MAP.getBounds(); return [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map(v => v.toFixed(4)).join(','); };
function paintZone() {
  if (!MAP) return;
  const far = MAP.getZoom() < 13;
  $('mapz').hidden = far || bbOf() === lastBB || $('mapst').classList.contains('busy');
  if (far) mapStatus('Zoome pour chercher les fast-foods du coin');
}
function setEMode(m) {
  EM = m === 'map' ? 'map' : 'list';
  $('elist').hidden = EM === 'map'; $('emap').hidden = EM !== 'map';
  document.querySelectorAll('[data-em]').forEach(b => b.setAttribute('aria-pressed', b.dataset.em === EM));
  if (EM === 'map') return openMap();
}
async function openMap() {
  try { await loadLeaflet(); } catch (e) { mapStatus('Impossible de charger la carte. Vérifie ta connexion.'); return; }
  if (MAP) { MAP.invalidateSize(); return; }
  const g = lastGeo();
  MAP = L.map('map', { zoomControl: false, worldCopyJump: true, tap: false }).setView([g.lat, g.lon], g.z);
  MAP.attributionControl.setPrefix(false);
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Zoomer', zoomOutTitle: 'Dézoomer' }).addTo(MAP);
  TILES = L.tileLayer(TILE, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">les contributeurs OpenStreetMap</a>' }).addTo(MAP);
  syncMapTheme();
  PINS = L.layerGroup().addTo(MAP);
  MAP.on('moveend', () => { saveGeo(); paintZone(); });
  MAP.on('click', () => pickPlace(null));
  new ResizeObserver(() => MAP.invalidateSize()).observe($('map'));
  fetchPlaces();
}
function toPlace(el) {
  const t = el.tags || {}, lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
  if (!t.name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const addr = [[t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), [t['addr:postcode'], t['addr:city']].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return { id: `${el.type}/${el.id}`, lat, lon, name: String(t.name).slice(0, 60), brand: String(t.brand || '').slice(0, 60), cuisine: String(t.cuisine || ''), addr: addr.slice(0, 120), city: String(t['addr:city'] || '').slice(0, 40), hours: String(t.opening_hours || '').slice(0, 120) };
}
/* un lieu de la carte correspond à un resto de Graille : même id OSM, même enseigne, ou même nom */
function matchPlace(p) {
  const byOsm = S.restos.find(r => r.osm === p.id); if (byOsm) return byOsm;
  const b = norm(p.brand), n = norm(p.name);
  return S.restos.find(r => { const k = norm(r.nom); return k.length >= 3 && (k === b || k === n || (r.ville === 'Chaîne' && k.length >= 4 && (n.startsWith(k) || (b && b.startsWith(k))))); }) || null;
}
async function fetchPlaces() {
  if (!MAP) return;
  if (MAP.getZoom() < 13) { paintZone(); return; }
  ovAb?.abort(); const ab = ovAb = new AbortController(), bb = bbOf();
  const q = `[out:json][timeout:25];nwr["amenity"="fast_food"]["name"](${bb});out center tags 300;`;
  mapStatus('Recherche des fast-foods…', true); $('mapz').hidden = true; $('mapz').textContent = 'Chercher ici';
  for (const ep of OVERPASS) {
    try {
      const sig = AbortSignal.any ? AbortSignal.any([ab.signal, AbortSignal.timeout(20000)]) : ab.signal;
      const r = await fetch(ep, { method: 'POST', body: new URLSearchParams({ data: q }), signal: sig });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      if (!Array.isArray(j.elements) || (j.remark && !j.elements.length)) throw new Error("overpass");
      PLACES = (Array.isArray(j.elements) ? j.elements : []).map(toPlace).filter(Boolean); lastBB = bb;
      drawPlaces();
      if (wantSel && PLACES.some(x => x.id === wantSel)) pickPlace(wantSel);
      wantSel = null;
      const k = PLACES.filter(p => p.r).length;
      mapStatus(PLACES.length ? `${plural(PLACES.length, 'fast-food')} dans la zone${k ? ` · ${k} déjà dans Graille` : ''}` : 'Aucun fast-food ici. Déplace la carte.');
      paintZone(); return;
    } catch (e) { if (ab.signal.aborted) return; }
  }
  if (ab !== ovAb) return;
  mapStatus('OpenStreetMap ne répond pas.'); $('mapz').textContent = 'Réessayer'; lastBB = ''; paintZone();
}
function drawPlaces() {
  if (!PINS) return;
  PINS.clearLayers();
  for (const p of PLACES) {
    p.r = matchPlace(p);
    const a = p.r ? avg(p.r.id) : 0, s = sauce(a);
    const html = s ? `<b style="--s:${s.c};--si:${ink(s.c)}">${fmt(a)}</b>` : '<i></i>';
    const m = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: `mpin${s ? ' rated' : p.r ? ' in' : ''}${p.id === selId ? ' sel' : ''}`, html, iconSize: s ? [46, 30] : [22, 22] }), title: p.name, alt: p.name, keyboard: true, riseOnHover: true, zIndexOffset: s ? 500 : 0 });
    m.on('click', ev => { L.DomEvent.stopPropagation(ev); pickPlace(p.id); });
    m.addTo(PINS); p.m = m;
  }
}
function pickPlace(id) {
  selId = id;
  PLACES.forEach(p => p.m?.getElement()?.classList.toggle('sel', p.id === id));
  const p = PLACES.find(x => x.id === id), C = $('mapc');
  if (!p) { C.hidden = true; return; }
  const r = p.r = matchPlace(p), a = r ? avg(r.id) : 0, s = sauce(a), type = r?.type || typeOf(p.cuisine);
  C.innerHTML = `<button class="close" type="button" data-mapx aria-label="Fermer">×</button>
    <div class="mch"><span class="mck">${esc(type)}${p.brand && norm(p.brand) !== norm(p.name) ? ' · ' + esc(p.brand) : ''}</span><b>${esc(p.name)}</b>${p.addr ? `<span class="small mute">${esc(p.addr)}</span>` : ''}${p.hours ? `<span class="small mute">Horaires : ${esc(p.hours)}</span>` : ''}</div>
    <div class="mcs">${r ? (s ? `${chip(a)}<span class="small mute">dans Graille · ${plural(logsOf(r.id).length, 'avis')}</span>` : '<span class="small mute">Dans Graille, pas encore noté</span>') : '<span class="small mute">Pas encore dans Graille</span>'}</div>
    <div class="act"><button class="cta" type="button" data-mapadd="${esc(p.id)}">${r ? 'Noter' : 'Ajouter et noter'}</button>${r ? `<button class="ghost" type="button" data-r="${esc(r.id)}">Voir la fiche</button>` : ''}<a class="ghost" href="https://www.google.com/maps/search/?api=1&amp;query=${p.lat},${p.lon}" target="_blank" rel="noopener noreferrer">Itinéraire</a></div>`;
  C.hidden = false;
}
function addPlace(id) {
  const p = PLACES.find(x => x.id === id); if (!p) return;
  if (needAuth('Crée ton compte pour ajouter ce resto', () => addPlace(id))) return;
  let r = matchPlace(p);
  if (!r) {
    r = { id: 'u' + uid(), nom: p.name, type: typeOf(p.cuisine), prix: '€', ville: p.city || 'Indépendant', lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), osm: p.id };
    S.restos.push(r); if (CLOUD) cResto(r); save(); renderAll(); toast(r.st === 'attente' ? `${r.nom} proposé : visible par tous dès qu’il sera validé` : `${r.nom} ajouté à Graille`);
  }
  openLog(r.id);
}
function locate() {
  if (!MAP) return;
  if (!navigator.geolocation) { toast('Ton navigateur ne donne pas ta position'); return; }
  mapStatus('On te cherche…', true);
  navigator.geolocation.getCurrentPosition(pos => {
    const ll = [pos.coords.latitude, pos.coords.longitude];
    MAP.setView(ll, 16, { animate: false });
    if (MEPIN) MEPIN.setLatLng(ll); else MEPIN = L.marker(ll, { icon: L.divIcon({ className: 'mme', html: '<i></i>', iconSize: [18, 18] }), interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(MAP);
    fetchPlaces();
  }, () => { mapStatus('Position refusée. Cherche une ville à la place.'); paintZone(); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
}
$('mapf').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('mapq').value.trim(); if (!q || !MAP) return;
  mapStatus('Recherche de l’adresse…', true);
  try {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=fr`); if (!r.ok) throw new Error(r.status);
    const f = (await r.json()).features?.[0];
    if (!f) { mapStatus(`Rien trouvé pour « ${q} »`); paintZone(); return; }
    const [lon, lat] = f.geometry.coordinates, ex = f.properties?.extent;
    if (Array.isArray(ex) && ex.length === 4) MAP.fitBounds([[ex[1], ex[0]], [ex[3], ex[2]]], { animate: false, maxZoom: 16 }); else MAP.setView([lat, lon], 15, { animate: false });
    if (MAP.getZoom() < 14) MAP.setView([lat, lon], 14, { animate: false });
    $('mapq').blur(); fetchPlaces();
  } catch (err) { mapStatus('Recherche d’adresse indisponible pour le moment'); paintZone(); }
});
async function showOnMap(id) {
  const r = resto(id); if (!r || !Number.isFinite(r.lat)) return;
  closeDialogs(); go('explorer'); await setEMode('map'); if (!MAP) return;
  wantSel = r.osm || null; MAP.setView([r.lat, r.lon], 17, { animate: false }); fetchPlaces();
}

/* ---------- commander : liens simples vers les sites de livraison (aucune API) ----------
   Uber Eats ouvre sa recherche avec le nom du resto. Deliveroo demande d'abord une adresse :
   on ouvre son site et on copie le nom pour le coller dans sa recherche. */
const ORDER = {
  ue: { n: 'Uber Eats', c: '#06c167', url: q => `https://www.ubereats.com/fr/search?q=${encodeURIComponent(q)}` },
  dr: { n: 'Deliveroo', c: '#00ccbc', url: () => 'https://deliveroo.fr/fr/' }
};
const orderLinks = r => `<div class="ord"><span class="small mute">Commander</span>${Object.entries(ORDER).map(([k, o]) => `<a class="ordb" href="${esc(o.url(r.nom))}" target="_blank" rel="noopener noreferrer" data-order="${k}" data-q="${esc(r.nom)}" style="--oc:${o.c}" aria-label="Commander ${esc(r.nom)} sur ${o.n} (nouvel onglet)"><i aria-hidden="true"></i>${o.n}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4"/></svg></a>`).join('')}</div>`;
async function copyName(q, k) {
  let ok = false;
  try { await navigator.clipboard.writeText(q); ok = true; } catch (e) {}
  if (k === 'dr') toast(ok ? `« ${q} » copié : entre ton adresse sur Deliveroo, puis colle le nom dans la recherche` : `Sur Deliveroo, entre ton adresse puis cherche « ${q} »`);
  else if (ok) toast(`« ${q} » copié, au cas où Uber Eats te demande ton adresse d’abord`);
}

/* ---------- clics ---------- */
document.addEventListener('click', e => {
  const lk = e.target.closest('a[href^="#"]');
  if (lk && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    const v = lk.getAttribute('href').slice(1);
    if (VIEWS.includes(v)) {
      e.preventDefault();
      if (v === curView()) { scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' }); return; }
      const [x, y] = (e.clientX || e.clientY) ? [e.clientX, e.clientY] : centerOf(lk);
      splashTo(v, x, y, { fast: true }); return;
    }
  }
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if ('order' in d) { copyName(d.q, d.order); return; }
  if ('install' in d) { install(); return; }
  if ('instx' in d) { try { localStorage.setItem(IK, '1'); } catch (er) {} paintInstall(); return; }
  if ('share' in d) { shareReview(d.share); return; }
  if ('spgo' in d) { spShare(); return; }
  if ('spdl' in d) { spDownload(); return; }
  if ('dexshare' in d) { openShare(async () => toPng(await dexImage()), 'graille-dex.png', 'Mon Graillédex sur Graille'); return; }
  if ('wshare' in d) { $('dW').close(); openShare(async () => toPng(await yearCard()), `graille-${YEAR}.png`, `Ma graille ${YEAR}`); return; }
  if ('dex' in d) { closeDialogs(); goDex(); return; }
  if ('soiree' in d) { openParty(); return; }
  if ('em' in d) { setEMode(d.em); return; }
  if ('geo' in d) { locate(); return; }
  if ('mapz' in d) { fetchPlaces(); return; }
  if ('mapx' in d) { pickPlace(null); return; }
  if ('mapadd' in d) { addPlace(d.mapadd); return; }
  if ('onmap' in d) { showOnMap(d.onmap); return; }
  if ('close' in d) { t.closest('dialog').close(); return; }
  if ('pi' in d) { runPal(+d.pi); return; }
  if ('roll' in d) { goMachine(); return; }
  if ('potf' in d) { const [x, y] = centerOf(t); pickSauce(x, y); return; }
  if ('thm' in d) { const [x, y] = (e.clientX || e.clientY) ? [e.clientX, e.clientY] : centerOf(t); toggleTheme(x, y); return; }
  if ('gotop' in d) { scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' }); return; }
  if ('reel' in d) { if (SM.spinning) return; const i = +d.reel; SM.lock[i] = !SM.lock[i]; t.setAttribute('aria-pressed', SM.lock[i]); return; }
  if ('duel' in d) { openDuel(); return; }
  if ('pick' in d) { pickDuel(+d.pick); return; }
  if ('dskip' in d) { nextPair(); drawDuel(); return; }
  if ('dreset' in d) { const old = S.duel; S.duel = { r: {}, n: 0 }; save(); nextPair(); drawDuel(); toast('Classement remis à zéro', () => { S.duel = old; save(); drawDuel(); }); return; }
  if ('wrap' in d) { openWrap(); return; }
  if ('wgo' in d) { wGo(wIdx + +d.wgo); return; }
  if ('wreplay' in d) { wGo(0); return; }
  if (t.closest('#dW,#dV') && ('r' in d || 'log' in d)) t.closest('dialog').close();
  if ('pal' in d) { openPal(); return; }
  if ('clrf' in d) { vt(() => { F.type = ''; F.sauce = -1; $('q').value = ''; $('fp').value = ''; renderExplorer(); }); snap(); return; }
  if ('addmedia' in d) { $('lph').click(); return; }
  if ('gif' in d) { openGif(); return; }
  if ('gifile' in d) { $('lgf').click(); return; }
  if ('gp' in d) { pickGif(+d.gp); return; }
  if ('gt' in d) { $('gq').value = d.gt; clearTimeout(gT); gSearch(d.gt); return; }
  if ('rmm' in d) { LF.media.splice(+d.rmm, 1); paintMedia(); snap(); return; }
  if ('mv' in d) { openViewer(d.mv, +d.mi); return; }
  if ('vgo' in d) { vGo(+d.vgo); return; }
  if ('clrdraft' in d) { resetLog(); $('ld').value = today(); setRating(0); critRows(); tagRow(); paintMedia(); $('lgo').textContent = 'Enregistrer'; $('lgT').textContent = 'Noter un repas'; snap(); return; }
  if ('export' in d) { exportData(); return; }
  if ('import' in d) { if (needAuth('Connecte-toi pour importer tes avis dans ton compte')) return; $('imp').click(); return; }
  if ('acct' in d) { if (ME) go('profil'); else openAuth(); return; }
  if ('auth' in d) { openAuth(null, d.auth); return; }
  if ('logout' in d) { cLogout(); return; }
  if ('migrate' in d) { const lg = legacy(); if (lg) cMigrate(lg.o, true); return; }
  if ('reset' in d) {
    if (CLOUD) return;
    const old = S; S = seed(); S.me.pseudo = old.me.pseudo; save(); closeDialogs(); renderAll();
    toast('Données d’exemple remises', () => { S = old; save(); renderAll(); }); return;
  }
  if ('r' in d) { if (t.closest('#dR') && d.r === curR) return; openResto(d.r); return; }
  if ('log' in d) { openLog(d.log); return; }
  if ('spot' in d) {
    if (needAuth('Crée ton compte pour ajouter un spot')) return;
    const q = t.closest('#dK') ? $('kq').value : t.closest('#grid') ? $('q').value : '';
    if (q.trim()) $('an').value = q.trim().slice(0, 60);
    if ($('dK').open) $('dK').close();
    $('dS').showModal(); return;
  }
  if ('list' in d) { openList(d.list); return; }
  if ('newlist' in d) { if (needAuth('Crée ton compte pour faire tes listes')) return; pendingRid = d.newlist || null; $('dN').showModal(); return; }
  if ('edit' in d) { openLog(null, d.edit); return; }
  if ('chip' in d) { vt(() => { F.type = d.chip; renderExplorer(); }); snap(); return; }
  if ('sf' in d) { vt(() => { F.sauce = +d.sf; renderExplorer(); }); snap(); return; }
  if ('sauce' in d) { const i = +d.sauce, n = S.restos.filter(r => sauce(avg(r.id)) === SAUCES[i]).length, [x, y] = centerOf(t.querySelector('.bar') || t); splashTo('explorer', x, y, { sauce: i, title: SAUCES[i].n, sub: `${n} resto${n > 1 ? 's' : ''} sauce ${SAUCES[i].s.toLowerCase()}`, apply: () => { F.sauce = i; F.type = ''; $('q').value = ''; $('fp').value = ''; $('fs').value = 'note'; renderExplorer(); snap(); } }); return; }
  if ('scroll' in d) { $('pop').scrollBy({ left: +d.scroll * $('pop').clientWidth * .8, behavior: RM.matches ? 'auto' : 'smooth' }); return; }
  if ('like' in d) {
    if (needAuth('Connecte-toi pour aimer cette critique')) return;
    const host = t.closest('dialog'), i = S.liked.indexOf(d.like); i < 0 ? S.liked.push(d.like) : S.liked.splice(i, 1); save(); renderAll();
    if (CLOUD) cLike(d.like, i < 0);
    if (i < 0) buzz(10);
    if (i < 0) { bumpAll(`[data-like="${CSS.escape(d.like)}"]`); burst(e.clientX, e.clientY, { colors: ['#d7261e', '#e2502c'], n: 8, spread: 40, host }); }
    return;
  }
  if ('envie' in d) {
    if (needAuth('Connecte-toi pour garder tes envies')) return;
    const i = S.envies.indexOf(d.envie); i < 0 ? S.envies.unshift(d.envie) : S.envies.splice(i, 1); save(); renderAll();
    if (CLOUD) cEnvie(d.envie, i < 0);
    bumpAll(`[data-envie="${CSS.escape(d.envie)}"]`);
    toast(i < 0 ? 'Ajouté à « À graille »' : 'Retiré de « À graille »'); return;
  }
  if ('addlist' in d) {
    const x = S.lists.find(l => l.id === $('alSel')?.value); if (!x) return;
    if (x.items.includes(d.addlist)) { toast('Déjà dans cette liste'); return; }
    x.items.push(d.addlist); if (CLOUD) cSaveList(x); save(); renderAll(); toast(`Ajouté à « ${x.nom} »`); return;
  }
  if ('rm' in d) { const x = S.lists.find(l => l.id === curL); if (!x) return; const i = x.items.indexOf(d.rm); if (i < 0) return; x.items.splice(i, 1); if (CLOUD) cSaveList(x); save(); renderAll(); toast('Retiré de la liste', () => { x.items.splice(i, 0, d.rm); if (CLOUD) cSaveList(x); save(); renderAll(); }); return; }
  if ('dellist' in d) { const i = S.lists.findIndex(l => l.id === curL); if (i < 0) return; const [gone] = S.lists.splice(i, 1); if (CLOUD) cDelList(gone.id); save(); $('dL').close(); renderAll(); toast('Liste supprimée', () => { S.lists.splice(i, 0, gone); if (CLOUD) cSaveList(gone); save(); renderAll(); }); return; }
  if ('del' in d) {
    const done = () => { const i = S.logs.findIndex(l => l.id === d.del); if (i < 0) return; const [gone] = S.logs.splice(i, 1); if (CLOUD) cDelReview(gone); save(); renderAll(); toast('Repas supprimé', () => { S.logs.splice(i, 0, gone); if (CLOUD) cSaveReview(gone); lastNew = gone.id; save(); renderAll(); lastNew = null; }); };
    const row = t.closest('.dy');
    if (row && !RM.matches) row.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(48px)' }], { duration: 240, easing: 'ease-in' }).onfinish = done; else done();
    return;
  }
  if ('tag' in d) { const i = LF.tags.indexOf(d.tag); i < 0 ? LF.tags.push(d.tag) : LF.tags.splice(i, 1); t.setAttribute('aria-pressed', i < 0); snap(); return; }
  if ('ck' in d) {
    const k = d.ck, v = +d.cv; LF.crit[k] = LF.crit[k] === v ? 0 : v; if (!LF.crit[k]) delete LF.crit[k];
    document.querySelectorAll(`[data-ck="${k}"]`).forEach(b => b.setAttribute('aria-pressed', (LF.crit[k] || 0) >= +b.dataset.cv));
    $('cv-' + k).textContent = LF.crit[k] ? SAUCES[LF.crit[k] - 1].n : '–'; snap(); return;
  }
});
document.querySelectorAll('dialog').forEach(dl => dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }));
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'rsort') { rsort = t.value; drawResto(); }
  if (t.dataset.top !== undefined) { S.me.top[+t.dataset.top] = t.value || null; save(); renderProfil(); if (CLOUD) { cProfile(); paintAcct(); } }
});
$('q').addEventListener('input', renderExplorer);
['fp', 'fs'].forEach(i => $(i).addEventListener('input', () => vt(renderExplorer)));
$('pseudo').addEventListener('input', () => {
  S.me.pseudo = $('pseudo').value.trim().slice(0, 24) || 'toi'; save(); renderHome(); renderProfil();
  /* en ligne, le pseudo suit les règles des comptes : on prévient tout de suite */
  if (CLOUD) { $('pseudo').setAttribute('aria-invalid', !PSEUDO.test(S.me.pseudo) || /^(moi|toi)$/i.test(S.me.pseudo)); paintAcct(); cProfile(true); }
});
$('pop').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); $('pop').scrollBy({ left: d * 180, behavior: RM.matches ? 'auto' : 'smooth' }); } });

/* ---------- mouvements ---------- */
let raf = 0;
const PHONE = matchMedia('(max-width: 760px)');
let lastY = 0;
addEventListener('scroll', () => {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const y = scrollY, hd = document.querySelector('header');
    hd.classList.toggle('scd', y > 8);
    if (!RM.matches) $('fan').style.setProperty('--ex', Math.min(1, y / 420).toFixed(3));
    /* sur téléphone : le header se cache quand on descend, revient quand on remonte */
    if (PHONE.matches && y > 140 && y > lastY + 6) { hd.classList.add('hid'); $('fab').classList.add('mini'); }
    else if (!PHONE.matches || y < 140 || y < lastY - 6) { hd.classList.remove('hid'); $('fab').classList.remove('mini'); }
    lastY = y;
  });
}, { passive: true });

/* sur téléphone, on ferme une fenêtre en la tirant vers le bas par son en-tête */
const SHEET = matchMedia('(max-width: 600px)');
document.querySelectorAll('dialog:not(.pal):not(.wr)').forEach(dl => {
  const h = dl.querySelector('.dh'); if (!h) return;
  let y0 = null, dy = 0;
  h.addEventListener('pointerdown', e => { if (!SHEET.matches || e.pointerType === 'mouse' || e.target.closest('button')) return; y0 = e.clientY; dy = 0; h.setPointerCapture(e.pointerId); dl.style.transition = 'none'; });
  h.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); dl.style.transform = `translateY(${dy}px)`; });
  const end = () => {
    if (y0 === null) return; y0 = null;
    dl.style.transition = 'transform .28s cubic-bezier(.2,1,.3,1)';
    if (dy > 110) { buzz(8); dl.style.transform = 'translateY(100%)'; setTimeout(() => { dl.close(); dl.style.transform = dl.style.transition = ''; }, 260); }
    else { dl.style.transform = ''; setTimeout(() => { dl.style.transition = ''; }, 300); }
  };
  h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
});

/* ---------- footer ---------- */
function footDrips() {
  const rand = rng(7), f = v => v.toFixed(0);
  $('fdrip').innerHTML = SAUCES.map(s => `<span style="--s:${s.c}">${Array.from({ length: 3 }, (_, k) => `<i style="--x:${f(10 + k * 28 + rand() * 18)}%;--h:${f(12 + rand() * 46)}px;--w:${f(8 + rand() * 10)}px;--d:${(rand() * 5).toFixed(2)}s"></i>`).join('')}</span>`).join('');
}
/* le resto du jour : le même pour tout le monde, il change à minuit */
function dayPick() {
  const L = S.restos.filter(r => avg(r.id)); if (!L.length) return null;
  let h = 0; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return L[h % L.length];
}
function renderFoot() {
  const r = dayPick();
  $('fday').hidden = !r; if (!r) return;
  const a = avg(r.id), s = sauce(a);
  $('fday').dataset.r = r.id;
  $('fday').setAttribute('aria-label', `Resto du jour : ${r.nom}`);
  $('fday').innerHTML = `${sq(a)}<span><small>Resto du jour</small><b>${esc(r.nom)}</b><em>${esc(r.type)} · ${esc(r.prix)}${s ? ' · sauce ' + s.s.toLowerCase() : ''}</em></span>`;
}
const io = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('on', en.isIntersecting)), { rootMargin: '0px 0px -12% 0px' });

/* ---------- la machine à graille (bandit manchot) ---------- */
const RH = 64, CYC = 8;
const REELS = [
  { t: 'Type', items: TYPES, html: v => `<span class="cd" style="--a:${CATS[v].a};--b:${CATS[v].b}"></span>${v}` },
  { t: 'Budget', items: ['€', '€€', '€€€'], html: v => `<b class="eu">${v}</b>` },
  /* 5 : pas encore noté, la machine peut aussi te faire découvrir un resto */
  { t: 'Sauce', items: [0, 1, 2, 3, 4, 5], html: i => i === 5 ? '<span class="q new" style="--s:transparent"></span>À découvrir' : `<span class="q" style="--s:${SAUCES[i].c}"></span>${SAUCES[i].n}` }
];
const SM = { lock: [false, false, false], pos: REELS.map(R => R.items.length), spinning: false, last: null, jack: false };
const reelY = p => -(p - 1) * RH; /* la case p au centre d'une fenêtre de 3 cases */
const placeReel = (i, p) => { $('strip' + i).style.transform = `translateY(${reelY(p)}px)`; };
function buildReels() {
  $('reels').innerHTML = REELS.map((R, i) => `<button type="button" class="reel" data-reel="${i}" aria-pressed="false" aria-label="Rouleau ${R.t}, clique pour le bloquer"><span class="rt">${R.t}</span><span class="rwin"><span class="strip" id="strip${i}">${Array.from({ length: CYC }, () => R.items.map(v => `<span class="it">${R.html(v)}</span>`).join('')).join('')}</span></span><span class="lkd">Bloqué</span></button>`).join('');
  REELS.forEach((_, i) => placeReel(i, SM.pos[i]));
  $('bulbs').innerHTML = Array.from({ length: 19 }, (_, i) => `<i style="--i:${i};--c:${SAUCES[i % 5].c}"></i>`).join('');
  $('mlq').insertAdjacentHTML('beforeend', Array.from({ length: 9 }, (_, i) => `<b style="--x:${6 + i * 11}%;--s:${4 + (i * 7) % 7}px;--d:${(i * .37) % 2.2}s"></b>`).join(''));
}
/* la sauce du dernier tirage remplit la machine : un fond de mayo, jusqu'à plein de harissa */
const LVL = [.18, .3, .42, .56, .74];
function fillMach(k) { const m = $('mach'); m.style.setProperty('--lq', SAUCES[k] ? SAUCES[k].c : '#d9c9a8'); m.style.setProperty('--lv', LVL[k] ?? .12); }
function drawSres() {
  const r = SM.last && resto(SM.last); if (!r) return;
  const env = S.envies.includes(r.id), s = sauce(avg(r.id)), c = CATS[r.type] || { a: '#ccc', b: '#999' };
  const combo = `<div class="scombo"><span><span class="cd" style="--a:${c.a};--b:${c.b}"></span>${esc(r.type)}</span><span>${esc(r.prix)}</span>${s ? `<span><i class="q" style="--s:${s.c}"></i>${s.n}</span>` : '<span><i class="q new"></i>À découvrir</span>'}</div>`;
  $('sres').innerHTML = `${SM.jack ? '<div class="jp">Jackpot harissa</div>' : '<div class="sk">La machine a parlé</div>'}${combo}<div class="sout"><div class="pc">${sw(r)}</div><div class="act"><button class="cta" data-log="${esc(r.id)}">J’y vais, je note</button><button class="ghost" data-envie="${esc(r.id)}" aria-pressed="${env}">${env ? '✓ À graille' : '+ À graille'}</button></div></div>`;
}
function rollMachine() {
  if (SM.spinning) return;
  const vals = r => { const k = SAUCES.indexOf(sauce(avg(r.id))); return [r.type, r.prix, k < 0 ? 5 : k]; };
  const cur = REELS.map((R, i) => R.items[SM.pos[i] % R.items.length]);
  const pool = S.restos.filter(r => vals(r).every((v, i) => !SM.lock[i] || v === cur[i]));
  if (!pool.length) {
    $('sres').innerHTML = '<p class="mute">Aucun resto pour ce combo. Débloque un rouleau et retente.</p>';
    if (!RM.matches) $('reels').animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 });
    return;
  }
  const r = pool[Math.floor(Math.random() * pool.length)], target = vals(r);
  SM.spinning = true;
  const M = $('mach'), tease = target[2] === 4 && !SM.lock[2] && !RM.matches;
  M.classList.remove('lit', 'jack', 'tease'); M.classList.add('spin');
  if (!LV.drag) pullLever();
  $('pull').textContent = 'Ça tourne…'; $('pull').setAttribute('aria-disabled', 'true');
  $('sres').innerHTML = '<p class="mute sspin">Ça tourne…</p>';
  const P = REELS.map((R, i) => {
    const n = R.items.length, idx = R.items.indexOf(target[i]), from = SM.pos[i], to = n * (CYC - 2) + idx, el = $('strip' + i);
    SM.pos[i] = n + idx; placeReel(i, SM.pos[i]);
    if (SM.lock[i] || RM.matches) return Promise.resolve();
    const b = el.closest('.reel'), last = i === REELS.length - 1;
    b.classList.add('go');
    /* quand la harissa arrive, le dernier rouleau fait durer le plaisir */
    if (last && tease) setTimeout(() => M.classList.add('tease'), 1100 + (i - 1) * 480);
    return el.animate([{ transform: `translateY(${reelY(from)}px)` }, { transform: `translateY(${reelY(to) - 16}px)`, offset: .9 }, { transform: `translateY(${reelY(to)}px)` }], { duration: 1100 + i * 480 + (last && tease ? 1300 : 0), easing: 'cubic-bezier(.2,.65,.3,1)' }).finished.then(() => { b.classList.remove('go', 'thud'); void b.offsetWidth; b.classList.add('thud'); buzz(14); });
  });
  Promise.all(P).then(() => {
    SM.spinning = false; SM.last = r.id; SM.jack = target[2] === 4; drawSres();
    M.classList.remove('spin', 'tease'); M.classList.add('lit'); M.classList.toggle('jack', SM.jack); fillMach(target[2]);
    $('pull').textContent = 'Relancer'; $('pull').removeAttribute('aria-disabled');
    const [x, y] = centerOf($('reels'));
    if (SM.jack) burst(x, y, { colors: [SAUCES[4].c, SAUCES[3].c, ...SEEDS], shape: 'seed', n: 40, spread: 200 });
    else burst(x, y, { colors: [SAUCES[target[2]]?.c || '#d9c9a8', ...(SAUCES[target[2]] ? [] : SEEDS)], n: 12, spread: 90 });
  });
}
/* le levier : un clic le tire tout seul ; on peut aussi attraper la bille et la descendre */
const LV = { drag: false, moved: false, y0: 0, p: 0 };
function pullLever() {
  const l = $('lever'); if (RM.matches) return;
  l.classList.add('down'); l.style.setProperty('--p', 1);
  setTimeout(() => { l.classList.remove('down'); l.style.setProperty('--p', 0); }, 220);
}
{
  const l = $('lever'), travel = () => Math.max(60, l.clientHeight - 36);
  l.addEventListener('pointerdown', e => { if (e.button) return; LV.drag = true; LV.moved = false; LV.y0 = e.clientY; LV.p = 0; l.setPointerCapture(e.pointerId); l.classList.add('drag'); });
  l.addEventListener('pointermove', e => {
    if (!LV.drag) return; const dy = e.clientY - LV.y0; if (Math.abs(dy) > 4) LV.moved = true;
    LV.p = Math.max(0, Math.min(1, dy / travel())); l.style.setProperty('--p', LV.p.toFixed(3));
  });
  const end = () => {
    if (!LV.drag) return; LV.drag = false; l.classList.remove('drag');
    if (LV.moved && LV.p > .6) { buzz(10); rollMachine(); }
    if (!l.classList.contains('down')) l.style.setProperty('--p', 0);
  };
  l.addEventListener('pointerup', end); l.addEventListener('pointercancel', end);
  /* un vrai glisser ne déclenche pas en plus le clic qui suit */
  l.addEventListener('click', () => { if (LV.moved) { LV.moved = false; return; } rollMachine(); });
}
/* emmène à la machine depuis n'importe où, et tire */
function goMachine() {
  const sec = () => { document.querySelector('.slotm').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'center' }); setTimeout(rollMachine, 500); };
  if (curView() !== 'accueil') { go('accueil'); setTimeout(sec, 120); } else sec();
}
$('pull').addEventListener('click', rollMachine);

/* ---------- le duel : classement perso façon Elo ---------- */
const ELO0 = 1000;
const QUESTIONS = ['Lequel tu prends ce soir ?', 'Il est 2h du mat’, tu vas où ?', 'Dernier repas avant la fin du monde ?', 'Tu invites ton crush, c’est lequel ?', 'Fin du mois, budget serré, lequel ?', 'Lendemain de soirée, lequel te sauve ?', 'Un seul pour le reste de ta vie ?'];
const duelData = () => (S.duel && S.duel.r && typeof S.duel.r === 'object') ? S.duel : (S.duel = { r: {}, n: 0 });
const elo = id => duelData().r[id]?.e ?? ELO0;
let DP = null, duelBusy = false;
function duelPool() { const ids = [...new Set(mine().map(l => l.rid))].filter(id => resto(id)); return ids.length >= 4 ? ids : S.restos.map(r => r.id); }
function nextPair() {
  const D = duelData(), pool = duelPool(), cnt = id => D.r[id]?.n || 0;
  if (pool.length < 2) { DP = null; return; }
  const j = Object.fromEntries(pool.map(id => [id, Math.random()]));
  const a = [...pool].sort((x, y) => cnt(x) - cnt(y) || j[x] - j[y])[0];
  const score = x => Math.abs(elo(x) - elo(a)) + cnt(x) * 12 + j[x] * 80 + (DP && DP.includes(x) ? 1e4 : 0);
  const b = pool.filter(x => x !== a).sort((x, y) => score(x) - score(y))[0];
  DP = Math.random() < .5 ? [a, b] : [b, a];
}
function duelCard(r, i) {
  const a = avg(r.id), s = sauce(a), c = cat(r);
  return `<button type="button" class="dc" data-pick="${i}" style="--s:${s ? s.c : 'var(--line)'};--si:${s ? ink(s.c) : 'var(--mute)'}"><span class="dcn">${esc(r.nom)}</span><span class="dcm"><span class="cd" style="--a:${c.a};--b:${c.b}"></span>${esc(r.type)} · ${esc(r.prix)}</span><span class="dcs">${fmt(a)}<small>${s ? s.n : 'pas noté'}</small></span><span class="dcp">${i ? 'Celui là →' : '← Celui là'}</span></button>`;
}
function drawDuel() {
  const D = duelData(), mineOk = new Set(mine().map(l => l.rid)).size >= 4;
  $('dQ').innerHTML = `<b>${QUESTIONS[D.n % QUESTIONS.length]}</b><span>${mineOk ? 'Duels entre les restos que tu as notés' : 'Duels entre tous les restos. Note 4 restos différents pour jouer avec les tiens'} · ${plural(D.n, 'duel')}</span>`;
  $('arena').innerHTML = DP ? `${duelCard(resto(DP[0]), 0)}<span class="vs" aria-hidden="true">VS</span>${duelCard(resto(DP[1]), 1)}` : '<p class="mute">Il faut au moins deux restos.</p>';
  const R = Object.entries(D.r).filter(([id, v]) => v.n && resto(id)).sort((a, b) => b[1].e - a[1].e).slice(0, 10);
  const hi = R.length ? R[0][1].e : 0, lo = R.length ? R[R.length - 1][1].e : 0;
  $('rank').innerHTML = R.length ? R.map(([id, v], i) => `<li><span class="rkn">${i + 1}</span>${sq(avg(id))}<button class="tl" data-r="${esc(id)}">${esc(resto(id).nom)}</button><span class="rkb"><i style="width:${hi === lo ? 100 : 25 + (v.e - lo) / (hi - lo) * 75}%;background:${colOf(id)}"></i></span><b>${Math.round(v.e)}</b></li>`).join('') : '<li class="mute">Fais quelques duels, ton classement apparaît ici.</li>';
}
function openDuel() { nextPair(); drawDuel(); if (!$('dD').open) $('dD').showModal(); }
function pickDuel(i) {
  if (!DP || duelBusy) return;
  const D = duelData(), w = DP[i], l = DP[1 - i];
  const W = D.r[w] || (D.r[w] = { e: ELO0, n: 0 }), L = D.r[l] || (D.r[l] = { e: ELO0, n: 0 });
  const gain = 32 * (1 - 1 / (1 + 10 ** ((L.e - W.e) / 400)));
  W.e += gain; L.e -= gain; W.n++; L.n++; D.n++;
  save(); checkBadges(); buzz(10);
  const cards = $('arena').querySelectorAll('.dc');
  const go = () => { duelBusy = false; nextPair(); drawDuel(); $('arena').querySelector('.dc')?.focus({ preventScroll: true }); };
  if (RM.matches || !cards.length) { go(); return; }
  duelBusy = true;
  cards[i].classList.add('win'); cards[1 - i].classList.add('lose');
  const [x, y] = centerOf(cards[i]); burst(x, y, { colors: [colOf(w), ...SEEDS], n: 16, spread: 90, host: $('dD') });
  setTimeout(go, 620);
}
$('dD').addEventListener('keydown', e => { const k = { ArrowLeft: 0, ArrowRight: 1 }[e.key]; if (k !== undefined && !e.target.closest('select,input')) { e.preventDefault(); pickDuel(k); } });

/* ---------- personnalité + ADN graille ---------- */
const ARCH = { Burger: 'Le roi du steak', Tacos: 'Le titan du tacos', Poulet: 'Le chasseur de crispy', Kebab: 'Le gardien de la broche', Pizza: 'Le pizzaiolo de canapé', Sandwich: 'Le pressé du midi', Asiatique: 'Le sensei du bowl' };
function persona(L) {
  const notes = L.map(l => l.note).filter(Boolean), m = mean(notes), comm = mean(S.logs.map(l => l.note).filter(Boolean));
  const types = {}; L.forEach(l => { const r = resto(l.rid); if (r) types[r.type] = (types[r.type] || 0) + 1; });
  const fav = Object.entries(types).sort((a, b) => b[1] - a[1])[0]?.[0];
  const px = mean(L.map(l => +l.prix).filter(Boolean));
  const traits = [
    !notes.length ? '' : m < comm - .35 ? 'Critique sévère' : m > comm + .35 ? 'Bon public' : 'Juge équilibré',
    fav ? `Team ${fav}` : '',
    !px ? '' : px < 10 ? 'Petit budget' : px < 15 ? 'Budget malin' : 'Gros train de vie',
    L.filter(l => l.like).length >= Math.max(2, L.length / 4) ? 'Cœur d’artichaut' : '',
    Object.keys(types).length >= 5 ? 'Explorateur' : ''
  ].filter(Boolean);
  return { title: fav ? ARCH[fav] : 'Profil mystère', traits, m, comm, fav };
}
function radarSVG(series) {
  const C = 160, Rr = 108, pt = (k, v) => { const a = (-90 + k * 60) * Math.PI / 180, r = v / 5 * Rr; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
  const poly = vals => vals.map((v, k) => pt(k, v || 0).map(n => n.toFixed(1)).join(',')).join(' ');
  let h = '';
  for (let ring = 1; ring <= 5; ring++) h += `<polygon class="rg" points="${poly(Array(6).fill(ring))}"/>`;
  CRIT.forEach(([, t], k) => { const [x, y] = pt(k, 5); const [lx, ly] = pt(k, 6.15); h += `<line class="rg" x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle">${t}</text>`; });
  series.forEach(s => { h += `<polygon class="${s.cls}" points="${poly(s.vals)}" style="--s:${s.c}"/>`; });
  return `<svg viewBox="-10 -4 340 328" role="img" aria-label="Ton ADN graille, critère par critère">${h}</svg>`;
}
function renderDNA() {
  const L = mine(), P = persona(L);
  const comm = CRIT.map(([k]) => mean(S.logs.map(l => l.crit?.[k]).filter(Boolean)));
  const me = CRIT.map(([k]) => mean(L.map(l => l.crit?.[k]).filter(Boolean)));
  const has = me.some(Boolean), c = sauce(P.m)?.c || SAUCES[2].c;
  const h = `<div class="dnv">${radarSVG([{ cls: 'cm', vals: comm, c: 'var(--mute)' }, ...(has ? [{ cls: 'me', vals: me, c }] : [])])}</div>
    <div><h4>Ton ADN graille</h4><div class="pers">${L.length ? esc(P.title) : 'Pas encore de profil'}</div>
    <div class="trs">${P.traits.map(t => `<span>${esc(t)}</span>`).join('') || '<span>Note des repas pour te découvrir</span>'}</div>
    <p class="mute small">${has ? 'Ta moyenne critère par critère, comparée à celle de la communauté en pointillés.' : 'En pointillés, la moyenne de la communauté. Note des repas critère par critère pour dessiner ta forme.'}</p>
    <div class="dlg"><span><i class="lme" style="--s:${c}"></i>Toi</span><span><i class="lcm"></i>Communauté</span></div></div>`;
  if (h !== dnaSig) { dnaSig = h; $('pdna').innerHTML = h; }
}
let dnaSig = '';

/* ---------- ta graille de l'année, en stories ---------- */
const SAUCE_LINE = ['Mayo. Tu restes prudent, on respecte.', 'Moutarde. Ça passe, sans plus, et tu l’assumes.', 'Andalouse. Le juste milieu, l’art du compromis.', 'Samouraï. Tu cherches le lourd, et tu le trouves.', 'Harissa. Que de la masterclass, le palais en feu.'];
const YEAR = new Date().getFullYear();
function wrapSlides() {
  const cut = new Date(); cut.setDate(cut.getDate() - 365); const c = iso(cut);
  let user = 'moi', L = S.logs.filter(l => l.user === 'moi' && l.date >= c), demo = false;
  if (L.length < 3) {
    const cnt = {}; S.logs.forEach(l => { if (l.user !== 'moi' && l.date >= c) cnt[l.user] = (cnt[l.user] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    if (!top) return null;
    user = top[0]; demo = true; L = S.logs.filter(l => l.user === user && l.date >= c);
  }
  const name = user === 'moi' ? S.me.pseudo : user, tu = demo ? esc(name) : 'Tu';
  const places = new Set(L.map(l => l.rid)).size, spent = L.reduce((a, l) => a + (+l.prix || 0), 0), paid = L.filter(l => +l.prix);
  const notes = L.map(l => l.note).filter(Boolean);
  const sc = SAUCES.map(s => notes.filter(n => sauce(n) === s).length), si = sc.indexOf(Math.max(...sc)), S0 = SAUCES[si];
  const byR = {}; L.forEach(l => (byR[l.rid] = byR[l.rid] || []).push(l));
  const [fid, fl] = Object.entries(byR).sort((a, b) => b[1].length - a[1].length || mean(b[1].map(l => l.note)) - mean(a[1].map(l => l.note)))[0];
  const fr = resto(fid), fm = mean(fl.map(l => l.note).filter(Boolean));
  const now = new Date(), months = Array.from({ length: 12 }, (_, k) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + k, 1); return { y: d.getFullYear(), m: d.getMonth(), n: 0 }; });
  L.forEach(l => { const [y, m] = l.date.split('-').map(Number); const b = months.find(x => x.y === y && x.m === m - 1); if (b) b.n++; });
  const mx = Math.max(1, ...months.map(x => x.n)), best = months.reduce((a, b) => b.n > a.n ? b : a);
  const P = persona(L);
  WRAPD = { name, n: L.length, places, spent, S0, fav: fr.nom, title: P.title };
  const stripes = SAUCES.map((s, k) => `<i style="--s:${s.c};--k:${k}"></i>`).join('');
  const W = (d, h) => `<div class="wi" style="--d:${d}">${h}</div>`;
  return [
    { bg: '#151311', fg: '#fdf8f0', html: `<div class="wstr">${stripes}</div>${W(0, '<span class="wk">graille · récap</span>')}${W(1, `<h2 class="wbig">Ta graille ${YEAR}</h2>`)}${W(2, `<p>${demo ? `Exemple avec le profil de <b>${esc(name)}</b>. Note 3 repas pour avoir le tien.` : `Douze mois de graille de <b>${esc(name)}</b>, sauce par sauce.`}</p>`)}${W(3, '<span class="wk wtap">Touche à droite pour avancer</span>')}` },
    { bg: '#f2b705', fg: '#151311', html: `${W(0, `<span class="wk">Cette année</span>`)}${W(1, `<p class="wl">${tu} ${demo ? 'a' : 'as'} loggé</p>`)}${W(2, `<div class="wnum"><b data-cu="${L.length}">${L.length}</b><span>repas</span></div>`)}${W(3, `<p class="wl">dans <b>${plural(places, 'resto')}</b> différent${places > 1 ? 's' : ''}.</p>`)}` },
    { bg: '#efe4c9', fg: '#151311', html: `${W(0, '<span class="wk">Côté porte monnaie</span>')}${spent ? `${W(1, `<div class="wnum"><b>${eur(spent)}</b></div>`)}${W(2, `<p class="wl">Soit <b>${eur(spent / paid.length)}</b> le repas en moyenne.</p>`)}${W(3, `<p class="wl">De quoi s’offrir <b>${Math.floor(spent / .5)}</b> sauces en supplément.</p>`)}` : `${W(1, '<div class="wnum"><b>?</b></div>')}${W(2, '<p class="wl">Aucun prix noté. Le mystère reste entier.</p>')}`}` },
    { bg: S0.c, fg: ink(S0.c), html: `${W(0, '<span class="wk">Ta sauce de l’année</span>')}${W(1, `<h2 class="wbig">${S0.s}</h2>`)}${W(2, `<p class="wl">${SAUCE_LINE[si]}</p>`)}${W(3, `<p class="wl"><b>${sc[si]} repas</b> au niveau ${S0.n.toLowerCase()}.</p>`)}` },
    { bg: '#151311', fg: '#fdf8f0', html: `${W(0, '<span class="wk">Ton resto fétiche</span>')}${W(1, `<h2 class="wbig wmd">${esc(fr.nom)}</h2>`)}${W(2, `<p class="wl"><b>${plural(fl.length, 'visite')}</b>${fm ? ` · moyenne ${fmt(fm)}` : ''}</p>`)}${W(3, `<div class="wcard">${sw(fr)}</div>`)}` },
    { bg: '#f28a2e', fg: '#151311', html: `${W(0, '<span class="wk">Ton mois le plus gourmand</span>')}${W(1, `<h2 class="wbig wmd">${MOIS[best.m]}</h2>`)}${W(2, `<p class="wl"><b>${best.n} repas</b> rien que ce mois là.</p>`)}${W(3, `<div class="wbars">${months.map(x => `<i style="--h:${x.n / mx};--k:${x.m}"${x === best ? ' class="top"' : ''} title="${MOIS[x.m]} : ${x.n}"><span>${MOIS[x.m][0]}</span></i>`).join('')}</div>`)}` },
    { bg: '#a3141b', fg: '#fdf8f0', html: `${W(0, '<span class="wk">Ta personnalité graille</span>')}${W(1, `<h2 class="wbig wmd">${esc(P.title)}</h2>`)}${W(2, `<div class="trs wtr">${P.traits.map(t => `<span>${esc(t)}</span>`).join('')}</div>`)}${W(3, `<p class="wl">${P.m ? `Moyenne ${fmt(P.m)}, la communauté est à ${fmt(P.comm)}.` : ''}</p>`)}` },
    { bg: 'var(--paper)', fg: 'var(--ink)', html: `${W(0, `<span class="wk">Ta graille ${YEAR} · ${esc(name)}</span>`)}${W(1, `<div class="wpost"><div style="--s:${S0.c};--si:${ink(S0.c)}"><b>${L.length}</b><span>repas</span></div><div><b>${places}</b><span>restos</span></div><div><b>${spent ? eur(spent) : '–'}</b><span>dépensés</span></div><div><b>${S0.s}</b><span>sauce de l’année</span></div><div class="wide"><b>${esc(fr.nom)}</b><span>resto fétiche</span></div><div class="wide"><b>${esc(P.title)}</b><span>personnalité</span></div></div>`)}${W(2, `<div class="act"><button class="cta" data-wshare>Partager</button><button class="ghost" data-wreplay>Revoir</button><button class="ghost" data-close>Fermer</button>${demo ? '<button class="ghost" data-log>Noter un repas</button>' : ''}</div>`)}` }
  ];
}
let WS = [], wIdx = 0, wT = null;
const WDUR = 5200;
function openWrap() {
  WS = wrapSlides();
  if (!WS) { toast('Pas assez de repas notés pour un récap'); return; }
  $('wbar').innerHTML = WS.map(() => '<i><b></b></i>').join('');
  if (!$('dW').open) $('dW').showModal();
  wGo(0);
}
function wGo(i) {
  wIdx = Math.max(0, Math.min(WS.length - 1, i));
  const s = WS[wIdx];
  $('dW').style.setProperty('--wb', s.bg); $('dW').style.setProperty('--wf', s.fg);
  $('wst').innerHTML = `<div class="ws">${s.html}</div>`;
  countUp($('wst'));
  $('wbar').querySelectorAll('i').forEach((el, k) => { el.className = k < wIdx ? 'done' : ''; });
  const cur = $('wbar').children[wIdx]; void cur.offsetWidth; cur.className = 'on';
  clearTimeout(wT);
  if (wIdx < WS.length - 1) wT = setTimeout(() => wGo(wIdx + 1), WDUR);
}
$('dW').addEventListener('close', () => clearTimeout(wT));
$('dW').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1, ' ': 1 }[e.key]; if (k && !e.target.closest('button.cta,button.ghost')) { e.preventDefault(); wGo(wIdx + k); } });

/* ---------- brouillon auto du formulaire + filtres ---------- */
const DK = 'graille_draft';
const readForm = () => ({ f: { lr: $('lr').value, lc: $('lc').value, lp: $('lp').value, ld: $('ld').value, lt: $('lt').value }, ll: $('ll').checked, mode: document.querySelector('[name=mode]:checked')?.value || '', LF, type: F.type, sauce: F.sauce });
const draftHas = d => !!(d && d.f && ((d.LF && (d.LF.rating || (d.LF.media || []).length || Object.keys(d.LF.crit || {}).length || (d.LF.tags || []).length)) || d.f.lc || d.f.lp || d.f.lt || d.ll));
let snapT;
function snap() {
  clearTimeout(snapT);
  snapT = setTimeout(() => {
    const d = readForm();
    try { localStorage.setItem(DK, JSON.stringify(d)); } catch (e) {}
    if ($('dG').open) $('ldr').textContent = draftHas(d) ? 'Brouillon gardé' : '';
  }, 300);
}
$('fLog').addEventListener('input', snap);
$('fLog').addEventListener('change', snap);
const loadDraft = () => { try { return JSON.parse(localStorage.getItem(DK)) || {}; } catch (e) { return {}; } };

/* ---------- thème clair / sombre ---------- */
const THK = 'graille_theme', DARK = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (document.documentElement.dataset.theme || (DARK.matches ? 'dark' : 'light')) === 'dark';
/* mode clair = mayo, mode sombre = harissa */
const THEMES = { light: { n: 'mayo', c: SAUCES[0].c, bg: '#f7efdc' }, dark: { n: 'harissa', c: SAUCES[4].c, bg: '#260c0b' } };
function paintTheme() {
  const cur = isDark() ? 'dark' : 'light', nx = THEMES[cur === 'dark' ? 'light' : 'dark'];
  $('thm').setAttribute('aria-label', `Passer en mode ${nx.n}`);
  $('thm').title = `Mode ${THEMES[cur].n}. Clique pour passer en ${nx.n}`;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEMES[cur].bg);
  document.querySelectorAll('[data-thm]').forEach(b => { b.textContent = `Passer en mode ${nx.n}`; });
  syncMapTheme();
}
/* contour d'une éclaboussure de sauce, centrée sur (x, y), agrandie k fois : mêmes commandes à toute taille pour pouvoir l'animer */
function splatClip(x, y, k, R) {
  const n = R.length, f = v => v.toFixed(1), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const P = R.map((r, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]; });
  let m = mid(P[n - 1], P[0]), d = `M${f(m[0])} ${f(m[1])}`;
  for (let i = 0; i < n; i++) { const q = mid(P[i], P[(i + 1) % n]); d += `Q${f(P[i][0])} ${f(P[i][1])} ${f(q[0])} ${f(q[1])}`; }
  return `path("${d}Z")`;
}
function toggleTheme(x = innerWidth - 60, y = 32) {
  const next = isDark() ? 'light' : 'dark', H = document.documentElement;
  const apply = () => { H.dataset.theme = next; try { localStorage.setItem(THK, next); } catch (e) {} paintTheme(); };
  if (!document.startViewTransition || RM.matches) { apply(); return; }
  H.classList.add('thx');
  const R = Array.from({ length: 24 }, (_, i) => (i % 2 ? 50 : 60) + Math.random() * 18 + (Math.random() < .3 ? 30 : 0));
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), k = far / 44;
  const t = document.startViewTransition(apply);
  t.ready.then(() => {
    H.animate({ clipPath: [splatClip(x, y, .01, R), splatClip(x, y, k * .16, R), splatClip(x, y, k, R)], offset: [0, .3, 1] }, { duration: 760, easing: 'cubic-bezier(.5,0,.3,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
  t.finished.finally(() => H.classList.remove('thx'));
}
$('thm').addEventListener('click', e => { const [x, y] = (e.clientX || e.clientY) ? [e.clientX, e.clientY] : centerOf($('thm')); toggleTheme(x, y); });
DARK.addEventListener('change', paintTheme);

/* ---------- recherche rapide (Ctrl K) ---------- */
let PI = [], pSel = 0;
function palItems(raw) {
  const n = norm(raw), hit = s => !n || norm(s).includes(n);
  const P = VIEWS.filter(v => hit(VS[v][1]) || hit(v)).map(v => ({ g: 'Pages', t: VS[v][1], ico: `<span class="kic" style="--s:${SAUCES[VS[v][0]].c}"></span>`, run: () => { if (v !== curView()) splashTo(v, innerWidth / 2, innerHeight / 2, { fast: true }); else scrollTo(0, 0); } }));
  const A = [
    ['Noter un repas', '✎', 'N', () => openLog()],
    ['Ajouter un spot', '+', '', () => $('dS').showModal()],
    ['Nouvelle liste', '☰', '', () => { pendingRid = null; $('dN').showModal(); }],
    ['Pioche une sauce au hasard', '◐', '', () => pickSauce(innerWidth / 2, innerHeight / 2)],
    ['La machine à graille', '7', '', goMachine],
    ['Le duel', 'VS', '', openDuel],
    [`Ta graille ${YEAR}`, '▶', '', openWrap],
    ['Mode soirée entre potes', '♥', '', openParty],
    ['Mon Graillédex', '◆', '', goDex],
    ['La carte des fast-foods', '⌖', '', () => { go('explorer'); setEMode('map'); }],
    ...(canInstall() ? [['Installer l’app sur cet appareil', '↧', '', install]] : []),
    [isDark() ? 'Passer en mode mayo (clair)' : 'Passer en mode harissa (sombre)', '◑', '', () => toggleTheme()],
    ['Exporter mes données', '↓', '', exportData]
  ].filter(([t]) => hit(t)).map(([t, gl, k, run]) => ({ g: 'Actions', t, k, ico: `<span class="kic g" aria-hidden="true">${gl}</span>`, run }));
  let R = S.restos.filter(r => hit(`${r.nom} ${r.type} ${r.ville}`));
  R = n ? R.sort((a, b) => (norm(b.nom).startsWith(n) - norm(a.nom).startsWith(n)) || avg(b.id) - avg(a.id)) : R.sort((a, b) => recent(b.id, 14) - recent(a.id, 14) || avg(b.id) - avg(a.id));
  const RR = R.slice(0, n ? 8 : 4).map(r => { const a = avg(r.id), s = sauce(a); return { g: n ? 'Restos' : 'Tendance', t: r.nom, sub: `${r.type} · ${r.prix} · ${s ? `${fmt(a)} ${s.n}` : 'pas encore noté'}`, ico: sq(a), run: () => openResto(r.id) }; });
  return n ? [...RR, ...A, ...P] : [...A, ...RR, ...P];
}
function drawPal() {
  PI = palItems($('kq').value);
  pSel = Math.min(pSel, Math.max(0, PI.length - 1));
  let g = '', h = '';
  PI.forEach((it, i) => {
    if (it.g !== g) { g = it.g; h += `<div class="kg" role="presentation">${g}</div>`; }
    h += `<button type="button" class="ki" id="ki${i}" role="option" tabindex="-1" data-pi="${i}" aria-selected="${i === pSel}">${it.ico}<span class="kt"><b>${esc(it.t)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.k ? `<kbd>${it.k}</kbd>` : ''}</button>`;
  });
  $('kr').innerHTML = h || `<p class="mute kn">Rien pour « ${esc($('kq').value.trim())} ». <button class="tl" data-spot>Ajouter ce resto</button></p>`;
  $('kq').setAttribute('aria-activedescendant', PI.length ? 'ki' + pSel : '');
}
function selPal(i, still) {
  if (!PI.length) return;
  pSel = (i + PI.length) % PI.length;
  $('kr').querySelectorAll('.ki').forEach(b => b.setAttribute('aria-selected', +b.dataset.pi === pSel));
  $('kq').setAttribute('aria-activedescendant', 'ki' + pSel);
  if (!still) $('ki' + pSel)?.scrollIntoView({ block: 'nearest' });
}
function openPal() { if ($('dK').open) return; $('kq').value = ''; pSel = 0; drawPal(); $('dK').showModal(); $('kq').focus(); }
function runPal(i) { const it = PI[i]; if (!it) return; $('dK').close(); it.run(); }
$('kq').addEventListener('input', () => { pSel = 0; drawPal(); });
$('kq').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); selPal(pSel + (e.key === 'ArrowDown' ? 1 : -1)); }
  else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); runPal(pSel); }
});
$('kr').addEventListener('pointermove', e => { const b = e.target.closest('.ki'); if (b && +b.dataset.pi !== pSel) selPal(+b.dataset.pi, true); });
if (/Mac|iPhone|iPad/.test(navigator.userAgent)) $('kbk').textContent = '⌘ K';
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if ($('dK').open) $('dK').close(); else openPal(); return; }
  const typing = e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable],[role=slider]');
  if (typing || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || splashing) return;
  if (e.key === '/') { e.preventDefault(); openPal(); }
  else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openLog(); }
});

/* ---------- export / import des données ---------- */
const closeDialogs = () => document.querySelectorAll('dialog[open]').forEach(dl => dl.close());
/* les photos, GIF et vidéos partent dans le même fichier, en data URL */
let exporting = false;
/* en ligne, l'export ne garde que ce qui est à toi */
function mineOnly() {
  const logs = mine(), lists = S.lists.filter(x => x.owner === 'moi'), need = new Set([...logs.map(l => l.rid), ...lists.flatMap(x => x.items), ...S.envies, ...S.me.top.filter(Boolean)]);
  return { v: 2, restos: S.restos.filter(r => need.has(r.id)).map(({ by, ...r }) => r), logs, lists, envies: [...S.envies], liked: [], me: S.me, duel: S.duel };
}
async function exportData() {
  if (exporting) return; exporting = true;
  const D = CLOUD ? mineOnly() : S;
  try {
    const ids = [...new Set(D.logs.flatMap(l => (l.media || []).map(m => m.id).filter(Boolean)))], media = {};
    if (ids.length) toast(`Préparation de l’export (${plural(ids.length, 'média')})…`);
    for (const id of ids) { try { const v = await mGet(id); if (v?.b) media[id] = v.s ? { b: await blobData(v.b), s: await blobData(v.s) } : { b: await blobData(v.b) }; } catch (e) {} }
    const a = document.createElement('a'), n = Object.keys(media).length;
    a.href = URL.createObjectURL(new Blob([JSON.stringify(n ? { ...D, media } : D, null, n ? 0 : 2)], { type: 'application/json' }));
    a.download = `graille-${today()}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(n ? `Fichier exporté avec ${plural(n, 'média')}` : 'Fichier exporté');
  } finally { exporting = false; }
}
/* le fichier vient de l'extérieur : on garde seulement des champs propres */
function clean(o, out = {}) {
  if (!o || o.v !== 2 || !Array.isArray(o.restos) || !Array.isArray(o.logs) || !Array.isArray(o.lists)) throw new Error('format');
  const str = (v, n = 200) => String(v ?? '').slice(0, n), num = v => Number.isFinite(+v) ? +v : 0, strs = a => Array.isArray(a) ? a.filter(x => typeof x === 'string') : [];
  const okId = id => /^[\w-]{1,40}$/.test(String(id)) && !['__proto__', 'constructor', 'prototype'].includes(String(id));
  const restos = o.restos.filter(r => r && okId(r.id)).map(r => ({ id: str(r.id, 40), nom: str(r.nom, 60) || 'Sans nom', type: CATS[r.type] ? r.type : 'Burger', prix: ['€', '€€', '€€€'].includes(r.prix) ? r.prix : '€', ville: str(r.ville, 40), ...(Math.abs(num(r.lat)) <= 90 && Math.abs(num(r.lon)) <= 180 && r.lat != null && r.lon != null && Number.isFinite(+r.lat) && Number.isFinite(+r.lon) ? { lat: +r.lat, lon: +r.lon } : {}), ...(/^(node|way|relation)\/\d{1,15}$/.test(String(r.osm)) ? { osm: String(r.osm) } : {}) }));
  const ids = new Set(restos.map(r => r.id));
  /* fichiers des médias joints à l'export, et ancienne photo unique en data URL */
  const bag = o.media && typeof o.media === 'object' ? o.media : {}, isD = (v, t) => typeof v === 'string' && v.startsWith(`data:${t}/`);
  const logs = o.logs.filter(l => l && ids.has(String(l.rid))).map(l => {
    const media = cleanMedia(l.media);
    if (isD(l.photo, 'image') && media.filter(m => m.k === 'img').length < MAXP) { const id = 'm' + uid(); out[id] = { b: l.photo }; media.unshift({ k: 'img', id, w: 0, h: 0 }); }
    for (const m of media) if (m.id && !out[m.id] && Object.hasOwn(bag, m.id)) {
      const f = bag[m.id];
      if (f && isD(f.b, m.k === 'vid' ? 'video' : 'image')) out[m.id] = isD(f.s, 'image') ? { b: f.b, s: f.s } : { b: f.b };
    }
    const crit = {}; for (const [k] of CRIT) if (l.crit && num(l.crit[k]) >= 1) crit[k] = Math.min(5, Math.round(num(l.crit[k])));
    return { id: str(l.id, 40) || uid(), rid: String(l.rid), user: str(l.user, 40) || 'moi', note: Math.min(5, Math.max(0, r2(num(l.note)))), like: !!l.like, crit, tags: strs(l.tags).filter(t => TAGS.includes(t)), mode: MODES.includes(l.mode) ? l.mode : '', cmd: str(l.cmd, 120), prix: Math.max(0, num(l.prix)), txt: str(l.txt, 4000), date: /^\d{4}-\d\d-\d\d$/.test(l.date) ? l.date : today(), likes: Math.max(0, Math.round(num(l.likes))), media };
  });
  const lists = o.lists.filter(x => x && x.id != null).map(x => ({ id: str(x.id, 40), owner: str(x.owner, 40) || 'moi', nom: str(x.nom, 80) || 'Sans nom', desc: str(x.desc, 1000), items: strs(x.items).filter(i => ids.has(i)), likes: Math.max(0, Math.round(num(x.likes))) }));
  const top = Array.isArray(o.me?.top) ? o.me.top : [];
  const duel = { r: {}, n: Math.max(0, Math.round(num(o.duel?.n))) };
  if (o.duel?.r && typeof o.duel.r === 'object') for (const [id, v] of Object.entries(o.duel.r)) if (ids.has(id) && v) duel.r[id] = { e: num(v.e) || ELO0, n: Math.max(0, Math.round(num(v.n))) };
  return { v: 2, restos, logs, lists, duel, envies: strs(o.envies).filter(i => ids.has(i)), liked: strs(o.liked), me: { pseudo: str(o.me?.pseudo, 24) || 'toi', top: [0, 1, 2, 3].map(i => ids.has(top[i]) ? top[i] : null), badges: strs(o.me?.badges) } };
}
$('imp').addEventListener('change', async () => {
  const f = $('imp').files[0]; $('imp').value = '';
  if (!f) return;
  let next; const out = Object.create(null);
  try { next = clean(JSON.parse(await f.text()), out); } catch (e) { toast('Ce fichier ne vient pas de Graille'); return; }
  let miss = 0;
  for (const [id, v] of Object.entries(out)) {
    try { await mPut(id, v.s ? { b: await dataBlob(v.b), s: await dataBlob(v.s) } : { b: await dataBlob(v.b) }); MURL.delete(id); MURL.delete(id + ':s'); } catch (e) { miss++; }
  }
  if (CLOUD) { if (!needAuth('Connecte-toi pour importer tes avis dans ton compte')) await cMigrate(next, false); return; }
  const old = S; S = next;
  if (!save()) { S = old; save(); toast('Fichier trop lourd pour ce navigateur'); return; }
  closeDialogs(); renderAll();
  toast(`Importé : ${plural(next.restos.length, 'resto')}, ${next.logs.length} avis${miss ? ` (${plural(miss, 'média')} non gardé${miss > 1 ? 's' : ''})` : ''}`, () => { S = old; save(); renderAll(); });
});

function start(d) {
  d = d && typeof d === 'object' ? d : {};
  $('meter').innerHTML = SAUCES.map((s, i) => `<button data-sauce="${i}" style="--s:${s.c};--i:${i}" aria-label="Voir les restos ${s.n}"><span class="bar"></span><span><b>${s.n}</b><span class="small">${s.s} · ${s.r}</span></span></button>`).join('');
  $('chips').innerHTML = ['', ...TYPES].map(t => { const c = CATS[t]; return `<button class="chip" data-chip="${t}" aria-pressed="false">${c ? `<span class="cd" style="--a:${c.a};--b:${c.b}"></span>` : ''}${t || 'Tous les types'}</button>`; }).join('');
  $('schips').innerHTML = `<button class="chip" data-sf="-1" aria-pressed="true">Toutes les sauces</button>` + SAUCES.map((s, i) => `<button class="chip" data-sf="${i}" aria-pressed="false"><span class="q" style="--s:${s.c}"></span>${s.n}</button>`).join('');
  $('at').innerHTML = TYPES.map(t => `<option>${t}</option>`).join('');
  buildReels();
  $('wrapTitle').textContent = $('fwrap').textContent = `Ta graille ${YEAR}`;
  footDrips();
  if (/Mac|iPhone|iPad/.test(navigator.userAgent)) document.querySelectorAll('kbd').forEach(k => { if (k.textContent === 'Ctrl K') k.textContent = '⌘ K'; });
  $('jlg').innerHTML =`<span>Fade</span>${SAUCES.map(s => `<i style="--s:${s.c}" title="${s.n}"></i>`).join('')}<span>Masterclass</span>`;
  fillRestoSelect();
  if (draftHas(d)) {
    for (const k of ['lr', 'lc', 'lp', 'ld', 'lt']) if (typeof d.f[k] === 'string') $(k).value = d.f[k];
    if (!resto($('lr').value)) fillRestoSelect();
    $('ll').checked = !!d.ll; setMode(MODES.includes(d.mode) ? d.mode : '');
    const x = d.LF || {};
    LF.edit = typeof x.edit === 'string' && S.logs.some(l => l.id === x.edit) ? x.edit : null;
    LF.rating = Math.min(5, Math.max(0, r2(+x.rating || 0)));
    LF.crit = x.crit && typeof x.crit === 'object' ? Object.fromEntries(Object.entries(x.crit).filter(([k, v]) => CRIT.some(c => c[0] === k) && v >= 1 && v <= 5)) : {};
    LF.tags = Array.isArray(x.tags) ? x.tags.filter(t => TAGS.includes(t)) : [];
    LF.media = cleanMedia(x.media);
  }
  if (typeof d.type === 'string' && (d.type === '' || CATS[d.type])) F.type = d.type;
  if (Number.isInteger(d.sauce) && d.sauce >= -1 && d.sauce < 5) F.sauce = d.sauce;
  setRating(LF.rating); paintTheme();
  checkBadges(true);
  renderAll(); route(); paintInstall();
  /* raccourcis de l'app installée : ?a=noter, ?a=carte, ?a=soiree */
  const A = new URLSearchParams(location.search).get('a');
  if (A) history.replaceState(null, '', location.pathname + location.hash);
  if (A === 'noter') openLog(); else if (A === 'carte') { go('explorer'); setEMode('map'); } else if (A === 'soiree') openParty();
  io.observe($('meter'));
  requestAnimationFrame(() => requestAnimationFrame(() => { $('fan').classList.add('open'); setTimeout(() => $('fan').classList.add('ready'), 1300); }));
}
start(loadDraft());
cStart();

/* ancienne version : une photo en data URL dans le localStorage. On la passe dans IndexedDB,
   puis on supprime les fichiers que plus aucun avis ni brouillon n'utilise */
async function tidyMedia() {
  if (!('indexedDB' in window)) return;
  let moved = 0;
  try {
    for (const l of S.logs) if ('photo' in l) {
      if (l.photo.startsWith('data:image/')) { const id = 'm' + uid(); await mPut(id, { b: await dataBlob(l.photo) }); (l.media ||= []).unshift({ k: 'img', id, w: 0, h: 0 }); l.media = cleanMedia(l.media); }
      delete l.photo; moved++;
    }
    const dp = loadDraft().LF?.photo;
    if (typeof dp === 'string' && dp.startsWith('data:image/') && cnt('img') < MAXP) { const id = 'm' + uid(); await mPut(id, { b: await dataBlob(dp) }); LF.media.unshift({ k: 'img', id, w: 0, h: 0 }); paintMedia(); snap(); }
  } catch (e) { return; }
  if (moved) { save(); renderAll(); }
  try {
    const used = new Set([...S.logs, LF, ...(CLOUD ? legacy()?.o.logs || [] : [])].flatMap(l => (l.media || []).map(m => m.id).filter(Boolean)));
    const gone = (await mKeys()).filter(k => !used.has(k));
    if (gone.length) await mDel(gone);
  } catch (e) {}
}
tidyMedia();
