/* =====================================================================
   MOTEUR MÉTROLOGIQUE DYNAMIQUE — Instruments de pesage à fonctionnement
   non automatique (IPFNA).
   Aucune valeur d'EMT n'est codée en dur côté application : toutes les
   limites proviennent du registre des références réglementaires ci-dessous.
   Équations conservées (identiques au rapport original OAM) :
     E0 = I0 − L0 + ½e − ΔL0
     E  = I − L + ½e − ΔL
     Ec = E − E0
     P  = I + ½e − ΔL      (tares réelles, fidélité, fluage)
     ΔP = |P − L|
   ===================================================================== */
(function (global) {
"use strict";

/* ---------- Registre des références réglementaires ---------- */
var REFERENCES = {
  oiml_r76_2006: {
    id: "oiml_r76_2006",
    label: "OIML R 76-1:2006 / R 76-2:2006",
    classes: ["I", "II", "III", "IIII"],
    /* Bandes d'EMT à la vérification (initiale) : limite supérieure de m
       en échelons e, puis facteur d'échelon — OIML R 76-1:2006, §3.5.1.2. */
    bandes: {
      "I":    [[50000, 0.5], [200000, 1.0], [Infinity, 1.5]],
      "II":   [[5000, 0.5],  [20000, 1.0],  [Infinity, 1.5]],
      "III":  [[500, 0.5],   [2000, 1.0],   [Infinity, 1.5]],
      "IIII": [[50, 0.5],    [200, 1.0],    [Infinity, 1.5]]
    },
    sourceMpe: "OIML R 76-1:2006, §3.5.1.2 — EMT à la vérification (initiale), selon la classe et m en e",
    sourceService: "OIML R 76-1:2006, §3.5.1.3 — EMT en service = 2 × EMT à la vérification initiale",
    sourceFidelite: "OIML R 76-1:2006, §3.6.1 (répétabilité) — l'étendue des pesées d'une même charge ≤ |EMT| pour cette charge",
    sourceExcentration: "OIML R 76-1:2006, §3.6.2 (charge en différentes positions) — les indications doivent respecter les EMT",
    sourceFluage: "OIML R 76-1:2006, §3.9.4.1 (variation dans le temps) — ΔP ≤ 0,5 e pendant les 30 min (essai R 76-2 : ΔP ≤ 0,2 e entre 15 et 30 min)",
    sourceMobilite: "OIML R 76-1:2006, §3.8 (seuil de discrimination) — changement d'indication détecté (essai avec ± 1/10 d et 1,4 d)"
  }
};

function reference(id) {
  return REFERENCES[id || "oiml_r76_2006"] || null;
}

/* ---------- Configuration ---------- */
/* cfg attendu : {max, min, e, d, classe, nbAppui, typeInstrument,
                  typeVerification ("initiale"|"service"), reference} */
function verifierConfiguration(cfg) {
  var ref = reference(cfg && cfg.reference);
  var manquants = [];
  function manque(champ, cle) { manquants.push({ champ: champ, cle: cle }); }
  if (!ref) manque("reference", "cfg.mq.ref");
  else {
    if (!(cfg.max > 0)) manque("max", "cfg.mq.max");
    if (!(cfg.min >= 0)) manque("min", "cfg.mq.min");
    if (!(cfg.e > 0)) manque("e", "cfg.mq.e");
    if (!(cfg.d > 0)) manque("d", "cfg.mq.d");
    if (!cfg.classe) manque("classe", "cfg.mq.classe");
    else if (ref.classes.indexOf(cfg.classe) < 0) manque("classe", "cfg.mq.classeRef");
    if (cfg.typeVerification !== "initiale" && cfg.typeVerification !== "service")
      manque("typeVerification", "cfg.mq.verif");
  }
  return { complete: manquants.length === 0, manquants: manquants, reference: ref };
}

/* ---------- EMT dynamique ---------- */
/* Retourne {valeur, source, type} en kg, ou null si la configuration
   est incomplète ou la charge inférieure à Min (hors domaine d'EMT). */
function emtPour(cfg, m) {
  var etat = verifierConfiguration(cfg);
  if (!etat.complete) return null;
  var charge = Math.abs(Number(m) || 0);
  if (cfg.min > 0 && charge < cfg.min) return null;
  if (cfg.max > 0 && charge > cfg.max) return null;
  var bandes = etat.reference.bandes[cfg.classe];
  var facteur = null;
  for (var i = 0; i < bandes.length; i++) {
    if (charge <= bandes[i][0] * cfg.e) { facteur = bandes[i][1]; break; }
  }
  if (facteur === null) return null;
  var emt1 = facteur * cfg.e;
  var enService = cfg.typeVerification === "service";
  return {
    valeur: enService ? 2 * emt1 : emt1,
    type: enService ? "service" : "initiale",
    facteur: enService ? facteur * 2 : facteur,
    source: enService ? etat.reference.sourceMpe + " + " + etat.reference.sourceService
                      : etat.reference.sourceMpe
  };
}

/* Plages d'EMT affichables (kg) pour la page de configuration. */
function plagesEmt(cfg) {
  var etat = verifierConfiguration(cfg);
  if (!etat.complete) return [];
  var bandes = etat.reference.bandes[cfg.classe];
  var de = cfg.min;
  var out = [];
  for (var i = 0; i < bandes.length; i++) {
    var borne = bandes[i][0] * cfg.e;
    var a = Math.min(borne, cfg.max);
    if (de > cfg.max) break;
    var facteur = bandes[i][1];
    var emt1 = facteur * cfg.e;
    var enService = cfg.typeVerification === "service";
    out.push({
      de: de, a: a,
      emt: enService ? 2 * emt1 : emt1,
      enE: (enService ? "2 × " + facteur + " e" : facteur + " e"),
      source: enService ? etat.reference.sourceService : etat.reference.sourceMpe
    });
    de = borne;
    if (borne >= cfg.max) break;
  }
  return out;
}

/* ---------- Limites par essai (avec source) ---------- */
/* essai ∈ exactitude | excentration | fidelite | fluage | mobilite */
function limiteTest(cfg, essai, m) {
  if (essai === "fluage") {
    var etatF = verifierConfiguration(cfg);
    if (!etatF.complete) return null;
    return { limite: 0.5 * cfg.e, source: etatF.reference.sourceFluage,
             libelle: "ΔP ≤ 0,5 e" };
  }
  if (essai === "mobilite") {
    var etatM = verifierConfiguration(cfg);
    if (!etatM.complete) return null;
    return { mode: "changement", limite: 0, source: etatM.reference.sourceMobilite,
             libelle: "I₂ − I₁ > 0 (changement détecté)" };
  }
  var emt = emtPour(cfg, m);
  if (!emt) return null;
  var src = emt.source;
  if (essai === "fidelite") src = emt.source + " ; " + reference(cfg.reference).sourceFidelite;
  if (essai === "excentration") src = emt.source + " ; " + reference(cfg.reference).sourceExcentration;
  return { limite: emt.valeur, source: src, libelle: "|E| ≤ " + emt.valeur + " kg (" + emt.facteur + " e)" };
}

/* ---------- Évaluation ---------- */
/* Retourne true / false, ou null si la limite est indisponible
   (configuration incomplète) : aucun verdict de succès n'est émis. */
function evaluer(valeur, limite) {
  if (valeur === null || valeur === undefined || isNaN(valeur)) return null;
  if (!limite) return null;
  return Math.abs(valeur) <= limite;
}

/* ---------- Équations (inchangées — rapport OAM) ---------- */
function erreurE0(I0, L0, demiE, dL0) {
  if ([I0, L0, demiE, dL0].some(function (v) { return v === null || isNaN(v); })) return null;
  return I0 - L0 + demiE - dL0;
}
function erreurE(I, L, demiE, dL) {
  if ([I, L, demiE, dL].some(function (v) { return v === null || isNaN(v); })) return null;
  return I - L + demiE - dL;
}
function erreurCorrigee(E, E0) {
  if (E === null || isNaN(E) || E0 === null || isNaN(E0)) return null;
  return E - E0;
}
function tareReelle(I, demiE, dL) {
  if ([I, demiE, dL].some(function (v) { return v === null || isNaN(v); })) return null;
  return I + demiE - dL;
}
function chargeReelleP(I, demiE, dL) { return tareReelle(I, demiE, dL); }
function variationFluage(P, L) {
  if (P === null || isNaN(P) || L === null || isNaN(L)) return null;
  return Math.abs(P - L);
}

/* ---------- Résumé des règles (page configuration + rapport) ---------- */
function resumeRegles(cfg) {
  var etat = verifierConfiguration(cfg);
  if (!etat.complete) return null;
  var ref = etat.reference;
  return {
    reference: ref.label,
    typeVerification: cfg.typeVerification,
    emtRanges: plagesEmt(cfg),
    sources: {
      mpe: ref.sourceMpe,
      service: ref.sourceService,
      exactitude: ref.sourceMpe,
      excentration: ref.sourceExcentration,
      fidelite: ref.sourceFidelite,
      fluage: ref.sourceFluage,
      mobilite: ref.sourceMobilite
    }
  };
}

var API = {
  REFERENCES: REFERENCES,
  reference: reference,
  verifierConfiguration: verifierConfiguration,
  emtPour: emtPour,
  plagesEmt: plagesEmt,
  limiteTest: limiteTest,
  evaluer: evaluer,
  erreurE0: erreurE0,
  erreurE: erreurE,
  erreurCorrigee: erreurCorrigee,
  tareReelle: tareReelle,
  chargeReelleP: chargeReelleP,
  variationFluage: variationFluage,
  resumeRegles: resumeRegles
};

if (typeof module !== "undefined" && module.exports) module.exports = API;
if (typeof window !== "undefined") window.Metrologie = API;
global.Metrologie = API;
})(typeof self !== "undefined" ? self : this);
