# hicham — Rapport d'Essais (Approbation Provisoire de Modèle)

Générateur de **Rapport d'Essais d'Approbation Provisoire de Modèle** (Instrument de Pesage à Fonctionnement Non Automatique — Pont-Bascule électronique), conforme aux critères **OIML R76 classe III**.

## Utilisation (web)

**Fichier unique** : `index.html` contient tout (interface, style, calculs, moteur métrologique, sauvegarde locale). Ouvrez-le par **double-clic** — aucun serveur, aucune installation Python/Node requis, fonctionne **100 % hors ligne**.

Ouvrir [`index.html`](index.html) dans un navigateur : saisir les données de l'instrument et des essais, les calculs (E₀, E, Ec, EMT, tares, excentration, mobilité, fidélité, fluage…) sont automatiques, puis **Imprimer / PDF** pour générer le rapport de 8 pages.

- Interface bilingue **Français / العربية** (bouton 🌐 en haut).
- **Tableaux organisés** : chaque donnée reste dans sa colonne ; sur téléphone, défilement horizontal propre (aucun chevauchement).
- Page **❓ Aide** intégrée expliquant le fonctionnement pas à pas.
- **Démarre sur un formulaire vide** : saisissez vos propres données.
- Bouton **🧪 Test** : remplit le formulaire avec le jeu de données complet type ENR/UPCI.
- Export / import des données en **JSON**.
- Le rapport généré reste entièrement en français (document officiel).

## Moteur métrologique dynamique

Aucune valeur d'EMT n'est codée en dur dans l'application : toutes les limites d'acceptation sont calculées par le moteur métrologique (intégré dans `index.html`) à partir de la configuration technique de chaque instrument :

- **Données techniques** : Max, Min, e, d, classe de précision (I/II/III/IIII), type d'instrument, nombre de points d'appui, type de vérification (initiale ou en service), référence réglementaire applicable.
- **Référence réglementaire** : [OIML R 76-1:2006 / R 76-2:2006](https://www.oiml.org) — EMT selon la classe et m en e (§3.5.1.2), EMT en service = 2 × EMT initiale (§3.5.1.3), répétabilité (§3.6.1), excentration (§3.6.2), seuil de discrimination (§3.8), fluage ΔP ≤ 0,5 e (§3.9.4.1).
- **Limites par essai avec source** : chaque test (performance de pesage, excentration, mobilité, fidélité, fluage) utilise sa propre équation et sa propre limite, et la **source réglementaire de chaque limite est affichée** (info-bulle des cellules EMT, page de configuration, encadré du rapport).
- **Configuration incomplète** : si une donnée obligatoire manque, le bandeau « Configuration métrologique incomplète » s'affiche, les verdicts sont suspendus et **aucun verdict de succès n'est émis**.
- **Page « Configuration métrologique »** : données techniques, paramètres légaux, EMT par plage de charge, limites de chaque essai, formules utilisées, source de chaque règle et date de dernière modification.
- **Journal d'audit** : chaque saisie, résultat calculé, limite utilisée, modification manuelle de verdict, utilisateur et référence réglementaire sont enregistrés (exportés avec le JSON).
- **🗂 Dossier (archives)** : les rapports archivés sont des copies immuables ; modifier un nouveau rapport ou sa configuration n'affecte jamais les rapports historiques.

## Tests

Vérifier tous les calculs (valeurs de référence du rapport OAM original) :

```bash
node tests/test-moteur.js
```

Le test extrait le moteur intégré de `index.html` et le vérifie : **69 vérifications** (PASS).

## Installation sur téléphone (PWA)

L'application est une **PWA** : installable comme une vraie application, utilisable **hors ligne**.

1. Héberger les fichiers (par ex. GitHub Pages : *Settings → Pages → branch `main`*).
2. Ouvrir l'URL dans Chrome (Android) ou Safari (iPhone).
3. **Android (Chrome)** : menu ⋮ → *Ajouter à l'écran d'accueil* / *Installer l'application*.
4. **iPhone (Safari)** : bouton Partager → *Sur l'écran d'accueil*.

Fichiers PWA : `manifest.json`, `sw.js` (cache hors ligne), `icons/`.

## APK (optionnel)

Générer un fichier APK depuis l'URL hébergée avec [PWABuilder](https://www.pwabuilder.com) : coller l'URL, puis *Package for stores → Android*.

> `rapport-essais-pont-bascule.html` est l'ancienne version (bureau, français uniquement), conservée pour référence — remplacée par `index.html`.
