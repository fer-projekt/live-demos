(function () {
var html = document.documentElement;
var smanjeno = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function razina() { return html.getAttribute("data-mkm-fx-level") || "srednji"; }
if (!("IntersectionObserver" in window) || smanjeno || razina() === "tih") {
document.querySelectorAll("[data-mkm-fx]").forEach(function (el) { el.classList.add("is-in"); });
} else {
html.classList.add("mkm-fx-on");
}
function pripremi(root) {
root.querySelectorAll('[data-mkm-fx~="stagger"]').forEach(function (el) {
Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty("--mkm-fx-i", String(i)); });
});
root.querySelectorAll('[data-mkm-fx~="count"]').forEach(function (el) {
if (el.dataset.mkmFxCount) { return; }
var t = el.textContent.trim();
var m = t.match(/^(\D*)([\d.,]+)(.*)$/);
if (!m) { return; }
el.dataset.mkmFxCount = t;
el.style.minWidth = el.getBoundingClientRect().width + "px";
});
root.querySelectorAll('[data-mkm-fx~="marquee"]').forEach(function (el) {
if (el.querySelector(".mkm-fx-track")) { return; }
var track = document.createElement("div");
track.className = "mkm-fx-track";
while (el.firstChild) { track.appendChild(el.firstChild); }
Array.prototype.slice.call(track.children).forEach(function (c) {
var k = c.cloneNode(true);
k.setAttribute("aria-hidden", "true");
k.querySelectorAll("a, button, input, [tabindex]").forEach(function (f) { f.setAttribute("tabindex", "-1"); });
track.appendChild(k);
});
el.appendChild(track);
var g = parseFloat(getComputedStyle(el).columnGap) || 0;
el.style.setProperty("--mkm-fx-gap", g + "px");
track.style.gap = g + "px";
});
}
function brojDo(el) {
var t = el.dataset.mkmFxCount;
if (!t || razina() === "tih" || smanjeno) { return; }
var m = t.match(/^(\D*)([\d.,]+)(.*)$/);
var sirovo = m[2];
var tockaTisuca = /\.\d{3}(\D|$)/.test(sirovo) && sirovo.indexOf(",") < 0;
var cilj = parseFloat(tockaTisuca ? sirovo.replace(/\./g, "") : sirovo.replace(/\./g, "").replace(",", "."));
if (!isFinite(cilj)) { return; }
var decimale = (sirovo.split(",")[1] || "").length;
var start = null, trajanje = 1200;
function format(v) {
var s = decimale ? v.toFixed(decimale).replace(".", ",") : String(Math.round(v));
if (tockaTisuca || cilj >= 10000) { s = s.replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
return m[1] + s + m[3];
}
function korak(ts) {
if (start === null) { start = ts; }
var p = Math.min(1, (ts - start) / trajanje);
var e = 1 - Math.pow(1 - p, 3);
el.textContent = format(cilj * e);
if (p < 1) { window.requestAnimationFrame(korak); } else { el.textContent = t; }
}
window.requestAnimationFrame(korak);
}
pripremi(document);
if (html.classList.contains("mkm-fx-on")) {
var io = new IntersectionObserver(function (zapisi) {
zapisi.forEach(function (z) {
if (!z.isIntersecting) { return; }
z.target.classList.add("is-in");
var kraj = 1400 + (z.target.matches('[data-mkm-fx~="stagger"]') ? z.target.children.length * 120 : 0);
(function (el) { window.setTimeout(function () { el.classList.add("is-done"); }, kraj); })(z.target);
if (z.target.matches('[data-mkm-fx~="count"]')) { brojDo(z.target); }
io.unobserve(z.target);
});
}, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
document.querySelectorAll('[data-mkm-fx~="reveal"], [data-mkm-fx~="stagger"], [data-mkm-fx~="img"], [data-mkm-fx~="count"]').forEach(function (el) { io.observe(el); });
}
var paralaksa = Array.prototype.slice.call(document.querySelectorAll('[data-mkm-fx~="parallax"]'));
if (paralaksa.length && !smanjeno) {
var ceka = false;
var pomakni = function () {
ceka = false;
if (razina() !== "izrazen") { return; }
var vh = window.innerHeight;
paralaksa.forEach(function (el) {
var r = el.getBoundingClientRect();
if (r.bottom < 0 || r.top > vh) { return; }
var p = (r.top + r.height / 2 - vh / 2) / vh;
el.style.setProperty("--mkm-fx-y", (p * -6).toFixed(2) + "%");
});
};
window.addEventListener("scroll", function () { if (!ceka) { ceka = true; window.requestAnimationFrame(pomakni); } }, { passive: true });
pomakni();
}
})();
