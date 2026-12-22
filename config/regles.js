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
  // Point de gel théorique (°C) selon la concentration en volume (%) — valeurs indicatives, recoupées avec les fiches techniques
  // Dow DOWFROST (propylène glycol) et DOWTHERM SR-1 (éthylène glycol) ; la fiche du produit utilisé fait foi
  pointGel: {
    "Propylène glycol": [[0, 0], [10, -3], [20, -8], [25, -10], [30, -13], [35, -17], [40, -21], [45, -26], [50, -33]],
    "Éthylène glycol":  [[0, 0], [10, -4], [20, -9], [25, -12], [30, -16], [35, -20], [40, -25], [45, -30], [50, -37]],
    "Éthanol":          [[0, 0], [10, -4], [20, -9], [30, -15], [40, -23], [50, -31]]
  },

  // Vidange d'huile (heures depuis la dernière vidange), selon le type de compresseur
  vidangeHeures: { "Bitzer Vis": 8000, "Copeland Scroll": 12000, "Bock Pistons": 10000 }, // clé = "marque type"
  // Soupapes de sûreté : contrôle ou remplacement au moins tous les 4 ans (soupapes non aérables, fonction non gênée),
  // tous les 2 ans si collage, bouchage ou corrosion possibles — Directive CFST 6516 (état 1.1.2017) § 7.5 et 8.3
  soupapesAns: 4,
  // Contrôle d'étanchéité (Suisse) : ORRChim annexe 2.10 ch. 3.4 — obligatoire à chaque intervention et entretien pour les
  // fluides appauvrissant la couche d'ozone ou stables dans l'air, dès plus de 3 kg ou plus de 5 t éq. CO2.
  // Intervalles = recommandations de l'OFEV (aide à l'exécution UV-0615, 09.2025, § 3.3), pas une obligation légale.
  orrchim: {
    seuilKg: 3, seuilTeqCO2: 5, annonceMois: 3,
    // Fluides concernés (HFC et mélanges contenant des HFC). Non concernés : R290, R600a, R1270, R744, R717, R1234ze, R1234yf.
    fluides: ["R32", "R454B", "R454C", "R452B", "R455A", "R134a", "R513A", "R410A", "R407C", "R404A", "R449A"],
    surSite: { premierAns: 2, puisAns: 1 },              // installation montée ou complétée sur site
    compact: { premierAns: 6, deuxiemeAns: 4, puisAns: 2 } // appareil compact scellé en usine
  },
  // Détecteurs de gaz : intervalles du fabricant (SN EN 378-3 § 9.3.1, suissetec HEIZ241) — ici ceux de SECON (doc. V1.2, d'après T 023)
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

  // Calcul d'échangeur : propriétés des fluides (cp en kJ/kg·K, ρ en kg/m³) selon la température (°C)
  // Eau : valeurs usuelles des tables de l'eau (IAPWS). Propylène glycol : fiche technique Dow « DOWFROST Heat Transfer Fluid »,
  // tableaux « Saturation Properties » à 30, 40 et 50 % en volume. Éthylène glycol : fiche technique Dow « DOWTHERM SR-1 »,
  // mêmes tableaux. Entre 0 et 30 % : interpolation avec l'eau.
  proprietesFluides: {
    eau: [[0, 4.217, 999.8], [10, 4.192, 999.7], [20, 4.182, 998.2], [30, 4.178, 995.7], [40, 4.179, 992.2], [50, 4.181, 988.0], [60, 4.185, 983.2], [80, 4.197, 971.8]],
    mpg: {
      30: [[-10, 3.821, 1033.71], [40, 3.903, 1019.56], [65, 3.972, 1004.26]],
      40: [[-20, 3.569, 1053.16], [10, 3.668, 1042.14], [40, 3.768, 1026.49], [65, 3.850, 1009.90]],
      50: [[-30, 3.339, 1064.83], [-20, 3.378, 1061.71], [10, 3.493, 1049.25], [40, 3.609, 1032.17], [65, 3.706, 1014.40]]
    },
    meg: {
      30: [[-10, 3.562, 1055.47], [10, 3.619, 1049.91], [40, 3.704, 1037.92], [65, 3.775, 1024.59]],
      40: [[-20, 3.336, 1073.23], [10, 3.436, 1064.73], [40, 3.537, 1051.85], [65, 3.621, 1037.76]],
      50: [[-30, 3.090, 1090.31], [-20, 3.129, 1088.15], [10, 3.245, 1078.72], [40, 3.361, 1064.91], [65, 3.457, 1050.05]]
    }
  },

  // Calcul d'échangeur primaire / secondaire : seuils d'alerte INDICATIFS (pas de norme) — la valeur de conception du fabricant fait foi
  // Échangeur ECS, valeurs de référence « passe-partout » pour une tendance (ordres de grandeur indicatifs, sans source normative, non validés par CTA ; à ajuster) :
  // plaques choisies au plus juste (pincement 3 K) ; serpentin : U ≈ 0,4 kW/m²·K (ordre de grandeur pour un
  // serpentin eau/eau dans un boiler, convection naturelle côté boiler). Les ΔT sont saisis (variables, Yann 22.12.2026).
  echangeurEcs: { plaques: { pincementK: 3 }, serpentin: { uKwM2K: 0.4 } },
  echangeur: { ecartBilanPct: 10, pincementMinK: 0.5, pincementMaxK: 3, dTMinK: 3, dTMaxK: 8 }, // ΔT 3 à 8 K et écart 10 % : seuils indicatifs validés par CTA (Yann, 22.12.2026) // pincement : 2 à 3 K OK, au-dessus vigilance (CTA, Yann 22.12.2026)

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
