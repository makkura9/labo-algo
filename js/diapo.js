/* Tous les algorithmes ne se valent pas — script de la page (sorti de diapo.html pour la CSP stricte). */
(function(){
"use strict";
var toile = document.getElementById("toile");
function ajuster(){ toile.style.setProperty("--s", Math.min(innerWidth / 1600, innerHeight / 900)); }
addEventListener("resize", ajuster); ajuster();

var diapos = Array.prototype.slice.call(document.querySelectorAll(".diapo"));
var phases = Array.prototype.slice.call(document.querySelectorAll(".phase"));
var compteur = document.getElementById("compteur");
var i = 0, etape = 0;

/* ---------- temps de séance ---------- */
var debut = null;
var DUREES = [5, 10, 12, 12, 6];
function majTemps(){
  var el = document.getElementById("temps"), m = document.getElementById("maintenant");
  if (debut === null){ el.textContent = "0:00"; m.style.display = "none"; return; }
  var s = Math.floor((Date.now() - debut) / 1000);
  el.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  // position du curseur, en tenant compte des écarts entre les blocs
  var minutes = s / 60, cumul = 0, gauche = 0, larg = document.getElementById("phases").clientWidth;
  var unite = (larg - 6 * (DUREES.length - 1)) / 45;
  for (var k = 0; k < DUREES.length; k++){
    if (minutes <= cumul + DUREES[k] || k === DUREES.length - 1){
      gauche += Math.min(minutes - cumul, DUREES[k]) * unite; break;
    }
    gauche += DUREES[k] * unite + 6; cumul += DUREES[k];
  }
  m.style.display = "block"; m.style.left = Math.min(gauche, larg) + "px";
  m.style.background = minutes > 45 ? "#C62828" : "#15233F";
}
setInterval(majTemps, 1000);

/* ---------- animation « couper en deux » ---------- */
var minuterieMoitie = null;
function lancerMoitie(instantane){
  var reste = document.getElementById("m-reste"), q = document.getElementById("m-q"), barre = document.getElementById("m-rempli");
  clearInterval(minuterieMoitie);
  var n = 1000000, k = 0;
  function afficherEtat(){
    reste.textContent = n.toLocaleString("fr-CH").replace(/[’']/g, " ");
    q.textContent = k;
    barre.style.width = Math.max(n / 1000000 * 100, 0.4) + "%";
  }
  if (instantane){ n = 1; k = 20; afficherEtat(); return; }
  afficherEtat();
  minuterieMoitie = setInterval(function(){
    n = Math.ceil(n / 2); k++; afficherEtat();
    if (n === 1) clearInterval(minuterieMoitie);
  }, 260);
}
function remettreMoitie(){
  clearInterval(minuterieMoitie);
  document.getElementById("m-reste").textContent = "1 000 000";
  document.getElementById("m-q").textContent = "0";
  document.getElementById("m-rempli").style.width = "100%";
}

/* ---------- vol de 27 ---------- */
(function(){
  var v = [27], x = 27;
  while (x !== 1){ x = x % 2 ? 3 * x + 1 : x / 2; v.push(x); }
  var max = Math.max.apply(null, v), W = 1000, H = 250;
  var pts = v.map(function(y, k){ return (k / (v.length - 1) * W).toFixed(1) + "," + (H - 8 - y / max * (H - 24)).toFixed(1); });
  document.getElementById("vol27").innerHTML =
    '<polygon class="aire" points="0,' + H + ' ' + pts.join(" ") + ' ' + W + ',' + H + '"/>' +
    '<polyline class="trace" points="' + pts.join(" ") + '"/>';
})();

/* ---------- chronomètres ---------- */
var bipCtx = null;
function bip(){
  try {
    bipCtx = bipCtx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.3, 0.6].forEach(function(t){
      var o = bipCtx.createOscillator(), g = bipCtx.createGain(), d = bipCtx.currentTime + t;
      o.frequency.value = 880; o.connect(g); g.connect(bipCtx.destination);
      g.gain.setValueAtTime(0.0001, d); g.gain.exponentialRampToValueAtTime(0.3, d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, d + 0.2); o.start(d); o.stop(d + 0.22);
    });
  } catch(e){}
}
function format(s){ s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
var chronos = Array.prototype.slice.call(document.querySelectorAll(".chrono")).map(function(el){
  var total = Number(el.dataset.sec);
  el.innerHTML = '<svg viewBox="0 0 120 120"><circle class="ch-fond" cx="60" cy="60" r="52"/><circle class="ch-arc" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="100 100"/></svg>' +
    '<div class="ch-temps">' + format(total) + '</div><button class="ch-btn" type="button">Démarrer</button>';
  var c = { el: el, total: total, restant: total, fin: null, boucle: null };
  c.arc = el.querySelector(".ch-arc"); c.temps = el.querySelector(".ch-temps"); c.btn = el.querySelector(".ch-btn");
  c.btn.addEventListener("click", function(e){ e.stopPropagation(); basculer(c); });
  el.chrono = c;
  return c;
});
function dessiner(c){
  c.temps.textContent = c.restant <= 0 ? "Fini" : format(c.restant);
  c.arc.setAttribute("stroke-dasharray", (Math.max(c.restant, 0) / c.total * 100).toFixed(2) + " 100");
}
function basculer(c){
  if (c.restant <= 0){ remettre(c); return; }
  if (c.boucle){                      // pause
    clearInterval(c.boucle); c.boucle = null; c.restant = (c.fin - Date.now()) / 1000;
    c.el.classList.remove("en-cours"); c.btn.textContent = "Reprendre"; return;
  }
  c.fin = Date.now() + c.restant * 1000;
  c.el.classList.add("en-cours"); c.btn.textContent = "Pause";
  c.boucle = setInterval(function(){
    c.restant = (c.fin - Date.now()) / 1000;
    if (c.restant <= 0){
      clearInterval(c.boucle); c.boucle = null; c.restant = 0;
      c.el.classList.remove("en-cours"); c.el.classList.add("fini"); c.btn.textContent = "Remettre à zéro"; bip();
    }
    dessiner(c);
  }, 200);
}
function remettre(c){
  clearInterval(c.boucle); c.boucle = null; c.restant = c.total;
  c.el.classList.remove("en-cours", "fini"); c.btn.textContent = "Démarrer"; dessiner(c);
}

/* ---------- navigation ---------- */
function frags(d){ return Array.prototype.slice.call(d.querySelectorAll(".f")); }
function declencher(f, instantane){ if (f.dataset.action === "moitie") lancerMoitie(instantane); }
function afficher(n, toutVoir){
  diapos[i].classList.remove("active");
  i = Math.max(0, Math.min(diapos.length - 1, n));
  var d = diapos[i]; d.classList.add("active");
  var fs = frags(d);
  etape = toutVoir ? fs.length : 0;
  fs.forEach(function(f, k){ f.classList.toggle("vu", k < etape); if (k >= etape && f.dataset.action === "moitie") remettreMoitie(); });
  if (toutVoir) fs.forEach(function(f){ declencher(f, true); });
  var ph = Number(d.dataset.phase);
  phases.forEach(function(p, k){
    p.classList.toggle("active", k + 1 === ph);
    p.classList.toggle("passee", k + 1 < ph);
  });
  compteur.textContent = i === 0 ? "" : i + " / " + (diapos.length - 1);
  compteur.style.color = d.classList.contains("bleue") ? "#C9D7F0" : "";
  if (i > 0 && debut === null){ debut = Date.now(); majTemps(); }
  try { history.replaceState(null, "", "#" + (i + 1)); } catch(e){}
}
function suivant(){
  var fs = frags(diapos[i]);
  if (etape < fs.length){ fs[etape].classList.add("vu"); declencher(fs[etape], false); etape++; }
  else if (i < diapos.length - 1) afficher(i + 1, false);
}
function precedent(){
  if (etape > 0){
    etape--; var f = frags(diapos[i])[etape]; f.classList.remove("vu");
    if (f.dataset.action === "moitie") remettreMoitie();
  } else if (i > 0) afficher(i - 1, true);
}
function chronoCourant(){ var el = diapos[i].querySelector(".chrono"); return el ? el.chrono : null; }
function basculerCalque(id){ var el = document.getElementById(id); el.style.display = el.style.display === (id === "aide" ? "flex" : "block") ? "none" : (id === "aide" ? "flex" : "block"); }

document.addEventListener("keydown", function(e){
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  var k = e.key;
  if (document.getElementById("noir").style.display === "block" && k !== "b" && k !== "B" && k !== ".") { basculerCalque("noir"); e.preventDefault(); return; }
  if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].indexOf(k) >= 0){ e.preventDefault(); suivant(); }
  else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].indexOf(k) >= 0){ e.preventDefault(); precedent(); }
  else if (k === "Home"){ afficher(0, false); }
  else if (k === "End"){ afficher(diapos.length - 1, false); }
  else if (k === "t" || k === "T"){ var c = chronoCourant(); if (c) basculer(c); }
  else if (k === "r" || k === "R"){ var c2 = chronoCourant(); if (c2) remettre(c2); }
  else if (k === "f" || k === "F"){
    if (!document.fullscreenElement){ var r = document.documentElement.requestFullscreen; if (r) r.call(document.documentElement).catch(function(){}); }
    else if (document.exitFullscreen) document.exitFullscreen();
  }
  else if (k === "b" || k === "B" || k === "."){ basculerCalque("noir"); }
  else if (k === "?" || k === "h" || k === "H"){ basculerCalque("aide"); }
  else if (k === "s" || k === "S"){ debut = Date.now(); majTemps(); }
});
toile.addEventListener("click", function(e){
  if (e.target.closest("button")) return;
  if (document.getElementById("aide").style.display === "flex"){ basculerCalque("aide"); return; }
  if (document.getElementById("noir").style.display === "block"){ basculerCalque("noir"); return; }
  suivant();
});

var depart = parseInt((location.hash || "").slice(1), 10);
diapos[0].classList.add("active");
afficher(isNaN(depart) ? 0 : depart - 1, false);
})();
