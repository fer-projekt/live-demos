/* Ponašanje prototipa: izbornici u zaglavlju i asistent. Učitava se prije Alpine.js. */
document.addEventListener('alpine:init', () => {
  Alpine.data('siteHeader', () => ({
    open: null,
    mobile: false,
    init() {
      // ?izbornik=usluge otvara izbornik pri učitavanju (za prikaz klijentu)
      const name = new URLSearchParams(location.search).get('izbornik');
      if (name) this.open = name;
    },
    toggle(name) {
      this.open = this.open === name ? null : name;
      this.mobile = false;
    },
    close() {
      this.open = null;
      this.mobile = false;
    },
  }));

  // Cjenik u PDF-u: klik = preuzimanje, brojač preuzimanja kao na svkatarina.hr (demo, pamti se u pregledniku)
  Alpine.data('cjenikPdf', (id) => ({
    n: 0,
    init() {
      const base = 240 + [...id].reduce((s, c) => s + c.charCodeAt(0) * 7, 0) % 1900;
      this.n = base + Number(localStorage.getItem('pdf-' + id) || 0);
    },
    get tekst() { return 'preuzeto ' + this.n.toLocaleString('hr-HR') + ' puta'; },
    preuzmi() {
      localStorage.setItem('pdf-' + id, Number(localStorage.getItem('pdf-' + id) || 0) + 1);
      this.n++;
      wfToast('Preuzimanje PDF-a (demo), brojač je povećan');
    },
  }));

  // Popis usluga od A do Ž (podaci iz assets/search-index.js)
  Alpine.data('uslugeAZ', () => ({
    q: '',
    slovo: '',
    get svi() {
      const I = window.WF_INDEX || {};
      const P = Object.fromEntries((I.podrucja || []).map((x) => [x.slug, x.naziv]));
      return (I.usluge || []).map((u) => ({ ...u, podrucjeNaziv: P[u.podrucje] || '' }))
        .sort((a, b) => a.naziv.localeCompare(b.naziv, 'hr'));
    },
    get slova() { return [...new Set(this.svi.map((u) => u.naziv[0].toUpperCase()))]; },
    get grupe() {
      const words = wfNorm(this.q).split(' ').filter(Boolean);
      const g = {};
      this.svi.filter((u) => (!this.slovo || u.naziv[0].toUpperCase() === this.slovo)
        && words.every((w) => wfNorm(u.naziv + ' ' + u.podrucjeNaziv).includes(w)))
        .forEach((u) => { (g[u.naziv[0].toUpperCase()] ||= []).push(u); });
      return Object.entries(g);
    },
  }));

  // Tražilica u zaglavlju: područja, usluge i stranice, uz prijedlog da se pita asistenta
  Alpine.data('search', () => ({
    open: false,
    q: '',
    active: 0,
    show() { this.open = true; this.active = 0; this.$nextTick(() => this.$refs.q.focus()); },
    close() { this.open = false; },
    get rez() {
      const words = wfNorm(this.q).split(' ').filter((w) => w.length > 1);
      if (!words.length) return [];
      const I = window.WF_INDEX || {};
      const P = Object.fromEntries((I.podrucja || []).map((x) => [x.slug, x.naziv]));
      const hit = (s) => words.every((w) => wfNorm(s).includes(w));
      const out = [];
      (I.podrucja || []).filter((x) => hit(x.naziv)).slice(0, 4)
        .forEach((x) => out.push({ tip: 'Područje', naslov: x.naziv, opis: 'Usluge, liječnici i cjenik', url: x.slug + '.html' }));
      (I.usluge || []).filter((u) => hit(u.naziv + ' ' + (P[u.podrucje] || ''))).slice(0, 6)
        .forEach((u) => out.push({ tip: 'Usluga', naslov: u.naziv, opis: P[u.podrucje] || '', url: 'usluga.html' }));
      (I.stranice || []).filter((s) => !s.skupina.startsWith('Područja') && hit(s.naslov + ' ' + s.skupina)).slice(0, 5)
        .forEach((s) => out.push({ tip: 'Stranica', naslov: s.naslov, opis: s.skupina, url: s.url }));
      return out;
    },
    move(d) { const n = this.rez.length + 1; this.active = (this.active + d + n) % n; },
    go() {
      if (this.active > 0 && this.rez[this.active - 1]) { location.href = this.rez[this.active - 1].url; return; }
      this.ask();
    },
    ask() { const q = this.q.trim(); this.close(); this.$dispatch('open-assistant', q ? { q } : undefined); },
  }));

  // Radno vrijeme korisničke podrške: pon–čet 07–20, pet 07–18 (s postojećeg weba)
  Alpine.data('podrska', () => ({
    sati: { 1: [7, 20], 2: [7, 20], 3: [7, 20], 4: [7, 20], 5: [7, 18] },
    sad: new Date(),
    init() { setInterval(() => { this.sad = new Date(); }, 60000); },
    get danas() { return this.sad.getDay(); },
    get otvoreno() { const s = this.sati[this.danas]; const h = this.sad.getHours() + this.sad.getMinutes() / 60; return !!s && h >= s[0] && h < s[1]; },
    get poruka() {
      if (this.otvoreno) return 'Korisnička podrška je sada otvorena · do ' + this.sati[this.danas][1] + ':00';
      const h = this.sad.getHours();
      const s = this.sati[this.danas];
      if (s && h < s[0]) return 'Korisnička podrška otvara se danas u 07:00';
      let d = (this.danas + 1) % 7, n = 1;
      while (!this.sati[d]) { d = (d + 1) % 7; n++; }
      return 'Korisnička podrška je zatvorena · otvara se ' + (n === 1 ? 'sutra' : 'u ponedjeljak') + ' u 07:00';
    },
  }));

  // Usluge jednog područja (iz zajedničkog popisa usluga); interna medicina uključuje podpodručja
  Alpine.data('uslugePodrucja', (slug) => ({
    q: '',
    sve: false,
    get lista() {
      const I = window.WF_INDEX || {};
      const djeca = (I.podrucja || []).filter((x) => x.parent === slug).map((x) => x.slug);
      const naziv = Object.fromEntries((I.podrucja || []).map((x) => [x.slug, x.naziv]));
      return (I.usluge || []).filter((u) => u.podrucje === slug || djeca.includes(u.podrucje))
        .map((u) => ({ ...u, pod: u.podrucje !== slug ? naziv[u.podrucje] : '' }));
    },
    get filtrirane() { const w = wfNorm(this.q); return this.lista.filter((u) => !w || wfNorm(u.naziv).includes(w)); },
    get prikaz() { return this.sve || this.q ? this.filtrirane : this.filtrirane.slice(0, 6); },
  }));

  Alpine.data('assistant', () => ({
    open: false,
    input: '',
    messages: [
      { me: false, text: 'Dobar dan! Opišite što vas muči ili odaberite temu, a ja ću vas uputiti na pravog specijalista i termin.' },
    ],
    show(detail) {
      this.open = true;
      if (detail && detail.q) this.ask(detail.q);
      this.$nextTick(() => this.$refs.input && this.$refs.input.focus());
    },
    send() {
      if (!this.input.trim()) return;
      this.ask(this.input.trim());
      this.input = '';
    },
    ask(text) {
      this.messages.push({ me: true, text });
      this.messages.push({
        me: false,
        text: 'Ovo je prototip. Na pravom webu asistent odgovara iz odobrene baze znanja, predlaže uslugu i liječnika te vodi do zahtjeva za termin.',
      });
      this.$nextTick(() => { if (this.$refs.log) this.$refs.log.scrollTop = this.$refs.log.scrollHeight; });
    },
  }));
});

/* Linkovi na stranice koje nisu dio wireframea (pravne stranice, društvene mreže, EN...): kratka poruka umjesto praznog klika. */
document.addEventListener('click', (e) => {
  const noteEl = e.target.closest('[data-note]');
  if (noteEl) { e.preventDefault(); wfToast(noteEl.dataset.note); return; }
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href').slice(1);
  if (!id || document.getElementById(id)) return;
  e.preventDefault();
  wfToast('„' + (a.textContent.trim() || a.getAttribute('aria-label') || id) + '" nije dio ovog wireframea');
});

function wfToast(text) {
  let t = document.getElementById('wf-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'wf-toast';
    t.setAttribute('role', 'status');
    t.className = 'fixed left-1/2 top-6 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-[15px] font-semibold text-white shadow-lg transition-opacity';
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.style.opacity = '1';
  clearTimeout(t._h);
  t._h = setTimeout(() => { t.style.opacity = '0'; }, 2200);
}

/* Podizbornik "Na ovoj stranici" i sadržaj članka: označava sekciju koja je trenutno na ekranu. */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('nav[data-spy]').forEach((nav) => {
    const on = nav.dataset.on.split(' ');
    const off = nav.dataset.off.split(' ');
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const set = (id) => links.forEach((l) => {
      const active = l.getAttribute('href') === '#' + id;
      l.classList.remove(...(active ? off : on));
      l.classList.add(...(active ? on : off));
      if (active) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    const targets = links.map((l) => document.getElementById(l.getAttribute('href').slice(1))).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((en) => en.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis.length) set(vis[0].target.id);
    }, { rootMargin: '-90px 0px -60% 0px' });
    targets.forEach((t) => io.observe(t));
  });
});

/* Usporedba bez obzira na velika slova i dijakritike (č, ć, š, ž, đ) */
function wfNorm(s) {
  return (s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

/* Tražilica: tipka / ili Ctrl+K */
document.addEventListener('keydown', (e) => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('open-search'));
  }
});
