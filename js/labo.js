/* Labo des algorithmes — script de la page (sorti de index.html pour la CSP stricte). */
(function(){
"use strict";

/* ---------- Outils d'affichage ---------- */
var FINE = " ";          // espace fine insécable (milliers)
var INS = " ";           // espace insécable
var SUP = {"0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹","-":"⁻"};

function groupe(txt){          // "-1234567" -> "−1 234 567"
  var neg = txt.charAt(0) === "-";
  var d = neg ? txt.slice(1) : txt;
  d = d.replace(/\B(?=(\d{3})+(?!\d))/g, FINE);
  return (neg ? "−" : "") + d;
}
function exposant(e){ return String(e).split("").map(function(c){ return SUP[c]; }).join(""); }
function decimal(x, dec){      // 36.50 -> "36,5"
  var s = x.toFixed(dec);
  if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s.replace(".", ",");
}
function nombre(x){            // nombre réel lisible
  if (x >= 100) return groupe(String(Math.round(x)));
  if (x >= 10) return decimal(x, 1);
  return decimal(x, 2);
}
function scientifique(L){      // affiche 10^L sous la forme « 1,2 × 10¹⁸ »
  var e = Math.floor(L);
  var m = Math.round(Math.pow(10, L - e) * 10) / 10;
  if (m >= 10){ m = 1; e += 1; }
  return decimal(m, 1) + INS + "×" + INS + "10" + exposant(e);
}
function deuxChiffres(x){      // arrondi à 2 chiffres significatifs
  var p = Math.pow(10, Math.floor(Math.log10(x)) - 1);
  return Math.round(x / p) * p;
}

function esc(s){               // texte saisi réaffiché : encodé (défense en profondeur)
  return String(s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}

/* ---------- Onglets ---------- */
var onglets = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
function ouvrir(id){
  onglets.forEach(function(b){
    var actif = b.id === id;
    b.setAttribute("aria-selected", actif ? "true" : "false");
    b.tabIndex = actif ? 0 : -1;
    document.getElementById(b.getAttribute("aria-controls")).hidden = !actif;
  });
}
onglets.forEach(function(b, i){
  b.addEventListener("click", function(){
    ouvrir(b.id);
    try { history.replaceState(null, "", b.id === "t-course" ? "#course" : "#vol"); } catch(e){}
  });
  b.addEventListener("keydown", function(e){
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var j = (i + (e.key === "ArrowRight" ? 1 : -1) + onglets.length) % onglets.length;
    ouvrir(onglets[j].id); onglets[j].focus();
  });
});
if (location.hash === "#course") ouvrir("t-course");

/* ======================================================
   VOL DE SYRACUSE
   ====================================================== */
var LIMITE_ETAPES = 100000;

function lireEntier(brut){
  var s = brut.trim().replace(/[\s'’  ]/g, "").replace(/^[−–]/, "-").replace(/^\+/, "");
  if (s === "") return { erreur: "vide" };
  var dec = /^(-?\d+)[.,](\d*)$/.exec(s);
  if (dec){
    if (/^0*$/.test(dec[2])) s = dec[1];          // 12,0 est un entier
    else return { erreur: "virgule", texte: brut.trim() };
  }
  if (!/^-?\d+$/.test(s)) return { erreur: "texte" };
  if (s.replace("-", "").replace(/^0+(?=\d)/, "").length > 40) return { erreur: "long" };
  return { n: BigInt(s) };
}

function calculerVol(n){
  var valeurs = [n], x = n;
  if (n >= 1n){
    var montees = 0, descentes = 0;
    while (x !== 1n){
      if (x % 2n === 0n){ x = x / 2n; descentes++; }
      else { x = 3n * x + 1n; montees++; }
      valeurs.push(x);
      if (valeurs.length > LIMITE_ETAPES) return { type: "interrompu", valeurs: valeurs };
    }
    return { type: "atterri", valeurs: valeurs, montees: montees, descentes: descentes };
  }
  // n ≤ 0 : les valeurs restent ≤ 0 et n'atteignent jamais 1 → on détecte la boucle
  var vus = new Map();
  for (var i = 0; i < LIMITE_ETAPES; i++){
    var cle = x.toString();
    if (vus.has(cle)){
      return { type: "boucle", valeurs: valeurs.slice(0, i + 1), cycle: valeurs.slice(vus.get(cle), i) };
    }
    vus.set(cle, i);
    x = (x % 2n === 0n) ? x / 2n : 3n * x + 1n;
    valeurs.push(x);
  }
  return { type: "interrompu", valeurs: valeurs };
}

function pluriel(k, mot){ return k < 2 ? mot : mot + "s"; }   // 0 et 1 au singulier

function courbe(valeurs){
  var W = 340, H = 150, G = 6, B = 128;   // largeur, hauteur, marge gauche, ligne du sol
  var nums = valeurs.map(function(v){ return Number(v); });
  var max = Math.max.apply(null, nums);
  var iMax = nums.indexOf(max);
  var dx = (W - 2 * G) / (nums.length - 1);
  var pts = nums.map(function(v, i){
    return [G + i * dx, B - (v / max) * (B - 22)];
  });
  var d = "M" + pts.map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L");
  var aire = d + " L" + pts[pts.length - 1][0].toFixed(1) + " " + B + " L" + G + " " + B + " Z";
  var px = pts[iMax][0], py = pts[iMax][1];
  var ancre = px > W * 0.7 ? "end" : (px < W * 0.3 ? "start" : "middle");
  var etapes = valeurs.length - 1;
  return '<figure class="courbe"><figcaption>Altitude à chaque étape</figcaption>' +
    '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Courbe du vol : altitude maximale ' + groupe(valeurs[iMax].toString()) + ' à l\'étape ' + iMax + '">' +
      '<path class="aire" d="' + aire + '"/>' +
      '<line class="sol" x1="0" y1="' + B + '" x2="' + W + '" y2="' + B + '"/>' +
      '<path class="trace" pathLength="1" d="' + d + '"/>' +
      '<circle class="pic" cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="5"/>' +
      '<text class="etiq" x="' + px.toFixed(1) + '" y="' + (py - 10).toFixed(1) + '" text-anchor="' + ancre + '">' + groupe(valeurs[iMax].toString()) + '</text>' +
      '<text class="etiq-douce" x="' + G + '" y="' + (H - 4) + '">départ</text>' +
      '<text class="etiq-douce" x="' + (W - G) + '" y="' + (H - 4) + '" text-anchor="end">étape ' + etapes + '</text>' +
    '</svg></figure>';
}

function suite(valeurs, fin){
  var txt = valeurs.map(function(v){ return groupe(v.toString()); }).join(" → ");
  return '<details><summary>Voir les ' + groupe(String(valeurs.length)) + ' valeurs du vol</summary><p class="suite">' + txt + (fin || "") + '</p></details>';
}

var historique = new Map();
function majHistorique(){
  var liste = Array.from(historique.entries()).sort(function(a, b){ return b[1] - a[1]; });
  var html = liste.map(function(e){
    var duree = e[1] === Infinity ? "sans fin" : groupe(String(e[1])) + " " + pluriel(e[1], "étape");
    return '<li><span>' + groupe(e[0]) + '</span><span>' + duree + '</span></li>';
  }).join("");
  document.getElementById("liste-vols").innerHTML = html;
  document.getElementById("historique").hidden = liste.length < 2;
}

var sortieVol = document.getElementById("sortie-vol");

function lancer(brut){
  var lu = lireEntier(brut);
  if (lu.erreur){
    var msg = {
      vide: "Entrez un nombre entier, par exemple 7.",
      texte: "Entrez uniquement des chiffres, par exemple 27.",
      long: "Choisissez un nombre de 40 chiffres au plus.",
      virgule: "« " + esc(lu.texte || "") + " » n'est pas un nombre entier : il n'est ni pair ni impair, donc la règle ne s'applique pas."
    }[lu.erreur];
    sortieVol.innerHTML = '<p class="message">' + msg + '</p>';
    return;
  }
  var n = lu.n, r = calculerVol(n), nTxt = groupe(n.toString());

  if (r.type === "boucle"){
    var cyc = r.cycle.map(function(v){ return groupe(v.toString()); }).join(" → ") + " → " + groupe(r.cycle[0].toString()) + " → …";
    sortieVol.innerHTML =
      '<article class="billet sans-fin">' +
        '<div class="billet-corps"><p class="b-tete">Vol n°</p><p class="b-num">' + nTxt + '</p>' +
          '<p class="b-texte">Ce vol tourne en rond pour toujours :</p><p class="b-cycle">' + cyc + '</p></div>' +
        '<div class="billet-talon"><p class="t-num">∞</p><p class="t-lib">sans fin</p></div>' +
      '</article>' +
      '<p class="note">Ce programme s\'est arrêté parce qu\'il a reconnu une valeur déjà vue. Sans cette précaution, il tournerait à l\'infini. Un algorithme doit se terminer pour toutes les entrées possibles, même celles que l\'on n\'avait pas prévues.</p>';
    historique.set(n.toString(), Infinity); majHistorique();
    return;
  }
  if (r.type === "interrompu"){
    sortieVol.innerHTML = '<p class="message">Vol interrompu après ' + groupe(String(LIMITE_ETAPES)) + ' étapes sans atterrir.</p>';
    return;
  }

  var etapes = r.valeurs.length - 1;
  var max = r.valeurs[0], iMax = 0;
  r.valeurs.forEach(function(v, i){ if (v > max){ max = v; iMax = i; } });

  var html =
    '<article class="billet">' +
      '<div class="billet-corps"><p class="b-tete">Vol n°</p><p class="b-num">' + nTxt + '</p>' +
        '<dl class="b-infos">' +
          '<div><dt>Altitude max</dt><dd>' + groupe(max.toString()) + '</dd></div>' +
          '<div><dt>Atteinte à l\'étape</dt><dd>' + iMax + '</dd></div>' +
          '<div><dt>Montées (×3+1)</dt><dd>' + groupe(String(r.montees)) + '</dd></div>' +
          '<div><dt>Descentes (÷2)</dt><dd>' + groupe(String(r.descentes)) + '</dd></div>' +
        '</dl></div>' +
      '<div class="billet-talon"><p class="t-num">' + groupe(String(etapes)) + '</p><p class="t-lib">' + pluriel(etapes, "étape") + '</p></div>' +
    '</article>';
  if (etapes === 0) html += '<p class="note">Vous êtes déjà à l\'arrivée : 1 est l\'aéroport d\'atterrissage.</p>';
  else html += courbe(r.valeurs) + suite(r.valeurs);
  sortieVol.innerHTML = html;
  historique.set(n.toString(), etapes); majHistorique();
}

var champVol = document.getElementById("n-vol");
document.getElementById("f-vol").addEventListener("submit", function(e){
  e.preventDefault(); lancer(champVol.value); champVol.blur();
});
document.querySelectorAll("[data-n]").forEach(function(b){
  b.addEventListener("click", function(){ champVol.value = b.dataset.n; lancer(b.dataset.n); });
});

/* ======================================================
   COURSE DES ALGORITHMES
   ====================================================== */
var L_AN = Math.log10(31557600e9);                 // 1 an (365,25 j) en ns
var L_UNIVERS = Math.log10(13.8e9) + L_AN;         // âge de l'Univers (13,8 milliards d'années) en ns
var L_ECHELLE = 28;                                // la barre pleine = 10^28 ns
var N_MAX = 1000000000;

var ALGOS = [
  { nom: "Carte du milieu", formule: "⌊log₂ n⌋ + 1",
    desc: "On retourne la carte du milieu et on élimine la moitié des cartes à chaque fois (cartes triées).",
    exact: function(n){ return BigInt(n.toString(2).length); },
    L: function(n){ return Math.log10(n.toString(2).length); } },
  { nom: "Une par une", formule: "n",
    desc: "On retourne les cartes dans l'ordre jusqu'à la bonne. Vérifier un partage du butin demande aussi environ n instructions.",
    exact: function(n){ return BigInt(n); },
    L: function(n){ return Math.log10(n); } },
  { nom: "Chaque carte contre chaque autre", formule: "n²",
    desc: "On compare chaque carte à toutes les autres, par exemple pour repérer des doublons : environ n² comparaisons.",
    exact: function(n){ return BigInt(n) * BigInt(n); },
    L: function(n){ return 2 * Math.log10(n); } },
  { nom: "Tous les partages du butin", formule: "2ⁿ",
    desc: "Chaque pièce va dans le tas A ou dans le tas B : 2 × 2 × … × 2 = 2ⁿ partages à essayer.",
    exact: function(n){ return n <= 49 ? 2n ** BigInt(n) : null; },
    L: function(n){ return n * Math.log10(2); } }
];

function texteInstructions(exact, L){
  if (exact !== null && exact.toString().length <= 15){
    return groupe(exact.toString()) + " " + (exact === 1n ? "instruction" : "instructions");
  }
  return "≈" + INS + scientifique(L) + " instructions";
}

function texteDuree(L){   // L = log10(durée en ns)
  if (L < 3) return nombre(Math.pow(10, L)) + " ns";
  if (L < 6) return nombre(Math.pow(10, L - 3)) + " µs";
  if (L < 9) return nombre(Math.pow(10, L - 6)) + " ms";
  var s = Math.pow(10, L - 9);
  if (s < 60) return nombre(s) + " s";
  if (s < 3600) return nombre(s / 60) + " min";
  if (s < 86400) return nombre(s / 3600) + " h";
  if (s < 31557600){ var j = s / 86400; return nombre(j) + (j < 2 ? " jour" : " jours"); }
  var La = L - L_AN;
  if (La < 6){ var a = Math.pow(10, La); return nombre(a) + (a < 2 ? " an" : " ans"); }
  return "≈" + INS + scientifique(La) + " ans";
}

function texteUnivers(L){
  if (L < L_UNIVERS) return "";
  var r = L - L_UNIVERS;
  var fois = r < 6 ? groupe(String(deuxChiffres(Math.pow(10, r)))) : scientifique(r);
  return "Plus long que l'âge de l'Univers : environ " + fois + " fois son âge.";
}

/* Construction du tableau */
var REPERES = [
  { L: 9, nom: "1 s" },
  { L: L_AN, nom: "1 an" },
  { L: L_UNIVERS, nom: "Univers" }
];
function pct(L){ return Math.min(L / L_ECHELLE, 1) * 100; }
/* Repères de l'axe et graduations des barres : leur position est posée via le
   CSSOM, car la CSP stricte interdit les attributs style="" dans le HTML. */
function repere(r, cls){
  var s = document.createElement("span");
  if (cls) s.className = cls;
  s.style.left = pct(r.L).toFixed(2) + "%";
  return s;
}
var axe = document.getElementById("axe");
REPERES.forEach(function(r){ var s = repere(r); s.textContent = r.nom; axe.appendChild(s); });
document.getElementById("algos").innerHTML = ALGOS.map(function(a, i){
  return '<li class="algo">' +
    '<div class="algo-tete"><h3>' + a.nom + '</h3><span class="formule">' + a.formule + '</span></div>' +
    '<p class="algo-desc">' + a.desc + '</p>' +
    '<div class="piste"><div class="barre" id="barre-' + i + '"></div></div>' +
    '<p class="algo-chiffres"><span id="ops-' + i + '"></span><span class="duree" id="duree-' + i + '"></span></p>' +
    '<p class="univers" id="univers-' + i + '"></p>' +
  '</li>';
}).join("");
document.querySelectorAll("#algos .piste").forEach(function(piste){
  REPERES.forEach(function(r){ piste.appendChild(repere(r, "tic")); });
});

function majCourse(n){
  ALGOS.forEach(function(a, i){
    var L = a.L(n);
    var barre = document.getElementById("barre-" + i);
    barre.style.width = Math.max(pct(L), 1.5) + "%";
    barre.className = "barre" + (L >= L_AN ? " tres-lent" : (L >= 9 ? " lent" : ""));
    document.getElementById("ops-" + i).textContent = texteInstructions(a.exact(n), L);
    document.getElementById("duree-" + i).textContent = texteDuree(L);
    document.getElementById("univers-" + i).textContent = texteUnivers(L);
  });
}

var champC = document.getElementById("n-course");
var curseur = document.getElementById("r-course");
var msgC = document.getElementById("msg-course");

function choisir(brut, depuisCurseur){
  var s = String(brut).trim().replace(/[\s'’  ]/g, "");
  if (s === "") { msgC.hidden = true; return; }
  if (!/^\d+$/.test(s) || Number(s) < 1 || Number(s) > N_MAX){
    msgC.textContent = "Choisissez un nombre entier entre 1 et 1 000 000 000.";
    msgC.hidden = false; return;
  }
  msgC.hidden = true;
  var n = Number(s);
  if (!depuisCurseur){ curseur.value = Math.min(n, 100); }
  majCourse(n);
}
champC.addEventListener("input", function(){ choisir(champC.value, false); });
curseur.addEventListener("input", function(){ champC.value = curseur.value; choisir(curseur.value, true); });
document.getElementById("f-course").addEventListener("submit", function(e){ e.preventDefault(); champC.blur(); });
document.querySelectorAll("[data-c]").forEach(function(b){
  b.addEventListener("click", function(){ champC.value = groupe(b.dataset.c); choisir(b.dataset.c, false); });
});
majCourse(16);

})();
