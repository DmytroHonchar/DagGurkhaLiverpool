(function () {
  // ================== Open or closed right now, Liverpool time ==================
  const now = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map(part => [part.type, part.value])
  );
  const write = (name, text) => document.querySelectorAll(`[data-${name}]`).forEach(place => { place.textContent = text; });
  const hour = Number(now.hour);
  if (now.weekday === 'Monday' || hour >= 22) {
    write('status', 'Closed now.');
    write('open', `Opens ${['Sunday', 'Monday'].includes(now.weekday) ? 'Tuesday' : 'tomorrow'} at 16:00`);
  } else {
    write('status', hour < 16 ? 'Open today' : 'Open now');
    write('open', hour < 16 ? '16:00 to 22:00' : 'until 22:00');
  }

  // ================== Headings and photos are sliced open, the knives cross ==================
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const seen = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      seen.unobserve(entry.target);
      entry.target.classList.add('ready');
      const target = entry.target.firstElementChild?.classList.contains('slice') ? entry.target.firstElementChild : null;
      if (target) target.classList.add('open');
      requestAnimationFrame(() => entry.target.classList.remove('wait'));
    }), { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });

    // A clipped box counts as "not visible", so its parent is watched instead
    document.querySelectorAll('[data-slice]').forEach(box => {
      if (box.getBoundingClientRect().bottom < 0) return;
      box.firstElementChild.classList.add('slice');
      seen.observe(box);
    });
    document.querySelectorAll('.crossed').forEach(knives => {
      knives.classList.add('wait');
      seen.observe(knives);
    });
  }

  // ================== Booking date ==================
  // The same rules for the short form on the home page and the form on the contact page
  document.querySelectorAll('input[type="date"]').forEach(date => {
    date.min = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
    const check = () => {
      const monday = date.value && new Date(`${date.value}T12:00:00`).getDay() === 1;
      date.setCustomValidity(monday ? 'We are closed on Mondays. Please choose another day.' : '');
    };
    date.addEventListener('input', check);
    check();
  });
})();
