(function () {
  "use strict";

  if (location.protocol !== "http:" && location.protocol !== "https:") {
    var popraviPoveznice = function (root) {
      root.querySelectorAll("a[href]").forEach(function (a) {
        var h = a.getAttribute("href");
        if (!h || /^(#|mailto:|tel:|https?:|\/\/)/i.test(h)) { return; }
        var dio = h.split("#");
        if (/\/$/.test(dio[0]) || dio[0] === "./" || dio[0] === "../") {
          a.setAttribute("href", dio[0] + "index.html" + (dio[1] ? "#" + dio[1] : ""));
        }
      });
    };
    popraviPoveznice(document);
  }

  var html = document.documentElement;
  var smanjeno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 1024px)");

  var godina = document.querySelector("[data-godina]");
  if (godina) { godina.textContent = String(new Date().getFullYear()); }

  var zaglavlje = document.getElementById("zaglavlje");
  var ceka = false;
  function stanjeZaglavlja() {
    ceka = false;
    zaglavlje.classList.toggle("is-scrolled", window.scrollY > 60);
  }
  window.addEventListener("scroll", function () {
    if (!ceka) { ceka = true; window.requestAnimationFrame(stanjeZaglavlja); }
  }, { passive: true });
  stanjeZaglavlja();

  var gumbZaglavlja = document.querySelector("[data-gumb-zaglavlja]");
  var gumbHeroja = document.querySelector("[data-gumb-heroja]");
  if (gumbZaglavlja && gumbHeroja && "IntersectionObserver" in window) {
    gumbZaglavlja.classList.add("je-skriven");
    gumbZaglavlja.setAttribute("tabindex", "-1");
    new IntersectionObserver(function (zapisi) {
      zapisi.forEach(function (z) {
        var vidljiv = z.isIntersecting;
        gumbZaglavlja.classList.toggle("je-skriven", vidljiv);
        if (vidljiv) { gumbZaglavlja.setAttribute("tabindex", "-1"); } else { gumbZaglavlja.removeAttribute("tabindex"); }
      });
    }, { rootMargin: "-72px 0px 0px 0px" }).observe(gumbHeroja);
  }

  var mega = document.querySelector("[data-mega]");
  if (mega) {
    var strelica = mega.querySelector(".izbornik__strelica");
    var mjerac = null;
    var zatvorenoU = 0;
    var otvorenoU = 0;
    var otvori = function () {
      clearTimeout(mjerac);
      if (!mega.classList.contains("is-otvoren")) { otvorenoU = Date.now(); }
      mega.classList.add("is-otvoren");
      strelica.setAttribute("aria-expanded", "true");
    };
    var zatvori = function () {
      clearTimeout(mjerac);
      zatvorenoU = Date.now();
      mega.classList.remove("is-otvoren");
      strelica.setAttribute("aria-expanded", "false");
    };
    mega.addEventListener("mouseenter", function () {
      if (!desktop.matches) { return; }
      clearTimeout(mjerac);
      mjerac = setTimeout(otvori, 80);
    });
    mega.addEventListener("mouseleave", function () {
      clearTimeout(mjerac);
      mjerac = setTimeout(zatvori, 200);
    });
    mega.addEventListener("focusin", otvori);
    mega.addEventListener("focusout", function (e) {
      if (!mega.contains(e.relatedTarget)) { zatvori(); }
    });
    strelica.addEventListener("click", function () {
      if (mega.classList.contains("is-otvoren") && Date.now() - otvorenoU > 600) { zatvori(); } else { otvori(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mega.classList.contains("is-otvoren")) { zatvori(); strelica.focus(); }
    });
    window.addEventListener("scroll", function () {
      if (mega.classList.contains("is-otvoren") && !mega.matches(":focus-within")) { zatvori(); }
    }, { passive: true });
    document.addEventListener("pointerdown", function (e) {
      if (mega.classList.contains("is-otvoren") && !mega.contains(e.target)) { zatvori(); if (mega.contains(document.activeElement)) { document.activeElement.blur(); } }
    });
  }

  var harmonike = document.querySelectorAll("details.tegoba, .faq details");
  var mirno = window.matchMedia("(prefers-reduced-motion: reduce)");
  harmonike.forEach(function (d) {
    var kliknuto = false;
    var naslov = d.querySelector("summary");
    if (naslov) { naslov.addEventListener("click", function () { kliknuto = true; }); }
    d.addEventListener("toggle", function () {
      if (!d.open || !kliknuto) { kliknuto = false; return; }
      kliknuto = false;
      requestAnimationFrame(function () {
        var vrh = d.getBoundingClientRect().top;
        var zaglavljeVisina = zaglavlje ? zaglavlje.offsetHeight : 0;
        if (!desktop.matches || vrh < zaglavljeVisina || vrh > window.innerHeight * 0.5) {
          var razmak = zaglavljeVisina + 12;
          window.scrollTo({ top: window.scrollY + vrh - razmak, behavior: mirno.matches ? "auto" : "smooth" });
          setTimeout(function () {
            var sad = d.getBoundingClientRect().top;
            if (Math.abs(sad - razmak) > 4) { window.scrollTo({ top: window.scrollY + sad - razmak, behavior: "auto" }); }
          }, 500);
        }
      });
    });
  });

  var meniGumb = document.querySelector(".meni-gumb");
  var mobilni = document.getElementById("mobilni-izbornik");
  if (meniGumb && mobilni) {
    var zatvoriMeni = function () {
      meniGumb.setAttribute("aria-expanded", "false");
      mobilni.hidden = true;
      html.style.overflow = "";
    };
    meniGumb.addEventListener("click", function () {
      var otvoren = meniGumb.getAttribute("aria-expanded") === "true";
      if (otvoren) { zatvoriMeni(); return; }
      meniGumb.setAttribute("aria-expanded", "true");
      mobilni.hidden = false;
      html.style.overflow = "hidden";
    });
    mobilni.querySelectorAll(".mobilni__strelica").forEach(function (b) {
      b.addEventListener("click", function () {
        var pod = document.getElementById(b.getAttribute("aria-controls"));
        var otvoren = b.getAttribute("aria-expanded") === "true";
        b.setAttribute("aria-expanded", otvoren ? "false" : "true");
        pod.hidden = otvoren;
      });
    });
    mobilni.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        if ((a.getAttribute("href") || "").charAt(0) === "#" && a.getAttribute("href").length > 1) { zatvoriMeni(); }
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mobilni.hidden) { zatvoriMeni(); meniGumb.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!mobilni.hidden && !mobilni.contains(e.target) && !meniGumb.contains(e.target)) { zatvoriMeni(); }
    });
    desktop.addEventListener("change", function (e) { if (e.matches) { zatvoriMeni(); } });
  }

  var statusi = document.querySelectorAll("[data-status]");
  try {
    var dijelovi = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zagreb", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
    var vrijednost = function (tip) { for (var i = 0; i < dijelovi.length; i++) { if (dijelovi[i].type === tip) { return dijelovi[i].value; } } return ""; };
    var dan = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(vrijednost("weekday"));
    var sat = parseInt(vrijednost("hour"), 10) + parseInt(vrijednost("minute"), 10) / 60;
    var radni = dan >= 0 && dan <= 4;
    var tekst = "";
    var otvoreno = false;
    if (radni && sat >= 15 && sat < 21) { tekst = "Sada otvoreno do 21 h"; otvoreno = true; }
    else if (radni && sat < 15) { tekst = "Danas otvoreno od 15 h"; }
    else if (dan >= 0 && dan <= 3) { tekst = "Sutra otvoreno od 15 h"; }
    else if (dan >= 4) { tekst = "U ponedjeljak od 15 h"; }
    if (tekst) {
      statusi.forEach(function (el) {
        var t = el.querySelector("[data-status-tekst]");
        if (t) { t.textContent = tekst; }
        el.classList.toggle("je-zatvoreno", !otvoreno);
      });
    }
  } catch (greska) {}

  var brziUpit = document.getElementById("narudzba");
  if (brziUpit) {
    var brziTel = document.getElementById("brzi-telefon");
    var brziPrivola = document.getElementById("brzi-privola");
    var provjeriBrzi = function () {
      var telOk = brziTel.value.replace(/\D/g, "").length >= 6;
      var privolaOk = brziPrivola.checked;
      brziUpit.classList.toggle("ima-gresku", !telOk);
      brziTel.setAttribute("aria-invalid", telOk ? "false" : "true");
      brziPrivola.closest("label").classList.toggle("ima-gresku", !privolaOk);
      brziPrivola.setAttribute("aria-invalid", privolaOk ? "false" : "true");
      return { tel: telOk, privola: privolaOk };
    };
    brziTel.addEventListener("input", function () { if (brziUpit.classList.contains("ima-gresku")) { provjeriBrzi(); } });
    brziPrivola.addEventListener("change", function () { if (brziPrivola.closest("label").classList.contains("ima-gresku")) { provjeriBrzi(); } });
    brziUpit.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = provjeriBrzi();
      if (!r.tel) { brziTel.focus(); return; }
      if (!r.privola) { brziPrivola.focus(); return; }
      var glavniTel = document.getElementById("telefon");
      var glavnaPrivola = document.getElementById("privola");
      var glavniObrazac = document.getElementById("obrazac");
      if (glavniTel) { glavniTel.value = brziTel.value.trim(); }
      if (glavnaPrivola) { glavnaPrivola.checked = true; }
      if (glavniObrazac) {
        glavniObrazac.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        var ime = document.getElementById("ime");
        if (ime) { setTimeout(function () { ime.focus({ preventScroll: true }); }, 450); }
      }
    });
  }

  var obrazac = document.getElementById("obrazac");
  if (obrazac) {
    var status = obrazac.querySelector(".form-status");
    var provjeri = function (polje) {
      var omotac = polje.closest(".polje");
      var ok = true;
      if (polje.type === "checkbox") { ok = polje.checked; }
      else if (polje.required) { ok = polje.value.trim() !== ""; }
      if (ok && polje.type === "email" && polje.value.trim() !== "") { ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(polje.value.trim()); }
      if (ok && polje.type === "tel" && polje.value.trim() !== "") { ok = polje.value.replace(/\D/g, "").length >= 6; }
      omotac.classList.toggle("ima-gresku", !ok);
      polje.setAttribute("aria-invalid", ok ? "false" : "true");
      return ok;
    };
    var polja = Array.prototype.slice.call(obrazac.querySelectorAll("#ime, #telefon, #email, #privola"));
    polja.forEach(function (p) {
      p.addEventListener("change", function () { if (p.closest(".polje").classList.contains("ima-gresku")) { provjeri(p); } });
      p.addEventListener("input", function () { if (p.closest(".polje").classList.contains("ima-gresku")) { provjeri(p); } });
    });
    obrazac.addEventListener("submit", function (e) {
      e.preventDefault();
      var prvo = null;
      polja.forEach(function (p) { if (!provjeri(p) && !prvo) { prvo = p; } });
      if (prvo) {
        prvo.focus({ preventScroll: true });
        var r = prvo.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight) { prvo.scrollIntoView({ block: "center" }); }
        status.innerHTML = "";
        return;
      }
      status.innerHTML = '<p class="form-poruka form-poruka--upozorenje"><span class="form-poruka__ikona" aria-hidden="true">!</span><span>Obrazac još nije povezan, pa upit nije poslan. Nazovite nas na <a href="tel:+385981744131">+385 98 174 41 31</a>.</span></p>';
    });
  }

  var karta = document.querySelector("[data-karta]");
  if (karta) {
    var lat = parseFloat(karta.dataset.lat);
    var lng = parseFloat(karta.dataset.lng);
    var zum = parseInt(karta.dataset.zoom, 10) || 17;
    var mapa = null;
    var ucitava = false;
    var cekaZum = 0;
    var ucitajSkriptu = function (gotovo) {
      if (window.L) { gotovo(); return; }
      var css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "assets/css/leaflet.css";
      document.head.appendChild(css);
      var s = document.createElement("script");
      s.src = "assets/js/leaflet.js";
      s.addEventListener("load", gotovo);
      document.head.appendChild(s);
    };
    var pokreniKartu = function (pomak) {
      if (mapa) { if (pomak > 0) { mapa.zoomIn(); } else if (pomak < 0) { mapa.zoomOut(); } return; }
      cekaZum += pomak;
      if (ucitava) { return; }
      ucitava = true;
      ucitajSkriptu(function () {
        var div = document.createElement("div");
        div.className = "karta__leaflet";
        karta.insertBefore(div, karta.firstChild);
        var L = window.L;
        mapa = L.map(div, {
          center: [lat, lng],
          zoom: zum,
          zoomControl: false,
          scrollWheelZoom: false,
          dragging: !L.Browser.mobile,
          tap: false,
          attributionControl: false
        });
        L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 }).addTo(mapa);
        L.marker([lat, lng], {
          icon: L.divIcon({ className: "leaflet-divoznaka", html: "<span>Basedent</span>", iconSize: null, iconAnchor: [44, 44] }),
          keyboard: false
        }).addTo(mapa);
        div.addEventListener("wheel", function (e) {
          if (!e.ctrlKey) { return; }
          e.preventDefault();
          if (e.deltaY < 0) { mapa.zoomIn(); } else { mapa.zoomOut(); }
        }, { passive: false });
        karta.classList.add("je-interaktivna");
        var pic = karta.querySelector("picture");
        mapa.whenReady(function () {
          setTimeout(function () { if (pic) { pic.style.display = "none"; } }, 400);
          if (cekaZum > 0) { mapa.setZoom(zum + cekaZum); } else if (cekaZum < 0) { mapa.setZoom(zum + cekaZum); }
        });
      });
    };
    karta.querySelectorAll("[data-zum]").forEach(function (b) {
      b.addEventListener("click", function () { pokreniKartu(parseInt(b.dataset.zum, 10)); });
    });
    karta.addEventListener("dblclick", function (e) {
      if (!mapa && e.target.closest(".karta__slika, picture")) { pokreniKartu(1); }
    });
  }
})();
