/* Schémas de principe affichés selon la situation (emplacement + réfrigérant).
   Dessins simples en SVG, sans fichier externe : ils fonctionnent hors ligne et s'impriment dans le protocole.
   Les cotes viennent du dossier (rayon de zone du fabricant, volume du local, débit calculé). */
window.SCHEMA = function (c, d) {
  const f = v => (v == null || !isFinite(v)) ? '–' : (Math.round(v * 100) / 100).toLocaleString('fr-CH');
  const svg = (label, body) => `<svg class="schema" viewBox="0 0 340 230" role="img" aria-label="${label}" font-family="system-ui,sans-serif" font-size="11">
    <rect width="340" height="230" fill="#fff"/>${body}</svg>`;
  const machine = (x, y, t) => `<rect x="${x}" y="${y}" width="46" height="28" rx="3" fill="#111"/><text x="${x + 23}" y="${y + 18}" fill="#fff" text-anchor="middle" font-weight="700">${t}</text>`;
  const croix = (x, y) => `<path d="M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10" stroke="#b3001b" stroke-width="2.4"/>`;
  const nomM = c.pac && !c.peg ? 'PAC' : c.peg && !c.pac ? 'PEG' : 'Machine';
  let h = '', regles = [];

  if (c.ext && (c.A2L || c.A3) && !c.sansRisque) {
    const R = d.zoneR ? `R = ${f(d.zoneR)} m` : 'R selon fabricant';
    h = svg('Zone de protection autour de la machine extérieure', `
      <rect x="10" y="10" width="320" height="44" fill="#d3d5d9"/><text x="18" y="36" fill="#111">Bâtiment</text>
      <circle cx="170" cy="132" r="82" fill="#ff4f00" fill-opacity=".12" stroke="#ff4f00" stroke-width="1.6" stroke-dasharray="6 4"/>
      <rect x="146" y="48" width="44" height="6" fill="#5c9fd6"/>${croix(168, 66)}<text x="196" y="70" fill="#b3001b">fenêtre, porte, saut-de-loup</text>
      <circle cx="108" cy="160" r="5" fill="#ffd400" stroke="#111"/>${croix(108, 176)}<text x="14" y="194" fill="#b3001b">prise, lampe, regard</text>
      ${machine(147, 118, nomM)}
      <line x1="193" y1="132" x2="252" y2="132" stroke="#ff4f00" stroke-width="1.6"/><text x="200" y="126" fill="#b34700" font-weight="700">${R}</text>
      <line x1="10" y1="222" x2="330" y2="222" stroke="#5c6066" stroke-dasharray="3 3"/><text x="330" y="216" text-anchor="end" fill="#5c6066">limite de parcelle, trottoir</text>`);
    regles = [
      `Zone de protection : ${d.zoneR ? `rayon de ${f(d.zoneR)} m` : 'rayon indiqué par le fabricant'} autour de la machine.`,
      'Dans la zone : aucune ouverture du bâtiment (fenêtre, porte, saut-de-loup, ventilation, regard, grille, descente d\'eau).',
      'Dans la zone : aucune source d\'inflammation (prise, lampe, interrupteur, boîte de dérivation, surface > 300 °C).',
      'La zone ne dépasse pas la parcelle, le trottoir ni l\'espace public.',
      'Pas de cuvette ni de fosse : le gaz, plus lourd que l\'air, doit pouvoir s\'écouler.'
    ];
  } else if (c.local) {
    h = svg('Machine dans un local technique', `
      <rect x="20" y="22" width="300" height="170" fill="#f4f4f5" stroke="#111" stroke-width="3"/>
      <text x="170" y="16" text-anchor="middle" fill="#111">${d.vol ? `${f(d.L)} × ${f(d.l)} × ${f(d.h)} m = ${f(d.vol)} m³` : 'Volume du local : dimensions à saisir'}</text>
      ${machine(50, 160, nomM)}
      ${c.inflammable || c.det ? `<circle cx="140" cy="182" r="7" fill="#ff4f00" stroke="#111"/><text x="152" y="186" fill="#111">détecteur au point bas</text>` : ''}
      <rect x="300" y="120" width="20" height="72" fill="#fff" stroke="#111"/><text x="296" y="114" text-anchor="end" fill="#111">porte</text>
      <text x="170" y="70" text-anchor="middle" fill="#b34700" font-weight="700" font-size="13">Charge max admise : ${d.max === Infinity ? 'pas de limite' : d.max != null ? f(d.max) + ' kg par circuit' : '–'}</text>
      <text x="170" y="88" text-anchor="middle" fill="#5c6066">calcul SN EN 378-1 annexe C (local = espace occupé)</text>`);
    regles = ['La charge admise dépend du volume du local : l\'outil la calcule à partir des dimensions saisies.'];
    if (c.inflammable) regles.push('Local technique sans séjour de personnes ; panneaux d\'interdiction de flamme sur la porte.');
  } else if (c.enceinte) {
    h = svg('Machine dans une enceinte ventilée', `
      <rect x="20" y="30" width="230" height="170" fill="#f4f4f5" stroke="#111" stroke-width="3"/><text x="28" y="48" fill="#111">Local (≥ 10 × volume de l'enceinte)</text>
      <rect x="44" y="120" width="96" height="64" fill="none" stroke="#111" stroke-dasharray="5 3"/><text x="48" y="116" fill="#111">enceinte</text>
      ${machine(66, 146, nomM)}
      <path d="M140 132H262" stroke="#5c6066" stroke-width="8"/><path d="M262 132l12 0" stroke="#5c6066" stroke-width="8"/>
      <circle cx="280" cy="132" r="46" fill="#ff4f00" fill-opacity=".12" stroke="#ff4f00" stroke-dasharray="6 4"/>
      <text x="280" y="196" text-anchor="middle" fill="#b34700" font-weight="700">zone 3 m au rejet</text>
      <text x="250" y="24" fill="#111">Extérieur →</text>`);
    regles = ['Conduit de ventilation selon la notice (section, coudes, longueur) avec rejet à l\'extérieur.',
      'Autour du rejet : zone de 3 m sans ouverture ni source d\'inflammation.',
      'Volume du local au moins 10 fois celui de l\'enceinte, arrivée d\'air neuf assurée.'];
  } else if (c.sdm) {
    h = svg('Salle des machines', `
      <rect x="20" y="22" width="250" height="176" fill="#f4f4f5" stroke="#111" stroke-width="3"/><text x="28" y="40" fill="#111">Salle des machines</text>
      ${machine(60, 150, nomM)}
      <rect x="120" y="190" width="44" height="10" fill="#fff" stroke="#111"/><text x="142" y="218" text-anchor="middle" fill="#111">porte (s'ouvre vers l'extérieur)</text>
      <circle cx="108" cy="186" r="6" fill="#b3001b"/><circle cx="178" cy="210" r="6" fill="#b3001b"/><text x="186" y="214" fill="#b3001b">arrêt d'urgence</text>
      <circle cx="210" cy="186" r="6" fill="#ff4f00" stroke="#111"/><text x="200" y="174" text-anchor="end" fill="#111">détecteur</text>
      <rect x="262" y="60" width="16" height="30" fill="#5c6066"/><path d="M280 75h24m-8-6l8 6-8 6" stroke="#111" stroke-width="2" fill="none"/>
      <circle cx="292" cy="75" r="40" fill="none" stroke="#ff4f00" stroke-dasharray="6 4"/>
      <text x="292" y="132" text-anchor="middle" fill="#b34700" font-weight="700">≥ 2 m des fenêtres</text>
      <text x="200" y="104" text-anchor="end" fill="#111">ventilation d'urgence ${d.q ? '≥ ' + Math.round(d.q) + ' m³/h' : ''}</text>`);
    regles = ['Deux arrêts d\'urgence : un dehors près de la porte, un dans la salle.',
      `Ventilation d'urgence mécanique vers l'extérieur${d.q ? `, au moins ${Math.round(d.q)} m³/h` : ''}, deux commandes.`,
      'Ouvertures vers l\'extérieur à 2 m au moins des fenêtres, sorties de secours et prises d\'air.',
      'Détecteur au point bas (au point haut pour l\'ammoniac).'];
  }
  if (!h) return '';
  return `<figure class="schemaFig">${h}<figcaption><ul>${regles.map(r => `<li>${r}</li>`).join('')}</ul><span class="small muted">Schéma de principe. Les distances exactes sont celles du fabricant.</span></figcaption></figure>`;
};
