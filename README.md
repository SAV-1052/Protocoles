# Protocoles terrain CTA

Application web hors ligne qui guide le technicien pendant une **mise en service** ou un **entretien** et génère le protocole PDF, avec la checklist de sécurité adaptée au réfrigérant (SN EN 378, notice suissetec HEIZ241).

Logiciel libre (licence MIT) : CTA peut le modifier, le faire évoluer ou le confier à n'importe quel développeur web.

## Fichiers

| Fichier | Rôle | Qui le modifie |
| --- | --- | --- |
| `config/questionnaire.js` | Sections, points de contrôle, phrases de recommandation, checklists de sécurité | SAV (sans programmer) |
| `config/regles.js` | Seuils (surchauffe, vidanges, soupapes…), listes de choix, textes imprimés | SAV (sans programmer) |
| `config/refrigerants.js` | Réfrigérants : classe, LFL, GWP, tables pression-température | Rarement (généré) |
| `app.js` | Logique de l'application | Développeur |
| `schemas.js` | Schémas de zone de sécurité (SVG) selon l'emplacement | Développeur |
| `docx.js` | Export Word (.docx) du protocole, sans librairie externe | Développeur |
| `config/fiches.js` | Fiches sécurité (titre, chiffres clés, points, sources) | Responsable SAV |
| `index.html` | Mise en page et styles | Développeur |
| `sw.js`, `manifest.webmanifest` | Fonctionnement hors ligne et installation sur l'écran d'accueil | Développeur |

### Ajouter un point de contrôle
Dans `config/questionnaire.js`, copier une ligne existante de la bonne section, changer `id` (unique, jamais réutilisé), `t` (texte), `p` (`"m"` machine ou `"i"` installation), `ref` et `reco`. La condition `si` détermine quand le point s'affiche (variables décrites en tête du fichier).

### Après une modification
Augmenter `VERSION` dans `sw.js` (ex. `cta-protocoles-2`) pour que les iPhone récupèrent la nouvelle version à la prochaine connexion.

## Utilisation
1. **Bureau** : « Préparer un nouveau dossier », remplir ce qui est connu, « Enregistrer le dossier » → déposer le fichier `Dossier_ASS_xxx.json` dans SharePoint (bibliothèque « Dossiers machines »).
2. **Terrain** : « Ouvrir un dossier machine » (depuis l'app Fichiers / OneDrive de l'iPhone), « Démarrer une intervention », répondre à tous les points (tous obligatoires), signer, « Générer le PDF ».
3. « Terminer l'intervention » ajoute l'intervention au dossier ; enregistrer le dossier et le redéposer dans SharePoint avec le PDF. À l'entretien suivant, on rouvre le même dossier : tout est repris et les valeurs de la dernière visite sont affichées.

## Hébergement
Fichiers statiques : n'importe quel hébergement HTTPS convient (ex. GitHub Pages, gratuit). Sur iPhone : ouvrir l'adresse dans Safari → Partager → « Sur l'écran d'accueil ». L'application fonctionne ensuite sans réseau. Sur PC, `index.html` peut aussi s'ouvrir directement depuis un dossier.

## Données
Les tables pression-température sont calculées avec CoolProp (bulle et rosée pour les mélanges) ; à recouper avec les tables des fabricants. Les classes et limites viennent de la SN EN 378-1:2016+A1:2020, annexe E.
