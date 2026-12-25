(() => {
  const root = document.documentElement, b = document.querySelector('.menu'), nav = document.getElementById('nav');
  if (b && nav) {
    const set = open => { root.classList.toggle('menu-open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Close' : 'Menu'; };
    b.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); b.focus(); } });
    matchMedia('(min-width:861px)').addEventListener('change', () => set(false));
  }
  const bar = document.getElementById('progress');
  if (bar) addEventListener('scroll', () => { bar.style.transform = `scaleX(${root.scrollTop / Math.max(1, root.scrollHeight - innerHeight)})`; }, { passive: true });
})();
