(() => {
  const z = document.querySelector('.zaglavlje');
  const g = z && z.querySelector('.izbornik-gumb');
  if (!g) return;
  const postavi = (otv) => { z.classList.toggle('otvoren', otv); g.setAttribute('aria-expanded', otv ? 'true' : 'false'); };
  g.addEventListener('click', () => postavi(!z.classList.contains('otvoren')));
  z.querySelectorAll('.izbornik a').forEach(a => a.addEventListener('click', () => postavi(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') postavi(false); });
  document.addEventListener('click', e => { if (!z.contains(e.target)) postavi(false); });
})();
