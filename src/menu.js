(function () {
  // Marks the section being read in the bar at the top
  const bar = document.querySelector('.index-links');
  const links = [...bar.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let current;

  function mark() {
    const line = bar.closest('.index').offsetHeight + window.innerHeight * 0.25;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let found = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) found = i;
    });
    // Two sections can share a row: keep the one the guest chose
    const chosen = sections.findIndex(section => `#${section.id}` === location.hash);
    if (chosen >= 0 && found >= 0 &&
      sections[chosen].getBoundingClientRect().top === sections[found].getBoundingClientRect().top) found = chosen;
    if (atEnd) found = sections.length - 1;
    if (found === current) return;
    current = found;
    links.forEach((link, i) => {
      if (i === found) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    // On phones the bar scrolls sideways, so keep the marked link in view
    if (links[found]) bar.scrollTo({ left: links[found].offsetLeft - (bar.clientWidth - links[found].offsetWidth) / 2 });
  }

  // Fade the side where more links are waiting
  function fade() {
    bar.classList.toggle('more-left', bar.scrollLeft > 4);
    bar.classList.toggle('more-right', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 4);
  }
  bar.addEventListener('scroll', fade, { passive: true });
  window.addEventListener('resize', fade);

  let waiting = false;
  function queue() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; mark(); });
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('hashchange', queue);
  mark();
  fade();
})();
