/*
  SuCasa Design — lagano pojavljivanje slika i kartica dok se stranica lista.
  Bez vanjskih biblioteka. Ako posjetitelj ima uključeno "smanji kretanje"
  ili preglednik ne podržava IntersectionObserver, sve je odmah vidljivo.
*/
(function () {
  var root = document.documentElement;
  var smanjeno = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (smanjeno || !('IntersectionObserver' in window)) { root.classList.remove('anim'); return; }
  root.classList.add('anim-ok');

  var sel = '.plocica, .mozaik figure, .radovi figure, .korak, .vrsta, .tocka, .ukljuceno figure, .recenzija, .ostala';
  var el = Array.prototype.slice.call(document.querySelectorAll(sel));

  /* Susjedne kartice u istom redu dolaze jedna za drugom, s malim razmakom. */
  el.forEach(function (e) {
    var braca = Array.prototype.slice.call(e.parentNode.children);
    var i = braca.indexOf(e) % 4;
    if (i > 0) e.style.setProperty('--kasni', (i * 0.08) + 's');
  });

  /* Koraci se na mobitelu listaju vodoravno, pa se pojave svi zajedno kad niz dođe na ekran. */
  var pratim = [];
  el.forEach(function (e) {
    var t = e.classList.contains('korak') ? e.parentNode : e;
    if (pratim.indexOf(t) < 0) pratim.push(t);
  });
  var io = new IntersectionObserver(function (ulazi) {
    ulazi.forEach(function (u) {
      if (!u.isIntersecting) return;
      var t = u.target;
      (t.classList.contains('koraci') ? Array.prototype.slice.call(t.children) : [t]).forEach(function (x) { x.classList.add('vidljivo'); });
      io.unobserve(t);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  pratim.forEach(function (t) { io.observe(t); });
})();
