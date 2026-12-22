/* Fiches sécurité — onglet « Sécurité » de l'application (lisible hors ligne).
   Modifiable sans programmation : chaque fiche = titre, chiffres clés, points à retenir, sources.
   Règle : toute valeur doit avoir une source précise ; ce qui n'a pas pu être vérifié va dans « aVerifier ».
   Sources consultées (22.12.2026) : Suva 66139 (déc. 2025), directive CFST 6516 (état 1.1.2017), SN EN 378-1:2016+A1:2020, SN EN 378-3:2016, notice technique suissetec HEIZ241 (déc. 2024)
   et ses check-lists, OFEV aide à l'exécution UV-0615 (09.2025), documents SECON « Maintenance des capteurs de gaz V1.2 ». */
window.CFG = window.CFG || {};
window.CFG.fiches = [
  {
    id: 'classes', titre: 'Classes de réfrigérants', resume: 'Ce que veulent dire A1, A2L, A3, B2L…',
    chiffres: [['A / B', 'toxicité : A faible, B plus élevée'], ['1 · 2L · 2 · 3', 'inflammabilité : de « non inflammable » à « hautement inflammable »']],
    points: [
      'La lettre indique la toxicité : A = faiblement toxique, B = toxique (ex. R717 ammoniac, classe B2L).',
      'Le chiffre indique l\'inflammabilité : 1 = non inflammable (R744 CO₂, R134a, R410A, R513A) ; 2L = légèrement inflammable, combustion lente (R32, R454B, R1234yf, R1234ze) ; 3 = hautement inflammable (R290 propane, R600a isobutane, R1270 propène).',
      'La LIE (limite inférieure d\'explosivité, LFL en anglais) est la plus petite concentration dans l\'air qui peut s\'enflammer : 0,038 kg/m³ pour le R290, 0,307 kg/m³ pour le R32.',
      'La classe fixe les règles d\'emplacement, la charge maximale et la détection. Dans l\'outil, elle est déduite automatiquement du réfrigérant choisi.'
    ],
    sources: ['SN EN 378-1:2016+A1:2020, § 5.2 et annexe E (classes selon ISO 817)', 'suissetec HEIZ241 (déc. 2024), p. 3, tab. 1 (LIE)']
  },
  {
    id: 'a3ext', titre: 'R290 et A3 à l\'extérieur', resume: 'Zone à risque, sources d\'inflammation, ouvertures',
    chiffres: [['0,15 kg', 'en dessous, pas d\'exigence d\'emplacement (hors notice fabricant)'], ['> 1,5 kg', 'directive CFST 6517 : travaux réservés au personnel qualifié gaz liquéfiés'], ['> 300 °C', 'une surface plus chaude est une source d\'inflammation']],
    points: [
      'La zone à risque est donnée par le fabricant. Elle ne doit pas dépasser la limite de la parcelle ni les espaces publics (trottoir, route).',
      'Pas dans la zone : portes, fenêtres, sauts-de-loup, fenêtres de toits plats, bouches de ventilation, regards, entrées de canalisation, puits, descentes d\'eaux de toiture, paratonnerres.',
      'Aucune source d\'inflammation dans la zone : flammes, prises, lampes, interrupteurs, branchements électriques, outils à étincelles, véhicules.',
      'Pas dans une cavité ou une fosse : le propane est plus lourd que l\'air et doit pouvoir se disperser.',
      'Passages de conduites dans le bâtiment étanches au gaz, liaison équipotentielle, panneaux d\'avertissement posés.'
    ],
    sources: ['suissetec HEIZ241 (déc. 2024), p. 3 à 5', 'Check-list suissetec A3 < 5 kg, emplacement à l\'extérieur']
  },
  {
    id: 'interieur', titre: 'A3 / A2L à l\'intérieur : enceinte ventilée', resume: 'Enceinte, gaine, détection 10 % / 20 % LIE',
    chiffres: [['10 ×', 'volume net du local ≥ 10 fois celui de l\'enceinte'], ['10 % LIE', 'détecteur : ventilation (recommandation suissetec)'], ['20 % LIE', 'détecteur : installation hors tension (recommandation suissetec)']],
    points: [
      'Au-delà de 0,15 kg (A3) ou 1,8 kg (A2L) à l\'intérieur, des mesures sont nécessaires : ventilation suffisante, détecteur de gaz, enceinte ventilée selon la SN EN 378.',
      'Gaine d\'extraction : indications du fabricant respectées (section, coudes, perte de charge), classe d\'étanchéité requise, aucun composant ni source d\'inflammation dans la gaine.',
      'L\'air extrait est rejeté à l\'extérieur en lieu sûr : la zone à risque à la sortie doit être respectée.',
      'Toute panne d\'un dispositif de sécurité (ventilation, détecteur) doit être signalée immédiatement ; l\'installation est sécurisée en attendant.',
      'Toute modification ultérieure (électricité, emplacement, usage du local) impose une réévaluation complète.'
    ],
    sources: ['suissetec HEIZ241 (déc. 2024), p. 5 et 6', 'SN EN 378-3:2016, § 9.3.2 (seuil maximal 25 % LFL)']
  },
  {
    id: 'a2l', titre: 'A2L (R32, R454B…) : ce qui change', resume: 'Légèrement inflammable : seuils plus hauts qu\'en A3',
    chiffres: [['1,8 kg', 'en dessous, pas d\'exigence d\'emplacement (R32 : 1,84 kg)'], ['× 1,5', 'charges admises 1,5 fois plus élevées qu\'un A3 de même LIE (combustion lente)'], ['< 25 kg', 'domaine des check-lists suissetec A2L']],
    points: [
      'Un A2L brûle lentement et difficilement, mais il brûle : mêmes principes qu\'en A3 (pas de source d\'inflammation dans la zone, pas d\'accumulation).',
      'Le R32 et la plupart des A2L sont plus lourds que l\'air : ils s\'accumulent au sol et dans les points bas.',
      'Les fluides plus lourds que l\'air peuvent former des poches pauvres en oxygène au niveau bas.',
      'Si la charge dépasse la limite du local : détection, ventilation ou enceinte ventilée selon la SN EN 378.'
    ],
    sources: ['suissetec HEIZ241 (déc. 2024), p. 3 et 4, tab. 2', 'SN EN 378-1:2016+A1:2020, § 5.1.2 (note) et annexe C']
  },
  {
    id: 'charge', titre: 'Charge maximale selon l\'emplacement', resume: 'Classes I à IV, accès a / b / c',
    chiffres: [['m1 = 4 m³ × LIE', 'R290 : 0,15 kg'], ['m2 = 26 m³ × LIE', 'R290 : 0,99 kg'], ['m3 = 130 m³ × LIE', 'R290 : 4,9 kg']],
    points: [
      'Classe d\'emplacement : I = machine dans l\'espace occupé ; II = compresseurs en salle des machines ou à l\'air libre ; III = tout le circuit en salle des machines ou à l\'air libre ; IV = enceinte ventilée.',
      'Catégorie d\'accès : a = général (habitations, écoles, commerces) ; b = surveillé (bureaux, ateliers, personnes informées) ; c = réservé (personnel autorisé, local ou toiture fermés à clé).',
      'Si plusieurs catégories d\'accès se cumulent, la plus sévère s\'applique.',
      'La charge admise dépend de la classe du réfrigérant, de l\'emplacement, de l\'accès et du volume du local. L\'outil la calcule et l\'affiche Conforme ou Non conforme : le technicien n\'a pas à la calculer.'
    ],
    sources: ['SN EN 378-1:2016+A1:2020, § 5.1 (tab. 4), § 5.3 et annexe C (C.2)']
  },
  {
    id: 'sdm', titre: 'Salle des machines', resume: 'Ventilation, arrêts d\'urgence, portes, distances',
    chiffres: [['4 renouv./h', 'ventilation minimale quand la salle est occupée'], ['V = 0,014 × m^2/3', 'ventilation d\'urgence en m³/s (m = charge en kg) ; 15 renouv./h suffisent'], ['2 m', 'distance des ouvertures extérieures aux sorties de secours, fenêtres, portes, bouches d\'air'], ['1 h', 'résistance au feu des portes, murs, plancher et plafond']],
    points: [
      'Ce n\'est ni un espace occupé ni un local de stockage (sauf outils, pièces de rechange et huile des machines installées).',
      'Arrêt d\'urgence du système à l\'extérieur, près de la porte, et un second à l\'intérieur. La ventilation d\'urgence a aussi deux commandes (dedans et dehors).',
      'Portes s\'ouvrant vers l\'extérieur, étanches, à fermeture automatique et anti-panique ; au moins une sortie de secours vers l\'air libre ou un passage de secours.',
      'Flamme nue interdite, sauf brasage ou soudage avec surveillance de la concentration et ventilation, jamais sans surveillance.',
      'A2L et A3 : zones à risque d\'explosion évaluées (EN 60079-10-1) ; surfaces chaudes limitées ; si le détecteur ne voit plus le gaz porte ouverte, la ventilation d\'urgence démarre après 60 s de porte ouverte.',
      'Ventilation naturelle suffisante : deux ouvertures opposées vers l\'extérieur, non obturables, dont une à 10 cm max. du sol, chacune d\'au moins 20 cm² par m² de sol.',
      'Panneaux à l\'entrée : salle des machines, accès interdit aux personnes non autorisées, interdiction de fumer et de flammes nues.'
    ],
    sources: ['SN EN 378-3:2016, § 5.1 à 5.14 et § 10.2', 'Suva 66139 (déc. 2025), § 3.1 et 3.3']
  },
  {
    id: 'detection', titre: 'Détection de gaz', resume: 'Seuils, emplacement, contrôles des capteurs',
    chiffres: [['10 % LIE', 'pré-alarme (max.) : alarme visuelle et sonore, transmission, ventilation d\'urgence'], ['20 % LIE', 'alarme principale (max.) : installation et salle des machines hors tension'], ['1 fois / an', 'au minimum : contrôle et étalonnage de la détection, du ventilateur et des alarmes'], ['≤ 30 s', 'temps de réponse à 1,6 fois le seuil']],
    points: [
      'Le détecteur est placé là où le gaz s\'accumule : au point le plus bas pour un fluide plus lourd que l\'air (R290, R32), au plus haut pour un fluide plus léger.',
      'Il est surveillé en continu : une panne du détecteur doit déclencher la même séquence qu\'une fuite.',
      'Il reste accessible pour les tests et est protégé contre le déréglage du seuil.',
      'En salle des machines, l\'alarme sonne à l\'intérieur et à l\'extérieur ; elle déclenche la ventilation d\'urgence.',
      'Alarme, détection, ventilateur et éclairage de secours sur une alimentation indépendante, jamais coupée par l\'alarme.',
      'Détecteur ou ventilateur en panne : toutes les mesures d\'alarme s\'appliquent ; un ventilateur défectueux est réparé ou remplacé immédiatement.',
      'Intervalles d\'entretien du fabricant (SECON : visuel 1 mois, fonctionnel 4 mois, système 1 an), mais au moins une fois par an.'
    ],
    sources: ['Suva 66139 (déc. 2025), § 3.4 et 4.2', 'SN EN 378-3:2016, § 8.3, § 9.1 à 9.4', 'suissetec HEIZ241 (déc. 2024), p. 5 et 6', 'SECON « Maintenance des capteurs de gaz V1.2 »']
  },
  {
    id: 'etancheite', titre: 'Contrôle d\'étanchéité et livret (ORRChim)', resume: 'Fluides synthétiques > 3 kg',
    chiffres: [['> 3 kg', 'OBLIGATOIRE : contrôle à chaque intervention et entretien, livret d\'entretien'], ['3 mois', 'OBLIGATOIRE : annonce à l\'OFEV après mise en service ou hors service'], ['2 ans puis 1 an', 'RECOMMANDÉ (OFEV) : installation montée sur site'], ['6 · 4 · 2 ans', 'RECOMMANDÉ (OFEV) : appareil compact scellé en usine (1er à 6 ans, 2e 4 ans après, puis tous les 2 ans)']],
    points: [
      'Obligatoire = ORRChim (loi). Recommandé = aide à l\'exécution de l\'OFEV : bonne pratique, pas une obligation légale.',
      'Concerne les fluides qui appauvrissent la couche d\'ozone ou sont stables dans l\'air (HFC et mélanges avec HFC : R32, R454B, R410A, R134a…), dès plus de 3 kg ou plus de 5 t éq. CO₂. Pas d\'obligation pour R290, R744, R717, R1234ze, R1234yf.',
      'Seule une personne titulaire d\'un permis peut faire le contrôle (ou sous sa direction).',
      'Une fuite se répare immédiatement, puis un nouveau contrôle est fait.',
      'Le détenteur est responsable du livret ; le spécialiste y inscrit chaque intervention.',
      'Fluides stables dans l\'air ≥ 500 t éq. CO₂ : système de détection de fuites avec alarme, contrôlé chaque année.'
    ],
    sources: ['ORRChim, annexe 2.10, ch. 3.4, 3.5 et 5.1', 'OFEV, aide à l\'exécution UV-0615 « Installations et appareils contenant des fluides frigorigènes : exploitation et entretien » (09.2025)']
  },
  {
    id: 'soupapes', titre: 'Soupapes de sûreté', resume: 'Contrôle ou remplacement : 2, 4 ou 8 ans',
    chiffres: [['4 ans', 'soupapes non aérables dont la fonction ne peut être gênée (cas usuel en froid)'], ['2 ans', 'si collage, bouchage ou corrosion sont possibles'], ['8 ans', 'soupapes pouvant être aérées, fonction non gênée']],
    points: [
      'Contrôle = démontage, nettoyage, contrôle visuel, remise en état avec pièces d\'origine, réglage et plombage, avec l\'année et l\'organisme marqués de façon indélébile.',
      'Au lieu du contrôle, on peut remplacer la soupape par une neuve, de qualité similaire et correctement réglée.',
      'À chaque visite : vérifier le marquage (année, pression de tarage conforme) et la conduite de décharge (bien installée, passage libre, pas de contre-pression).',
      'Noter l\'année de la soupape dans le protocole : l\'outil calcule l\'échéance.',
      'Échappement jamais vers une prise d\'air du bâtiment ; pour un fluide A1, décharge possible en salle des machines si la charge reste sous les limites de l\'annexe C de la SN EN 378-1.'
    ],
    sources: ['Directive CFST 6516 « Équipements sous pression » (état 1er janvier 2017), § 7.4, 7.5 et 8.3', 'SN EN 378-3:2016, § 5.8, notes 1 et 2']
  },
  {
    id: 'travaux', titre: 'Travaux sur un circuit inflammable', resume: 'Vidange, inertage, zones, étanchéité',
    chiffres: [['> 1,5 kg A3', 'personnel qualifié gaz liquéfiés obligatoire (CFST 6517) ; recommandé aussi en dessous'], ['1 m / 3 m', 'zone 2 autour de la décharge des soupapes (1,5 à 10 kg / plus de 10 kg)'], ['1 m', 'zone 2 autour des brides, raccords vissés et robinetterie (salle des machines)'], ['3G', 'catégorie minimale des appareils utilisés en zone 2']],
    points: [
      'Un permis est nécessaire pour travailler sur un circuit frigorifique ; ouvrir un caisson ou une enceinte d\'une machine inflammable est réservé au personnel qualifié.',
      'Avant tout brasage ou soudage : circuit vidangé et inerté, pour qu\'aucun gaz résiduel ne puisse s\'enflammer. Travaux à étincelles en zone à risque : autorisation préalable.',
      'Une vidange ne doit pas créer d\'atmosphère toxique, asphyxiante ou explosive. Préparer : moyens d\'extinction, voies d\'évacuation dégagées, alerte opérationnelle.',
      'Enceinte ventilée ouverte : la ventilation devient moins efficace, réévaluer le risque avant de travailler.',
      'Après vidange : contrôle d\'étanchéité avant de remplir. Après une modification (ex. changement de fluide) : essai de résistance à la pression selon la SN EN 378-2.',
      'Tous les travaux de maintenance sont consignés.'
    ],
    sources: ['Suva, feuillet 66139 « Systèmes frigorifiques et pompes à chaleur » (éd. déc. 2025), § 3.2, 3.3.1.2 et 4.2', 'suissetec HEIZ241 (déc. 2024), p. 3 et 6']
  },
  {
    id: 'fuite', titre: 'En cas de fuite ou d\'alarme', resume: 'Les bons réflexes',
    chiffres: [['Arrêt d\'urgence', 'à l\'extérieur, près de la porte de la salle des machines']],
    points: [
      'Suivre la procédure d\'alarme affichée sur place : elle désigne les personnes autorisées à agir.',
      'Fluide inflammable : ne créer aucune source d\'inflammation (pas d\'interrupteur, pas de flamme, pas d\'outil à étincelles) et éloigner les personnes de la zone.',
      'Fluide plus lourd que l\'air : se méfier des caves, fosses et points bas (accumulation, manque d\'oxygène).',
      'Ne réarmer qu\'une fois la cause trouvée. Une panne d\'un dispositif de sécurité se signale tout de suite et l\'installation reste sécurisée jusqu\'à la remise en état.',
      'Masque à filtre interdit avec un fluide inodore ou qui chasse l\'oxygène ; appareils respiratoires autonomes réservés aux pompiers et secouristes formés.',
      'Protéger les yeux (projections) et les mains (gants contre le froid) ; EPI en double, à l\'extérieur, près de l\'entrée de la salle des machines.',
      'Selon le fluide : douche oculaire, douche, couvertures et trousse de secours à l\'extérieur, près de l\'entrée.',
      'Après réparation d\'une fuite (fluide synthétique) : nouveau contrôle d\'étanchéité et inscription dans le livret.'
    ],
    sources: ['Suva 66139 (déc. 2025), § 3.5 et 3.6', 'SN EN 378-3:2016, § 5.6, § 10.1 et 10.2', 'SN EN 378-1:2016+A1:2020, § 5.1.2 (note)', 'suissetec HEIZ241 (déc. 2024), p. 4 et 5', 'ORRChim, annexe 2.10, ch. 3.4']
  }
];
