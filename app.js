/* Protocoles terrain CTA — application (licence MIT).
   La logique est ici ; les questions, checklists, réfrigérants et seuils sont dans config/. */
{
const CFG = window.CFG, R = CFG.regles, L = CFG.listes;
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const fmtDate = s => s ? s.split('-').reverse().join('.') : '';
const addMonths = (s, m) => { const [y, mo, d] = s.split('-').map(Number); const t = new Date(y, mo - 1 + m, d); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; };
const num = v => (v === '' || v == null || isNaN(+String(v).replace(',', '.'))) ? null : +String(v).replace(',', '.');
const r1 = v => v == null ? '–' : (Math.round(v * 10) / 10).toLocaleString('fr-CH');
const r2 = v => v == null ? '–' : (Math.round(v * 100) / 100).toLocaleString('fr-CH');
const KEY = 'cta-protocoles-v2';
const LIB = { C: 'Conforme', E: 'Non conforme', SO: 'Sans objet' };

/* ---------- État ---------- */
/* Plusieurs dossiers ouverts en même temps (« onglets ») : S.tabs = [{ id, dossier, cur, sec }], S.act = onglet actif.
   S.dossier, S.cur et S.sec désignent toujours l'onglet actif. Sauvegarde sur l'appareil (IndexedDB, hors ligne). */
let S;
const tab = () => S.tabs.find(t => t.id === S.act) || null;
function attach(v) {
  if (v && !v.tabs) { // ancien format (une seule intervention)
    const o = v; v = { tabs: [], act: null, view: o.view || 'home', voir: o.voir ?? null };
    if (o.dossier) { const id = 't' + Date.now().toString(36); v.tabs.push({ id, dossier: o.dossier, cur: o.cur || null, sec: o.sec || null }); v.act = id; }
  }
  v ||= { tabs: [], act: null, view: 'home', voir: null };
  for (const k of ['dossier', 'cur', 'sec']) Object.defineProperty(v, k, { configurable: true, enumerable: false,
    get() { return tab()?.[k] ?? null; }, set(x) { const t = tab(); if (t) t[k] = x; } });
  return v;
}
S = attach(null);
function newTab(dossier) { const t = { id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), dossier, cur: null, sec: null }; S.tabs.push(t); S.act = t.id; S.voir = null; return t; }
const DB = { db: null,
  open() { return new Promise(ok => { try { const r = indexedDB.open('cta-protocoles', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { DB.db = r.result; ok(); }; r.onerror = () => ok(); } catch (e) { ok(); } }); },
  get() { return new Promise(ok => { if (!DB.db) return ok(null); try { const q = DB.db.transaction('kv').objectStore('kv').get('etat'); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null); } catch (e) { ok(null); } }); },
  put(txt) { if (!DB.db) return false; try { const t = DB.db.transaction('kv', 'readwrite'); t.objectStore('kv').put(txt, 'etat'); t.onerror = () => toast('Mémoire de l\'appareil pleine : enregistre et ferme des dossiers.'); return true; } catch (e) { return false; } } };
let saveT = null;
const flush = () => { clearTimeout(saveT); saveT = null; const txt = JSON.stringify(S); if (!DB.put(txt)) { try { localStorage.setItem(KEY, txt); } catch (e) { toast('Mémoire de l\'appareil pleine : enregistre et ferme des dossiers.'); } } };
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 250); };
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) flush(); });
addEventListener('pagehide', () => { if (saveT) flush(); });
const load = async () => {
  await DB.open();
  let txt = await DB.get();
  if (txt == null) { try { txt = localStorage.getItem(KEY); } catch (e) {} }
  try { S = attach(txt ? JSON.parse(txt) : null); } catch (e) { S = attach(null); }
  try { navigator.storage?.persist?.(); } catch (e) {}
};
const fluide = () => CFG.refrigerants.find(f => f.id === S.dossier?.machine?.fluide);

/* ---------- Contexte : tout ce qui se déduit du dossier ---------- */
function ctx() {
  const m = S.dossier?.machine || {}, f = fluide() || {}, cl = f.classe || '';
  const nC = +m.nC || 1;
  const charges = Array.from({ length: nC }, (_, k) => num(m['charge_' + (k + 1)]));
  const ok = charges.filter(x => x != null);
  const fn = m.fonction || '';
  const c = {
    mes: S.cur?.type === 'MES', ent: S.cur?.type === 'ENT',
    pac: fn.includes('PAC'), peg: fn.includes('PEG'),
    ae: m.type === 'Air-eau', ee: m.type === 'Eau-eau',
    classe: cl, A1: cl === 'A1', A2L: cl === 'A2L', A3: cl === 'A3', B2L: cl === 'B2L', R717: f.id === 'R717',
    charges, charge: ok.length ? Math.max(...ok) : 0, chargeTot: ok.reduce((a, b) => a + b, 0),
    ext: m.empl === 'ext', local: m.empl === 'local', enceinte: m.empl === 'enceinte', sdm: m.empl === 'sdm',
    accesCat: m.accesCat || '', sousSol: m.sousSol === 'Oui',
    contrebas: m.contrebas === 'Oui', abri: m.abri === 'Oui',
    soupapes: m.soupapesPres === 'Oui', det: m.det === 'Oui',
    chargeSurSite: m.chargeSurSite === 'Oui', turbo: m.cprMarque === 'Turbocor',
    zoneR: num(m.zoneR)
  };
  c.rev = c.pac && c.peg;
  const fourn = S.cur?.rep?.dg_fourn?.v;
  c.detCTA = c.det && fourn === 'CTA';
  c.detTiers = c.det && fourn === 'Autre entreprise';
  const dims = [num(m.locL), num(m.locl), num(m.loch)];
  c.volume = dims.every(x => x > 0) ? dims[0] * dims[1] * dims[2] : null;
  c.inflammable = c.A2L || c.A3 || c.B2L;
  c.int = c.local || c.enceinte || c.sdm;
  c.sansRisque = (c.A3 && c.charge <= R.sansRisqueKg.A3) || (c.A2L && c.charge <= R.sansRisqueKg.A2L);
  c.a3Petit = c.A3 && (c.local || c.enceinte) && c.charge <= R.limiteA3InterieurKg && !c.sansRisque;
  c.a3Grand = c.A3 && c.int && c.charge > R.limiteA3InterieurKg;
  c.ventilUrgence = 0.014 * Math.pow(c.chargeTot, 2 / 3) * 3600; // m³/h, SN EN 378-3 § 5.13.4
  return c;
}
const fnCache = {};
function test(si, c) {
  if (!si) return true;
  try { return !!(fnCache[si] ||= new Function('c', 'CFG', 'r', 'return (' + si + ')'))(c, CFG, id => S.cur?.rep?.[id]?.v); }
  catch (e) { console.warn('Condition invalide :', si, e); return true; }
}

/* ---------- Échangeurs côté eau, selon la fonction et le type ---------- */
function echangeurs(c) {
  if (c.ee) return [{ id: 'ev', nom: 'Évaporateur', ev: true, cond: false }, { id: 'co', nom: 'Condenseur', ev: false, cond: true }];
  if (c.ae) return [{ id: 'ech', nom: c.rev ? 'Échangeur à eau (condenseur en chaud, évaporateur en froid)' : c.pac ? 'Condenseur (eau chaude)' : 'Évaporateur (eau glacée)', ev: c.peg, cond: c.pac }];
  return [];
}

/* ---------- Champs du dossier machine (préparés au bureau, confirmés sur place) ----------
   Tous obligatoires, sauf indication contraire (req: false ou fonction). */
function machineFields(m) {
  const c = ctx(), F = [], g = t => F.push({ g: t }), f = o => F.push(o);
  g('Client et site');
  f({ id: 'ass', t: 'N° ASS', note: 'avec le n° de machine, ex. 351078.01' });
  f({ id: 'client', t: 'Client CTA (en général l\'installateur)' });
  f({ id: 'clientFinal', t: 'Client final (propriétaire ou exploitant)', note: 'repris dans le nom des fichiers' });
  f({ id: 'adresse', t: "Adresse de l'installation" });
  f({ id: 'objet', t: 'Emplacement exact de la machine (ex. toiture bâtiment B)' });
  f({ id: 'acces', t: 'Accès à la machine (clé, code, échelle, nacelle…)' });
  f({ id: 'contactNom', t: 'Contact sur site : nom' });
  f({ id: 'contactTel', t: 'Contact sur site : téléphone', tel: 1 });
  g('Intervenants');
  for (const [k, nom] of INTERVENANTS) { f({ id: 'int_' + k, t: `${nom} : entreprise`, note: k === 'mcr' ? 'ou « aucune »' : '' }); f({ id: 'int_' + k + 'C', t: `${nom} : contact`, req: false, note: 'facultatif' }); }
  g('Machine');
  f({ id: 'marque', t: 'Marque', list: 1 });
  f({ id: 'modele', t: 'Modèle' });
  f({ id: 'serie', t: 'N° de série' });
  f({ id: 'fonction', t: 'Fonction', opts: L.fonctions });
  f({ id: 'type', t: 'Type', opts: L.types, info: m.type ? `Source : ${m.type === 'Air-eau' ? 'air' : 'eau'}` : '' });
  f({ id: 'cprMarque', t: 'Compresseur : marque', opts: L.marquesCompresseur });
  if (m.cprMarque === 'Autre') f({ id: 'cprMarqueAutre', t: 'Préciser la marque du compresseur' });
  f({ id: 'cprType', t: 'Compresseur : type', opts: L.typesCompresseur });
  if (m.cprType === 'Autre') f({ id: 'cprTypeAutre', t: 'Préciser le type de compresseur' });
  f({ id: 'nC', t: 'Nombre de circuits frigorifiques', opts: ['1', '2', '3', '4'] });
  f({ id: 'nCpr', t: 'Compresseurs par circuit', opts: ['1', '2', '3', '4'] });
  if (c.ae) f({ id: 'nVent', t: 'Nombre de ventilateurs', opts: ['1', '2', '3', '4', '5', '6', '8', '10', '12'] });
  g('Réfrigérant');
  const fl = fluide();
  f({ id: 'fluide', t: 'Réfrigérant', opts: CFG.refrigerants.map(x => [x.id, x.nom]),
      info: fl ? `Classe ${fl.classe}${fl.lfl ? ` · LFL ${fl.lfl} kg/m³` : ''} · GWP ${fl.gwp}${c.sansRisque ? ' · sous le seuil suissetec : pas de checklist d\'emplacement' : ''}${fl.table ? '' : ' · pas de table pression-température : températures saisies directement'}` : '' });
  for (let k = 1; k <= (+m.nC || 1); k++) f({ id: 'charge_' + k, t: `Charge du circuit ${k} (kg)`, n: 1 });
  const vReq = c.chargeTot > R.vignetteKg;
  f({ id: 'vignette', t: 'N° de vignette', req: vReq, note: vReq ? `obligatoire : charge totale ${r1(c.chargeTot)} kg > ${R.vignetteKg} kg` : `facultatif jusqu'à ${R.vignetteKg} kg` });
  f({ id: 'chargeSurSite', t: 'Charge réalisée sur site', yn: 1 });
  g('Emplacement');
  f({ id: 'empl', t: 'Emplacement', opts: L.emplacements.map(e => [e.id, e.nom]) });
  f({ id: 'accesCat', t: "Catégorie d'accès du lieu (SN EN 378-1)", opts: L.acces.map(e => [e.id, e.nom]) });
  if (c.ext) {
    f({ id: 'contrebas', t: 'Emplacement en contrebas (une fuite peut stagner)', yn: 1 });
    f({ id: 'abri', t: 'Machine sous abri', yn: 1 });
    if ((c.A2L || c.A3) && !c.sansRisque) f({ id: 'zoneR', t: 'Rayon de la zone de protection selon le fabricant (m)', n: 1 });
  }
  if (c.local) {
    f({ id: 'locL', t: 'Local : longueur (m)', n: 1 });
    f({ id: 'locl', t: 'Local : largeur (m)', n: 1 });
    f({ id: 'loch', t: 'Local : hauteur (m)', n: 1, info: c.volume ? `Volume : ${r1(c.volume)} m³` : '' });
    f({ id: 'sousSol', t: 'Local au-dessous du niveau du sol', yn: 1 });
  }
  g('Équipements');
  f({ id: 'soupapesPres', t: 'Soupapes de sécurité frigorifiques présentes', yn: 1 });
  if (c.soupapes) f({ id: 'soupapes', t: 'Année des soupapes (gravée sur la soupape)', an: 1 });
  f({ id: 'det', t: 'Détection de gaz installée', yn: 1 });
  return F;
}
const INTERVENANTS = [['inst', 'Installateur'], ['mcr', 'Entreprise MCR'], ['elec', 'Électricien']];
const kind = f => f.an ? 'an' : f.n ? 'num' : f.tel ? 'tel' : 'txt';
function valide(k, v) {
  if (k === 'num') return num(v) != null;
  if (k === 'tel') return (String(v ?? '').match(/\d/g) || []).length >= 9;
  if (k === 'an') { const a = +v; return /^\d{4}$/.test(String(v).trim()) && a >= 1980 && a <= new Date().getFullYear() + 1; }
  return String(v ?? '').trim() !== '';
}

/* ---------- Sections visibles ---------- */
function sections() {
  const c = ctx(), out = [{ id: 'ident', titre: 'Identification de la machine', special: 'ident' }];
  for (const s of CFG.sections) {
    if (!test(s.si, c)) continue;
    if (s.special === 'securite') {
      const blocs = CFG.securite.filter(b => test(b.si, c)).map(b => ({ ...b, items: b.items.filter(i => test(i.si, c)) })).filter(b => b.items.length);
      out.push({ ...s, blocs, items: blocs.flatMap(b => b.items.map(i => ({ ...i, g: b.titre }))) });
    } else if (s.special === 'gen') { const items = GEN[s.gen](c); if (items.length) out.push({ ...s, items }); }
    else if (s.special) out.push(s);
    else { const items = s.items.filter(i => test(i.si, c)); if (items.length) out.push({ ...s, items }); }
  }
  out.push({ id: 'synthese', titre: 'Synthèse et signatures', special: 'synthese' });
  return out;
}

/* ---------- Questions générées : circuits d'eau ---------- */
const rv = id => S.cur?.rep?.[id]?.v;
const GEN = {
  hydraulique(c) {
    const out = [];
    for (const e of echangeurs(c)) {
      const g = e.nom, p = e.id + '_', add = o => out.push({ g, ...o });
      add({ id: p + 'fluide', type: 'choix', t: 'Fluide du circuit', options: L.fluidesEau });
      const fl = rv(p + 'fluide');
      if (fl && fl !== 'Eau') {
        add({ id: p + 'conc', type: 'nombre', unite: '% vol.', t: 'Concentration' });
        add({ id: p + 'prot', type: 'nombre', unite: '°C', t: 'Protection antigel mesurée (réfractomètre)' });
      }
      if (e.cond) add({ id: p + 'condMin', type: 'nombre', unite: '°C', t: 'Consigne minimum entrée condenseur' });
      if (e.ev) add({ id: p + 'gel', type: 'nombre', unite: '°C', t: 'Consigne de sécurité antigel (évaporateur)' });
      if (e.ev) add({ id: p + 'gelok', type: 'auto', auto: 'antigel', ech: e.id, t: 'Consigne antigel adaptée au fluide', p: 'm', ref: 'Règle CTA (eau + 2 K, mélange + 5 K)', reco: 'Corriger la consigne de sécurité antigel ou la concentration du fluide : risque de gel de l\'échangeur.' });
      if (!c.mes) continue;
      add({ id: p + 'pompe', type: 'choix', t: 'Pompe de circulation sur ce circuit', options: ['Oui', 'Non'] });
      if (rv(p + 'pompe') === 'Oui') {
        add({ id: p + 'pU', type: 'nombre', unite: 'V', t: 'Pompe : tension d\'alimentation mesurée' });
        add({ id: p + 'pSig', type: 'choix', t: 'Pompe : signal de commande', options: L.signaux });
        add({ id: p + 'pPil', type: 'choix', t: 'Pompe : pilotée par', options: L.pilotage });
        add({ id: p + 'debit', type: 'nombre', unite: 'm³/h', t: 'Débit (mesuré par l\'installateur)' });
      }
      add({ id: p + 'v3v', type: 'choix', t: 'Vanne 3 voies sur ce circuit', options: ['Oui', 'Non'] });
      if (rv(p + 'v3v') === 'Oui') {
        add({ id: p + 'vU', type: 'nombre', unite: 'V', t: 'V3V : tension d\'alimentation mesurée' });
        add({ id: p + 'vSig', type: 'choix', t: 'V3V : signal de commande', options: L.signaux });
        add({ id: p + 'vPil', type: 'choix', t: 'V3V : pilotée par', options: L.pilotage });
        add({ id: p + 'vCons', type: 'nombre', unite: '°C', t: 'V3V : consigne de régulation' });
        if (c.ae && e.cond) {
          add({ id: p + 'vDeg', type: 'choix', t: 'V3V : ouverture à 100 % en dégivrage gérée par', options: ['Machine', 'MCR'] });
          add({ id: p + 'vDegTest', t: 'V3V : ouverture en dégivrage testée', p: 'm', bloq: true,
            exig: 'Lancer un dégivrage forcé : la V3V doit s\'ouvrir à 100 % vers la machine pendant tout le dégivrage. Sinon, le condenseur risque de geler.',
            ref: 'Notice fabricant', reco: 'Paramétrer et tester l\'ouverture à 100 % de la vanne 3 voies pendant le dégivrage (machine ou MCR).' });
        }
      }
    }
    return out;
  }
};

/* ---------- Points évalués par l'outil (le technicien ne juge pas) ---------- */
function interp(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const a = tab[i - 1], b = tab[i]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); }
  return null;
}
const AUTO = {
  antigel(i) {
    const p = i.ech + '_', fl = rv(p + 'fluide'), gel = num(rv(p + 'gel'));
    if (!fl) return { manque: 'fluide du circuit' };
    if (gel == null) return { manque: 'consigne antigel' };
    if (fl === 'Eau') {
      const min = R.antigel.margeEauK;
      return { v: gel >= min ? 'C' : 'E', txt: `Eau : consigne ${r1(gel)} °C, minimum ${r1(min)} °C (0 °C + ${R.antigel.margeEauK} K)`, bloq: true };
    }
    const prot = num(rv(p + 'prot')), conc = num(rv(p + 'conc'));
    if (prot == null) return { manque: 'protection mesurée' };
    const min = prot + R.antigel.margeMelangeK;
    let txt = `${fl} : protection ${r1(prot)} °C, consigne ${r1(gel)} °C, minimum ${r1(min)} °C (protection + ${R.antigel.margeMelangeK} K)`;
    const tab = R.pointGel[fl];
    if (tab && conc != null) { const th = interp(tab, conc); if (th != null && prot > th + R.antigel.ecartTheoriqueK) txt += `. Attention : à ${r1(conc)} %, la protection devrait être de ${r1(th)} °C ; la concentration réelle est probablement plus faible.`; }
    return { v: gel >= min ? 'C' : 'E', txt, bloq: true };
  },
  chargeAdmissible() { return chargeAdmissible(); }
};
// Limite de charge par circuit, SN EN 378-1 annexe C (tableaux C.1 et C.2), cas des machines monobloc.
function chargeAdmissible() {
  const c = ctx(), f = fluide(), m = S.dossier.machine;
  if (!f) return { manque: 'réfrigérant' };
  if (!m.empl) return { manque: 'emplacement' };
  if (!c.accesCat) return { manque: "catégorie d'accès" };
  if (c.charges.some(x => x == null)) return { manque: 'charge par circuit' };
  const cls = c.ext || c.sdm ? 'III' : c.enceinte ? 'IV' : 'I', acc = c.accesCat, V = c.volume;
  if (cls === 'I' && V == null) return { manque: 'dimensions du local' };
  const lim = [];
  if (f.classe[0] === 'A') {
    if (cls === 'I' && acc === 'a') { const lt = Math.max(f.atel || 0, f.limitePratique || 0); lim.push([lt * V, `toxicité : ${lt} kg/m³ × ${r1(V)} m³`]); }
  } else if (cls !== 'III') return { v: 'E', txt: 'Réfrigérant toxique (classe B) hors plein air ou salle des machines : évaluation au cas par cas par CTA.', max: null };
  const lfl = f.lfl;
  if (c.A2L || c.B2L) {
    if (cls === 'I') { lim.push([0.2 * lfl * V, `20 % × LFL × volume du local (${r1(V)} m³)`]); lim.push([26 * lfl * 1.5, 'plafond m2 × 1,5']); }
    if (cls === 'IV') lim.push([130 * lfl * 1.5, 'enceinte ventilée : m3 × 1,5']);
  }
  if (c.A3) {
    if (cls === 'I') {
      lim.push([0.2 * lfl * V, `20 % × LFL × volume du local (${r1(V)} m³)`]);
      lim.push(c.sousSol ? [1, 'local en sous-sol : 1 kg'] : [{ a: 1.5, b: 2.5, c: 10 }[acc], `accès ${acc} : plafond ${{ a: '1,5', b: '2,5', c: '10' }[acc]} kg`]);
    }
    if (cls === 'III' && acc !== 'c') lim.push([{ a: 5, b: 10 }[acc], `${c.ext ? 'plein air' : 'salle des machines'}, accès ${acc} : ${{ a: 5, b: 10 }[acc]} kg`]);
    if (cls === 'IV') lim.push([130 * lfl, 'enceinte ventilée : m3 = 130 m³ × LFL']);
  }
  if (!lim.length) return { v: 'C', max: Infinity, txt: `Pas de limite de charge à cet emplacement pour le ${f.nom} (accès ${acc}). Circuit le plus chargé : ${r1(c.charge)} kg.` };
  const det = lim.reduce((a, b) => b[0] < a[0] ? b : a);
  return { v: c.charge <= det[0] ? 'C' : 'E', max: det[0], txt: `Charge max admise ici : ${r2(det[0])} kg par circuit (${det[1]}). Charge machine : ${r1(c.charge)} kg (circuit le plus chargé).` };
}
function repOf(i) {
  if (i.type === 'auto') return AUTO[i.auto]?.(i) || { manque: 'calcul indisponible' };
  return S.cur.rep[i.id] || {};
}
function fillExig(t) {
  if (!t) return '';
  const c = ctx();
  return t.replace('{zone}', c.zoneR ? ` (zone de protection : ${r1(c.zoneR)} m)` : '')
          .replace(/\{R\}/g, c.zoneR ? `${r1(c.zoneR)} m` : 'la zone du fabricant')
          .replace('{Q}', `${Math.round(c.ventilUrgence)} m³/h`);
}

/* ---------- Saturation pression → température ---------- */
function tSat(pRel, col) { // col 1 = bulle, 2 = rosée
  const f = fluide(); if (!f?.table || pRel == null) return null;
  const p = pRel + R.pressionAtmospherique, t = f.table;
  if (p < t[0][col] || p > t[t.length - 1][col]) return null;
  for (let i = 1; i < t.length; i++) if (p <= t[i][col]) {
    const a = t[i - 1], b = t[i]; return a[0] + (p - a[col]) * (b[0] - a[0]) / (b[col] - a[col]);
  }
  return null;
}

/* ---------- Mesures (toutes obligatoires, pas d'option « non mesuré ») ---------- */
function mesuresDef() {
  const c = ctx(), m = S.dossier.machine, f = fluide(), nC = +m.nC || 1, nP = +m.nCpr || 1, out = [];
  const add = (g, id, t, u) => out.push({ g, id, t, u });
  add('Alimentation', 'U12', 'Tension L1-L2', 'V'); add('Alimentation', 'U23', 'Tension L2-L3', 'V'); add('Alimentation', 'U31', 'Tension L3-L1', 'V');
  for (let k = 1; k <= nC; k++) {
    const g = `Circuit ${k}`;
    if (f?.table) {
      add(g, `pBP${k}`, 'Pression d\'aspiration (manomètre)', 'bar');
      add(g, `tAsp${k}`, 'Température conduite d\'aspiration', '°C');
      add(g, `pHP${k}`, 'Pression de condensation (manomètre)', 'bar');
    } else {
      add(g, `tEv${k}`, "Température d'évaporation", '°C');
      add(g, `tAsp${k}`, "Température conduite d'aspiration", '°C');
      add(g, `tCo${k}`, 'Température de condensation', '°C');
    }
    add(g, `tLiq${k}`, 'Température du liquide', '°C');
    add(g, `tGC${k}`, 'Température des gaz chauds', '°C');
    if (c.mes) { add(g, `hpS${k}`, 'Déclenchement pressostat HP', 'bar'); add(g, `bpS${k}`, 'Déclenchement pressostat BP', 'bar'); }
    for (let j = 1; j <= nP; j++) {
      const gc = `Circuit ${k} · compresseur ${j}`, p = `${k}_${j}`;
      add(gc, `I1_${p}`, 'Courant L1', 'A'); add(gc, `I2_${p}`, 'Courant L2', 'A'); add(gc, `I3_${p}`, 'Courant L3', 'A');
      add(gc, `h_${p}`, 'Heures de marche', 'h'); add(gc, `n_${p}`, "Nombre d'enclenchements", '');
      if (c.ent && !c.turbo) add(gc, `hv_${p}`, 'Heures depuis la dernière vidange d\'huile', 'h');
    }
  }
  for (const e of echangeurs(c)) { add(e.nom, `${e.id}In`, 'Température entrée eau', '°C'); add(e.nom, `${e.id}Out`, 'Température sortie eau', '°C'); add(e.nom, `${e.id}P`, 'Pression circuit d\'eau', 'bar'); }
  if (c.ae) {
    add('Ventilateurs', 'airIn', 'Température air entrée', '°C'); add('Ventilateurs', 'airOut', 'Température air sortie', '°C');
    for (let k = 1; k <= (+m.nVent || 1); k++) add('Ventilateurs', `iVent_${k}`, `Ventilateur ${k} : courant absorbé`, 'A');
  }
  return out;
}
const mv = id => num(S.cur.mes[id]?.v);
function calculs() {
  const m = S.dossier.machine, nC = +m.nC || 1, nP = +m.nCpr || 1, f = fluide(), res = {}, al = [];
  for (let k = 1; k <= nC; k++) {
    const tEv = f?.table ? tSat(mv(`pBP${k}`), 2) : mv(`tEv${k}`);
    const tCo = f?.table ? tSat(mv(`pHP${k}`), 1) : mv(`tCo${k}`);
    const sh = tEv != null && mv(`tAsp${k}`) != null ? mv(`tAsp${k}`) - tEv : null;
    const sc = tCo != null && mv(`tLiq${k}`) != null ? tCo - mv(`tLiq${k}`) : null;
    res[k] = { tEv, tCo, sh, sc };
    if (sh != null && (sh < R.surchauffe.min || sh > R.surchauffe.max)) al.push(`Circuit ${k} : surchauffe ${r1(sh)} K, hors plage ${R.surchauffe.min} à ${R.surchauffe.max} K`);
    if (sc != null && (sc < R.sousRefroidissement.min || sc > R.sousRefroidissement.max)) al.push(`Circuit ${k} : sous-refroidissement ${r1(sc)} K, hors plage ${R.sousRefroidissement.min} à ${R.sousRefroidissement.max} K`);
    for (let j = 1; j <= nP; j++) {
      const p = `${k}_${j}`, I = [mv(`I1_${p}`), mv(`I2_${p}`), mv(`I3_${p}`)];
      if (I.every(v => v != null && v > 0)) {
        const moy = (I[0] + I[1] + I[2]) / 3, ec = Math.max(...I.map(v => Math.abs(v - moy))) / moy * 100;
        res[p] = { ec };
        if (ec > R.desequilibrePhasesMaxPct) al.push(`Circuit ${k} · compresseur ${j} : déséquilibre de courant ${r1(ec)} % (max ${R.desequilibrePhasesMaxPct} %)`);
      }
      const h = mv(`h_${p}`), n = mv(`n_${p}`);
      if (h > 0 && n != null) { const r = n / h; res[p] = { ...res[p], enc: r }; if (r > R.enclenchementsMaxParHeure) al.push(`Circuit ${k} · compresseur ${j} : ${r1(r)} enclenchements par heure (max ${R.enclenchementsMaxParHeure})`); }
      const cle = `${m.cprMarque} ${m.cprType}`, lim = R.vidangeHeures[cle], hv = mv(`hv_${p}`);
      if (lim && hv != null && hv >= lim) al.push(`Circuit ${k} · compresseur ${j} : vidange d'huile due (${hv} h, intervalle ${lim} h pour ${cle})`);
    }
  }
  const U = [mv('U12'), mv('U23'), mv('U31')];
  if (U.every(v => v > 0)) { const moy = (U[0] + U[1] + U[2]) / 3, ec = Math.max(...U.map(v => Math.abs(v - moy))) / moy * 100; res.U = ec; if (ec > R.desequilibreTensionMaxPct) al.push(`Déséquilibre de tension ${r1(ec)} % (max ${R.desequilibreTensionMaxPct} %)`); }
  const z = num(S.cur.rep.dg_zero?.v);
  if (ctx().detCTA && z != null && (z < R.zeroSmart3G.min || z > R.zeroSmart3G.max)) al.push(`Détecteur : point zéro ${z} hors plage ${R.zeroSmart3G.min} à ${R.zeroSmart3G.max}`);
  if (ctx().detCTA) for (const id of ['dg_alarme1', 'dg_alarme2']) { const v = num(S.cur.rep[id]?.v); if (v != null && v > R.detecteurMaxPctLFL) al.push(`Détecteur : seuil ${v} % LFL au-dessus du maximum de ${R.detecteurMaxPctLFL} % LFL (SN EN 378-3 § 9.3.1)`); }
  return { res, al };
}

/* ---------- Complétude ---------- */
function itemManque(i) {
  const r = repOf(i), t = i.type || 'check', out = [];
  if (t === 'auto') { if (r.manque) out.push(`${i.t} (à saisir : ${r.manque})`); return out; }
  if (t === 'photo') { if (!r.photos?.length) out.push(i.t); return out; }
  if (r.v == null || r.v === '') { out.push(i.t); return out; }
  if (r.repris) { out.push(i.t + ' (à confirmer)'); return out; }
  if (t === 'nombre' && num(r.v) == null) out.push(i.t + ' (nombre)');
  if (t === 'choix' && r.v === 'Autre' && !r.autre?.trim()) out.push(i.t + ' (préciser)');
  if (r.v === 'E' && (r.bloq || r.danger || i.bloq) && !r.com?.trim()) out.push(i.t + ' (constat)');
  if (i.photo && r.v !== 'SO' && !r.photos?.length) out.push(i.t + ' (photo)');
  return out;
}
function manquants(s) {
  const c = S.cur, m = S.dossier.machine, miss = [];
  if (s.special === 'ident') {
    for (const f of machineFields(m)) if (!f.g && f.req !== false && !valide(kind(f), m[f.id])) miss.push(f.t);
    if (!c.technicien) miss.push('Technicien');
    if (!c.identOk) miss.push('Données vérifiées sur place');
  } else if (s.special === 'mesures') {
    for (const d of mesuresDef()) if (mv(d.id) == null) miss.push(d.t);
  } else if (s.special === 'synthese') {
    if (c.type === 'MES' && !c.synth.instructions?.trim()) miss.push('Instructions transmises à');
    if (!c.synth.nomClient?.trim()) miss.push('Nom du signataire client');
    if (!c.synth.sigTech) miss.push('Signature technicien');
    if (!c.synth.sigClient) miss.push('Signature client');
    if (!c.synth.connaissance) miss.push('Prise de connaissance');
  } else for (const i of s.items) miss.push(...itemManque(i));
  return miss;
}

/* ---------- Synthèse ---------- */
function synthese() {
  const all = sections(), ecarts = [];
  for (const s of all) for (const i of s.items || []) { const r = repOf(i); if (r.v === 'E') ecarts.push({ i, r, s, bloq: !!(r.bloq || i.bloq || (r.danger)) }); }
  const { al } = calculs();
  const bloq = ecarts.filter(e => e.bloq);
  const mes = S.cur.type === 'MES';
  let verdict, cls;
  if (bloq.length) { verdict = mes ? 'Mise en service suspendue' : 'Machine à l\'arrêt : intervention requise'; cls = 'bad'; }
  else if (ecarts.length || al.length) { verdict = mes ? 'Mise en service réalisée, avec recommandations' : 'Machine en service, points à traiter'; cls = 'w'; }
  else { verdict = mes ? 'Mise en service réalisée sans remarque' : 'Machine en ordre'; cls = 'ok'; }
  return { ecarts, al, bloq, verdict, cls, ech: echeances() };
}
function echeances() {
  const c = ctx(), m = S.dossier.machine, d = S.cur.date, out = [];
  // Étanchéité : ORRChim (obligation) + OFEV (recommandation d'intervalle)
  const O = R.orrchim, f = fluide(), teq = c.chargeTot * (f?.gwp || 0) / 1000;
  if (f && O.fluides.includes(f.id) && (c.chargeTot > O.seuilKg || teq > O.seuilTeqCO2)) {
    out.push(['Contrôle d\'étanchéité (obligatoire)', 'à chaque intervention et entretien', `ORRChim annexe 2.10 ch. 3.4 (${r1(c.chargeTot)} kg · ${r1(teq)} t éq. CO₂)`]);
    const mesD = S.dossier.interventions.find(x => x.type === 'MES')?.date || (S.cur.type === 'MES' ? d : null);
    let next = null;
    if (mesD) {
      const seq = []; const sur = c.chargeSurSite;
      if (sur) { let t = addMonths(mesD, 12 * O.surSite.premierAns); for (let k = 0; k < 60; k++) { seq.push(t); t = addMonths(t, 12 * O.surSite.puisAns); } }
      else { let t = addMonths(mesD, 12 * O.compact.premierAns); seq.push(t); t = addMonths(t, 12 * O.compact.deuxiemeAns); for (let k = 0; k < 40; k++) { seq.push(t); t = addMonths(t, 12 * O.compact.puisAns); } }
      next = seq.find(x => x > d);
    }
    out.push(['Contrôle d\'étanchéité périodique (recommandé)', next ? fmtDate(next) : 'selon la date de mise en service', `OFEV UV-0615 § 3.3 (${c.chargeSurSite ? 'montée sur site' : 'compacte scellée en usine'})`]);
    if (S.cur.type === 'MES') out.push(['Annonce de la mise en service à l\'OFEV (détenteur)', fmtDate(addMonths(d, O.annonceMois)), 'ORRChim annexe 2.10 ch. 5.1']);
  } else if (f) out.push(['Contrôle d\'étanchéité', 'selon le fabricant', O.fluides.includes(f.id) ? `Pas d'obligation ORRChim : ${r1(c.chargeTot)} kg et ${r1(teq)} t éq. CO₂ (seuils : ${O.seuilKg} kg, ${O.seuilTeqCO2} t)` : `Pas d'obligation ORRChim pour le ${f.nom || f.id}`]);
  out.push(['Prochain entretien', fmtDate(addMonths(d, 12)), 'Règle CTA (annuel) ; notice fabricant']);
  const a = num(m.soupapes);
  if (c.soupapes && a) out.push(['Contrôle ou remplacement des soupapes de sûreté', String(a + R.soupapesAns), 'CFST 6516 § 8.3']);
  if (c.detTiers) out.push(['Détection, ventilateur et alarmes : contrôle (entreprise responsable)', fmtDate(addMonths(d, 12)), 'Suva 66139 § 4.2 (au moins 1 fois par an)']);
  if (c.detCTA) {
    out.push(['Détecteur de gaz : contrôle fonctionnel', fmtDate(addMonths(d, R.detecteur.fonctionnelMois)), 'Fabricant du détecteur (SECON)']);
    out.push(['Détection, ventilateur et alarmes : contrôle système', fmtDate(addMonths(d, R.detecteur.systemeMois)), 'Suva 66139 § 4.2 ; fabricant (SECON)']);
    out.push(['Détecteur de gaz : inspection visuelle (exploitant)', 'chaque mois', 'Fabricant du détecteur (SECON)']);
  }
  return out;
}
function schemaDonnees() {
  const c = ctx(), m = S.dossier.machine, ca = chargeAdmissible();
  return { zoneR: c.zoneR, L: num(m.locL), l: num(m.locl), h: num(m.loch), vol: c.volume, max: ca.max, q: c.ventilUrgence };
}

/* ---------- Rendu : accueil ---------- */
const typeLib = t => t === 'MES' ? 'Mise en service' : 'Entretien';
function tabResume(t) {
  const m = t.dossier.machine || {};
  let etat = 'Dossier ouvert, pas d\'intervention en cours';
  if (t.cur?.corr) etat = `Correction du protocole du ${fmtDate(t.cur.date)} en cours`;
  else if (t.cur) { const keep = S.act; S.act = t.id; const n = sections().reduce((a, x) => a + manquants(x).length, 0); S.act = keep; etat = `${typeLib(t.cur.type)} en cours · ${n ? n + ' champ(s) à remplir' : 'prête à générer'}`; }
  return { titre: `N° ASS ${m.ass || '–'}${m.clientFinal || m.client ? ' · ' + (m.clientFinal || m.client) : ''}`, sous: `${[m.marque, m.modele].filter(Boolean).join(' ')}${m.objet ? ' · ' + m.objet : ''}`, etat };
}
function vHome() {
  S.voir = null;
  // Démarrage abandonné avant « Commencer » : on ne garde pas l'onglet vide
  const vide = S.tabs.filter(t => t.tmp && !t.cur); if (vide.length) { S.tabs = S.tabs.filter(t => !vide.includes(t)); if (!tab()) S.act = null; save(); }
  const T = S.homeTab || 'machines';
  let h = `<h1 class="accueil">Protocoles terrain</h1><div class="seg hometabs">${[['machines', 'Machines'], ['oibt', 'OIBT'], ['secu', 'Sécurité'], ['outils', 'Outils']].map(([k, l]) => `<button class="x${T === k ? ' on' : ''}" data-ht="${k}">${l}</button>`).join('')}</div>`;
  if (T === 'machines') {
    h += `<button class="btn main" data-a="demarrer"><b>Démarrer une intervention</b><small>Mise en service ou entretien, sur support vierge ou dossier préparé</small></button>
    <button class="btn" data-a="creer"><b>Préparer un nouveau dossier</b><small>Client, machine, réfrigérant, emplacement : à enregistrer sur SharePoint</small></button>
    <button class="btn" data-a="ouvrir"><b>Ouvrir un dossier existant</b><small>Consulter ou compléter un dossier (.json) depuis SharePoint / OneDrive</small></button>`;
    const mach = S.tabs.filter(t => !t.dossier.oibtSeul);
    if (mach.length) {
      h += `<h2>En cours sur cet appareil (${mach.length})</h2>`;
      for (const t of mach) {
        const r = tabResume(t);
        h += `<div class="card tabc${t.cur ? ' enc ' + t.cur.type : ''}"><b>${esc(r.titre)}</b><div class="muted">${esc(r.sous)}</div><div class="small" style="margin:4px 0 8px"><b>${esc(r.etat)}</b></div>
        <div class="row"><button class="go" data-a="tabOpen" data-t="${t.id}">Reprendre</button><button class="del" data-a="tabClose" data-t="${t.id}">🗑 Supprimer</button></div></div>`;
      }
      h += `<p class="small muted">Tout reste en mémoire sur cet appareil, même sans réseau. Enregistre chaque dossier sur SharePoint dès que possible.</p>`;
    }
    h += `<button class="btn" data-a="exemple"><b>Charger un exemple</b><small>PAC air-eau R290, pour essayer l'outil</small></button>`;
  } else if (T === 'oibt') {
    h += `<p class="lead">Liste des travaux effectués et procès-verbal de première vérification, pour le porteur de l'autorisation de raccordement (OIBT art. 15 et 25).</p>
    <button class="btn main" data-a="obNew"><b>Nouveau protocole OIBT</b><small>Sans dossier machine : adresse et n° ASS saisis dans le protocole</small></button>`;
    const avec = S.tabs.filter(t => !t.dossier.oibtSeul);
    if (avec.length) h += `<h2>Pour un dossier en cours</h2>` + avec.map(t => { const r = tabResume(t); return `<button class="btn" data-a="obFor" data-t="${t.id}"><b>${esc(r.titre)}</b><small>${t.dossier.oibtCur ? 'Reprendre le protocole OIBT en cours' : 'Nouveau protocole OIBT pour cette machine'}</small></button>`; }).join('');
    const seuls = S.tabs.filter(t => t.dossier.oibtSeul);
    if (seuls.length) h += `<h2>Protocoles OIBT en cours</h2>` + seuls.map(t => { const r = tabResume(t); return `<div class="card"><b>${esc(r.titre)}</b><div class="row" style="margin-top:8px"><button class="go" data-a="obFor" data-t="${t.id}">Reprendre</button><button class="del" data-a="tabClose" data-t="${t.id}">🗑 Supprimer</button></div></div>`; }).join('');
  } else if (T === 'secu') {
    h += `<p class="lead">Fiches courtes, avec leurs sources. Lisibles hors ligne.</p>` + (CFG.fiches || []).map(f => `<button class="btn" data-fiche="${f.id}"><b>${esc(f.titre)}</b><small>${esc(f.resume)}</small></button>`).join('');
    S.retour = 'home';
  } else {
    h += `<h2>Calcul d'échangeur</h2>
    <button class="btn" data-a="oCalc" data-m="1"><b>Un côté</b><small>Puissance, débit ou température manquante</small></button>
    <button class="btn" data-a="oCalc" data-m="2"><b>Primaire + secondaire</b><small>Pincement, écart entre les deux côtés, valeurs manquantes</small></button>
    <button class="btn" data-a="oCalc" data-m="ecs"><b>Échangeur ECS</b><small>Jusqu'à quelle température de boiler l'échangeur suffit</small></button>`;
  }
  app.innerHTML = h;
}
function vDossier() {
  const d = S.dossier, m = d.machine;
  let h = `<h1>Dossier n° ASS ${esc(m.ass || '–')}</h1><div class="card"><div class="muted">${esc(m.clientFinal || '')}${m.client ? ' (client CTA : ' + esc(m.client) + ')' : ''} · ${esc(m.marque || '')} ${esc(m.modele || '')} · ${esc(fluide()?.nom || '')}</div>`;
  h += d.interventions.length ? `<div class="small" style="margin-top:8px">${d.interventions.map((x, k) => `${fmtDate(x.date)} · ${typeLib(x.type)} · ${esc(x.verdict)}${x.corrige ? ` · corrigé le ${fmtDate(x.corrige.date)}` : ''} <button class="lnk" data-a="voir" data-k="${k}">voir</button>`).join('<br>')}</div>` : `<div class="small" style="margin-top:8px">Aucune intervention enregistrée.</div>`;
  h += `</div>`;
  h += S.cur ? `<button class="btn main" data-a="reprendre"><b>Reprendre l'intervention en cours</b><small>${typeLib(S.cur.type)} · ${fmtDate(S.cur.date)} · ${esc(S.cur.technicien)}</small></button>`
             : `<button class="btn main" data-a="nouvelle"><b>Démarrer une intervention</b><small>Mise en service ou entretien sur cette machine</small></button>`;
  h += `<button class="btn" data-a="oibt"><b>⚡ Protocole OIBT</b><small>${S.dossier.oibtCur ? 'Reprendre le protocole en cours' : 'Liste des travaux et première vérification (porteur de l\'autorisation)'}${S.dossier.oibt?.length ? ` · ${S.dossier.oibt.length} enregistré(s)` : ''}</small></button>`;
  h += `<button class="btn" data-a="editMachine"><b>Compléter le dossier machine</b><small>Client, machine, réfrigérant, emplacement</small></button>
    <button class="btn" data-a="exporter"><b>Enregistrer le dossier</b><small>Fichier à déposer sur SharePoint</small></button>
    ${S.cur ? `<button class="btn" data-a="abandonCur"><b>${S.cur.corr ? 'Annuler la correction' : 'Abandonner l\'intervention en cours'}</b><small>${S.cur.corr ? 'Le protocole d\'origine est conservé' : 'Les réponses saisies seront perdues, le dossier reste'}</small></button>` : ''}
    <div class="nav"><button data-a="home">Accueil</button></div>`;
  app.innerHTML = h;
}
function vSource() {
  app.innerHTML = `<h1>Démarrer une intervention</h1><p class="lead">Partir de quoi ?</p>
  <button class="btn main" data-a="srcPrep"><b>Dossier préparé</b><small>Fichier du chef de projet sur SharePoint / OneDrive (à rendre disponible hors connexion avant de partir)</small></button>
  <button class="btn" data-a="srcVierge"><b>Support vierge</b><small>Les données de la machine sont saisies sur place</small></button>
  <div class="nav"><button data-a="home">Annuler</button></div>`;
}

/* ---------- Outils : fiches sécurité ---------- */
function vFiches() {
  const F = CFG.fiches || [];
  app.innerHTML = `<h1>Sécurité</h1><p class="lead">Fiches courtes, avec leurs sources. Lisibles hors ligne.</p>
  ${F.map(f => `<button class="btn" data-fiche="${f.id}"><b>${esc(f.titre)}</b><small>${esc(f.resume)}</small></button>`).join('')}
  <div class="nav"><button data-a="retour">Retour</button></div>`;
}
function vFiche() {
  const f = (CFG.fiches || []).find(x => x.id === S.fiche); if (!f) { S.view = 'fiches'; return vFiches(); }
  app.innerHTML = `<p class="small muted">Fiche sécurité</p><h1>${esc(f.titre)}</h1>
  <div class="chiffres">${f.chiffres.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
  <h2>À retenir</h2><ul class="points">${f.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  ${f.aVerifier ? `<div class="alert">À vérifier : ${esc(f.aVerifier)}</div>` : ''}
  <div class="sources"><b>Sources</b><br>${f.sources.map(esc).join('<br>')}</div>
  <div class="nav"><button data-a="fiches">Toutes les fiches</button><button data-a="retour">Retour</button></div>`;
}

/* ---------- Outils : calcul d'échangeur (P = débit × ρ × cp × ΔT) ---------- */
function interpT(tab, t) { // tab = [[T, cp, ρ], ...]
  if (t <= tab[0][0]) return { cp: tab[0][1], rho: tab[0][2] };
  for (let k = 1; k < tab.length; k++) if (t <= tab[k][0]) { const [t0, c0, r0] = tab[k - 1], [t1, c1, r1_] = tab[k], f = (t - t0) / (t1 - t0); return { cp: c0 + f * (c1 - c0), rho: r0 + f * (r1_ - r0) }; }
  const z = tab[tab.length - 1]; return { cp: z[1], rho: z[2] };
}
function proprietes(fl, conc, t) {
  const P = R.proprietesFluides;
  if (fl === 'eau') return interpT(P.eau, t);
  const G = P[fl], cs = Object.keys(G).map(Number).sort((a, b) => a - b);
  const at = c => c === 0 ? interpT(P.eau, t) : interpT(G[c], t);
  if (conc <= cs[0]) { const a = at(0), b = at(cs[0]), f = conc / cs[0]; return { cp: a.cp + f * (b.cp - a.cp), rho: a.rho + f * (b.rho - a.rho) }; }
  for (let k = 1; k < cs.length; k++) if (conc <= cs[k]) { const a = at(cs[k - 1]), b = at(cs[k]), f = (conc - cs[k - 1]) / (cs[k] - cs[k - 1]); return { cp: a.cp + f * (b.cp - a.cp), rho: a.rho + f * (b.rho - a.rho) }; }
  return at(cs[cs.length - 1]);
}
function calculEch(c) {
  const fl = c.fluide || 'eau', conc = num(c.conc), out = { manque: null, err: null };
  if ((fl === 'mpg' || fl === 'meg') && (conc == null || conc < 0 || conc > 50)) return { err: 'Concentration du glycol : entre 0 et 50 % en volume.' };
  if (fl === 'autre' && (num(c.cp) == null || num(c.rho) == null)) return { err: 'Saisis la chaleur massique et la masse volumique du fluide (fiche du produit).' };
  const v = { te: num(c.te), ts: num(c.ts), q: num(c.q), p: num(c.p) };
  const vides = Object.keys(v).filter(k => v[k] == null);
  if (vides.length > 1) return { err: 'Remplis trois des quatre valeurs : l\'outil calcule la quatrième.' };
  const prop = t => fl === 'autre' ? { cp: num(c.cp), rho: num(c.rho) } : proprietes(fl, conc || 0, t);
  const signe = c.sens === 'chauffe' ? 1 : -1; // fluide réchauffé : Ts > Te
  let { te, ts, q, p } = v, pr;
  const k = vides[0];
  if (k === 'p' || !k) { pr = prop((te + ts) / 2); const pc = q / 3600 * pr.rho * pr.cp * Math.abs(ts - te); if (!k) out.ecart = pc; else p = pc; }
  else if (k === 'q') { if (Math.abs(ts - te) < 0.05) return { err: 'L\'écart entre entrée et sortie est nul : impossible de calculer le débit.' }; pr = prop((te + ts) / 2); q = p / (pr.rho * pr.cp * Math.abs(ts - te)) * 3600; }
  else { // une température manque : 2 passes pour prendre les propriétés à la température moyenne
    const connue = k === 'te' ? ts : te; let dT = 0;
    for (let i = 0; i < 3; i++) { pr = prop(connue + (k === 'ts' ? 1 : -1) * signe * dT / 2); dT = p / (q / 3600 * pr.rho * pr.cp); }
    if (k === 'ts') ts = te + signe * dT; else te = ts - signe * dT;
  }
  const sensMesure = ts > te ? 'chauffe' : 'refroidit';
  return { ...out, k, te, ts, q, p, pr, dT: Math.abs(ts - te), sensMesure };
}
// État du calcul : mode 1 = un seul côté, 2 = primaire + secondaire
function etatCalc() {
  let c = S.calc;
  if (!c || !c.a) { const old = c || {}; c = S.calc = { mode: '1', a: { fluide: old.fluide || 'eau', sens: old.sens || 'refroidit', conc: old.conc, te: old.te, ts: old.ts, q: old.q, p: old.p, cp: old.cp, rho: old.rho }, b: { fluide: 'eau', sens: 'chauffe' } }; }
  c.ecs ||= {}; c.x ||= {};
  return c;
}
const NOMS_COTE = { a: 'Primaire', b: 'Secondaire' };
function coteHtml(k, c, r, deux) {
  const ch = (id, t, u) => { const [cl, ph] = deux ? (String(c[id] ?? '').trim() ? ['', 'si connu'] : phCx(k, id, r)) : [r.k === id ? 'calcule' : '', r.k === id ? 'calculé' : 'à saisir']; return `<label class="f" for="cx_${k}_${id}">${t} <small>(${u})</small></label><input id="cx_${k}_${id}" data-cx="${k}.${id}" inputmode="decimal" value="${esc(c[id] ?? '')}" class="${cl}" placeholder="${ph}">`; };
  let h = deux ? `<h2>${NOMS_COTE[k]}</h2>` : '';
  h += `<label class="f">Fluide</label><div class="seg">${[['eau', 'Eau'], ['mpg', 'Propylène glycol'], ['meg', 'Éthylène glycol'], ['autre', 'Autre fluide']].map(([f, l]) => `<button class="x${c.fluide === f ? ' on' : ''}" data-cxf="${k}:${f}">${l}</button>`).join('')}</div>`;
  if (c.fluide === 'mpg' || c.fluide === 'meg') h += `<label class="f" for="cx_${k}_conc">Concentration <small>(% en volume, 0 à 50)</small></label><input id="cx_${k}_conc" data-cx="${k}.conc" inputmode="decimal" value="${esc(c.conc ?? '')}">`;
  if (c.fluide === 'autre') h += `<label class="f" for="cx_${k}_cp">Chaleur massique <small>(kJ/kg·K, fiche du produit)</small></label><input id="cx_${k}_cp" data-cx="${k}.cp" inputmode="decimal" value="${esc(c.cp ?? '')}"><label class="f" for="cx_${k}_rho">Masse volumique <small>(kg/m³)</small></label><input id="cx_${k}_rho" data-cx="${k}.rho" inputmode="decimal" value="${esc(c.rho ?? '')}">`;
  h += `<label class="f">Dans l'échangeur, ce fluide est</label><div class="seg">${[['refroidit', 'Refroidi'], ['chauffe', 'Réchauffé']].map(([f, l]) => `<button class="x${c.sens === f ? ' on' : ''}" data-cxs="${k}:${f}">${l}</button>`).join('')}</div>`;
  h += ch('te', 'Température d\'entrée', '°C') + ch('ts', 'Température de sortie', '°C') + ch('q', 'Débit', 'm³/h');
  if (deux) return h;
  h += ch('p', 'Puissance', 'kW');
  return h + `<div id="cxRes_${k}">${resCalcul(r, c)}</div>`;
}
// Mode 2 : une seule puissance (commune aux deux côtés), facultative. Chaque côté : entrée, sortie, débit.
function resoudre2(C) {
  const P = num(C.x?.p), seul = s => calculEch({ ...C[s], p: '' }); // côté complet (te, ts, q) → sa puissance
  const comp = { a: seul('a'), b: seul('b') }, complet = s => !comp[s].err && comp[s].k === 'p';
  let Pc = P, srcP = P != null ? 'saisie' : null;
  if (Pc == null && complet('a') !== complet('b')) { const s = complet('a') ? 'a' : 'b'; Pc = comp[s].p; srcP = s; }
  if (Pc == null && complet('a') && complet('b')) { Pc = (comp.a.p + comp.b.p) / 2; srcP = 'deux'; }
  const r = {};
  for (const s of ['a', 'b']) {
    if (complet(s)) r[s] = { ...comp[s], indep: true };
    else if (Pc != null) { const x = calculEch({ ...C[s], p: String(Pc) }); r[s] = x.err ? tempsSeules(C[s], x) : x; }
    else r[s] = tempsSeules(C[s], comp[s]);
  }
  return { ra: r.a, rb: r.b, P: Pc, srcP };
}
// Côté sans débit ni puissance : on garde les températures si elles sont là
function tempsSeules(c, x) {
  const te = num(c.te), ts = num(c.ts);
  if (te == null || ts == null) return { err: x.err, manque: true };
  const fl = c.fluide || 'eau', pr = fl === 'autre' ? { cp: num(c.cp), rho: num(c.rho) } : proprietes(fl, num(c.conc) || 0, (te + ts) / 2);
  return { te, ts, dT: Math.abs(ts - te), sensMesure: ts > te ? 'chauffe' : 'refroidit', pr, q: null, p: null, tempsSeules: true };
}
// Champ vide calculé : on affiche la valeur en indication
function phCx(s, f, rr) {
  const r = s === 'x' ? null : rr;
  const v = s === 'x' ? rr?.P : r && !r.err && !r.tempsSeules ? r[f] : null;
  return v != null && isFinite(v) ? ['calcule', 'calculé : ' + (f === 'q' ? r2(v) : r1(v))] : ['', 'si connu'];
}
function vCalcul() {
  const C = etatCalc();
  if (C.mode === 'ecs') return vEcs(C);
  const deux = C.mode === '2', R2 = deux ? resoudre2(C) : null, ra = deux ? R2.ra : calculEch(C.a), rb = deux ? R2.rb : null;
  let h = `<h1>Calcul d'échangeur</h1>
  <div class="seg">${[['1', 'Un côté'], ['2', 'Primaire + secondaire'], ['ecs', 'Échangeur ECS']].map(([m, l]) => `<button class="x${C.mode === m ? ' on' : ''}" data-cxm="${m}">${l}</button>`).join('')}</div>
  <p class="lead">${deux ? 'Remplis ce que tu as, rien n\'est obligatoire : avec les 4 températures, l\'outil contrôle le pincement ; avec en plus un débit (un côté suffit) ou la puissance, il retrouve le reste. Une température manquante est aussi retrouvée si le débit de ce côté et la puissance sont connus.' : 'Remplis trois des quatre valeurs (températures, débit, puissance) : l\'outil calcule celle qui manque.'}</p>`;
  h += coteHtml('a', C.a, ra, deux);
  if (deux) { const [cl, ph] = String(C.x.p ?? '').trim() ? ['', 'si connu'] : phCx('x', 'p', R2); h += coteHtml('b', C.b, rb, true) + `<h2>Puissance échangée</h2><label class="f" for="cx_x_p">Puissance <small>(kW, si connue)</small></label><input id="cx_x_p" data-cx="x.p" inputmode="decimal" value="${esc(C.x.p ?? '')}" class="${cl}" placeholder="${ph}"><h2>Analyse de l'échangeur</h2><div id="cxBilan">${bilanHtml(ra, rb, R2)}</div>`; }
  h += `<div class="nav"><button data-a="cxVider">Tout effacer</button><button data-a="retour">Retour</button></div>
  <p class="small muted">P = débit × ρ × cp × ΔT. Propriétés prises à la température moyenne. Sources : tables de l'eau (IAPWS) ; glycols : fiches techniques Dow DOWFROST (propylène) et DOWTHERM SR-1 (éthylène), 30, 40 et 50 % en volume, interpolé avec l'eau en dessous de 30 %. Pour un autre produit, sa fiche technique fait foi.${deux ? ' Pincement et DTLM calculés pour un échangeur à contre-courant (cas des échangeurs à plaques usuels). ΔT usuel 3 à 8 K (indicatif) ; pincement : jusqu\'à 3 K en ordre, au-dessus vigilance (règle CTA) ; écart entre les deux côtés > 10 % : seuil indicatif. Réglables dans config/regles.js ; la valeur de conception du fabricant fait foi.' : ''}</p>`;
  app.innerHTML = h;
}
// Échangeur ECS : le point de sélection donne l'UA ; on estime jusqu'à quelle température de boiler
// l'échangeur transmet encore la puissance de la machine (contre-courant, UA et débits constants).
// Champs selon le type d'échangeur et la source du point connu
function champsEcs(e) {
  const pl = (e.type || 'plaques') === 'plaques', src = srcEcs(e), L = [];
  if (src === 'reference') {
    L.push(pl ? ['tsel', 'Température du boiler pour laquelle l\'échangeur a été choisi', '°C, souvent 40'] : ['surf', 'Surface du serpentin', 'm², fiche du boiler']);
    L.push(['dtp', 'ΔT primaire (côté machine) en charge ECS', 'K, mesuré ou fiche de la machine']);
    if (pl) L.push(['dts', 'ΔT secondaire (côté boiler)', 'K, mesuré ou réglage de la pompe de charge']);
  }
  else {
    if (src === 'selection') L.push(['p', 'Puissance de la sélection', 'kW']);
    L.push(['pe', 'Primaire (côté machine) : entrée', '°C'], ['ps', 'Primaire (côté machine) : sortie', '°C']);
    if (pl) L.push(['se', 'Secondaire (côté boiler) : entrée', '°C'], ['ss', 'Secondaire (côté boiler) : sortie', '°C']);
    else L.push(['tbm', 'Température du boiler au moment de la mesure', '°C']);
  }
  return [...L, ['G', 'Machine et boiler', 'Fiche technique de la machine'], ['pm', 'Puissance de la machine en mode ECS', 'kW'], ['tmax', 'Température de départ maximale de la machine', '°C'], ['tb', 'Consigne du boiler visée', '°C']];
}
const srcEcs = e => { const pl = (e.type || 'plaques') === 'plaques', s = e.src || 'mesure'; return !pl && s === 'selection' ? 'mesure' : s; };
const segE = (attr, cur, opts) => `<div class="seg">${opts.map(([m, l]) => `<button class="x${cur === m ? ' on' : ''}" data-${attr}="${m}">${l}</button>`).join('')}</div>`;
function vEcs(C) {
  const e = C.ecs, pl = (e.type || 'plaques') === 'plaques', src = srcEcs(e), RE = R.echangeurEcs;
  let h = `<h1>Calcul d'échangeur</h1>
  ${segE('cxm', C.mode, [['1', 'Un côté'], ['2', 'Primaire + secondaire'], ['ecs', 'Échangeur ECS']])}
  <p class="lead">Un échangeur choisi pour un boiler à 40 °C peut devenir trop petit quand le boiler monte. L'outil estime jusqu'à quelle température de boiler l'échangeur transmet encore la puissance de la machine. Le résultat est une tendance.</p>
  <h2>Type d'échangeur</h2>${segE('cxt', pl ? 'plaques' : 'serpentin', [['plaques', 'À plaques'], ['serpentin', 'Serpentin dans le boiler']])}
  <h2>Point de départ du calcul</h2>${segE('cxe', src, pl ? [['mesure', 'Mesures sur site'], ['selection', 'Fiche ou plaque'], ['reference', 'Valeurs de référence']] : [['mesure', 'Mesures sur site'], ['reference', 'Valeurs de référence']])}
  <p class="small muted">${src === 'mesure' ? `Relevés en charge ECS, machine en marche stable et si possible à pleine puissance (début de charge). Hypothèse du calcul : pendant la mesure, la machine transmettait toute sa puissance ECS. Si elle modulait, l'estimation est trop optimiste (limite réelle plus basse). L'état réel de l'échangeur (encrassement) est pris en compte.` : src === 'selection' ? `Valeurs de la fiche de sélection ou de la plaque de l'échangeur (souvent sous l'isolant).` : pl ? `Sans données : on suppose un échangeur choisi au plus juste pour la température indiquée (pincement ${RE.plaques.pincementK} K, avec les ΔT que tu saisis). Tendance seulement.` : `Sans mesures : coefficient d'échange de référence ${RE.serpentin.uKwM2K} kW/m²·K avec le ΔT primaire que tu saisis. Ordre de grandeur seulement : le serpentin réel peut faire nettement mieux ou moins bien.`}</p>`;
  for (const f of champsEcs(e)) {
    if (f[0] === 'G') { h += `<h2>${f[1]}</h2><p class="small muted">${f[2]}</p>`; continue; }
    const [id, t, u] = f;
    h += `<label class="f" for="cx_ecs_${id}">${t} <small>(${u})</small></label><input id="cx_ecs_${id}" data-cx="ecs.${id}" inputmode="decimal" value="${esc(e[id] ?? '')}" placeholder="à saisir">`;
  }
  h += `<h2>Estimation</h2><div id="cxEcs">${ecsHtml(e)}</div>
  <div class="nav"><button data-a="cxVider">Tout effacer</button><button data-a="retour">Retour</button></div>
  <p class="small muted">Estimation, pas une sélection : UA et débits supposés constants, puissance de la machine supposée constante (en réalité, celle d'une PAC baisse en général quand la température monte, ce qui repousse un peu la limite). ${pl ? 'Échangeur à contre-courant, eau du boiler entrant à la température du boiler (charge par le bas).' : 'Eau du boiler supposée à température uniforme autour du serpentin. L\'échange d\'un serpentin baisse quand l\'écart de température diminue : la limite réelle peut être un peu plus basse.'} Valeurs de référence : ordres de grandeur indicatifs, sans source normative, réglables dans config/regles.js. La sélection du fabricant et la fiche de la machine font foi.</p>`;
  app.innerHTML = h;
}
function calculEcs(e) {
  const pl = (e.type || 'plaques') === 'plaques', src = srcEcs(e), RE = R.echangeurEcs, v = {};
  for (const [k] of champsEcs(e).filter(f => f[0] !== 'G')) { v[k] = num(e[k]); if (v[k] == null) return { err: 'Complète toutes les valeurs pour lancer l\'estimation.' }; }
  if (v.pm <= 0 || (v.p != null && v.p <= 0) || (v.surf != null && v.surf <= 0)) return { err: 'Les puissances et la surface doivent être positives.' };
  if (src === 'mesure') v.p = v.pm; // puissance inconnue sur site : machine supposée à pleine puissance pendant la mesure
  if (src === 'reference' && pl) { const d = RE.plaques; const ps = v.tsel + d.pincementK + Math.max(0, v.dts - v.dtp); Object.assign(v, { p: v.pm, se: v.tsel, ss: v.tsel + v.dts, ps, pe: ps + v.dtp }); }
  if (src === 'reference' && (v.dtp <= 0 || (pl && v.dts <= 0))) return { err: 'Les ΔT doivent être positifs.' };
  let c1, c2 = Infinity, ua;
  if (pl || src === 'mesure') {
    if (v.pe <= v.ps) return { err: 'Primaire : l\'entrée doit être plus chaude que la sortie (le fluide de la machine est refroidi). À vérifier.' };
    c1 = v.p / (v.pe - v.ps);
  }
  if (pl) {
    if (v.ss <= v.se) return { err: 'Secondaire : la sortie doit être plus chaude que l\'entrée (l\'eau du boiler est réchauffée). À vérifier.' };
    c2 = v.p / (v.ss - v.se);
    var d1 = v.pe - v.ss, d2 = v.ps - v.se;
  } else if (src === 'mesure') { var d1 = v.pe - v.tbm, d2 = v.ps - v.tbm; }
  if (d1 != null) {
    if (d1 <= 0 || d2 <= 0) return { err: 'Croisement de températures dans le point connu : ce n\'est pas possible. Hypothèses : une valeur mal recopiée, une sonde décalée. À vérifier.' };
    ua = v.p / (Math.abs(d1 - d2) < 0.01 ? d1 : (d1 - d2) / Math.log(d1 / d2));
  } else { c1 = v.pm / v.dtp; ua = RE.serpentin.uKwM2K * v.surf; }
  const cmin = Math.min(c1, c2), cr = cmin / Math.max(c1, c2), ntu = ua / cmin;
  const eps = cr < 1e-6 ? 1 - Math.exp(-ntu) : Math.abs(1 - cr) < 1e-3 ? ntu / (1 + ntu) : (1 - Math.exp(-ntu * (1 - cr))) / (1 - cr * Math.exp(-ntu * (1 - cr)));
  const k = eps * cmin;
  return { ...v, pl, c1, c2, ua, eps, k, tLim: v.tmax - v.pm / k, pCible: Math.max(0, k * (v.tmax - v.tb)), tMin: pl ? Math.min(v.se, 40) : Math.min(v.tbm ?? 40, 40) };
}
function ecsHtml(e) {
  const r = calculEcs(e);
  if (r.err) return `<div class="calc">${esc(r.err)}</div>`;
  const ok = r.tb <= r.tLim;
  let h = `<div class="autoRes ${ok ? 'C' : 'W'}"><b>Température de boiler limite ≈ ${r1(r.tLim)} °C</b><br>`;
  h += ok ? `Au-dessous, l'échangeur transmettrait les ${r1(r.pm)} kW de la machine avec un départ ≤ ${r1(r.tmax)} °C. La consigne de ${r1(r.tb)} °C serait atteignable (estimation).`
    : `Hypothèse : l'échangeur pourrait être trop petit au-dessus d'environ ${r1(r.tLim)} °C. Avec le boiler à ${r1(r.tb)} °C et un départ de ${r1(r.tmax)} °C, il ne transmettrait ${r.pCible < 0.5 ? 'pratiquement plus rien' : `qu'environ ${r1(r.pCible)} kW sur ${r1(r.pm)} kW`}. La machine pourrait alors atteindre sa température de départ maximale (haute pression, modulation ou arrêt) avant que le boiler atteigne la consigne.`;
  h += `</div>`;
  const pts = [...new Set([r.tMin, 40, 45, 50, 55, 60, 65, r.tb].map(x => Math.round(x * 10) / 10))].filter(x => x >= r.tMin && x <= Math.max(r.tb, r.tMin)).sort((a, b) => a - b);
  h += `<table class="cxtab"><tr><th>Boiler</th><th>Départ machine nécessaire</th><th>Retour machine</th><th>Avec départ max.</th></tr>${pts.map(tb => {
    const dep = tb + r.pm / r.k, ret = dep - r.pm / r.c1, pmax = Math.max(0, r.k * (r.tmax - tb)), trop = dep > r.tmax + 0.05;
    return `<tr${trop ? ' class="W"' : ''}><td>${r1(tb)} °C</td><td>${trop ? '⚠️ ' : ''}${r1(dep)} °C</td><td>${r1(ret)} °C</td><td>${r1(Math.min(pmax, r.pm))} kW</td></tr>`;
  }).join('')}</table>`;
  h += `<div class="calc">UA du point connu ≈ ${r2(r.ua)} kW/K · efficacité ${Math.round(r.eps * 100)} %. Débit primaire ≈ ${r2(r.c1 * 3600 / (998 * 4.18))} m³/h${r.pl ? `, secondaire ≈ ${r2(r.c2 * 3600 / (990 * 4.18))} m³/h` : ''} (si eau ; avec du glycol au primaire, le débit réel est un peu plus élevé).</div>`;
  if (!ok) h += conseilsHtml([
    r.pl ? 'Une sélection faite au point le plus défavorable (boiler à la consigne visée, départ maximal de la machine) pourrait donner un échangeur plus grand. À demander au fournisseur de l\'échangeur.' : 'La surface du serpentin pourrait être insuffisante pour cette machine. À comparer avec la surface recommandée par le fabricant de la machine.',
    r.pl ? 'À vérifier sur site : débits réels des deux côtés, encrassement (calcaire côté eau chaude sanitaire), purge.' : 'À vérifier sur site : débit primaire, entartrage du serpentin, purge, position de la sonde du boiler.',
    'Les derniers degrés pourraient être assurés par un autre moyen (appoint électrique, par exemple) : à étudier avec l\'installateur.']);
  return h;
}
// Pistes à vérifier (indicatif, jamais un diagnostic)
function conseils(r, nom, fl) {
  const E = R.echangeur, out = [];
  if (!r || r.err) return out;
  const de = nom ? ` (${nom})` : '';
  if (r.dT > E.dTMaxK) out.push(`ΔT élevé${de} : ${r1(r.dT)} K. Peut être normal si l'installation est prévue ainsi : à comparer au ΔT prévu (sélection, réglage). S'il est nettement plus haut, hypothèses : débit inférieur au débit prévu (filtre à tamis, vannes d'arrêt et d'équilibrage, pompe, air), ou puissance supérieure à celle prévue au moment de la mesure.`);
  else if (r.dT < E.dTMinK && r.dT >= 0.05) out.push(`ΔT faible${de} : ${r1(r.dT)} K. À comparer au ΔT prévu (sélection, réglage). S'il est nettement plus bas, hypothèses : machine en charge partielle pendant la mesure, débit supérieur au débit prévu, ou by-pass / V3V qui mélange aller et retour entre l'échangeur et les points de mesure. Avec un petit ΔT, une erreur de sonde de 0,5 K fausse déjà le calcul de ${Math.round(50 / r.dT)} % : à garder en tête.`);
  if (fl === 'eau' && Math.min(r.te, r.ts) < R.antigel.margeEauK) out.push(`Eau à ${r1(Math.min(r.te, r.ts))} °C${de} : un risque de gel est possible. À vérifier : consigne de sécurité antigel ; un fluide glycolé pourrait être nécessaire.`);
  return out;
}
const conseilsHtml = l => l.length ? `<div class="autoRes W"><b>Hypothèses à vérifier</b><ul class="points">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
// Comparaison primaire / secondaire (contre-courant)
// Écart entre puissances primaire et secondaire : ce qui suffirait à l'expliquer (vérifié par le calcul)
function lectureEcart(ra, rb, nc) {
  const [hi, lo] = ra.p >= rb.p ? [ra, rb] : [rb, ra], pct = (1 - lo.p / hi.p) * 100, out = [];
  const dTa = ra.dT * Math.abs(1 - rb.p / ra.p), dTb = rb.dT * Math.abs(1 - ra.p / rb.p);
  const fa = Math.abs(rb.p / ra.p - 1) * 100, fb = Math.abs(ra.p / rb.p - 1) * 100;
  out.push(`Le côté ${nc(hi)} donne plus que le côté ${nc(lo)} (${r1(hi.p)} contre ${r1(lo.p)} kW, écart ${Math.round(pct)} %). En marche stable, les deux puissances sont égales, aux pertes de l'échangeur près (faibles s'il est isolé) : un tel écart oriente d'abord vers la mesure.`);
  out.push(`Pour l'expliquer à elle seule, il suffirait d'une erreur de ${r1(dTa)} K sur le ΔT primaire (${r1(ra.dT)} K mesurés) ou de ${r1(dTb)} K sur le ΔT secondaire (${r1(rb.dT)} K), ou d'une erreur de ${Math.round(fa)} % sur le débit primaire ou de ${Math.round(fb)} % sur le débit secondaire.`);
  out.push(Math.min(dTa, dTb) <= 0.5
    ? 'Une erreur de sonde de cet ordre est courante (sonde à contact, mal placée ou mal isolée) : c\'est l\'hypothèse la plus simple. À vérifier : sondes, si possible avec un même thermomètre des deux côtés.'
    : 'C\'est plus qu\'une simple imprécision de sonde. Hypothèses : débit pris sur un réglage ou une courbe de pompe plutôt que mesuré, fluide ou concentration mal renseignés, relevés pas simultanés ou machine pas stabilisée (compresseur qui module, dégivrage), by-pass ou V3V entre l\'échangeur et les points de mesure. À vérifier : relever les 4 températures en même temps, machine stable ; mesurer le débit réel (compteur, ΔP de l\'échangeur ou de la pompe sur sa courbe).');
  for (const [r, k] of [[ra, 'a'], [rb, 'b']]) {
    const c = S.calc[k], conc = num(c.conc) || 0;
    if (c.fluide !== 'mpg' && c.fluide !== 'meg') continue;
    const t = (r.te + r.ts) / 2, rc = x => { const q = proprietes(c.fluide, Math.max(0, Math.min(50, x)), t); return q.rho * q.cp; };
    const d = Math.round(Math.max(Math.abs(rc(conc + 10) / rc(conc) - 1), Math.abs(rc(conc - 10) / rc(conc) - 1)) * 100);
    out.push(`Côté ${nc(r)} (glycol ${r1(conc)} %) : 10 points de concentration en plus ou en moins changent la puissance calculée d'environ ${d} %. À vérifier : concentration réelle (réfractomètre).`);
  }
  return out;
}
function bilanHtml(ra, rb, R2 = {}) {
  if (!ra || !rb || ra.err || rb.err) {
    const it = [];
    for (const [r, n] of [[ra, 'primaire'], [rb, 'secondaire']]) if (r?.err) it.push(`côté ${n} : il manque des valeurs (entrée et sortie, ou le débit de ce côté avec la puissance)`);
    return `<div class="calc">Pour analyser l'échangeur, ${it.join(' ; ')}.</div>`;
  }
  const E = R.echangeur, out = [];
  const chaud = ra.ts < ra.te ? ra : rb.ts < rb.te ? rb : null, froid = chaud === ra ? rb : ra;
  const nc = r => r === ra ? 'primaire' : 'secondaire';
  if ((ra.ts < ra.te) === (rb.ts < rb.te)) return `<div class="autoRes E"><b>Incohérence : les deux fluides apparaissent ${ra.ts < ra.te ? 'refroidis' : 'réchauffés'}.</b><br>Ce n'est pas possible dans un échangeur : une sonde ou le sens entrée / sortie est probablement inversé. À vérifier.</div>`;
  const pw = r => r.indep ? r.p : null, indep = pw(ra) != null && pw(rb) != null, P = R2.P ?? null;
  const ecart = indep ? Math.abs(ra.p - rb.p) / Math.max(ra.p, rb.p) * 100 : 0;
  const qtxt = r => r.q != null ? `${r2(r.q)} m³/h` : '–';
  const ptxt = r => r.indep ? `<b>${r1(r.p)} kW</b>` : P != null ? `${r1(P)} kW` : '–';
  const d1 = chaud.te - froid.ts, d2 = chaud.ts - froid.te, pin = Math.min(d1, d2);
  let h = `<table class="cxtab"><tr><th></th><th>Primaire</th><th>Secondaire</th></tr>
    <tr><td>Entrée → sortie</td><td>${r1(ra.te)} → ${r1(ra.ts)} °C</td><td>${r1(rb.te)} → ${r1(rb.ts)} °C</td></tr>
    <tr><td>ΔT</td><td>${r1(ra.dT)} K</td><td>${r1(rb.dT)} K</td></tr>
    <tr><td>Débit</td><td>${qtxt(ra)}</td><td>${qtxt(rb)}</td></tr>
    <tr><td>Puissance</td><td>${ptxt(ra)}</td><td>${ptxt(rb)}</td></tr></table>`;
  if (P == null) {
    const k = (rb.pr.rho * rb.pr.cp * rb.dT) > 0 ? (ra.pr.rho * ra.pr.cp * ra.dT) / (rb.pr.rho * rb.pr.cp * rb.dT) : null;
    if (k) h += `<div class="calc">Sans débit ni puissance : le débit secondaire vaut environ ${r2(k)} × le débit primaire (bilan des deux côtés). Ajoute un débit (un côté suffit) ou la puissance pour obtenir la puissance, les débits et l'UA.</div>`;
  } else if (!indep) h += `<div class="calc">Puissance ${R2.srcP === 'saisie' ? 'saisie' : `déduite du côté ${R2.srcP === 'a' ? 'primaire' : 'secondaire'}`} : ${r1(P)} kW. Les valeurs de l'autre côté en sont déduites. L'écart entre les deux côtés ne peut être contrôlé que si les deux débits sont mesurés.</div>`;
  const ligne = (cls, t) => out.push(`<div class="autoRes ${cls}">${t}</div>`);
  if (d1 <= 0 || d2 <= 0) ligne('E', `<b>Incohérence : croisement de températures.</b><br>${d1 <= 0 ? `La sortie du fluide réchauffé (${r1(froid.ts)} °C) dépasse l'entrée du fluide chaud (${r1(chaud.te)} °C)` : `La sortie du fluide refroidi (${r1(chaud.ts)} °C) est sous l'entrée du fluide froid (${r1(froid.te)} °C)`} : ce n'est pas possible dans un échangeur. Hypothèses : sonde décalée ou mal placée, entrée et sortie inversées, sens de circulation. À vérifier.`);
  else {
    if (indep) ligne(ecart > E.ecartBilanPct ? 'E' : 'C', `<b>Écart entre les deux côtés : ${Math.round(ecart)} %</b>${ecart > E.ecartBilanPct ? ` (seuil indicatif ${E.ecartBilanPct} %)<br>Les deux puissances devraient être proches : voir les hypothèses ci-dessous.` : '<br>Les deux bilans concordent.'}`);
    const cls = pin < E.pincementMinK || pin > E.pincementMaxK ? 'W' : 'C';
    ligne(cls, `<b>Pincement : ${r1(pin)} K</b> (côté ${d1 < d2 ? `entrée du fluide chaud (${nc(chaud)})` : `sortie du fluide chaud (${nc(chaud)})`})${pin < E.pincementMinK ? `<br>Très faible (seuil indicatif ${E.pincementMinK} K) : possible avec un échangeur largement dimensionné, ou sonde décalée. À vérifier.` : pin > E.pincementMaxK ? `<br>Vigilance : au-dessus de ${E.pincementMaxK} K (règle CTA). À comparer à la valeur de conception ; pourrait indiquer un encrassement, de l'air, un échangeur petit pour la puissance, un raccordement en co-courant ou une sonde décalée.` : `<br>En ordre (règle CTA : jusqu'à ${E.pincementMaxK} K).`}`);
    const dtlm = Math.abs(d1 - d2) < 0.01 ? d1 : (d1 - d2) / Math.log(d1 / d2), pm = P;
    if (pm != null) out.push(`<div class="calc">DTLM ${r1(dtlm)} K · UA ≈ ${r2(pm / dtlm)} kW/K (à comparer d'une visite à l'autre, à débits et charge comparables : une baisse pourrait indiquer un encrassement).</div>`);
  }
  const ps = [...conseils(ra, 'primaire', S.calc.a.fluide), ...conseils(rb, 'secondaire', S.calc.b.fluide)];
  if (d1 > 0 && d2 > 0) {
    if (ecart > E.ecartBilanPct) {
      ps.push(...lectureEcart(ra, rb, nc));
    }
    if (pin > E.pincementMaxK) ps.push('Pincement élevé : à puissance égale, l\'échangeur échange moins bien que prévu. Hypothèses : encrassement, air, échangeur petit pour la puissance, raccordement en co-courant (entrée et sortie inversées d\'un côté), glycol froid et donc visqueux, ou sonde décalée (le pincement est la différence entre deux sondes). Un ΔT élevé ou un débit faible ne l\'expliquent pas : ils resserrent plutôt le pincement, même en tenant compte de la baisse d\'échange due au débit. À vérifier : sens de raccordement, sondes, perte de charge, purge ; un nettoyage pourrait être nécessaire.');
  }
  return h + out.join('') + conseilsHtml(ps);
}
function resCalcul(r, c) {
  if (r.err) return `<div class="calc">${esc(r.err)}</div>`;
  const noms = { te: 'Température d\'entrée', ts: 'Température de sortie', q: 'Débit', p: 'Puissance' };
  let h = `<div class="autoRes C">`;
  if (r.k) h += `<b>${noms[r.k]} : ${r.k === 'q' ? r2(r.q) + ' m³/h' : r.k === 'p' ? r1(r.p) + ' kW' : r1(r[r.k]) + ' °C'}</b><br>`;
  h += `ΔT ${r1(r.dT)} K · puissance ${r1(r.p)} kW<br>Débit ${r2(r.q)} m³/h = ${r1(r.q * 1000 / 60)} l/min = ${r2(r.q / 3.6)} l/s = ${Math.round(r.q * r.pr.rho)} kg/h<br>
  <span class="small">ρ ${r1(r.pr.rho)} kg/m³ · cp ${r2(r.pr.cp)} kJ/kg·K à ${r1((r.te + r.ts) / 2)} °C</span></div>`;
  if (r.ecart != null && num(c.p) != null) { const d = Math.abs(r.ecart - num(c.p)) / Math.max(r.ecart, 0.001) * 100; h += `<div class="${d > 10 ? 'alert' : 'calc'}">Les 4 valeurs sont saisies : d'après les températures et le débit, la puissance est de ${r1(r.ecart)} kW (écart ${Math.round(d)} % avec la valeur saisie).</div>`; }
  if (r.k !== 'te' && r.k !== 'ts' && r.sensMesure !== c.sens && r.dT >= 0.05) h += `<div class="alert">D'après les températures, le fluide semble ${r.sensMesure === 'chauffe' ? 'réchauffé' : 'refroidi'}, ce qui ne correspond pas au choix ci-dessus. Hypothèses : entrée et sortie inversées, ou mauvais choix « Refroidi / Réchauffé ». À vérifier.</div>`;
  if (S.calc?.mode !== '2') h += conseilsHtml(conseils(r, '', c.fluide));
  return h;
}

/* ---------- Rendu : dossier machine ---------- */
function champsMachine(m) {
  let h = '';
  for (const f of machineFields(m)) {
    if (f.g) { h += `<h3>${f.g}</h3>`; continue; }
    const v = m[f.id] ?? '', id = 'm_' + f.id, req = f.req === false ? 'opt' : kind(f);
    h += `<label class="f" for="${id}">${esc(f.t)}${f.note ? ` <small>(${esc(f.note)})</small>` : ''}</label>`;
    if (f.opts || f.yn) {
      const o = f.yn ? ['Oui', 'Non'] : f.opts;
      h += `<select id="${id}" data-m="${f.id}" data-req="${req}"><option value="">Choisir…</option>${o.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${String(v) === String(k) ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    } else h += `<input id="${id}" data-m="${f.id}" data-req="${req}" value="${esc(v)}" ${f.n || f.an ? 'inputmode="decimal"' : ''} ${f.list ? 'list="dl_marques"' : ''}>`;
    if (f.info) h += `<div class="calc">${esc(f.info)}</div>`;
  }
  h += `<datalist id="dl_marques">${['CTA', 'SECON'].map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  return h;
}
function vMachine() {
  app.innerHTML = `<h1>Dossier machine</h1><p class="lead">Remplis tout ce qui est connu. Le reste sera complété sur place lors de l'intervention.</p>${champsMachine(S.dossier.machine)}
  <button class="btn main" data-a="exporter" style="margin-top:18px"><b>Enregistrer le dossier</b><small>Fichier à déposer sur SharePoint, à l'endroit de ton choix</small></button>
  ${S.cur ? '' : `<button class="btn" data-a="nouvelle"><b>Démarrer l'intervention maintenant</b><small>Mise en service ou entretien sur cette machine</small></button>`}
  <div class="nav"><button data-a="dossier">Retour au dossier</button><button data-a="home">Accueil</button></div>`;
}

/* ---------- Rendu : démarrage ---------- */
function vStart() {
  const t = L.techniciens;
  app.innerHTML = `<h1>Nouvelle intervention</h1><p class="lead">N° ASS ${esc(S.dossier.machine.ass || 'à saisir sur place')}${S.dossier.machine.clientFinal ? ' · ' + esc(S.dossier.machine.clientFinal) : ''}</p>
  <label class="f">Type d'intervention</label>
  <div class="seg" id="typeSeg"><button class="x" data-t="MES">Mise en service</button><button class="x" data-t="ENT">Entretien</button></div>
  <label class="f" for="s_tech">Technicien</label>${t.length ? `<select id="s_tech"><option value="">Choisir…</option>${t.map(x => `<option>${esc(x)}</option>`).join('')}</select>` : `<input id="s_tech" autocomplete="name">`}
  <label class="f" for="s_date">Date</label><input type="date" id="s_date" value="${today()}">
  <div class="nav"><button data-a="startCancel">Annuler</button><button class="go" data-a="go">Commencer</button></div>`;
  let typ = null;
  app.querySelectorAll('#typeSeg button').forEach(b => b.onclick = () => { typ = b.dataset.t; app.querySelectorAll('#typeSeg button').forEach(x => x.classList.toggle('on', x === b)); });
  app.querySelector('[data-a=go]').onclick = () => {
    const tech = $('#s_tech').value.trim();
    if (!typ || !tech) return toast('Choisis le type d\'intervention et le technicien.');
    S.cur = { id: Date.now().toString(36), type: typ, date: $('#s_date').value || today(), technicien: tech, identOk: false, rep: {}, mes: {}, synth: {}, rem: {} };
    delete tab().tmp; const n = reprendre(S.cur); S.view = 'sommaire'; save(); render(); scrollTo(0, 0);
    const nv = n && sections().flatMap(x => x.items || []).filter(i => S.cur.rep[i.id]?.repris).length;
    if (nv) toast(`${nv} donnée(s) reprise(s) de la dernière visite : à confirmer (en orange).`);
  };
}

/* ---------- Rendu : sommaire ---------- */
function vSommaire() {
  const all = sections();
  const tot = all.reduce((n, s) => n + manquants(s).length, 0);
  app.innerHTML = `<h1>Sommaire</h1>
  <p class="lead">N° ASS ${esc(S.dossier.machine.ass)} · ${esc(S.dossier.machine.clientFinal || S.dossier.machine.client)} · ${fmtDate(S.cur.date)} · ${esc(S.cur.technicien)}</p>
  <ol class="steps">${all.map(s => { const n = manquants(s).length; return `<li><button data-sec="${s.id}"><span>${esc(s.titre)}</span><span class="pill ${n ? 'todo' : 'ok'}">${n ? n + ' à remplir' : 'complet'}</span></button></li>`; }).join('')}</ol>
  <button class="btn ${tot ? '' : 'main'}" data-a="protocole"><b>Voir le protocole</b><small>${tot ? `${tot} champ(s) à remplir avant de pouvoir le générer` : 'Prêt à générer'}</small></button>`;
}

/* ---------- Rendu : un point ---------- */
let ITEMS = {};
function photosHtml(i, r, oblig) {
  const ph = r.photos || [];
  return `<div class="phs">${ph.map((p, k) => `<span class="phw"><img class="photo" src="${p}" alt="Photo : ${esc(i.t)}"><button class="phx" data-delphoto="${i.id}" data-k="${k}" aria-label="Supprimer la photo">×</button></span>`).join('')}
    <label class="phbtn${oblig && !ph.length ? ' ko' : ''}">📷 ${ph.length ? 'Autre photo' : oblig ? 'Photo (obligatoire)' : 'Photo'}<input type="file" accept="image/*" capture="environment" data-photo="${i.id}" hidden></label>
    <label class="phbtn">🖼️ Galerie (plusieurs)<input type="file" accept="image/*" multiple data-photo="${i.id}" hidden></label></div>`;
}
function itemHtml(i, secu) {
  ITEMS[i.id] = i;
  const r = repOf(i), typ = i.type || 'check', prev = prevRep(i.id), miss = itemManque(i).length;
  const etat = typ === 'auto' ? (r.v || 'miss') : miss ? 'miss' : (typ === 'check' && r.v) ? r.v : 'done';
  let h = `<div class="item ${etat}${r.repris ? ' repris' : ''}" id="it_${i.id}"><div class="q">${esc(i.t)}${i.unite ? ` <span class="muted">(${esc(i.unite)})</span>` : ''}</div>`;
  if (i.exig) h += `<div class="exig">${esc(fillExig(i.exig))}</div>`;
  if (i.ref) h += `<div class="ref">${esc(i.ref)}</div>`;
  if (r.repris) h += `<div class="reprisBox">Repris de la dernière visite : à confirmer ou corriger <button data-conf="${i.id}">Inchangé ✓</button></div>`;
  else if (prev) h += `<div class="prev">Dernière visite : ${esc(prev)}</div>`;
  if (typ === 'check') {
    h += `<div class="seg">${[['C', 'Conforme'], ['E', 'Non conforme'], ...(i.so ? [['SO', 'Sans objet']] : [])].map(([k, l]) => `<button class="${k}${r.v === k ? ' on' : ''}" data-i="${i.id}" data-v="${k}">${l}</button>`).join('')}</div>`;
    if (r.v === 'E') {
      const resp = r.resp || (i.p === 'm' ? 'cta' : 'inst');
      h += `<div class="ecart"><div class="small muted">Recommandation imprimée :</div><div class="reco">${esc(i.reco || i.t)}</div>
      <label class="f" for="rs_${i.id}">Responsable</label><select id="rs_${i.id}" data-i="${i.id}" data-k="resp">${L.responsables.map(([k]) => `<option value="${k}"${k === resp ? ' selected' : ''}>${esc(respNom(k))}</option>`).join('')}</select>`;
      if (i.bloq) h += `<div class="alert">Point bloquant pour la machine : la mise en service est suspendue tant qu'il n'est pas corrigé.</div>`;
      else if (i.p === 'm') h += `<label class="chk"><input type="checkbox" data-i="${i.id}" data-k="bloq"${r.bloq ? ' checked' : ''}> Bloquant : risque de dommage pour la machine</label>`;
      if (secu || i.danger) h += `<label class="chk"><input type="checkbox" data-i="${i.id}" data-k="danger"${r.danger ? ' checked' : ''}> Danger immédiat pour les personnes</label>`;
      const ob = r.bloq || r.danger || i.bloq;
      h += `<label class="f" for="cm_${i.id}">Constat ${ob ? '(obligatoire)' : '(facultatif)'}</label><textarea id="cm_${i.id}" data-i="${i.id}" data-k="com" ${ob ? 'data-req="txt"' : ''}>${esc(r.com)}</textarea>`;
      h += `</div>`;
    }
    if (i.photo || r.v === 'E') h += photosHtml(i, r, i.photo && r.v !== 'SO');
  } else if (typ === 'choix') {
    h += `<div class="seg">${i.options.map(o => `<button class="x${r.v === o ? ' on' : ''}" data-i="${i.id}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    if (r.v === 'Autre') h += `<input class="mt" data-i="${i.id}" data-k="autre" data-req="txt" placeholder="Préciser" value="${esc(r.autre)}">`;
  } else if (typ === 'photo') {
    h += photosHtml(i, r, true);
  } else if (typ === 'auto') {
    h += r.manque ? `<div class="calc">Évalué automatiquement dès que ces données sont saisies : ${esc(r.manque)}.</div>`
      : `<div class="autoRes ${r.v}"><b>${LIB[r.v]}</b> · évalué automatiquement<br>${esc(r.txt)}</div>`;
  } else {
    h += `<input class="mt" id="in_${i.id}" data-i="${i.id}" data-k="v" data-req="${typ === 'nombre' ? 'num' : 'txt'}" value="${esc(r.v)}" ${typ === 'nombre' ? 'inputmode="decimal" placeholder="' + esc(i.unite || 'valeur') + '"' : ''}>`;
  }
  return h + '</div>';
}
function respNom(k) {
  const m = S.dossier.machine, def = L.responsables.find(x => x[0] === k);
  if (!def) return k || '';
  const nom = k === 'client' ? m.clientFinal : k === 'cta' ? '' : m['int_' + k];
  return nom ? `${def[1]} : ${nom}` : def[1];
}
const respDe = (e) => respNom(e.r.resp || (e.i.p === 'm' ? 'cta' : 'inst'));
function prevInt() { const l = S.dossier.interventions.filter(x => x.id !== S.cur?.id); return l.length ? l[l.length - 1] : null; }
// Visite suivante : on reprend les données d'installation de la dernière intervention, à confirmer une par une
function reprendre(cur) {
  const p = prevInt(), RP = R.reprise; if (!p || !RP) return 0;
  let n = 0;
  for (const [id, r] of Object.entries(p.rep || {})) {
    const suf = id.split('_').slice(1).join('_');
    const ok = RP.ids.includes(id) || RP.prefixes.some(x => id.startsWith(x)) || (/^(ech|ev|co)_/.test(id) && RP.circuits.includes(suf));
    if (!ok || r.v == null || r.v === '' || LIB[r.v]) continue;
    cur.rep[id] = { v: r.v, ...(r.autre ? { autre: r.autre } : {}), repris: true }; n++;
  }
  return n;
}
function prevRep(id) { const p = prevInt(); const r = p?.rep?.[id]; if (!r || r.v == null) return ''; return LIB[r.v] ? LIB[r.v].toLowerCase() : r.v + (r.autre ? ' : ' + r.autre : ''); }

function itemsHtml(items, secu) {
  let h = '', g = null;
  for (const i of items) { if (i.g && i.g !== g) { g = i.g; h += `<h2>${esc(g)}</h2>`; } h += itemHtml(i, secu); }
  return h;
}
function vSection() {
  const all = sections(), idx = all.findIndex(s => s.id === S.sec), s = all[idx];
  if (!s) { S.view = 'sommaire'; return render(); }
  ITEMS = {};
  let h = `<p class="small muted">Étape ${idx + 1} sur ${all.length}</p><h1>${esc(s.titre)}</h1>`;
  if (s.special === 'ident') h += vIdent();
  else if (s.special === 'mesures') h += vMesures();
  else if (s.special === 'synthese') h += vSynthese();
  else if (s.special === 'securite') {
    const c = ctx();
    h += `<p class="lead">Checklist ${esc(c.classe)} · ${esc(L.emplacements.find(e => e.id === S.dossier.machine.empl)?.nom || '')} · ${r1(c.charge)} kg (circuit le plus chargé). Établie automatiquement selon la SN EN 378 et suissetec.</p>`;
    if (c.sansRisque) h += `<div class="alert">Charge sous le seuil suissetec (${c.A3 ? R.sansRisqueKg.A3 : R.sansRisqueKg.A2L} kg) : seules les exigences communes s'appliquent.</div>`;
    h += window.SCHEMA(c, schemaDonnees());
    h += itemsHtml(s.items, true);
  } else h += itemsHtml(s.items, false);
  if (s.special !== 'synthese') h += `<label class="f" for="rem_${s.id}">Remarques sur cette page <small>(facultatif, reprises dans le protocole)</small></label><textarea id="rem_${s.id}" data-rem="${s.id}">${esc(S.cur.rem?.[s.id])}</textarea>`;
  const miss = manquants(s);
  h += `<div class="nav"><button data-a="prev">${idx ? 'Précédent' : 'Sommaire'}</button><button class="go" data-a="next">${idx < all.length - 1 ? 'Suivant' : 'Voir le protocole'}${miss.length ? ` (${miss.length})` : ''}</button></div>`;
  app.innerHTML = h;
  if (s.special === 'synthese') initSig();
}
function vIdent() {
  const c = S.cur;
  return `<p class="lead">Vérifie les données sur la machine, complète et corrige si besoin. Le réfrigérant détermine automatiquement la classe et la checklist de sécurité. Rouge = à remplir, vert = complet.</p>
  ${champsMachine(S.dossier.machine)}
  <label class="chk" style="margin-top:18px"><input type="checkbox" id="identOk" ${c.identOk ? 'checked' : ''}> Données vérifiées sur place (plaque signalétique)</label>`;
}
function vMesures() {
  const defs = mesuresDef(), { res, al } = calculs(), p = prevInt();
  let h = `<p class="lead">Toutes les valeurs sont à mesurer. Pressions au manomètre en bar relatif : les températures de saturation, la surchauffe et le sous-refroidissement sont calculés${fluide()?.table ? ` pour le ${esc(fluide().nom)}` : ''}.</p>`;
  let g = null;
  for (const d of defs) {
    if (d.g !== g) { g = d.g; h += `<h2>${esc(g)}</h2>`; }
    const x = S.cur.mes[d.id] || {}, pv = p?.mes?.[d.id];
    h += `<div class="item ${num(x.v) != null ? 'done' : 'miss'}" id="it_ms_${d.id}"><label class="q" for="ms_${d.id}">${esc(d.t)}${d.u ? ` (${esc(d.u)})` : ''}</label>
    ${pv?.v ? `<div class="prev">Dernière visite : ${esc(pv.v)} ${esc(d.u)}</div>` : ''}
    <input class="mt" id="ms_${d.id}" data-ms="${d.id}" data-req="num" inputmode="decimal" value="${esc(x.v)}">`;
    const k = (d.id.match(/^(?:pBP|pHP|tAsp|tLiq|tEv|tCo)(\d)$/) || [])[1];
    if (k && res[k]) {
      const q = res[k];
      if (d.id.startsWith('pBP') && q.tEv != null) h += `<div class="calc">Température d'évaporation (rosée) : ${r1(q.tEv)} °C</div>`;
      if (d.id.startsWith('pHP') && q.tCo != null) h += `<div class="calc">Température de condensation (bulle) : ${r1(q.tCo)} °C</div>`;
      if (d.id.startsWith('tAsp') && q.sh != null) h += `<div class="calc${q.sh < R.surchauffe.min || q.sh > R.surchauffe.max ? ' al' : ''}">Surchauffe : ${r1(q.sh)} K (cible ${R.surchauffe.min} à ${R.surchauffe.max} K)</div>`;
      if (d.id.startsWith('tLiq') && q.sc != null) h += `<div class="calc${q.sc < R.sousRefroidissement.min || q.sc > R.sousRefroidissement.max ? ' al' : ''}">Sous-refroidissement : ${r1(q.sc)} K (cible ${R.sousRefroidissement.min} à ${R.sousRefroidissement.max} K)</div>`;
    }
    const cp = (d.id.match(/^I3_(\d_\d)$/) || [])[1];
    if (cp && res[cp]?.ec != null) h += `<div class="calc${res[cp].ec > R.desequilibrePhasesMaxPct ? ' al' : ''}">Déséquilibre de courant : ${r1(res[cp].ec)} %</div>`;
    if (d.id === 'U31' && res.U != null) h += `<div class="calc${res.U > R.desequilibreTensionMaxPct ? ' al' : ''}">Déséquilibre de tension : ${r1(res.U)} %</div>`;
    h += `</div>`;
  }
  if (al.length) h += `<h2>Alertes</h2>` + al.map(a => `<div class="alert">${esc(a)}</div>`).join('');
  return h;
}
function vSynthese() {
  const y = synthese(), c = S.cur, sy = c.synth;
  let h = `<div class="verdict ${y.cls}">${esc(y.verdict)}</div>`;
  if (y.ecarts.length) h += `<h2>Points non conformes (${y.ecarts.length})</h2>` + y.ecarts.map(e => `<div class="alert"><b>${esc(e.i.t)}</b><br>${esc(e.i.reco || '')}${e.r.txt ? `<br><span class="small">${esc(e.r.txt)}</span>` : ''}<br><span class="small muted">${esc(respDe(e))} · ${esc(e.i.ref || '')}${e.bloq ? ' · bloquant machine' : ''}${e.r.danger ? ' · danger personnes' : ''}</span></div>`).join('');
  if (y.al.length) h += `<h2>Mesures hors tolérance</h2>` + y.al.map(a => `<div class="alert">${esc(a)}</div>`).join('');
  h += `<h2>Prochaines échéances</h2><div class="card">${y.ech.map(e => `<div><b>${esc(e[0])}</b> : ${esc(e[1])} <span class="small muted">(${esc(e[2])})</span></div>`).join('')}</div>`;
  h += `<h2>Remise et signatures</h2>`;
  if (c.type === 'MES') h += `<label class="f" for="sy_instr">Instructions de fonctionnement transmises à</label><input id="sy_instr" data-sy="instructions" data-req="txt" value="${esc(sy.instructions)}">`;
  h += `<label class="f" for="sy_nom">Nom du signataire client / installateur</label><input id="sy_nom" data-sy="nomClient" data-req="txt" value="${esc(sy.nomClient)}">
  <label class="f" for="sy_rem">Remarque générale <small>(facultatif)</small></label><textarea id="sy_rem" data-sy="remarque">${esc(sy.remarque)}</textarea>
  <div class="card small">${esc(R.textes.perimetre)}</div>
  <label class="chk"><input type="checkbox" data-sy="connaissance"${sy.connaissance ? ' checked' : ''}> ${esc(R.textes.priseConnaissance)}</label>
  <label class="f">Signature technicien</label><canvas class="sig" data-sig="sigTech"></canvas><button class="noprint" data-clear="sigTech" style="margin-top:4px">Effacer</button>
  <label class="f">Signature client</label><canvas class="sig" data-sig="sigClient"></canvas><button class="noprint" data-clear="sigClient" style="margin-top:4px">Effacer</button>`;
  return h;
}
function initSig(store = S.cur.synth, apres = refreshNav) {
  app.querySelectorAll('canvas.sig').forEach(cv => {
    const k = cv.dataset.sig, ctx2 = cv.getContext('2d'), w = cv.clientWidth, ht = cv.clientHeight;
    cv.width = w * 2; cv.height = ht * 2; ctx2.scale(2, 2); ctx2.lineWidth = 2.2; ctx2.lineCap = 'round'; ctx2.strokeStyle = '#111';
    if (store[k]) { const im = new Image(); im.onload = () => ctx2.drawImage(im, 0, 0, w, ht); im.src = store[k]; }
    let on = false;
    const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.onpointerdown = e => { on = true; cv.setPointerCapture(e.pointerId); ctx2.beginPath(); ctx2.moveTo(...pt(e)); };
    cv.onpointermove = e => { if (!on) return; ctx2.lineTo(...pt(e)); ctx2.stroke(); };
    cv.onpointerup = () => { if (!on) return; on = false; store[k] = cv.toDataURL('image/png'); save(); apres(); };
  });
}

/* ---------- Protocole (aperçu imprimable) ---------- */
function valeurTxt(i, r) {
  const t = i.type || 'check';
  if (t === 'auto') return r.v ? `${LIB[r.v]} : ${esc(r.txt)}` : '–';
  if (t === 'photo') return `${(r.photos || []).length} photo(s)`;
  if (t === 'check') return LIB[r.v] || '';
  return esc(r.v ?? '') + (r.v === 'Autre' && r.autre ? ' : ' + esc(r.autre) : '') + (i.unite && r.v !== '' && r.v != null ? ' ' + esc(i.unite) : '');
}
function protocoleHtml(cur) {
  const keep = S.cur; S.cur = cur;
  const m = S.dossier.machine, f = fluide(), y = synthese(), c = ctx(), all = sections(), { res } = calculs();
  const mes = cur.type === 'MES';
  const charges = c.charges.map((x, k) => `C${k + 1} : ${r1(x)} kg`).join(' · ');
  let h = `<div class="doc"><div class="hd"><img class="logo" src="assets/logo.jpg" alt="CTA"><div style="flex:1"><div class="titreDoc ${cur.type}">PROTOCOLE ${mes ? 'DE MISE EN SERVICE' : "DE SERVICE D'ENTRETIEN"}</div><div>${esc(R.textes.entete)}</div></div><div style="text-align:right">N° ASS <b>${esc(m.ass)}</b><br>${fmtDate(cur.date)}<br>${esc(cur.technicien)}${cur.corrige ? `<br><span class="small">Corrigé le ${fmtDate(cur.corrige.date)} par ${esc(cur.corrige.par)}</span>` : ''}</div></div>
  <table><tr><th>Client final</th><td>${esc(m.clientFinal)}</td><th>Client CTA</th><td>${esc(m.client)}</td></tr>
  <tr><th>Adresse</th><td colspan="3">${esc(m.adresse)} · ${esc(m.objet)}</td></tr>
  <tr><th>Machine</th><td>${esc(m.marque)} ${esc(m.modele)} · ${esc(m.fonction)} · ${esc(m.type)}<br>Compresseur : ${esc(m.cprMarque === 'Autre' ? m.cprMarqueAutre : m.cprMarque)} ${esc(m.cprType === 'Autre' ? m.cprTypeAutre : m.cprType)}</td><th>N° de série</th><td>${esc(m.serie)}</td></tr>
  <tr><th>Réfrigérant</th><td>${esc(f?.nom)} (classe ${esc(f?.classe)}) · ${charges}${m.vignette ? ` · vignette ${esc(m.vignette)}` : ''}</td><th>Emplacement</th><td>${esc(L.emplacements.find(e => e.id === m.empl)?.nom)} · accès ${esc(m.accesCat)}</td></tr>
  <tr><th>Contact sur site</th><td>${esc(m.contactNom)} · ${esc(m.contactTel)}</td><th>Accès</th><td>${esc(m.acces)}</td></tr>
  <tr><th>Intervenants</th><td colspan="3">${INTERVENANTS.map(([k, n]) => `${n} : ${esc(m['int_' + k])}${m['int_' + k + 'C'] ? ` (${esc(m['int_' + k + 'C'])})` : ''}`).join(' · ')}</td></tr></table>
  <div class="vd">${esc(y.verdict)}</div>`;
  if (y.ecarts.length) h += `<h2>Points non conformes et recommandations</h2><table><tr><th>Constat</th><th>Recommandation</th><th>Responsable</th><th>Référence</th></tr>${y.ecarts.map(e => `<tr><td>${esc(e.i.t)}${e.r.txt ? `<br><i>${esc(e.r.txt)}</i>` : ''}${e.r.com ? `<br><i>${esc(e.r.com)}</i>` : ''}${e.bloq ? '<br><b>Bloquant : risque pour la machine</b>' : ''}${e.r.danger ? '<br><b>Danger immédiat pour les personnes</b>' : ''}</td><td>${esc(e.i.reco || '')}</td><td>${esc(respDe(e))}</td><td>${esc(e.i.ref || '')}</td></tr>`).join('')}</table>`;
  if (y.al.length) h += `<h2>Mesures hors tolérance</h2><ul>${y.al.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
  h += `<h2>Prochaines échéances</h2><table>${y.ech.map(e => `<tr><td>${esc(e[0])}</td><td>${esc(e[1])}</td><td>${esc(e[2])}</td></tr>`).join('')}</table>`;
  const rems = all.filter(s => cur.rem?.[s.id]?.trim());
  if (rems.length || cur.synth.remarque) h += `<h2>Remarques du technicien</h2>${rems.map(s => `<p><b>${esc(s.titre)} :</b> ${esc(cur.rem[s.id])}</p>`).join('')}${cur.synth.remarque ? `<p><b>Générale :</b> ${esc(cur.synth.remarque)}</p>` : ''}`;
  h += `<p class="small">${esc(R.textes.perimetre)}</p><p class="small">${cur.synth.connaissance ? '☑' : '☐'} ${esc(R.textes.priseConnaissance)}</p>
  <table class="sig"><tr><th>Technicien CTA : ${esc(cur.technicien)}</th><th>Client / installateur : ${esc(cur.synth.nomClient)}${mes ? `<br><span style="font-weight:400">Instructions transmises à : ${esc(cur.synth.instructions)}</span>` : ''}</th></tr>
  <tr><td>${cur.synth.sigTech ? `<img src="${cur.synth.sigTech}" alt="Signature technicien">` : ''}</td><td>${cur.synth.sigClient ? `<img src="${cur.synth.sigClient}" alt="Signature client">` : ''}</td></tr></table>`;
  // Annexe A : mesures
  h += `<div class="pb"></div><h2>Annexe A — Mesures</h2><table><tr><th>Mesure</th><th>Valeur</th></tr>`;
  for (const d of mesuresDef()) { const x = cur.mes[d.id] || {}; h += `<tr><td>${esc(d.g)} · ${esc(d.t)}</td><td>${esc(x.v)} ${esc(d.u)}</td></tr>`; }
  h += `</table><table><tr><th>Circuit</th><th>T évap.</th><th>T cond.</th><th>Surchauffe</th><th>Sous-refroid.</th></tr>`;
  for (let k = 1; k <= (+m.nC || 1); k++) { const q = res[k] || {}; h += `<tr><td>${k}</td><td>${r1(q.tEv)} °C</td><td>${r1(q.tCo)} °C</td><td>${r1(q.sh)} K</td><td>${r1(q.sc)} K</td></tr>`; }
  h += `</table>`;
  // Annexe B : points contrôlés
  h += `<h2>Annexe B — Points contrôlés</h2>`;
  for (const s of all) {
    if (!s.items?.length) continue;
    h += `<h3>${esc(s.titre)}</h3>`;
    if (s.special === 'securite') h += window.SCHEMA(c, schemaDonnees());
    h += `<table>${s.items.map(i => { const r = repOf(i); return `<tr><td>${esc(i.g && s.special !== 'securite' ? i.g + ' · ' : '')}${esc(i.t)}${i.exig ? `<br><span class="small">${esc(fillExig(i.exig))}</span>` : ''}</td><td style="width:150px">${valeurTxt(i, r)}</td><td style="width:140px" class="small">${esc(i.ref || '')}</td></tr>`; }).join('')}</table>`;
    if (cur.rem?.[s.id]?.trim()) h += `<p class="small"><b>Remarques :</b> ${esc(cur.rem[s.id])}</p>`;
  }
  // Annexe C : photos, avec la légende du point
  const ph = [];
  for (const s of all) for (const i of s.items || []) { const r = cur.rep[i.id]; for (const p of r?.photos || []) ph.push([i.t, p]); }
  if (ph.length) h += `<div class="pb"></div><h2>Annexe C — Photos</h2><div class="phgrid">${ph.map(([t, p]) => `<figure><img class="ph" src="${p}" alt="${esc(t)}"><figcaption>${esc(t)}</figcaption></figure>`).join('')}</div>`;
  h += `<p class="small">Protocole établi avec l'outil Protocoles terrain CTA · ${esc(R.textes.urgence)}</p></div>`;
  S.cur = keep;
  return h;
}
function vProtocole() {
  const cur = S.voir != null ? S.dossier.interventions[S.voir] : S.cur;
  const total = S.voir == null ? sections().reduce((n, s) => n + manquants(s).length, 0) : 0;
  let h = `<div class="noprint"><h1>Protocole</h1>`; if (S.voir != null) h = `<div class="noprint"><h1>Protocole du ${fmtDate(cur.date)}</h1>`;
  if (total) h += `<div class="alert">Il reste ${total} champ(s) à remplir : le protocole ne peut pas encore être généré.</div><button class="btn" data-a="sommaire"><b>Retour au sommaire</b></button></div>`;
  else {
    h += `<button class="btn main" data-a="print"><b>Générer le PDF</b><small>Imprimer → Enregistrer en PDF ou partager</small></button>
    <button class="btn" data-a="word"><b>Exporter en Word</b><small>Fichier .docx modifiable</small></button>`;
    if (S.voir != null) h += `<button class="btn" data-a="corriger"><b>Corriger ce protocole</b><small>Rouvre les réponses ; le dossier machine est corrigé aussi</small></button>`;
    if (S.voir == null) h += `<button class="btn" data-a="terminer"><b>${S.cur.corr ? 'Terminer la correction' : 'Terminer l\'intervention'}</b><small>${S.cur.corr ? 'Remplace le protocole d\'origine dans le dossier, puis enregistre le dossier' : 'Ajoute l\'intervention au dossier machine, puis enregistre le dossier'}</small></button>`;
    h += `<button class="btn" data-a="${S.voir == null ? 'sommaire' : 'dossier'}"><b>Retour</b></button></div>` + protocoleHtml(cur);
  }
  app.innerHTML = h;
}

/* ---------- Actions ---------- */
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3200); }
// Nomenclature CTA : AAMMJJ_ASS_<n° ASS.machine>_<client final>_Prot-MES | Prot-Entretien
// Caractères refusés par SharePoint (" * : < > ? / \ | # %) et espaces remplacés par « - ».
const partNom = (x, def) => (String(x || '').trim().replace(/["*:<>?/\\|#%\s]+/g, '-').replace(/^[-.]+|[-.]+$/g, '') || def);
function nomProtocole(cur) {
  const m = S.dossier.machine, d = String(cur.date || '').replace(/-/g, '').slice(2);
  return `${d}_ASS_${partNom(m.ass, 'sans-numero')}_${partNom(m.clientFinal, 'client-final')}_Prot-${cur.type === 'MES' ? 'MES' : 'Entretien'}`;
}
// Dossier machine : un seul fichier par machine, sans date (il est remplacé à chaque visite)
function nomFichier() { const m = S.dossier.machine; return `ASS_${partNom(m.ass, 'sans-numero')}_${partNom(m.clientFinal, 'client-final')}_Dossier.json`; }
function exporter() {
  // Le fichier contient aussi l'intervention en cours (reprise possible sur un autre appareil)
  const txt = JSON.stringify(S.cur ? { ...S.dossier, enCours: S.cur } : S.dossier, null, 1), name = nomFichier();
  try {
    const b = new Blob([txt], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) {}
  dialog(`<h2>Enregistrer le dossier</h2><p>Le fichier <b>${esc(name)}</b> est téléchargé : dépose-le sur SharePoint, à l'endroit de ton choix (bibliothèque « Dossiers machines »).${S.cur ? ' Il contient aussi l\'intervention en cours, qui pourra être reprise.' : ''} Si le téléchargement est bloqué, copie le contenu ci-dessous dans un fichier portant ce nom.</p><textarea readonly>${esc(txt)}</textarea><div class="nav"><button data-copy>Copier</button><button class="go" data-close>Fermer</button></div>`, txt);
}
function dialog(html, copyTxt) {
  const d = $('#dlg'); $('#dlgBody').innerHTML = html;
  d.querySelector('[data-close]')?.addEventListener('click', () => d.close());
  d.querySelector('[data-copy]')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copyTxt); toast('Copié'); } catch (e) { toast('Copie refusée : sélectionne le texte.'); } });
  try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
}
function nouveauDossier() { return { format: 'cta-dossier-machine', version: 2, cree: today(), machine: { nC: '1', nCpr: '1' }, interventions: [] }; }
function exemple() {
  const d = nouveauDossier();
  d.machine = { ass: '351078.01', client: 'Installateur Exemple SA', clientFinal: 'Régie Exemple', adresse: 'Chemin de l\'Exemple 12, 1000 Lausanne', objet: 'Jardin, côté est du bâtiment', acces: 'Portail côté rue, code 1234',
    marque: 'SECON', modele: 'PAC-A 45', serie: 'SN-0000-EX', fonction: 'PAC', type: 'Air-eau', cprMarque: 'Copeland', cprType: 'Scroll', nC: '1', nCpr: '2', nVent: '2',
    fluide: 'R290', charge_1: '3.8', chargeSurSite: 'Non', empl: 'ext', accesCat: 'a', contrebas: 'Non', abri: 'Non', zoneR: '3',
    soupapesPres: 'Oui', soupapes: '2025', det: 'Non' };
  return d;
}
async function exportWord() {
  const el = app.querySelector('.doc'); if (!el || !window.DOCX) return toast('Export Word indisponible.');
  const cur = S.voir != null ? S.dossier.interventions[S.voir] : S.cur, m = S.dossier.machine;
  const name = nomProtocole(cur) + '.docx';
  toast('Préparation du fichier Word…');
  try {
    const blob = await window.DOCX(el);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    toast(`${name} : à enregistrer ou partager`);
  } catch (e) { console.error(e); toast('Échec de l\'export Word.'); }
}
function terminer() {
  const y = synthese();
  const c = S.cur, l = S.dossier.interventions;
  if (c.corr) { const { idx, par } = c.corr, o = l[idx]; delete c.corr; l[idx] = { ...c, verdict: y.verdict, termine: o?.termine || today(), corrige: { date: today(), par } }; S.cur = null; S.voir = idx; }
  else { l.push({ ...c, verdict: y.verdict, termine: today() }); S.cur = null; S.voir = l.length - 1; }
  S.view = 'protocole'; save(); render(); exporter();
}
// Nouveau rendu en gardant la position et le champ actif (Tab, « suivant » de l'iPhone)
const cleFocus = el => el && el !== document.body && app.contains(el) ? (el.id ? '#' + CSS.escape(el.id) : ['data-i', 'data-v', 'data-k', 'data-m', 'data-ms', 'data-rem', 'data-sy', 'data-sec', 'data-a'].filter(a => el.hasAttribute(a)).map(a => `[${a}="${CSS.escape(el.getAttribute(a))}"]`).join('')) : null;
const rerender = () => setTimeout(() => {
  const y = scrollY, k = cleFocus(document.activeElement);
  render(); scrollTo(0, y);
  if (k) { const el = app.querySelector(k); if (el) el.focus({ preventScroll: true }); }
}, 0);

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.a;
  if (b.dataset.sec) { S.sec = b.dataset.sec; S.view = 'section'; save(); render(); scrollTo(0, 0); return; }
  if (b.dataset.delphoto) { const r = S.cur.rep[b.dataset.delphoto]; r.photos.splice(+b.dataset.k, 1); save(); return rerender(); }
  if (b.dataset.i && b.dataset.v != null) {
    const r = S.cur.rep[b.dataset.i] ||= {};
    if (r.repris && r.v === b.dataset.v) delete r.repris; // un tap sur la valeur reprise = confirmée
    else { r.v = r.v === b.dataset.v ? null : b.dataset.v; delete r.repris; }
    if (r.v !== 'E') { delete r.bloq; delete r.danger; }
    save(); return rerender();
  }
  if (b.dataset.fiche) { S.fiche = b.dataset.fiche; S.view = 'fiche'; save(); render(); scrollTo(0, 0); return; }
  if (b.dataset.cxt) { etatCalc().ecs.type = b.dataset.cxt; save(); return rerender(); }
  if (b.dataset.ht) { S.homeTab = b.dataset.ht; save(); return render(); }
  if (b.dataset.obt) { oibtCur().type = b.dataset.obt; save(); return rerender(); }
  if (b.dataset.cxe) { etatCalc().ecs.src = b.dataset.cxe; save(); return rerender(); }
  if (b.dataset.cxm) { etatCalc().mode = b.dataset.cxm; save(); return rerender(); }
  if (b.dataset.cxf) { const [k, v] = b.dataset.cxf.split(':'); etatCalc()[k].fluide = v; save(); return rerender(); }
  if (b.dataset.cxs) { const [k, v] = b.dataset.cxs.split(':'); etatCalc()[k].sens = v; save(); return rerender(); }
  if (b.dataset.conf) { const r = S.cur.rep[b.dataset.conf]; if (r) delete r.repris; save(); return rerender(); }
  if (b.dataset.clearob) { delete oibtCur().sig; save(); render(); return; }
  if (b.dataset.clear) { delete S.cur.synth[b.dataset.clear]; save(); render(); return; }
  const go = v => { S.view = v; S.voir = null; save(); render(); scrollTo(0, 0); };
  switch (a) {
    case 'home': return go('home');
    case 'dossier': return go('dossier');
    case 'fiches': return go('fiches');
    case 'oFiches': S.retour = 'home'; return go('fiches');
    case 'oCalcul': S.retour = 'home'; return go('calcul');
    case 'oCalc': etatCalc().mode = b.dataset.m; S.retour = 'home'; return go('calcul');
    case 'obNew': { const d = nouveauDossier(); d.oibtSeul = true; newTab(d); return go('oibt'); }
    case 'obFor': S.act = b.dataset.t; return go('oibt');
    case 'obRetour': return go(S.dossier.oibtSeul ? 'home' : 'dossier');
    case 'retour': { const v = S.retour && !['fiches', 'fiche', 'calcul'].includes(S.retour) ? S.retour : 'home'; return go(v); }
    case 'cxVider': { const C = etatCalc(), garde = x => ({ fluide: x.fluide, sens: x.sens, conc: x.conc, cp: x.cp, rho: x.rho }); S.calc = { mode: C.mode, a: garde(C.a), b: garde(C.b), ecs: {}, x: {} }; save(); return render(); }
    case 'reprendre': case 'sommaire': return go('sommaire');
    case 'nouvelle': return go('start');
    case 'editMachine': return go('machine');
    case 'oibt': return go('oibt');
    case 'obDoc': oibtMemo(oibtCur()); return go('oibtDoc');
    case 'obAdd': oibtCur().lignes.push({}); save(); return render();
    case 'obDel': if (confirm('Supprimer cette ligne ?')) { oibtCur().lignes.splice(+b.dataset.i, 1); save(); render(); } return;
    case 'obPrint': { const o = oibtCur(), miss = oibtManque(o); if (miss.length) return toast(`Protocole incomplet : ${miss.length} élément(s) à remplir.`);
      const t0 = document.title; document.title = nomOibt(o); try { window.print(); } catch (er) {} setTimeout(() => { document.title = t0; }, 1000);
      (S.dossier.oibt ||= []).push({ ...o, fait: new Date().toISOString() }); save(); return; }
    case 'exporter': return exporter();
    case 'demarrer': return go('source');
    case 'srcVierge': newTab(nouveauDossier()).tmp = true; return go('start');
    case 'srcPrep': S.ouvrirPour = 'start'; return $('#fileIn').click();
    case 'ouvrir': S.ouvrirPour = 'dossier'; return $('#fileIn').click();
    case 'creer': newTab(nouveauDossier()); return go('machine');
    case 'exemple': newTab(exemple()); return go('dossier');
    case 'startCancel': { const t = tab(); if (t?.tmp) { S.tabs = S.tabs.filter(x => x !== t); S.act = null; return go('home'); } return go('dossier'); }
    case 'tabOpen': { S.act = b.dataset.t; const t = tab(); return go(t.cur ? 'sommaire' : 'dossier'); }
    case 'tabSave': { S.act = b.dataset.t; save(); return exporter(); }
    case 'tabClose': return fermerTab(b.dataset.t);
    case 'abandonCur': return abandonCur();
    case 'corriger': return corriger();
    case 'word': return exportWord();
    case 'voir': S.voir = +b.dataset.k; S.view = 'protocole'; save(); return render();
    case 'protocole': return go('protocole');
    case 'print': { const t0 = document.title, cur = S.voir != null ? S.dossier.interventions[S.voir] : S.cur; if (cur) document.title = nomProtocole(cur); try { window.print(); } catch (er) {} setTimeout(() => { document.title = t0; }, 1000); } return toast('Si rien ne s\'ouvre, l\'impression est bloquée ici : elle fonctionne dans l\'application installée.');
    case 'terminer': return terminer();
    case 'prev': case 'next': {
      const all = sections(), i = all.findIndex(s => s.id === S.sec), j = a === 'next' ? i + 1 : i - 1;
      if (j < 0) return go('sommaire');
      if (j >= all.length) return go('protocole');
      S.sec = all[j].id; save(); render(); scrollTo(0, 0); return;
    }
  }
});
// Fermer un dossier / abandonner une intervention : double confirmation s'il y a une intervention en cours
function abandonCur() {
  if (!S.cur) return;
  const fin = () => { $('#dlg').close(); const c = S.cur; S.cur = null; S.view = 'dossier'; save(); render(); scrollTo(0, 0); toast(c.corr ? 'Correction annulée' : 'Intervention abandonnée'); };
  if (S.cur.corr) { dialog(`<h2>Annuler la correction ?</h2><p>Le protocole d'origine est conservé tel quel.</p><div class="nav"><button data-close>Continuer</button><button class="go" data-ok>Annuler la correction</button></div>`); $('#dlg').querySelector('[data-ok]').onclick = fin; return; }
  dialog(`<h2>Abandonner l'intervention ?</h2><p>Les réponses saisies seront perdues. Le dossier machine reste ouvert.</p><div class="nav"><button data-close>Garder</button><button class="go" data-abandon>Abandonner</button></div>`);
  $('#dlg').querySelector('[data-abandon]').onclick = () => {
    dialog(`<h2>Confirmer l'abandon</h2><p>Les réponses, mesures et photos de cette intervention seront <b>définitivement supprimées</b> de cet appareil.</p><div class="nav"><button data-close>Non, garder</button><button class="go" data-abandon2>Oui, supprimer</button></div>`);
    $('#dlg').querySelector('[data-abandon2]').onclick = fin;
  };
}
// Corriger une intervention terminée : copie modifiable, l'original reste jusqu'à la fin de la correction
function corriger() {
  if (S.cur) return toast('Une intervention est déjà en cours sur ce dossier : termine-la ou abandonne-la d\'abord.');
  const k = S.voir, o = S.dossier.interventions[k]; if (!o) return;
  dialog(`<h2>Corriger ce protocole</h2><p>Les réponses du ${fmtDate(o.date)} sont rouvertes. Le protocole d'origine reste tel quel tant que la correction n'est pas terminée.</p><label class="f" for="corrPar">Corrigé par</label><input id="corrPar" autocomplete="name"><div class="nav"><button data-close>Annuler</button><button class="go" data-ok>Corriger</button></div>`);
  $('#dlg').querySelector('[data-ok]').onclick = () => {
    const par = $('#corrPar').value.trim(); if (!par) return toast('Indique ton nom.');
    const c = JSON.parse(JSON.stringify(o)); delete c.verdict; delete c.termine;
    c.corr = { idx: k, par }; S.cur = c; S.voir = null; $('#dlg').close(); S.view = 'sommaire'; save(); render(); scrollTo(0, 0);
  };
}
function fermerTab(id) {
  const t = S.tabs.find(x => x.id === id); if (!t) return;
  const fin = () => { $('#dlg').close(); S.tabs = S.tabs.filter(x => x !== t); if (S.act === id) S.act = null; S.view = 'home'; S.voir = null; save(); render(); scrollTo(0, 0); toast('Supprimé de cet appareil'); };
  const m = t.dossier.machine || {};
  if (!t.cur) {
    dialog(`<h2>Supprimer ce dossier de l'appareil ?</h2><p>N° ASS ${esc(m.ass || '–')} : les modifications non enregistrées sur SharePoint seront perdues.</p><div class="nav"><button data-close>Garder</button><button class="go" data-ok>Supprimer</button></div>`);
    $('#dlg').querySelector('[data-ok]').onclick = fin; return;
  }
  dialog(`<h2>Supprimer de l'appareil ?</h2><p>N° ASS ${esc(m.ass || '–')} avec ${t.cur.corr ? 'la correction' : 'l\'intervention'} en cours (${typeLib(t.cur.type)} du ${esc(fmtDate(t.cur.date))}) : les réponses saisies seront perdues.</p><div class="nav"><button data-close>Garder</button><button class="go" data-abandon>Supprimer</button></div>`);
  $('#dlg').querySelector('[data-abandon]').onclick = () => {
    dialog(`<h2>Confirmer l'abandon</h2><p>Les réponses, mesures et photos de cette intervention seront <b>définitivement supprimées</b> de cet appareil.</p><div class="nav"><button data-close>Non, garder</button><button class="go" data-abandon2>Oui, supprimer</button></div>`);
    $('#dlg').querySelector('[data-abandon2]').onclick = fin;
  };
}
function refreshNav() { const all = sections(), s = all.find(x => x.id === S.sec), n = s ? manquants(s).length : 0, b = app.querySelector('.nav .go'); if (b && S.view === 'section') b.textContent = b.textContent.replace(/ \(\d+\)$/, '') + (n ? ` (${n})` : ''); }
// Rouge = à remplir, vert = complet
function couleur(el) { const k = el.dataset.req; if (!k || k === 'opt') return; const ok = valide(k, el.value); el.classList.toggle('ko', !ok); el.classList.toggle('okf', ok); }
function couleurs() { app.querySelectorAll('[data-req]').forEach(couleur); }
function majItem(id) {
  const i = ITEMS[id], el = document.getElementById('it_' + id); if (!i || !el) return;
  const t = i.type || 'check', r = repOf(i), miss = itemManque(i).length;
  el.classList.remove('miss', 'done', 'C', 'E', 'SO'); el.classList.toggle('repris', !!r.repris);
  el.classList.add(miss ? 'miss' : (t === 'check' && r.v) ? r.v : 'done');
}

app.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  couleur(t);
  if (d.m) { S.dossier.machine[d.m] = t.value; save(); if (t.tagName === 'SELECT') rerender(); else refreshNav(); return; }
  if (d.i && d.k) { const r = S.cur.rep[d.i] ||= {}; r[d.k] = t.type === 'checkbox' ? t.checked : t.value; if (d.k === 'v' || d.k === 'autre') { if (r.repris) { delete r.repris; app.querySelector(`#it_${CSS.escape(d.i)} .reprisBox`)?.remove(); } } save(); if (t.type === 'checkbox' || t.tagName === 'SELECT') rerender(); else { majItem(d.i); refreshNav(); } return; }
  if (d.ms) { (S.cur.mes[d.ms] ||= {}).v = t.value.replace(',', '.'); save(); const el = document.getElementById('it_ms_' + d.ms); if (el) { const ok = num(t.value) != null; el.classList.toggle('miss', !ok); el.classList.toggle('done', ok); } refreshNav(); return; }
  if (d.cx) {
    const C = etatCalc(), [side, f] = d.cx.split('.'); C[side][f] = t.value.trim(); save();
    if (side === 'ecs') { $('#cxEcs').innerHTML = ecsHtml(C.ecs); return; }
    if (C.mode === '2') {
      const R2 = resoudre2(C), rr = { a: R2.ra, b: R2.rb, x: R2 };
      app.querySelectorAll('[data-cx]').forEach(x => { const [sd, ff] = x.dataset.cx.split('.'); const [cl, ph] = x.value.trim() ? ['', 'si connu'] : phCx(sd, ff, rr[sd]); x.classList.toggle('calcule', !!cl); x.placeholder = ph; });
      const bl = $('#cxBilan'); if (bl) bl.innerHTML = bilanHtml(R2.ra, R2.rb, R2); return;
    }
    const res = { a: calculEch(C.a), b: calculEch(C.b) };
    for (const sd of ['a', 'b']) { const box = $('#cxRes_' + sd); if (box) box.innerHTML = resCalcul(res[sd], C[sd]); }
    app.querySelectorAll('[data-cx]').forEach(x => { const [sd, ff] = x.dataset.cx.split('.'); const on = res[sd].k === ff; x.classList.toggle('calcule', on); x.placeholder = on ? 'calculé' : 'à saisir'; });
    const bl = $('#cxBilan'); if (bl) bl.innerHTML = bilanHtml(res.a, res.b); return;
  }
  if (d.obm) { S.dossier.machine[d.obm] = t.value; save(); oibtMajMiss(); return; }
  if (d.ob) { oibtCur()[d.ob] = t.value; save(); oibtMajMiss(); return; }
  if (d.ol) { const [i, k] = d.ol.split('.'); oibtCur().lignes[+i][k] = t.value.trim(); save(); oibtMajMiss(); return; }
  if (d.rem) { (S.cur.rem ||= {})[d.rem] = t.value; save(); return; }
  if (d.sy) { S.cur.synth[d.sy] = t.type === 'checkbox' ? t.checked : t.value; save(); refreshNav(); return; }
  if (t.id === 'identOk') { S.cur.identOk = t.checked; save(); refreshNav(); }
});
app.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
  e.preventDefault();
  const l = [...app.querySelectorAll('input:not([type=checkbox]):not([type=file]),select,textarea')], i = l.indexOf(e.target);
  const k = cleFocus(l[i + 1]); e.target.blur(); if (k) setTimeout(() => app.querySelector(k)?.focus(), 30);
});
app.addEventListener('change', e => {
  const t = e.target;
  // Valeurs qui changent des calculs ou d'autres questions : nouveau rendu à la sortie du champ
  if (t.dataset.ms || (t.dataset.m && t.tagName === 'INPUT') || (t.dataset.i && t.dataset.k === 'v')) return rerender();
  if (!t.dataset.photo || !t.files.length) return;
  const id = t.dataset.photo, files = [...t.files];
  const une = f => new Promise(ok => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1024 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * k; cv.height = im.height * k; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); ok(cv.toDataURL('image/jpeg', 0.6)); }; im.onerror = () => ok(null); im.src = fr.result; }; fr.readAsDataURL(f); });
  Promise.all(files.map(une)).then(l => { const r = S.cur.rep[id] ||= {}; (r.photos ||= []).push(...l.filter(Boolean)); save(); rerender(); });
});
$('#fileIn').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(txt => {
    try {
      const d = JSON.parse(txt); if (d.format !== 'cta-dossier-machine') throw 0;
      const enCours = d.enCours || null; delete d.enCours;
      const t = newTab(d); t.cur = enCours;
      S.view = t.cur ? 'sommaire' : S.ouvrirPour === 'start' ? 'start' : 'dossier';
      if (S.ouvrirPour === 'start' && !t.cur) t.tmp = true;
      save(); render(); scrollTo(0, 0); toast(t.cur ? 'Intervention en cours reprise' : 'Dossier ouvert');
    }
    catch (er) { toast('Ce fichier n\'est pas un dossier machine CTA.'); }
  });
  e.target.value = '';
});
$('#homeBtn').onclick = () => { S.view = 'home'; S.voir = null; save(); render(); scrollTo(0, 0); };
const outil = v => () => { if (!['fiches', 'fiche', 'calcul'].includes(S.view)) S.retour = S.view; S.view = v; save(); render(); scrollTo(0, 0); };
$('#secuBtn').onclick = outil('fiches');
$('#calcBtn').onclick = outil('calcul');

function render() {
  if (!S.dossier && !['home', 'source', 'fiches', 'fiche', 'calcul'].includes(S.view)) S.view = 'home';
  if (!S.cur && ['sommaire', 'section'].includes(S.view)) S.view = 'dossier';
  ({ home: vHome, source: vSource, oibt: vOibt, oibtDoc: vOibtDoc, fiches: vFiches, fiche: vFiche, calcul: vCalcul, dossier: vDossier, machine: vMachine, start: vStart, sommaire: vSommaire, section: vSection, protocole: vProtocole }[S.view] || vHome)();
  // Bandeau permanent : type d'intervention visible d'un coup d'œil
  const bd = $('#bandeau'), on = S.cur && S.voir == null && ['sommaire', 'section', 'protocole'].includes(S.view);
  bd.hidden = !on;
  if (on) { const m = S.dossier.machine; bd.className = 'bandeau ' + S.cur.type; bd.innerHTML = `<b>${S.cur.type === 'MES' ? 'MISE EN SERVICE' : "SERVICE D'ENTRETIEN"}</b><span>N° ASS ${esc(m.ass || '–')}${m.clientFinal || m.client ? ' · ' + esc(m.clientFinal || m.client) : ''}</span>`; }
  couleurs();
}

// Démarrage : état sauvegardé sur l'appareil (et dans l'aperçu Claude)
const start = async data => { if (data?.S) { await DB.open(); S = attach(data.S); } else await load(); render(); window.claude?.hot?.snapshot?.(() => ({ S })); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});

// Hors ligne : service worker (ignoré là où il n'est pas permis)
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

/* Protocole OIBT : liste des travaux effectués / procès-verbal de première vérification
   pour le porteur de l'autorisation de raccordement (OIBT art. 15 et art. 25 al. 2).
   L'outil consigne les mesures et constats du porteur. Il ne juge jamais la conformité à sa place. */
(function () {
  const COLS = [
    // id, en-tête court, unité / précision, type : t = texte, n = mesure (valeur ou « n.a. »), c = constat (ok / n.a.)
    ['rep', 'Repère', 'n° / groupe', 't'],
    ['desc', 'Lieu et description des travaux ou de l\'installation (désignation)', 'quoi ? où ?', 't'],
    ['type', 'Organe de protection : type / caractéristique', 'ex. LS, fusible', 't'],
    ['carac', 'Organe de protection : caractéristique', 'B, C, D', 't'],
    ['inA', 'Organe de protection : protection magnétique, IN', 'A', 'n'],
    ['therm', 'Organe de protection : protection thermique, IN', 'A', 'n'],
    ['vis', 'Examen visuel', 'ok / n.a.', 'c'],
    ['fonc', 'Essais fonctionnels', 'ok / n.a.', 'c'],
    ['rpe', 'Conducteur PE : RPE / RLOW', 'Ω ou ok', 'pe'],
    ['riso', 'Résistance d\'isolement Riso', 'MΩ', 'n'],
    ['idiff', 'IDiff / Ifuite', 'mA', 'n'],
    ['iccPE', 'Icc L-PE fin', 'A', 'n'],
    ['iccN', 'Icc L-N fin', 'A', 'n'],
    ['ddrIn', 'DDR : IN', 'A', 'n'],
    ['idn', 'DDR : IΔN', 'mA', 'n'],
    ['t', 'DDR : temps de déclenchement', 'ms', 'n'],
    ['champ', 'Champ tournant', 'ok / n.a.', 'c'],
    ['u', 'Tension', 'V', 'n'],
  ];
  const ENTREPRISE = 'CTA AG'; // toujours (Yann, 22.12.2026)
  const ENTETE = [
    ['porteur', 'Porteur de l\'autorisation (nom, prénom)'],
    ['empl', 'Emplacement / partie concernée (ex. toiture, local technique)'], ['periode', 'Date ou période des travaux'],
    ['instr', 'Instruments de mesure utilisés (marque, type, n°)'],
  ];
  const MEMO = ['instr']; // repris d'un protocole à l'autre sur cet appareil
  const memo = () => { try { return JSON.parse(localStorage.getItem('cta-oibt-memo') || '{}'); } catch (e) { return {}; } };
  const okVal = (c, v) => { v = String(v ?? '').trim(); if (c[3] === 'pe' && /^ok$/i.test(v)) return true; return c[3] === 't' ? !!v : c[3] === 'c' ? v === 'ok' || v === 'n.a.' : /^n\.?a\.?$/i.test(v) || num(v.replace(/^[<>≥≤]\s*/, '')) != null; }; // « >500 » accepté (affichage des testeurs)

  window.oibtCur = function () {
    const d = S.dossier; if (!d) return null;
    if (!d.oibtCur) {
      const m = d.machine, mm = memo();
      d.oibtCur = { type: '', porteur: '', instr: mm.instr || '',
        empl: m.objet || '', periode: fmtDate(new Date().toISOString().slice(0, 10)), date: new Date().toISOString().slice(0, 10),
        lignes: [{}], nomSig: mm.porteur || '' };
    }
    return d.oibtCur;
  };
  window.oibtManque = function (o) {
    const miss = [];
    if (!o.type) miss.push('Type : vérification initiale ou essais après réparation');
    if (S.dossier.oibtSeul) for (const [id, t] of [['ass', 'N° ASS'], ['clientFinal', 'Client final'], ['adresse', 'Adresse de l\'installation']]) if (!String(S.dossier.machine[id] ?? '').trim()) miss.push(t);
    for (const [id, t] of ENTETE) if (!String(o[id] ?? '').trim()) miss.push(t);
    if (!o.sig) miss.push('Signature du porteur de l\'autorisation');
    o.lignes.forEach((l, i) => { const k = COLS.filter(c => !okVal(c, l[c[0]])).length; if (k) miss.push(`Ligne ${i + 1} : ${k} case${k > 1 ? 's' : ''} à remplir (valeur ou « n.a. »)`); });
    return miss;
  };
  const missHtml = miss => miss.length ? `<div class="calc"><b>Encore à remplir :</b><ul class="points">${miss.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  const majMiss = () => { const miss = oibtManque(oibtCur()), el = $('#obMiss'), g = app.querySelector('[data-a="obDoc"]'); if (el) el.innerHTML = missHtml(miss); if (g) g.textContent = 'Voir le protocole' + (miss.length ? ` (${miss.length})` : ''); };
  window.oibtMajMiss = majMiss;
  window.vOibt = function () {
    const o = oibtCur(), m = S.dossier.machine;
    let h = `<h1>Protocole OIBT</h1><p class="lead">Liste des travaux effectués et procès-verbal de première vérification, par le porteur de l'autorisation de raccordement (OIBT art. 15 et 25). Tu saisis tes constats et tes mesures : l'outil ne juge pas la conformité. Pour une mesure sans objet, écris « n.a. ».</p>
    <p class="small muted">N° ASS ${esc(m.ass || '–')} · ${esc(m.clientFinal || m.client || '')}</p>
    <label class="f">Type de contrôle</label><div class="seg">${[['initiale', 'Vérification initiale'], ['reparation', 'Essais après réparation']].map(([k, l]) => `<button class="x${o.type === k ? ' on' : ''}" data-obt="${k}">${l}</button>`).join('')}</div>`;
    if (S.dossier.oibtSeul) for (const [id, t] of [['ass', 'N° ASS'], ['clientFinal', 'Client final'], ['adresse', 'Adresse de l\'installation']]) h += `<label class="f" for="obm_${id}">${t}</label><input id="obm_${id}" data-obm="${id}" data-req="txt" value="${esc(m[id] ?? '')}">`;
    if (!S.dossier.oibtSeul) h += `<p class="small muted">Adresse de l'installation (dossier machine) : ${esc(m.adresse || '–')}</p>`;
    for (const [id, t] of ENTETE) h += `<label class="f" for="ob_${id}">${t}</label><input id="ob_${id}" data-ob="${id}" data-req="txt" value="${esc(o[id] ?? '')}">`;
    o.lignes.forEach((l, i) => {
      h += `<div class="card"><h3>Ligne ${i + 1}</h3>`;
      for (const c of COLS) {
        const id = `ol_${i}_${c[0]}`, v = l[c[0]] ?? '';
        h += `<label class="f" for="${id}">${c[1]} <small>(${c[2]})</small></label>`;
        h += c[3] === 'c' ? `<select id="${id}" data-ol="${i}.${c[0]}" data-req="txt"><option value="">Choisir…</option>${['ok', 'n.a.'].map(x => `<option${v === x ? ' selected' : ''}>${x}</option>`).join('')}</select>`
          : `<input id="${id}" data-ol="${i}.${c[0]}" data-req="txt" value="${esc(v)}" ${c[3] === 'n' ? 'inputmode="decimal" placeholder="valeur, >valeur ou n.a."' : c[3] === 'pe' ? 'placeholder="valeur, ok ou n.a."' : ''}>`;
      }
      if (o.lignes.length > 1) h += `<button class="del" data-a="obDel" data-i="${i}" style="margin-top:8px">🗑 Supprimer la ligne</button>`;
      h += `</div>`;
    });
    h += `<button class="btn" data-a="obAdd"><b>+ Ajouter une ligne</b><small>Un circuit ou un composant par ligne</small></button>
    <label class="f">Signature du porteur de l'autorisation</label><canvas class="sig" data-sig="sig"></canvas><button class="noprint" data-clearob="1" style="margin-top:4px">Effacer</button>`;
    const miss = oibtManque(o);
    h += `<div id="obMiss">${missHtml(miss)}</div>`;
    h += `<div class="nav"><button data-a="obRetour">Retour</button><button class="go" data-a="obDoc">Voir le protocole${miss.length ? ` (${miss.length})` : ''}</button></div>
    <p class="small muted">Base : OIBT (RS 734.27, état le 31.10.2025) art. 15 (autorisation de raccordement) et art. 25 (annonce préalable au gestionnaire de réseau, première vérification ou contrôle, procès-verbal signé et conservé, liste des travaux, remise au propriétaire) ; contenu des mesures selon la directive ESTI sur l'examen art. 15 (01.07.2024, état 01.03.2025) et SN 411000 (NIBT) ; mise en page selon le modèle « Liste des travaux effectués » de l'ESTI.</p>`;
    app.innerHTML = h; couleurs(); initSig(o, majMiss);
  };
  // Document : formulaire d'origine en fond (assets/oibt-fond.png), valeurs placées en mm. 7 lignes par page.
  const COLX = { rep: [8.04, 23.71], desc: [23.71, 101.6], type: [101.6, 117.18], mt: [117.18, 132.76], vf: [132.76, 148.34], rpe: [148.34, 163.91], riso: [163.91, 179.49], idiff: [179.49, 195.07], iccPE: [195.07, 210.65], iccN: [210.65, 226.23], ddr: [226.23, 241.81], t: [241.81, 257.39], cu: [257.39, 272.97], par: [272.97, 288.46] };
  const ROWY = [70.53, 81.53, 92.37, 103.38, 114.22, 125.22, 136.06, 147.07];
  const box = (x0, y0, x1, y1, txt, cls = '') => `<div class="obv ${cls}" style="left:${x0}mm;top:${y0}mm;width:${x1 - x0}mm;height:${y1 - y0}mm"><span>${txt}</span></div>`;
  const croix = (cx, cy) => box(cx - 2.5, cy - 2.5, cx + 2.5, cy + 2.5, '✕', 'x');
  const chk = (v, cy) => v === 'ok' ? croix(140.55, cy) : v ? box(142.9, cy - 2.5, 148.2, cy + 2.5, esc(v), 'na') : '';
  window.vOibtDoc = function () {
    const o = oibtCur(), m = S.dossier.machine, miss = oibtManque(o), x = v => esc(v ?? '');
    const pages = []; for (let i = 0; i < o.lignes.length; i += 7) pages.push(o.lignes.slice(i, i + 7));
    const objet = [m.adresse, o.empl ?? o.objet, o.periode].filter(Boolean).map(x).join(' · ');
    let h = miss.length ? `<div class="alert noprint">Protocole incomplet : ${miss.length} élément(s) à remplir. Brouillon seulement.</div>` : '';
    h += `<div class="obdoc">` + pages.map((L, p) => {
      let g = `<div class="obpage"><img class="obfond" src="assets/oibt-fond.png" alt="">`;
      if (o.type === 'initiale') g += croix(41.5, 21.7); if (o.type === 'reparation') g += croix(104.5, 21.7);
      g += box(187.6, 19.5, 288.5, 23.8, 'CTA AG', 'l') + box(187.6, 26.5, 288.5, 30.8, x(o.porteur), 'l') + box(187.6, 33.4, 288.5, 37.7, x(m.ass), 'l') + box(187.6, 40.4, 288.5, 44.7, `${p + 1} / ${pages.length}`, 'l');
      g += box(62.9, 30.5, 140.3, 37.7, objet, 'l b') + box(62.9, 38.4, 140.3, 44.7, x(o.instr), 'l b');
      L.forEach((l, i) => {
        const y0 = ROWY[i], y1 = ROWY[i + 1], ym = (y0 + y1) / 2, plein = (k, v, c = '') => box(COLX[k][0], y0, COLX[k][1], y1, x(v), c);
        const haut = (k, v) => box(COLX[k][0], y0, COLX[k][1], ym, x(v)), bas = (k, v) => box(COLX[k][0], ym, COLX[k][1], y1, x(v));
        g += plein('rep', l.rep) + plein('desc', l.desc, 'l d') + haut('type', l.type) + bas('type', l.carac) + haut('mt', l.inA) + bas('mt', l.therm);
        g += chk(l.vis, (y0 + ym) / 2) + chk(l.fonc, (ym + y1) / 2);
        g += plein('rpe', l.rpe) + plein('riso', l.riso) + plein('idiff', l.idiff) + plein('iccPE', l.iccPE) + plein('iccN', l.iccN);
        g += haut('ddr', l.ddrIn) + bas('ddr', l.idn) + plein('t', l.t) + haut('cu', l.champ) + bas('cu', l.u);
        g += box(COLX.par[0], y0, COLX.par[1], ym, `${x(initiales(o.porteur).replace(/ /g, ''))} ${fmtDate(o.date).replace(/\.(\d{2})(\d{2})$/, '.$2')}`, 'p');
      });
      g += croix(106.0, 172.6) + box(9.5, 175, 98, 180.5, x(o.porteur), 'l');
      g += box(32, 184.8, 52, 189, fmtDate(o.date), 'l');
      if (o.sig) g += `<img class="obsig" src="${o.sig}" alt="Signature" style="left:54mm;top:181mm;height:8mm;max-width:44mm">`;
      return g + `</div>`;
    }).join('') + `</div>`;
    h += `<div class="nav"><button data-a="oibt">Modifier</button><button class="go" data-a="obPrint">Générer le PDF</button></div>`;
    app.innerHTML = h;
    // Texte trop long : on réduit la police jusqu'à 5 pt ; au-delà, on prévient (rien n'est coupé en silence)
    const trop = [];
    app.querySelectorAll('.obv').forEach(e => { let f = parseFloat(getComputedStyle(e).fontSize); const sp = e.firstChild;
      while ((sp.scrollHeight > e.clientHeight + 0.5 || sp.scrollWidth > e.clientWidth + 0.5) && f > 6.7) { f -= 0.4; e.style.fontSize = f + 'px'; e.style.lineHeight = '1.05'; }
      if (sp.scrollHeight > e.clientHeight + 0.5 || sp.scrollWidth > e.clientWidth + 0.5) trop.push(e.textContent.slice(0, 40)); });
    if (trop.length) app.insertAdjacentHTML('afterbegin', `<div class="alert noprint">Texte trop long pour sa case, même en petits caractères : ${trop.map(t => `« ${esc(t)}… »`).join(', ')}. Raccourcis-le (bouton Modifier).</div>`);
    const fit = () => { const w = app.querySelector('.obdoc')?.clientWidth || app.clientWidth, px = 297 * 96 / 25.4; app.querySelectorAll('.obpage').forEach(e => { e.style.zoom = Math.min(1, w / px); }); };
    fit(); addEventListener('resize', fit, { once: true });
  };
  const initiales = n => String(n || '').trim().split(/[\s-]+/).filter(Boolean).map(w => w[0].toUpperCase() + '.').join(' ');
  window.nomOibt = o => `${String(o.date).replace(/-/g, '').slice(2)}_ASS_${partNom(S.dossier.machine.ass, 'sans-numero')}_${partNom(S.dossier.machine.clientFinal, 'client-final')}_Prot-OIBT`;
  window.oibtMemo = function (o) { const mm = memo(); for (const k of MEMO) if (o[k]) mm[k] = o[k]; try { localStorage.setItem('cta-oibt-memo', JSON.stringify(mm)); } catch (e) {} };
})();
}
