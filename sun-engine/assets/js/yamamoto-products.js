document.querySelectorAll('[data-yp-families]').forEach((group) => {
  function revealAnchor() {
    const id = window.location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    const section = target?.closest('details');
    if (!section || !group.contains(section)) return;
    section.open = true;
    target.scrollIntoView();
  }
  group.addEventListener('click', (event) => {
    const button = event.target.closest('[data-yp-close]');
    const section = button?.closest('details');
    if (!section || !group.contains(section)) return;
    section.open = false;
    section.querySelector('summary')?.focus();
  });
  window.addEventListener('hashchange', revealAnchor);
  revealAnchor();
});
