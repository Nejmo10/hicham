# hicham — Rapport d'Essais (Approbation Provisoire de Modèle)

Générateur de **Rapport d'Essais d'Approbation Provisoire de Modèle** (Instrument de Pesage à Fonctionnement Non Automatique — Pont-Bascule électronique), conforme aux critères **OIML R76 classe III**.

## Utilisation (web)

Ouvrir [`index.html`](index.html) dans un navigateur : saisir les données de l'instrument et des essais, les calculs (E₀, E, Ec, EMT, tares, excentration, mobilité, fidélité, fluage…) sont automatiques, puis **Imprimer / PDF** pour générer le rapport de 8 pages.

- Interface bilingue **Français / العربية** (bouton 🌐 en haut).
- Page **❓ Aide** intégrée expliquant le fonctionnement pas à pas.
- Bouton **📋 Exemple** : jeu de données complet type ENR/UPCI.
- Export / import des données en **JSON**.
- Le rapport généré reste entièrement en français (document officiel).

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
