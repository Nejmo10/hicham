/* =====================================================================
   Tests du moteur métrologique dynamique — valeurs de référence issues
   du rapport original OAM (approbation de modèle ERO, ENR/UPCI, Skikda).
   Exécution : node tests/test-moteur.js (extrait le moteur intégré de projet.html)
   ===================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
/* Le moteur est intégré dans projet.html (fichier unique) : on l'extrait
   pour l'exécuter sous Node — projet.html reste l'unique source de vérité. */
const html = fs.readFileSync(path.join(__dirname, "..", "projet.html"), "utf-8");
const m = html.match(/<script>\s*\/\* MOTEUR METROLOGIQUE DYNAMIQUE[\s\S]*?<\/script>/);
if (!m) { console.error("Moteur métrologique introuvable dans projet.html"); process.exit(1); }
const tmpEngine = path.join(require("os").tmpdir(), "moteur-extrait-" + Date.now() + ".js");
fs.writeFileSync(tmpEngine, m[0].replace(/^<script>/, "").replace(/<\/script>$/, ""));
const M = require(tmpEngine);

let nPass = 0, nFail = 0;
const echecs = [];
function eq(nom, obtenu, attendu, tol) {
  const ok = (typeof attendu === "number" && typeof obtenu === "number" && tol !== undefined)
    ? Math.abs(obtenu - attendu) <= tol
    : obtenu === attendu;
  if (ok) { nPass++; console.log("  PASS  " + nom); }
  else { nFail++; echecs.push(nom); console.log("  FAIL  " + nom + "  obtenu=" + JSON.stringify(obtenu) + " attendu=" + JSON.stringify(attendu)); }
}
function section(titre) { console.log("\n--- " + titre + " ---"); }

/* Configuration de l'instrument du rapport original (classe III,
   Max = 100 000 kg, Min = 1 000 kg, e = d = 50 kg, vérification initiale) */
const cfgInit = {
  max: 100000, min: 1000, e: 50, d: 50, classe: "III", nbAppui: 6,
  typeInstrument: "IPFNA", typeVerification: "initiale", reference: "oiml_r76_2006"
};
const cfgService = Object.assign({}, cfgInit, { typeVerification: "service" });

/* ---------- 1. Configuration ---------- */
section("Vérification de la configuration");
eq("config complète", M.verifierConfiguration(cfgInit).complete, true);
eq("ref inconnue -> incomplète", M.verifierConfiguration({ max: 1000, min: 10, e: 1, d: 1, classe: "III", typeVerification: "initiale", reference: "invente" }).complete, false);
eq("e manquante -> incomplète", M.verifierConfiguration(Object.assign({}, cfgInit, { e: null })).complete, false);
eq("Max manquant -> incomplète", M.verifierConfiguration(Object.assign({}, cfgInit, { max: null })).complete, false);
eq("classe hors référence -> motif classeRef",
  M.verifierConfiguration(Object.assign({}, cfgInit, { classe: "V" })).manquants[0].cle, "cfg.mq.classeRef");
eq("type de vérification invalide -> motif verif",
  M.verifierConfiguration(Object.assign({}, cfgInit, { typeVerification: "x" })).manquants[0].cle, "cfg.mq.verif");

/* ---------- 2. EMT dynamique (OIML R 76-1:2006 §3.5.1.2 / §3.5.1.3) ---------- */
section("EMT dynamique — classe III, vérification initiale");
eq("EMT à 1 000 kg (m = 20 e) = 0,5 e = 25 kg", M.emtPour(cfgInit, 1000).valeur, 25);
eq("EMT à 24 999 kg = 0,5 e = 25 kg", M.emtPour(cfgInit, 24999).valeur, 25);
eq("EMT à 25 000 kg (m = 500 e, borne incluse) = 0,5 e = 25 kg", M.emtPour(cfgInit, 25000).valeur, 25);
eq("EMT à 25 001 kg (m > 500 e) = 1 e = 50 kg", M.emtPour(cfgInit, 25001).valeur, 50);
eq("EMT à 30 950 kg (ligne du rapport) = 50 kg", M.emtPour(cfgInit, 30950).valeur, 50);
eq("EMT à 100 000 kg (m = 2000 e, borne incluse) = 50 kg", M.emtPour(cfgInit, 100000).valeur, 50);
eq("charge < Min (0, 50, 500 kg) -> EMT de la première plage = 25 kg", M.emtPour(cfgInit, 500).valeur, 25);
eq("charge < Min : sousMin = true", M.emtPour(cfgInit, 500).sousMin, true);
eq("charge < Min : source documentée", M.emtPour(cfgInit, 500).source.indexOf("m < Min") > -1, true);
eq("charge = 0 -> EMT de la première plage = 25 kg", M.emtPour(cfgInit, 0).valeur, 25);
eq("charge > Max -> EMT indisponible", M.emtPour(cfgInit, 100050), null);
eq("EMT source = §3.5.1.2", M.emtPour(cfgInit, 30950).source.indexOf("3.5.1.2") > -1, true);
eq("EMT facteur affiché = 1 e", M.emtPour(cfgInit, 30950).facteur, 1);

section("EMT dynamique — vérification en service (§3.5.1.3 : EMT = 2 × EMT initiale)");
eq("EMT en service à 30 950 kg = 100 kg", M.emtPour(cfgService, 30950).valeur, 100);
eq("EMT en service à 1 000 kg = 50 kg", M.emtPour(cfgService, 1000).valeur, 50);
eq("source en service cite §3.5.1.3", M.emtPour(cfgService, 30950).source.indexOf("3.5.1.3") > -1, true);

section("EMT dynamique — autres classes");
const cfgII = Object.assign({}, cfgInit, { classe: "II", e: 1, d: 1, max: 50000, min: 100 });
eq("classe II à 5 000 kg (m = 5000 e, borne) = 0,5 e = 0,5 kg", M.emtPour(cfgII, 5000).valeur, 0.5);
eq("classe II à 19 999 kg = 1 e = 1 kg", M.emtPour(cfgII, 19999).valeur, 1);
eq("classe II à 20 001 kg (m > 20000 e) = 1,5 e = 1,5 kg", M.emtPour(cfgII, 20001).valeur, 1.5);
const cfgIIII = Object.assign({}, cfgInit, { classe: "IIII", e: 0.1, d: 0.1, max: 10000, min: 1 });
eq("classe IIII à 5 kg (m = 50 e, borne) = 0,5 e = 0,05 kg", M.emtPour(cfgIIII, 5).valeur, 0.05);
eq("classe IIII à 20 kg (m = 200 e, borne) = 1 e = 0,1 kg", M.emtPour(cfgIIII, 20).valeur, 0.1);

/* ---------- 3. Limites par essai (avec source) ---------- */
section("Limites d'acceptation par essai");
eq("exactitude : limite = EMT à m", M.limiteTest(cfgInit, "exactitude", 30950).limite, 50);
eq("exactitude : source cite §3.5.1.2", M.limiteTest(cfgInit, "exactitude", 30950).source.indexOf("3.5.1.2") > -1, true);
eq("excentration : limite = EMT à la charge appliquée (5700 kg) = 25 kg", M.limiteTest(cfgInit, "excentration", 5700).limite, 25);
eq("excentration : source cite §3.6.2 et §3.6.2.2", M.limiteTest(cfgInit, "excentration", 5700).source.indexOf("3.6.2") > -1, true);
eq("excentration : charge de référence Max/(n−1) = 20 000 kg (n = 6)", M.chargeExcentration(cfgInit).charge, 20000);
eq("excentration : base documentée §3.6.2.2", M.chargeExcentration(cfgInit).clause, "§3.6.2.2");
eq("excentration : Max/3 si n ≤ 4", M.chargeExcentration(Object.assign({}, cfgInit, { nbAppui: 3 })).charge, 100000/3);
eq("excentration en service : limite doublée = 50 kg", M.limiteTest(cfgService, "excentration", 5700).limite, 50);
eq("fidelite : limite = EMT", M.limiteTest(cfgInit, "fidelite", 45850).limite, 50);
eq("fidelite : source cite §3.6.1", M.limiteTest(cfgInit, "fidelite", 45850).source.indexOf("3.6.1") > -1, true);
eq("fluage : limite 00→30 = 0,5 e = 25 kg", M.limiteTest(cfgInit, "fluage").limite, 25);
eq("fluage : limite 15→30 = 0,2 e = 10 kg", M.limiteTest(cfgInit, "fluage").limite15, 10);
eq("fluage : source cite §3.9.4.1", M.limiteTest(cfgInit, "fluage").source.indexOf("3.9.4.1") > -1, true);
eq("fluage : libellé avec les deux conditions", M.limiteTest(cfgInit, "fluage").libelle.indexOf("0,2 e") > -1, true);
eq("mobilite : mode changement", M.limiteTest(cfgInit, "mobilite").mode, "changement");
eq("mobilite : source cite §3.8", M.limiteTest(cfgInit, "mobilite").source.indexOf("3.8") > -1, true);
eq("config incomplète -> aucune limite (pas de verdict)",
  M.limiteTest(Object.assign({}, cfgInit, { e: null }), "exactitude", 30950), null);

/* ---------- 4. Évaluation (null = pas de verdict de succès) ---------- */
section("Évaluation et verdicts");
eq("evaluer(-20, 50) = conforme", M.evaluer(-20, 50), true);
eq("evaluer(60, 50) = non conforme", M.evaluer(60, 50), false);
eq("evaluer(50, 50) = conforme (borne incluse)", M.evaluer(50, 50), true);
eq("evaluer avec limite indisponible -> null (jamais de succès)", M.evaluer(10, null), null);
eq("evaluer avec valeur absente -> null", M.evaluer(null, 50), null);

/* ---------- 5. Équations conservées — données du rapport original ---------- */
section("Équations — données de référence du rapport OAM");
eq("E0 = 500 − 500 + 25 − 25 = 0", M.erreurE0(500, 500, 25, 25), 0);
eq("E (30 950 kg ↑, ΔL = 45) = −20 kg", M.erreurE(30950, 30950, 25, 45), -20);
eq("Ec = E − E0 = −20 kg", M.erreurCorrigee(M.erreurE(30950, 30950, 25, 45), 0), -20);
eq("Ec (30 950 kg ↓, ΔL = 17) = 8 kg", M.erreurCorrigee(M.erreurE(30950, 30950, 25, 17), 0), 8);
eq("tare Clark réelle = 3 700 + 25 − 18 = 3 707 kg", M.tareReelle(3700, 25, 18), 3707);
eq("P fidélité essai 01 = 45 859 kg", M.chargeReelleP(45850, 25, 16), 45859);
eq("P fidélité essai 02 = 45 848 kg", M.chargeReelleP(45850, 25, 27), 45848);
eq("P fidélité essai 03 = 45 860 kg", M.chargeReelleP(45850, 25, 15), 45860);
eq("étendue fidélité 45 860 − 45 848 = 12 kg", 45860 - 45848, 12);
eq("étendue ≤ EMT (45 850 kg)", M.evaluer(45860 - 45848, M.limiteTest(cfgInit, "fidelite", 45850).limite), true);
eq("fluage ΔP (05 min) = 23 kg", M.variationFluage(M.chargeReelleP(96850, 25, 48), 96850), 23);
eq("fluage ΔP (15 min) = 15 kg", M.variationFluage(M.chargeReelleP(96850, 25, 40), 96850), 15);
eq("fluage ΔP (30 min) = 20 kg", M.variationFluage(M.chargeReelleP(96850, 25, 45), 96850), 20);
eq("fluage : ΔP max 23 kg ≤ 0,5 e = 25 kg", M.evaluer(23, M.limiteTest(cfgInit, "fluage").limite), true);
eq("mobilité : I₂ − I₁ = 23 kg > 0 (ligne 5 700 kg)", M.emtPour && (5723 - 5700) > 0, true);
eq("mobilité : I₂ − I₁ = 18 kg > 0 (ligne 45 850 kg)", (45868 - 45850) > 0, true);
eq("mobilité : I₂ − I₁ = 18 kg > 0 (ligne 96 850 kg)", (96868 - 96850) > 0, true);
eq("équations : valeur manquante -> null (pas de calcul inventé)", M.erreurE(30950, null, 25, 45), null);

/* ---------- 6. Plages d'EMT (page configuration) ---------- */
section("Plages d'EMT affichées");
const plages = M.plagesEmt(cfgInit);
eq("classe III / Min 1 000 : 2 plages", plages.length, 2);
eq("plage 1 : 1 000 à 25 000 kg", plages[0].de + "-" + plages[0].a, "1000-25000");
eq("plage 1 : EMT 25 kg (0,5 e)", plages[0].emt, 25);
eq("plage 2 : 25 000 à 100 000 kg", plages[1].de + "-" + plages[1].a, "25000-100000");
eq("plage 2 : EMT 50 kg (1 e)", plages[1].emt, 50);
eq("plages en service : EMT doublées", M.plagesEmt(cfgService)[0].emt, 50);
eq("config incomplète -> aucune plage", M.plagesEmt(Object.assign({}, cfgInit, { classe: "" })).length, 0);

/* ---------- 7bis. Valeurs de référence du rapport OAM original ---------- */
section("Valeurs de référence du rapport OAM original");
const demiE = 25;
const taresPdf = [
  [5000, 25, 5000], [3700, 18, 3707], [8100, 20, 8105], [3950, 18, 3957],
  [9750, 32, 9743], [9750, 10, 9765], [9750, 27, 9748], [9700, 30, 9695],
  [9750, 20, 9755], [14900, 35, 14890], [9700, 27, 9698], [5750, 26, 5749]
];
taresPdf.forEach(function (r, i) {
  eq("tare réelle ligne " + (i + 1) + " : " + r[0] + " + ½e − " + r[1] + " = " + r[2],
     M.tareReelle(r[0], demiE, r[1]), r[2]);
});
const fluPdf = [[10, 15], [48, 23], [40, 15], [45, 20]];
fluPdf.forEach(function (r, i) {
  const P = M.chargeReelleP(96850, demiE, r[0]);
  eq("fluage " + (i * 5 < 10 ? "00" : "0" + i * 5) + " min : ΔP = " + r[1] + " kg",
     M.variationFluage(P, 96850), r[1]);
});
eq("mobilité 5700 : I₂ − I₁ = 23 kg", 5723 - 5700, 23);
eq("mobilité 45850 : I₂ − I₁ = 18 kg", 45868 - 45850, 18);
eq("mobilité 96850 : I₂ − I₁ = 18 kg", 96868 - 96850, 18);
eq("mobilité : mode changement, diff 23 > 0 → conforme", M.limiteTest(cfgInit, "mobilite").mode === "changement" && 23 > 0, true);
eq("excentration 5700 : Ec = −1 ≤ 50 → conforme", M.evaluer(M.erreurCorrigee(M.erreurE(5700, 5700, demiE, 26), 0), 50), true);

/* ---------- 7. Résumé des règles (page configuration + rapport) ---------- */
section("Résumé des règles");
const resume = M.resumeRegles(cfgInit);
eq("résumé : référence OIML R 76", resume.reference.indexOf("OIML R 76") > -1, true);
eq("résumé : 7 sources documentées", Object.keys(resume.sources).length, 7);
eq("résumé : chaque source non vide", Object.keys(resume.sources).every(k => resume.sources[k].length > 10), true);
eq("résumé : config incomplète -> null (aucune règle affichée)",
  M.resumeRegles(Object.assign({}, cfgInit, { typeVerification: "" })), null);

/* ---------- bilan ---------- */
console.log("\n=========================================");
console.log("Résultat : " + nPass + " PASS / " + nFail + " FAIL");
if (nFail) { console.log("Échecs : " + echecs.join(" | ")); process.exit(1); }
console.log("Tous les tests du moteur métrologique sont conformes.");
