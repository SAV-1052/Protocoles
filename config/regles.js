/* Règles, seuils et textes fixes de l'outil.
   Fichier de configuration : modifiable sans programmer (garder la syntaxe : virgules, guillemets). */
window.CFG = window.CFG || {};
window.CFG.regles = {
  // Tolérances des mesures (alertes affichées au technicien et reprises dans la synthèse)
  surchauffe: { min: 4, max: 8, ref: "Protocole CTA V9" },          // K
  sousRefroidissement: { min: 4, max: 8, ref: "Protocole CTA V9" }, // K
  enclenchementsMaxParHeure: 4,
  desequilibrePhasesMaxPct: 10, // écart max entre phases, en % de la moyenne (valeur provisoire)
  desequilibreTensionMaxPct: 2,
  pressionAtmospherique: 1.013, // bar, pour convertir les lectures relatives du manomètre

  // Charges "sans risque d'emplacement" par circuit (suissetec HEIZ241, tab. 2)
  sansRisqueKg: { A3: 0.15, A2L: 1.8 },
  // Limite entre les deux checklists CTA A3 intérieur
  limiteA3InterieurKg: 4.9,
  // N° de vignette obligatoire au-delà de cette charge totale (kg) — validé CTA 21.12.2026
  vignetteKg: 3,

  // Sécurité antigel : la consigne doit être au moins à cette marge au-dessus du point de gel du fluide
  antigel: {
    margeEauK: 2,      // eau : consigne ≥ 0 °C + 2 K
    margeMelangeK: 5,  // glycol, éthanol, autre fluide de synthèse : consigne ≥ protection mesurée + 5 K
    ecartTheoriqueK: 3 // alerte si la protection mesurée est plus de 3 K au-dessus de la valeur théorique
  },
  // Point de gel théorique (°C) selon la concentration en volume (%) — valeurs indicatives, à recouper avec la fiche du produit
  pointGel: {
    "Propylène glycol": [[0, 0], [10, -3], [20, -8], [25, -10], [30, -13], [35, -17], [40, -21], [45, -26], [50, -33]],
    "Éthylène glycol":  [[0, 0], [10, -4], [20, -9], [25, -12], [30, -16], [35, -20], [40, -25], [45, -30], [50, -37]],
    "Éthanol":          [[0, 0], [10, -4], [20, -9], [30, -15], [40, -23], [50, -31]]
  },

  // Vidange d'huile (heures depuis la dernière vidange), selon le type de compresseur
  vidangeHeures: { "Bitzer Vis": 8000, "Copeland Scroll": 12000, "Bock Pistons": 10000 }, // clé = "marque type"
  // Soupapes de sécurité : remplacement (CFST 6516, plus strict que les 5 ans de l'EN 378-4 D.6)
  soupapesAns: 4,
  // Contrôle d'étanchéité sans exigence du fabricant (EN 378-4 annexe D.5.2, systèmes non hermétiques)
  etancheite: [
    { minKg: 300, mois: 3 },
    { minKg: 30, mois: 6 },
    { minKg: 3, mois: 12 }
  ],
  // Détecteurs de gaz (T 023 / DGUV 213-057)
  detecteur: { fonctionnelMois: 4, systemeMois: 12, visuelMois: 1 },
  // Seuils détecteur
  detecteurMaxPctLFL: 25,          // SN EN 378-3 § 9.3.1
  suissetecVentilPctLFL: 10,       // recommandation suissetec
  suissetecArretPctLFL: 20,        // recommandation suissetec
  zeroSmart3G: { min: 120, max: 511 },
  // Zone à risque autour de la sortie d'air d'une enceinte ventilée (checklist CTA A3)
  zoneSortieEnceinteM: 3,
  // Visite suivante : réponses de la dernière intervention reprises (en orange, « à confirmer » par le technicien).
  // Jamais repris : points Conforme / Non conforme, mesures, photos, signatures, valeurs mesurées.
  reprise: {
    ids: ["mp_pose", "dg_fourn", "dg_ent", "dg_entContact", "dg_type", "dg_serie", "dg_alarme1", "dg_alarme2"],
    prefixes: ["rg_"],                // toute la régulation (sauf les points Conforme / Non conforme)
    circuits: ["fluide", "conc", "condMin", "gel", "pompe", "pSig", "pPil", "v3v", "vSig", "vPil", "vCons", "vDeg"] // circuits d'eau : <échangeur>_<champ>
  },

  // Textes imprimés dans le protocole
  textes: {
    perimetre: "CTA intervient en qualité de fournisseur de la machine. Les remarques portant sur l'installation sont des recommandations fondées sur la SN EN 378 et la notice technique suissetec ; leur mise en conformité relève de l'installateur et de l'exploitant.",
    priseConnaissance: "Le client / l'installateur confirme avoir pris connaissance des constats et recommandations de ce protocole.",
    entete: "CTA — Service après-vente, succursale de Lausanne",
    urgence: "Service 24/7 : numéro sur l'autocollant CTA de la machine"
  }
};

// Listes de choix (modifiables)
window.CFG.listes = {
  fonctions: ["PAC", "PEG", "PAC + PEG (réversible)"],
  types: ["Air-eau", "Eau-eau"],
  emplacements: [
    { id: "ext", nom: "À l'extérieur" },
    { id: "local", nom: "À l'intérieur, local technique" },
    { id: "enceinte", nom: "À l'intérieur, dans une enceinte ventilée" },
    { id: "sdm", nom: "Salle des machines (selon SN EN 378-3 § 5)" }
  ],
  // Catégories d'accès SN EN 378-1 tableau 4
  acces: [
    { id: "a", nom: "Général : habitations, écoles, commerces, lieux publics" },
    { id: "b", nom: "Surveillé : bureaux, ateliers, laboratoires (personnes informées)" },
    { id: "c", nom: "Autorisé : réservé au personnel autorisé (local ou toiture fermés à clé)" }
  ],
  marquesCompresseur: ["Bitzer", "Copeland", "Bock", "Danfoss", "Turbocor", "Autre"],
  typesCompresseur: ["Scroll", "Vis", "Pistons", "Centrifuge (paliers magnétiques)", "Rotatif", "Autre"],
  modesConsigne: ["Locale sur la machine", "Double point de consigne", "Glissement"],
  fluidesEau: ["Eau", "Propylène glycol", "Éthylène glycol", "Éthanol", "Autre"],
  signaux: ["0-10 V", "4-20 mA", "Contact sec (TOR)", "24 V (TOR)", "230 V (TOR)", "Autre"],
  pilotage: ["Machine", "MCR", "Autre"],
  supervision: ["Aucune", "Modbus RS485", "Modbus TCP/IP", "BACnet IP", "BACnet MS/TP", "Autre"],
  // Responsables d'un point non conforme : les noms viennent des intervenants du dossier
  responsables: [["inst", "Installateur"], ["mcr", "Entreprise MCR"], ["elec", "Électricien"], ["client", "Exploitant / client"], ["cta", "CTA"]],
  techniciens: [] // à remplir : ["Prénom Nom", ...] ; vide = saisie libre
};
