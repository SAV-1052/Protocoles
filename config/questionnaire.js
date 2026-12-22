/* Questionnaire : sections et points de contrôle.
   Fichier de configuration : ajouter, retirer ou reformuler un point ne demande pas de programmer.

   Champs d'une section :
     id     identifiant unique (ne plus le changer une fois utilisé)
     titre  titre affiché
     si     condition d'affichage (voir variables ci-dessous) ; absente = toujours
     items  liste des points

   Champs d'un point de contrôle (type "check" par défaut : Conforme / Non conforme) :
     id     identifiant unique
     t      texte affiché au technicien
     exig   exigence concrète affichée sous le point (ce qu'il faut voir, valeur, distance)
     p      périmètre : "m" = machine (CTA, peut être bloquant) ; "i" = installation (tiers, recommandation)
     ref    référence normative (en petit sous le point et dans l'annexe du protocole)
     reco   phrase imprimée si le point est non conforme (formulation validée, neutre)
     so     true = la réponse "Sans objet" est permise
     photo  true = une photo est obligatoire (sauf "Sans objet")
     bloq   true = un "Non conforme" est automatiquement bloquant pour la machine
     si     condition d'affichage
   Autres types : { type: "texte" }, { type: "nombre", unite: "..." }, { type: "choix", options: [...] }
     (une option "Autre" oblige à préciser), { type: "photo" } (photo seule),
     { type: "auto", auto: "nom" } (évalué par l'outil, le technicien ne répond pas).

   Variables utilisables dans "si" (préfixe c.) :
     c.mes, c.ent                    mise en service / entretien
     c.pac, c.peg, c.rev             fonction PAC, PEG, réversible (les deux)
     c.ae, c.ee                      air-eau / eau-eau
     c.classe                        "A1", "A2L", "A3", "B2L" (déduite du réfrigérant)
     c.A1, c.A2L, c.A3, c.B2L, c.R717, c.inflammable
     c.charge, c.chargeTot           charge du circuit le plus chargé / charge totale (kg)
     c.ext, c.local, c.enceinte, c.sdm, c.int (= local, enceinte ou salle des machines)
     c.sansRisque                    charge sous le seuil suissetec (A3 0,15 kg ; A2L 1,8 kg)
     c.a3Petit, c.a3Grand            A3 à l'intérieur ≤ / > 4,9 kg
     c.contrebas, c.abri, c.det, c.detCTA, c.detTiers, c.soupapes, c.turbo, c.chargeSurSite
     r('id')                         réponse déjà donnée à un autre point (ex. r('rg_supervision') === 'Autre')
     c.zoneR                         rayon de la zone de protection du fabricant (m)
*/
window.CFG = window.CFG || {};
window.CFG.sections = [
  {
    id: "miseEnPlace", titre: "Mise en place de la machine", si: "c.mes",
    items: [
      { id: "mp_vue", type: "photo", t: "Photo d'ensemble de l'emplacement de la machine", exig: "Machine entière et son environnement immédiat (murs, ouvertures, accès)." },
      { id: "mp_pose", type: "texte", t: "Mode de pose (socle béton, IPN, dallettes…)" },
      { id: "mp_pieds", t: "Pieds antivibratoires fournis avec la machine, posés selon le croquis", photo: true, p: "m", exig: "Uniquement les pieds livrés avec la machine, aux emplacements du croquis. Des pieds fournis par l'installateur ne sont pas admis.", ref: "Notice fabricant", reco: "Remplacer les pieds par ceux livrés avec la machine et les poser selon le croquis." },
      { id: "mp_niveau", t: "Machine de niveau", p: "m", exig: "Niveau à bulle dans les deux sens, sur le cadre de la machine.", ref: "Notice fabricant", reco: "Mettre la machine de niveau." },
      { id: "mp_zone", t: "Zone de service libre selon le plan du fabricant", p: "i", exig: "Distances libres autour de la machine selon le plan d'encombrement (accès aux panneaux, au tableau électrique et aux échangeurs).", ref: "Notice fabricant ; suissetec", reco: "Dégager la zone de service selon le plan du fabricant." },
      { id: "mp_tamis", t: "Filtre à tamis à l'entrée de chaque échangeur", photo: true, p: "m", exig: "Un filtre à tamis sur l'entrée d'eau de chaque échangeur, maille selon notice, accessible pour le nettoyage.", ref: "Notice fabricant", reco: "Installer un filtre à tamis à l'entrée de chaque échangeur." },
      { id: "mp_flow", t: "Contrôleur de débit posé et raccordé", photo: true, p: "m", exig: "Sur la sortie d'eau de l'échangeur, en tronçon droit, raccordé à la machine et testé (arrêt de la pompe = alarme).", ref: "Notice fabricant", reco: "Poser et raccorder le contrôleur de débit." },
      { id: "mp_antivib", t: "Manchons antivibratoires sur les conduites d'eau", photo: true, p: "i", exig: "Un manchon sur chaque raccordement d'eau de la machine, sans contrainte mécanique.", ref: "Notice fabricant", reco: "Poser des manchons antivibratoires sur les raccordements d'eau." },
      { id: "mp_condensats", t: "Écoulement des condensats raccordé", p: "i", so: true, si: "c.ae && c.pac", exig: "Écoulement libre, siphon et conduite protégés du gel.", ref: "Notice fabricant", reco: "Raccorder l'écoulement des condensats avec un siphon protégé du gel." },
      { id: "mp_purge", t: "Circuit hydraulique purgé et en pression", p: "m", exig: "Pas d'air dans le circuit ; pression au manomètre selon l'installateur.", ref: "Notice fabricant", reco: "Purger et mettre en pression le circuit hydraulique." },
      { id: "mp_vannes", t: "Vannes d'arrêt sur les échangeurs", photo: true, so: true, p: "i", exig: "Une vanne d'arrêt à l'entrée et à la sortie de chaque échangeur, pour pouvoir isoler la machine.", ref: "Notice fabricant", reco: "Prévoir des vannes d'arrêt sur les échangeurs pour l'entretien." },
      { id: "mp_vase", t: "Vase d'expansion et soupape hydraulique présents", photo: true, p: "i", exig: "Vase d'expansion et soupape de sécurité côté eau, non isolables de la machine.", ref: "Notice fabricant", reco: "Vérifier le vase d'expansion et la soupape de sécurité hydraulique." },
      { id: "mp_soupapes", t: "Soupapes de sécurité frigorifiques : état et année lisible", photo: true, si: "c.soupapes", p: "m", exig: "Soupapes plombées, sans trace de fuite ; photo de l'année gravée.", ref: "CFST 6516 § 7.4 et 8.3", reco: "Remplacer la soupape de sécurité." },
      { id: "mp_autocollant", t: "Autocollant CTA (n° ASS et téléphone 24/7) posé", photo: true, p: "m", exig: "Bien visible sur la face avant de la machine.", ref: "Procédure CTA", reco: "Poser l'autocollant CTA avec le n° ASS." }
    ]
  },
  {
    id: "electrique", titre: "Introduction électrique", si: "c.mes",
    items: [
      { id: "el_chemin", t: "Chemin de câbles conforme", p: "i", exig: "Câbles fixés, protégés mécaniquement et des UV, sans contact avec les parties chaudes ou vibrantes.", ref: "SN EN 378-3 § 7.1", reco: "Mettre en conformité le chemin de câbles." },
      { id: "el_sectionneur", t: "Interrupteur de sécurité (sectionneur) près de la machine", p: "i", exig: "À portée de vue de la machine, cadenassable, coupant uniquement cette machine.", ref: "SN EN 378-3 § 7.2", reco: "Installer un sectionneur de proximité permettant de couper la machine indépendamment des autres équipements." },
      { id: "el_presse", t: "Presse-étoupes étanches", p: "i", exig: "Un câble par presse-étoupe, serré, entrée de câble par le bas.", ref: "Notice fabricant", reco: "Rendre étanches les presse-étoupes." },
      { id: "el_protection", t: "Parties sous tension protégées", p: "m", exig: "Tous les capots et caches du tableau en place ; aucune partie nue accessible.", ref: "SN EN 378-3 § 7.1", reco: "Protéger les parties sous tension." },
      { id: "el_champ", t: "Champ tournant correct", p: "m", exig: "Sens de rotation des compresseurs, pompes et ventilateurs correct (contrôleur de phases).", ref: "Notice fabricant", reco: "Corriger le sens du champ tournant avant tout démarrage." }
    ]
  },
  {
    id: "hydraulique", titre: "Circuits d'eau : fluide, pompes et vannes 3 voies", special: "gen", gen: "hydraulique"
  },
  {
    id: "regulation", titre: "Commande, MCR et régulation", si: "c.mes",
    items: [
      { id: "rg_liberation", type: "choix", t: "Libération externe", options: ["Oui", "Non"] },
      { id: "rg_supervision", type: "choix", t: "Supervision", options: window.CFG.listes.supervision },
      { id: "rg_supAcces", type: "choix", si: "r('rg_supervision') && r('rg_supervision') !== 'Aucune'", t: "Supervision : accès autorisé", options: ["Lecture seule", "Lecture et écriture"] },
      { id: "rg_mode_froid", type: "choix", si: "c.peg", t: "Consigne eau glacée : mode", options: window.CFG.listes.modesConsigne },
      { id: "rg_cfroid", type: "nombre", unite: "°C", si: "c.peg && r('rg_mode_froid') === 'Locale sur la machine'", t: "Consigne eau glacée" },
      { id: "rg_cfroid1", type: "nombre", unite: "°C", si: "c.peg && r('rg_mode_froid') === 'Double point de consigne'", t: "Consigne eau glacée 1" },
      { id: "rg_cfroid2", type: "nombre", unite: "°C", si: "c.peg && r('rg_mode_froid') === 'Double point de consigne'", t: "Consigne eau glacée 2" },
      { id: "rg_gfroid1", type: "nombre", unite: "°C", si: "c.peg && r('rg_mode_froid') === 'Glissement'", t: "Glissement eau glacée : seuil 1" },
      { id: "rg_gfroid1s", type: "nombre", unite: "mA", si: "c.peg && r('rg_mode_froid') === 'Glissement'", t: "Glissement eau glacée : signal au seuil 1" },
      { id: "rg_gfroid2", type: "nombre", unite: "°C", si: "c.peg && r('rg_mode_froid') === 'Glissement'", t: "Glissement eau glacée : seuil 2" },
      { id: "rg_gfroid2s", type: "nombre", unite: "mA", si: "c.peg && r('rg_mode_froid') === 'Glissement'", t: "Glissement eau glacée : signal au seuil 2" },
      { id: "rg_mode_chaud", type: "choix", si: "c.pac", t: "Consigne eau chaude : mode", options: window.CFG.listes.modesConsigne },
      { id: "rg_cchaud", type: "nombre", unite: "°C", si: "c.pac && r('rg_mode_chaud') === 'Locale sur la machine'", t: "Consigne eau chaude" },
      { id: "rg_cchaud1", type: "nombre", unite: "°C", si: "c.pac && r('rg_mode_chaud') === 'Double point de consigne'", t: "Consigne eau chaude 1" },
      { id: "rg_cchaud2", type: "nombre", unite: "°C", si: "c.pac && r('rg_mode_chaud') === 'Double point de consigne'", t: "Consigne eau chaude 2" },
      { id: "rg_gchaud1", type: "nombre", unite: "°C", si: "c.pac && r('rg_mode_chaud') === 'Glissement'", t: "Glissement eau chaude : seuil 1" },
      { id: "rg_gchaud1s", type: "nombre", unite: "mA", si: "c.pac && r('rg_mode_chaud') === 'Glissement'", t: "Glissement eau chaude : signal au seuil 1" },
      { id: "rg_gchaud2", type: "nombre", unite: "°C", si: "c.pac && r('rg_mode_chaud') === 'Glissement'", t: "Glissement eau chaude : seuil 2" },
      { id: "rg_gchaud2s", type: "nombre", unite: "mA", si: "c.pac && r('rg_mode_chaud') === 'Glissement'", t: "Glissement eau chaude : signal au seuil 2" },
      { id: "rg_alarme", t: "Report d'alarme testé", p: "i", so: true, exig: "Alarme machine provoquée et reçue par le MCR ou l'exploitant.", ref: "Procédure CTA", reco: "Raccorder et tester le report d'alarme de la machine." },
      { id: "rg_liberee", t: "Machine libérée en cas d'alarme", p: "i", exig: "Vérifier le comportement de la libération de la machine lorsqu'une alarme est active.", ref: "Procédure CTA", reco: "Vérifier la libération de la machine en cas d'alarme avec l'entreprise MCR." }
    ]
  },
  {
    id: "mesures", titre: "Mesures", special: "mesures"
  },
  {
    id: "securite", titre: "Checklist de sécurité", special: "securite"
  },
  {
    id: "detection", titre: "Détection de gaz", si: "c.det",
    items: [
      { id: "dg_fourn", type: "choix", t: "Détection de gaz fournie par", options: ["CTA", "Autre entreprise"] },
      // Détection fournie par un tiers : CTA ne contrôle pas, l'entreprise valide
      { id: "dg_ent", type: "texte", si: "c.detTiers", t: "Entreprise responsable de la détection de gaz" },
      { id: "dg_entContact", type: "texte", si: "c.detTiers", t: "Contact de cette entreprise (nom, téléphone)" },
      { id: "dg_valid", si: "c.detTiers", t: "Fonctionnement de la détection validé par cette entreprise", p: "i", exig: "Rapport ou attestation de mise en service de la détection remis à CTA (seuils, alarmes, arrêt machine testés).", ref: "SN EN 378-3 § 9 ; fabricant du détecteur", reco: "Faire valider le fonctionnement de la détection de gaz par l'entreprise responsable et transmettre le rapport à CTA." },
      { id: "dg_validPar", type: "texte", si: "c.detTiers", t: "Validé par (nom) et date" },
      // Détection fournie par CTA : contrôle complet
      { id: "dg_type", type: "texte", si: "c.detCTA", t: "Fabricant et type du détecteur (ex. Sensitron SMART3G)" },
      { id: "dg_serie", type: "texte", si: "c.detCTA", t: "N° de série appareil / capteur" },
      { id: "dg_gaz", type: "texte", si: "c.detCTA", t: "Gaz d'essai utilisé (type, % LFL, n° de lot)" },
      { id: "dg_visuel", si: "c.detCTA", t: "Inspection visuelle du détecteur", p: "m", exig: "Pas de dommage, capteur propre, entrée de gaz dégagée.", ref: "Fabricant du détecteur (SECON) ; SN EN 378-3 § 9.3.1", reco: "Nettoyer ou remplacer le capteur de gaz." },
      { id: "dg_zero", type: "nombre", si: "c.detCTA", unite: "", t: "Point zéro mesuré (SMART3G : entre 120 et 511)" },
      { id: "dg_mesure", type: "nombre", si: "c.detCTA", unite: "% LFL", t: "Valeur mesurée avec le gaz d'essai" },
      { id: "dg_temps", si: "c.detCTA", t: "Temps de réponse", p: "m", exig: "≤ 30 s entre l'application du gaz d'essai et l'alarme.", ref: "SN EN 378-3 § 9.3.1", reco: "Remplacer le capteur : temps de réponse trop long." },
      { id: "dg_alarme1", type: "nombre", si: "c.detCTA", unite: "% LFL", t: "Seuil d'alarme 1 (ventilation)" },
      { id: "dg_alarme2", type: "nombre", si: "c.detCTA", unite: "% LFL", t: "Seuil d'alarme 2 (arrêt machine)" },
      { id: "dg_relais", si: "c.detCTA", t: "Relais, signalisation et reset d'alarme", p: "m", exig: "Pré-alarme (max. 10 % LIE) : alarme visuelle et sonore, transmission, ventilation ; alarme principale (max. 20 % LIE) : machine hors tension ; reset fonctionnel.", ref: "Suva 66139 § 3.4 ; SN EN 378-3 § 9.3.2", reco: "Remettre en état le relais ou la signalisation d'alarme du détecteur." },
      { id: "dg_autocollant", si: "c.detCTA", t: "Autocollant d'entretien du détecteur posé", p: "m", exig: "Avec la date du prochain contrôle.", ref: "Procédure CTA", reco: "Poser l'autocollant d'entretien du détecteur." }
    ]
  },
  {
    id: "entretien", titre: "Contrôles d'entretien", si: "c.ent",
    items: [
      { id: "en_serrage", t: "Serrage des connexions électriques", p: "m", exig: "Bornes de puissance et de commande resserrées.", ref: "SN EN 378-4 § 5.2", reco: "Resserrer les connexions électriques." },
      { id: "en_cables", t: "Câbles sans trace de fusion ni de noircissement", p: "m", exig: "Contrôle visuel du tableau et des boîtes à bornes.", ref: "SN EN 378-4 § 5.2", reco: "Remplacer les câbles endommagés." },
      { id: "en_carter", t: "Résistances de carter et antigel fonctionnelles", p: "m", exig: "Courant mesuré ou carter chaud au toucher à l'arrêt.", ref: "SN EN 378-4 § 5.2", reco: "Remplacer la résistance défectueuse." },
      { id: "en_securites", t: "Sécurités HP/BP, commandes et mesures contrôlées", p: "m", exig: "Pressostats déclenchent aux valeurs de réglage ; sondes cohérentes.", ref: "SN EN 378-4 § 5.3.3 a)", reco: "Remettre en état le dispositif de sécurité défaillant." },
      { id: "en_oxydation", t: "Pas de corrosion sur le circuit frigorifique", p: "m", exig: "Tuyauteries, supports et raccords sans corrosion ni frottement.", ref: "SN EN 378-4 annexe D.7", reco: "Traiter les zones corrodées." },
      { id: "en_isolation", t: "Isolation des conduites en bon état", p: "m", exig: "Pas de manque, de déchirure ni de condensation.", ref: "SN EN 378-4 annexe D.7", reco: "Refaire l'isolation endommagée." },
      { id: "en_echangeur", t: "Échangeurs à air propres", p: "m", so: true, exig: "Ailettes propres et non écrasées.", ref: "Notice fabricant", reco: "Nettoyer les échangeurs à air." },
      { id: "en_ventilateurs", t: "Ventilateurs en bon état", p: "m", so: true, exig: "Pas de bruit de roulement, pales intactes, fixation serrée.", ref: "Notice fabricant", reco: "Remettre en état le ventilateur." },
      { id: "en_vannes", t: "Vannes solénoïdes et V2V/V3V fonctionnelles", p: "m", so: true, exig: "Ouverture et fermeture commandées et vérifiées.", ref: "Notice fabricant", reco: "Remettre en état la vanne." },
      { id: "en_tamis", t: "Filtres à tamis nettoyés", p: "i", exig: "Tamis démontés et nettoyés, ou perte de charge normale.", ref: "Notice fabricant", reco: "Nettoyer les filtres à tamis." },
      { id: "en_eau", t: "Pas de fuite d'eau ; flexibles en bon état", p: "i", exig: "Raccords secs, flexibles non craquelés.", ref: "Notice fabricant", reco: "Réparer la fuite d'eau ou remplacer le flexible." },
      { id: "en_hydrau", t: "Circuit hydraulique en pression et purgé", p: "i", exig: "Pression au manomètre selon l'installateur, pas d'air.", ref: "Notice fabricant", reco: "Remettre le circuit hydraulique en pression et le purger." },
      { id: "en_ecoulement", t: "Écoulement des condensats propre", p: "i", so: true, exig: "Bac et écoulement dégagés.", ref: "Notice fabricant", reco: "Nettoyer l'écoulement des condensats." },
      { id: "en_soupapes", t: "Soupapes de sécurité : état et étanchéité", p: "m", si: "c.soupapes", exig: "Plombées, sans fuite, conduite de décharge libre ; contrôle ou remplacement au moins tous les 4 ans, tous les 2 ans si collage, bouchage ou corrosion possibles (CFST 6516 § 8.3).", ref: "CFST 6516 § 7.5 et 8.3", reco: "Remplacer la soupape de sécurité." },
      { id: "en_bruits", t: "Aucun bruit ni vibration anormaux", p: "m", exig: "Compresseurs, pompes et ventilateurs à l'écoute.", ref: "SN EN 378-4 § 5.2", reco: "Rechercher l'origine du bruit ou de la vibration." },
      { id: "en_marquage", t: "Plaque signalétique et marquages lisibles", p: "m", exig: "Plaque, réfrigérant et charge lisibles.", ref: "SN EN 378-4 § 5.1.7", reco: "Remplacer les marquages illisibles." },
      { id: "en_livret", t: "Livret d'entretien présent et complété", p: "m", exig: "Sur site, avec la charge, les interventions et les contrôles d'étanchéité à jour.", ref: "ORRChim annexe 2.10 ch. 3.5 ; SN EN 378-4 § 4.2", reco: "Compléter le livret d'entretien." },
      { id: "en_detTiers", t: "Détection, ventilateur et alarmes contrôlés il y a moins d'un an", p: "i", si: "c.detTiers", exig: "Attestation de l'entreprise responsable de la détection : contrôle et, si besoin, étalonnage au moins une fois par an.", ref: "Suva 66139 § 4.2", reco: "Faire contrôler et étalonner la détection de gaz, le ventilateur et les alarmes par l'entreprise responsable (au moins une fois par an)." },
      { id: "en_ouvert", t: "Circuit frigorifique ouvert pendant l'intervention : procédure respectée", p: "m", so: true, exig: "Vidange sans créer d'atmosphère dangereuse ; fluide inflammable : circuit vidangé et inerté avant tout brasage ; étanchéité vérifiée avant de remplir ; travaux consignés.", ref: "Suva 66139 § 4.2", reco: "Contrôler l'étanchéité du circuit et consigner les travaux réalisés." },
      { id: "en_enceinte", t: "Enceinte ventilée refermée, ventilation contrôlée", p: "m", si: "c.enceinte", exig: "Après l'intervention, l'enceinte est refermée et l'extraction fonctionne (l'ouverture de l'enceinte réduit l'efficacité de la ventilation).", ref: "Suva 66139 § 3.3.1.2 et 4.2", reco: "Refermer l'enceinte et contrôler le fonctionnement de la ventilation." },
      { id: "en_inchange", t: "Environnement inchangé depuis la mise en service", p: "i", si: "c.A2L || c.A3", exig: "Pas de nouvelle ouverture, prise, lampe ou source de chaleur près de la machine ; usage de la zone inchangé. Toute modification impose une réévaluation complète.", ref: "suissetec HEIZ241 p. 6", reco: "Faire réévaluer la sécurité de l'installation : l'environnement de la machine a changé depuis la mise en service." }
    ]
  },
  {
    id: "turbocor", titre: "Contrôles Turbocor", si: "c.ent && c.turbo",
    items: [
      { id: "tc_meca", t: "Pas de dommage mécanique ni de vibration", p: "m", ref: "Manuel Turbocor", reco: "Contrôler le compresseur Turbocor (dommage ou vibration)." },
      { id: "tc_cartes", t: "Cartes électroniques propres (backplane, interface, BMCC)", p: "m", ref: "Manuel Turbocor", reco: "Nettoyer les cartes électroniques." },
      { id: "tc_bornes", t: "Bornes d'alimentation et câbles de communication serrés", p: "m", ref: "Manuel Turbocor", reco: "Resserrer les bornes et câbles du compresseur." },
      { id: "tc_tension", t: "Tension, courant et courant continu après SCR conformes", p: "m", ref: "Manuel Turbocor", reco: "Contrôler l'alimentation du compresseur Turbocor." },
      { id: "tc_condensateurs", t: "Tension des condensateurs conforme", p: "m", exig: "Remplacement des condensateurs tous les 5 ans.", ref: "Manuel Turbocor", reco: "Remplacer les condensateurs." },
      { id: "tc_graisse", t: "Graisse isolante et lanoline appliquées", p: "m", ref: "Manuel Turbocor § 6.1", reco: "Appliquer la graisse isolante et la lanoline." },
      { id: "tc_clapets", t: "Clapets de refoulement et soupape IGV fonctionnels", p: "m", ref: "Manuel Turbocor", reco: "Remettre en état les clapets ou la soupape IGV." },
      { id: "tc_tamis", t: "Tamis d'aspiration contrôlé", p: "m", so: true, exig: "Toutes les 10 000 h.", ref: "Manuel Turbocor", reco: "Nettoyer le tamis d'aspiration." },
      { id: "tc_heure", t: "Heures W3000 et compresseur synchronisées", p: "m", ref: "Manuel Turbocor", reco: "Synchroniser l'heure du régulateur et du compresseur." }
    ]
  },
  {
    id: "registre", titre: "Étanchéité et registre du réfrigérant",
    items: [
      { id: "rf_methode", type: "choix", t: "Méthode du contrôle d'étanchéité", options: ["Détecteur électronique", "Produit moussant", "Système de détection permanent", "Contrôle des paramètres", "Autre"] },
      { id: "rf_resultat", type: "choix", t: "Résultat", options: ["Étanche", "Fuite trouvée et réparée", "Fuite trouvée, non réparée"] },
      { id: "rf_ajoute", type: "nombre", unite: "kg", t: "Réfrigérant ajouté" },
      { id: "rf_recupere", type: "nombre", unite: "kg", t: "Réfrigérant récupéré" },
      { id: "rf_vide", t: "Certificat de tirage au vide et de remplissage établi", p: "m", si: "c.chargeSurSite", ref: "SN EN 378-4 § 5.3.8", reco: "Établir le certificat de tirage au vide et de remplissage." },
      { id: "rf_livret", t: "Livret d'entretien présent sur site et complété", p: "m", si: "c.mes", exig: "Carnet de l'installation, près de la machine : charge, interventions, contrôles d'étanchéité. Obligatoire au-delà de 3 kg (ORRChim).", ref: "ORRChim annexe 2.10 ch. 3.5 ; SN EN 378-4 § 4.2", reco: "Mettre en place le livret d'entretien de l'installation." }
    ]
  }
];

/* Checklists de sécurité : chaque bloc s'ajoute automatiquement selon sa condition.
   Sources : SN EN 378-1/3/4 (2016+A1:2020), notice suissetec HEIZ241 (déc. 2024), checklists CTA A3. */
window.CFG.securite = [
  {
    id: "commun", titre: "Exigences communes",
    items: [
      { id: "sc_charge", type: "auto", auto: "chargeAdmissible", t: "Charge de réfrigérant admise à cet emplacement", p: "i", ref: "SN EN 378-1 annexe C", reco: "La charge d'un circuit dépasse la limite admise à cet emplacement : faire évaluer des mesures complémentaires (ventilation, détection, salle des machines) selon la SN EN 378-1 annexe C." },
      { id: "sc_atex", t: "Document de prévention des explosions disponible", p: "i", si: "c.inflammable && !c.sansRisque", exig: "Document Suva 2153 (ATEX) établi, ou machine conforme à la SN EN IEC 60335-2-40.", ref: "SN EN 378-3 § 4.1 ; suissetec", reco: "Établir le document de prévention des explosions (Suva 2153)." },
      { id: "sc_etat", t: "Machine dans l'état livré par le fabricant", p: "m", exig: "Non modifiée, non endommagée, aucun composant ajouté sur le circuit frigorifique.", ref: "suissetec", reco: "Faire contrôler la machine par CTA avant toute mise en service." },
      { id: "sc_equipot", t: "Liaison équipotentielle de toutes les parties", p: "i", si: "c.inflammable", exig: "Machine, conduites et supports métalliques reliés à la terre.", ref: "suissetec", reco: "Réaliser la liaison équipotentielle de l'installation." },
      { id: "sc_secondaire", t: "Aucun réfrigérant ne peut entrer dans le bâtiment par le circuit d'eau", p: "i", si: "c.inflammable", exig: "Soupape côté eau et dégazeur dans la zone sûre ; pas de purgeur automatique hors zone surveillée.", ref: "suissetec ; checklist CTA A3", reco: "Mettre le circuit d'eau en conformité avec le concept de sécurité du fabricant." },
      { id: "sc_chaleur", t: "Aucune source de chaleur ou de flamme à proximité", p: "i", exig: "Pas de chaudière, brûleur, cheminée, sortie de fumées ni rejet d'air chaud près de la machine{zone}.", ref: "SN EN 378-3 § 11 ; suissetec", reco: "Éloigner la machine des sources de chaleur ou de flamme." },
      { id: "sc_formation", t: "Exploitant instruit, instructions remises", p: "i", si: "c.mes", exig: "Instructions de sécurité, d'exploitation et d'entretien remises et expliquées à une personne désignée.", ref: "SN EN 378-4 § 4.1 ; SN EN 378-3 § 10.1", reco: "Désigner une personne de l'exploitant à instruire sur la machine." }
    ]
  },
  {
    id: "exterieur", titre: "Emplacement à l'extérieur", si: "c.ext",
    items: [
      { id: "se_fuite", t: "Une fuite ne peut pas entrer dans le bâtiment", p: "i", exig: "Pas de porte, trappe, prise d'air ou fenêtre ouvrante directement face à la machine{zone}.", ref: "SN EN 378-3 § 4.2", reco: "Éloigner la machine des ouvertures du bâtiment ou les rendre étanches." },
      { id: "se_cuvette", t: "Pas de cuvette ni de fosse autour de la machine", p: "i", exig: "Le réfrigérant (plus lourd que l'air) doit pouvoir s'écouler : pas de creux, cour fermée ni fosse.", ref: "SN EN 378-3 § 4.2 ; suissetec", reco: "Supprimer la zone d'accumulation possible autour de la machine." },
      { id: "se_contrebas", t: "Emplacement en contrebas équipé comme une salle des machines", p: "i", si: "c.contrebas", exig: "Détection de gaz et ventilation mécanique.", ref: "SN EN 378-3 § 4.2", reco: "Équiper l'emplacement d'une détection de gaz et d'une ventilation." },
      { id: "se_abri", t: "Abri ventilé", p: "i", si: "c.abri", exig: "Ventilation naturelle (ouvertures haute et basse) ou forcée.", ref: "SN EN 378-3 § 4.2", reco: "Ventiler l'abri de la machine." },
      { id: "se_air", t: "Entrées et sorties d'air dégagées", p: "m", si: "c.ae", exig: "Distances libres du plan d'encombrement ; pas de recyclage d'air (mur, haie, auvent).", ref: "Notice fabricant", reco: "Dégager les entrées et sorties d'air de la machine." },
      { id: "se_caisson", t: "Machine non encapsulée", p: "i", si: "c.A3", exig: "Pas de caisson phonique ni d'habillage fermé autour d'une machine A3.", ref: "Checklist CTA A3", reco: "Retirer le caisson : une machine A3 ne doit pas être encapsulée." },
      { id: "se_zone", t: "Zone de protection dans la parcelle", p: "i", si: "(c.A2L || c.A3) && !c.sansRisque", exig: "Rayon de {R} autour de la machine : ne dépasse pas la limite de parcelle, le trottoir ni l'espace public.", ref: "suissetec ; checklist CTA A3", reco: "Adapter l'emplacement pour que la zone de protection reste dans la parcelle." },
      { id: "se_ouvertures", t: "Aucune ouverture dans la zone de protection", p: "i", si: "(c.A2L || c.A3) && !c.sansRisque", exig: "Dans un rayon de {R} : pas de fenêtre, porte, saut-de-loup, ventilation, regard, grille ni descente d'eau.", ref: "suissetec ; checklist CTA A3", reco: "Supprimer ou rendre étanches les ouvertures situées dans la zone de protection." },
      { id: "se_ignition", t: "Aucune source d'inflammation dans la zone de protection", p: "i", danger: true, si: "(c.A2L || c.A3) && !c.sansRisque", exig: "Dans un rayon de {R} : pas de prise, lampe, interrupteur, boîte de dérivation ni surface > 300 °C.", ref: "suissetec ; SN EN 378-3 § 4.2", reco: "Déplacer les sources d'inflammation hors de la zone de protection." },
      { id: "se_passages", t: "Passages de conduites étanches au gaz", p: "i", si: "c.A3", exig: "Traversées de mur colmatées (mousse ou manchette étanche au gaz).", ref: "Checklist CTA A3 ; suissetec", reco: "Rendre étanches au gaz les passages de conduites." },
      { id: "se_signal", t: "Signalisation de la zone de protection", p: "i", si: "c.inflammable && !c.sansRisque", exig: "Panneau « gaz inflammable, pas de source d'inflammation » visible ; marquage ou clôture selon fabricant.", ref: "suissetec ; SN EN 378-3 § 10.2", reco: "Poser la signalisation de la zone de protection." },
      { id: "se_arret", t: "Interrupteur d'arrêt d'urgence externe", p: "i", si: "c.A3", exig: "Hors de la zone de protection, accessible, identifié.", ref: "Checklist CTA A3", reco: "Installer un interrupteur d'arrêt d'urgence externe." },
      { id: "se_soupapes", t: "Soupapes et purgeurs hydrauliques à l'extérieur", p: "i", si: "c.A3", exig: "Aucune soupape ni purgeur automatique du circuit d'eau à l'intérieur du bâtiment.", ref: "Checklist CTA A3 ; suissetec", reco: "Déplacer les soupapes et purgeurs hydrauliques hors du bâtiment." },
      { id: "se_gel", t: "Conduites extérieures protégées contre le gel", p: "m", exig: "Isolation et ruban chauffant, ou glycol, ou vidange automatique.", ref: "Notice fabricant", reco: "Protéger les conduites extérieures contre le gel." }
    ]
  },
  {
    id: "enceinte", titre: "Intérieur : local technique ou enceinte ventilée", si: "c.local || c.enceinte",
    items: [
      { id: "si_acces", t: "Local technique, sans séjour de personnes", p: "i", si: "(c.A2L || c.A3) && !c.sansRisque", exig: "Pas de pièce de vie, de bureau ni de passage public.", ref: "suissetec", reco: "Installer la machine hors des zones d'accès général." },
      { id: "si_sec", t: "Local sec et hors gel", p: "i", exig: "Température > 5 °C en hiver, pas d'humidité ni d'infiltration.", ref: "suissetec", reco: "Protéger le local contre l'humidité et le gel." },
      { id: "si_conduit", t: "Conduit de ventilation de l'enceinte selon le fabricant", p: "i", si: "c.enceinte || c.a3Petit", exig: "Section, nombre de coudes et longueur selon la notice ; rejet à l'extérieur.", ref: "SN EN 378-3 § 4.6 ; suissetec", reco: "Mettre le conduit de ventilation en conformité avec la notice du fabricant." },
      { id: "si_volume", t: "Local assez grand et alimenté en air", p: "i", si: "c.enceinte || c.a3Petit", exig: "Volume du local ≥ 10 × volume de l'enceinte ; arrivée d'air neuf assurée.", ref: "SN EN 378-3 § 4.6 ; suissetec", reco: "Vérifier le volume du local et l'apport d'air." },
      { id: "si_sortie", t: "Zone de protection à la sortie d'air de l'enceinte", p: "i", si: "c.enceinte || c.a3Petit", exig: "Rayon de 3 m autour du rejet d'air : pas d'ouverture ni de source d'inflammation.", ref: "suissetec ; checklist CTA A3", reco: "Dégager la zone de protection autour de la sortie d'air." },
      { id: "si_purge", t: "Purges des soupapes frigorifiques vers l'extérieur", p: "i", si: "c.A2L && c.soupapes", exig: "Conduite d'échappement des soupapes menée à l'extérieur, hors des ouvertures.", ref: "suissetec", reco: "Raccorder les purges des soupapes vers l'extérieur." },
      { id: "si_purgeur", t: "Aucune soupape ni purgeur côté eau hors du local", p: "i", si: "c.A3", exig: "Soupapes et purgeurs automatiques du circuit d'eau uniquement dans le local technique.", ref: "suissetec ; checklist CTA A3", reco: "Déplacer les soupapes et purgeurs automatiques dans le local technique." },
      { id: "si_inter", t: "Interrupteurs de ventilation d'urgence et d'arrêt d'urgence", p: "i", si: "c.a3Petit", exig: "Dans le local, identifiés, accessibles.", ref: "Checklist CTA A3", reco: "Installer les interrupteurs de ventilation d'urgence et d'arrêt d'urgence." },
      { id: "si_echangeur", t: "Échangeur de séparation dans le local technique", p: "i", si: "c.A3", exig: "Le circuit d'eau du bâtiment est séparé de la machine par un échangeur situé dans le local.", ref: "Checklist CTA A3", reco: "Prévoir un échangeur de séparation dans le local technique." },
      { id: "si_fixation", t: "Machine et tuyauteries protégées contre les chocs", p: "i", exig: "Pas de passage de véhicules ou de chariots sans protection.", ref: "SN EN 378-3 § 6.2", reco: "Protéger la machine et les tuyauteries contre les chocs." },
      { id: "si_signal", t: "Panneaux d'avertissement", p: "i", si: "c.inflammable && !c.sansRisque", exig: "Interdiction de flamme nue, de fumer et de toute source d'inflammation, sur la porte du local.", ref: "suissetec ; checklist CTA A3", reco: "Poser les panneaux d'avertissement." }
    ]
  },
  {
    id: "salle", titre: "Salle des machines", si: "c.sdm || c.a3Grand",
    items: [
      { id: "sm_acces", t: "Accès réservé au personnel compétent", p: "i", exig: "Porte fermée à clé ; pas d'usage comme local occupé ni de stockage.", ref: "SN EN 378-3 § 5.1 et 5.5", reco: "Réserver l'accès de la salle des machines au personnel compétent." },
      { id: "sm_etanche", t: "Le réfrigérant ne peut pas gagner les locaux voisins", p: "i", exig: "Traversées de murs et plafonds scellées, avec la même résistance au feu que la paroi.", ref: "SN EN 378-3 § 5.2 et 5.8", reco: "Sceller les traversées de murs avec la même résistance au feu." },
      { id: "sm_arret", t: "Deux interrupteurs d'arrêt d'urgence", p: "i", exig: "Un dehors près de la porte, un dans la salle.", ref: "SN EN 378-3 § 5.6", reco: "Installer les interrupteurs d'arrêt d'urgence (dehors près de la porte et dans la salle)." },
      { id: "sm_ouvertures", t: "Ouvertures vers l'extérieur éloignées", p: "i", exig: "À 2 m au moins des sorties de secours, fenêtres ouvrantes et prises d'air.", ref: "SN EN 378-3 § 5.7", reco: "Éloigner les ouvertures de la salle des machines des autres ouvertures du bâtiment." },
      { id: "sm_eclairage", t: "Éclairage normal et éclairage de secours", p: "i", exig: "Éclairage de secours autonome fonctionnel.", ref: "SN EN 378-3 § 5.9 et 5.10", reco: "Installer un éclairage de secours." },
      { id: "sm_portes", t: "Portes conformes", p: "i", exig: "S'ouvrent vers l'extérieur, étanches, auto-fermantes, anti-panique, coupe-feu ; sortie de secours dégagée.", ref: "SN EN 378-3 § 5.12", reco: "Mettre les portes de la salle des machines en conformité." },
      { id: "sm_ventil", t: "Ventilation d'urgence mécanique", p: "i", exig: "Rejet à l'extérieur, indépendante des autres ventilations, deux commandes (dedans et dehors).", ref: "SN EN 378-3 § 5.13", reco: "Mettre en place une ventilation d'urgence indépendante avec deux commandes." },
      { id: "sm_debit", t: "Débit de la ventilation d'urgence suffisant", p: "i", exig: "Au moins {Q} (calculé selon la charge).", ref: "SN EN 378-3 § 5.13.4", reco: "Vérifier le débit de la ventilation d'urgence." },
      { id: "sm_panneaux", t: "Signalisation et procédure d'alarme", p: "i", exig: "Panneaux « salle des machines », accès interdit, interdiction de fumer et de flamme nue ; procédure d'alarme affichée.", ref: "SN EN 378-3 § 10.2", reco: "Poser la signalisation et afficher la procédure d'alarme." },
      { id: "sm_zones", t: "Équipements électriques adaptés aux zones dangereuses", p: "i", si: "c.inflammable", exig: "Salle évaluée en zones Ex ; appareils électriques ATEX dans ces zones.", ref: "SN EN 378-3 § 5.14.1 et 7.3", reco: "Faire évaluer les zones dangereuses et adapter les équipements électriques." },
      { id: "sm_ventilateur", t: "Ventilateur d'urgence adapté", p: "i", si: "c.inflammable", exig: "ATEX, ou moteur hors du flux d'air ; pas d'étincelles.", ref: "SN EN 378-3 § 5.14.2.2", reco: "Remplacer le ventilateur d'urgence par un modèle adapté." },
      { id: "sm_ei", t: "Local protégé contre le feu", p: "i", si: "c.a3Grand", exig: "Parois EI30/60 ; pas d'écoulement au sol.", ref: "Checklist CTA A3 > 4,9 kg", reco: "Mettre le local en conformité (EI30/60, pas d'écoulement au sol)." },
      { id: "sm_captation", t: "R717 : système de captation", p: "i", si: "c.R717", exig: "Sol étanche, écoulement fermé.", ref: "SN EN 378-3 § 5.14.3.1", reco: "Installer un système de captation de l'ammoniac." },
      { id: "sm_laveyeux", t: "R717 : lave-yeux accessible", p: "i", si: "c.R717", exig: "Douche de sécurité au-delà de 1 000 kg.", ref: "SN EN 378-3 § 5.14.3.2", reco: "Installer un lave-yeux accessible." }
    ]
  },
  {
    id: "detecteurs", titre: "Détection de gaz et alarmes (installation)", si: "c.det || c.sdm || c.a3Grand",
    items: [
      { id: "sd_present", t: "Détecteur présent au bon endroit", p: "i", exig: "Au point bas pour les gaz plus lourds que l'air (propane, A2L), au point haut pour l'ammoniac.", ref: "SN EN 378-3 § 9.1 et 9.2", reco: "Installer un détecteur de gaz au bon emplacement." },
      { id: "sd_action", t: "Le déclenchement agit sur l'alarme, la ventilation et la machine", p: "i", si: "c.inflammable", exig: "Seuil ≤ 25 % LFL (suissetec recommande 10 % ventilation, 20 % arrêt).", ref: "SN EN 378-3 § 9.3.2", reco: "Raccorder le détecteur pour déclencher l'alarme, la ventilation et l'arrêt de la machine." },
      { id: "sd_panne", t: "Une panne du détecteur déclenche la séquence d'urgence", p: "i", exig: "Capteur débranché = alarme.", ref: "SN EN 378-3 § 9.3.1", reco: "Paramétrer le détecteur pour déclencher la séquence d'urgence en cas de panne." },
      { id: "sd_alarme", t: "Alarme sonore et visuelle", p: "i", exig: "Dedans et dehors pour une salle des machines ; alimentation indépendante.", ref: "SN EN 378-3 § 8.2 et 8.3", reco: "Mettre en place une alarme sonore et visuelle sur alimentation indépendante." },
      { id: "sd_r717", t: "R717 : seuils d'alarme", p: "i", si: "c.R717 && c.chargeTot > 50", exig: "Alarme basse 500 ppm, haute 30 000 ppm avec coupure électrique du local.", ref: "SN EN 378-3 § 9.3.3", reco: "Régler les seuils du détecteur R717 selon la norme." }
    ]
  },
  {
    id: "documents", titre: "Documents", si: "c.mes && c.inflammable && !c.sansRisque",
    items: [
      { id: "sdoc_notice", t: "Notice de montage disponible et suivie", p: "i", exig: "Sur site, version correspondant au modèle.", ref: "Checklist CTA A3 ; suissetec", reco: "Mettre la notice de montage à disposition sur site." },
      { id: "sdoc_contrat", t: "Proposition de contrat de maintenance remise", p: "m", exig: "Machine et détection de gaz.", ref: "Checklist CTA A3", reco: "Remettre une proposition de contrat de maintenance." }
    ]
  }
];
