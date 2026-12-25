(() => {
  const nav = document.getElementById('nav'), btn = document.querySelector('.mb'), root = document.documentElement;
  if (!nav || !btn) return;
  const bar = nav.parentElement;
  [...nav.children].forEach((a, i) => a.style.setProperty('--i', i));
  let away = [];
  const set = open => {
    if (open === root.classList.contains('menu')) return;
    root.classList.toggle('menu', open);
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Close' : 'Menu';
    if (open) { away = [...document.body.children].filter(e => e !== bar && !e.inert && e.tagName !== 'SCRIPT'); away.forEach(e => { e.inert = true; }); }
    else { away.forEach(e => { e.inert = false; }); away = []; }
  };
  btn.addEventListener('click', () => set(!root.classList.contains('menu')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { set(false); btn.focus(); } });
  matchMedia('(min-width:861px)').addEventListener('change', e => { if (e.matches) set(false); });
  addEventListener('pageshow', e => { if (e.persisted) set(false); });
})();
