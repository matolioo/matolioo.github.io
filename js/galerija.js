(() => {
  const d = document.getElementById('galerija');
  if (!d || typeof d.showModal !== 'function') return;
  const slika = d.querySelector('.galerija-pozornica img');
  const naslov = d.querySelector('.galerija-naslov');
  const brojac = d.querySelector('.galerija-brojac');
  const opis = d.querySelector('.galerija-opis');
  const trake = d.querySelector('.galerija-trake');
  const poveznica = d.querySelector('.galerija-poveznica');
  let niz = [], i = 0;

  const prikazi = (n) => {
    i = (n + niz.length) % niz.length;
    const s = niz[i];
    slika.src = s.velika; slika.alt = s.alt;
    opis.textContent = s.alt;
    brojac.textContent = (i + 1) + ' / ' + niz.length;
    [...trake.children].forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
    const akt = trake.children[i];
    if (akt) akt.scrollIntoView({ block: 'nearest', inline: 'center' });
    [i + 1, i - 1].forEach(k => { const x = niz[(k + niz.length) % niz.length]; if (x) { const im = new Image(); im.src = x.velika; } });
  };

  const otvori = (projekt, pocetak) => {
    niz = [...projekt.querySelectorAll('.projekt-slike a')].map(a => ({ velika: a.getAttribute('href'), mala: a.dataset.mala, alt: a.textContent.trim() }));
    if (!niz.length) return;
    naslov.textContent = projekt.dataset.naslov || projekt.querySelector('h3').textContent;
    if (poveznica) {
      if (projekt.dataset.poveznica) { poveznica.href = projekt.dataset.poveznica; poveznica.hidden = false; }
      else poveznica.hidden = true;
    }
    trake.innerHTML = '';
    niz.forEach((s, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Fotografija ' + (k + 1));
      b.innerHTML = '<img alt="" loading="lazy">'; b.querySelector('img').src = s.mala;
      b.addEventListener('click', () => prikazi(k));
      trake.appendChild(b);
    });
    if (niz.length === 1) d.setAttribute('data-jedna', ''); else d.removeAttribute('data-jedna');
    d.showModal();
    prikazi(pocetak || 0);
  };

  document.querySelectorAll('.projekt').forEach(p => {
    p.querySelectorAll('[data-otvori]').forEach(b => b.addEventListener('click', () => otvori(p, parseInt(b.dataset.pocetak || '0', 10))));
  });
  d.querySelector('.galerija-zatvori').addEventListener('click', () => d.close());
  d.querySelector('.galerija-prije').addEventListener('click', () => prikazi(i - 1));
  d.querySelector('.galerija-dalje').addEventListener('click', () => prikazi(i + 1));
  d.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); prikazi(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prikazi(i - 1); }
  });
  d.addEventListener('close', () => { slika.removeAttribute('src'); });
  let x0 = null;
  const poz = d.querySelector('.galerija-pozornica');
  poz.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  poz.addEventListener('touchend', e => {
    if (x0 === null || niz.length < 2) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 45) prikazi(dx < 0 ? i + 1 : i - 1);
  });
})();
