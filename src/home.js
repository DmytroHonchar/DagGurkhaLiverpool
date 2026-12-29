(function () {
  // ================== Masthead: today's date and opening hours ==================
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long',
      year: 'numeric', hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(p => [p.type, p.value])
  );
  const today = document.querySelector('[data-today]');
  const status = document.querySelector('[data-status]');
  const open = document.querySelector('[data-open]');
  today.textContent = `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;

  const hour = Number(parts.hour);
  if (parts.weekday === 'Monday' || hour >= 22) {
    status.textContent = 'Closed now';
    const next = parts.weekday === 'Sunday' || parts.weekday === 'Monday' ? 'Tuesday' : 'tomorrow';
    open.textContent = `Opens ${next} at 16:00`;
  } else {
    status.textContent = hour < 16 ? 'Open today' : 'Open now';
    open.textContent = hour < 16 ? '16:00 to 22:00' : 'until 22:00';
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ================== Mountains: rise only once every drawing has loaded ==================
  const peaks = document.querySelector('.peaks');
  if (peaks) {
    peaks.classList.add('loading');
    Promise.allSettled([...peaks.querySelectorAll('img')].map(img => img.decode()))
      .then(() => peaks.classList.remove('loading'));
  }

  // ================== Photos and headings appear like the front page text ==================
  if (!still) {
    const watch = new Map();
    document.querySelectorAll('.print:not([data-letter], [hidden])').forEach(box => {
      watch.set(box, box.querySelector('img'));
    });
    document.querySelectorAll('.sheet:not(.front) h2').forEach(h2 => watch.set(h2, h2));

    const seen = new IntersectionObserver(entries => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        seen.unobserve(target);
        const el = watch.get(target);
        el.classList.replace('ink-wait', 'ink');
        el.addEventListener('animationend', () => el.classList.remove('ink'), { once: true });
      });
    }, { threshold: 0.25 });

    watch.forEach((el, target) => {
      el.classList.add('ink-wait');
      seen.observe(target);
    });
  }

  // ================== The letter from Nepal ==================
  // The owner's photo arrives by post. The envelope waits with its address side up,
  // then turns over, opens, and the photo comes out. It plays once.
  const box = document.querySelector('[data-letter]');

  if (box && !still && 'animate' in box) {
    box.appendChild(document.getElementById('letter').content.cloneNode(true));
    box.classList.add('has-letter');
    const letter = box.querySelector('.letter');
    const part = name => letter.querySelector(name);
    const [front, back, pocket] = ['.envelope-front', '.envelope-back', '.envelope-pocket'].map(part);
    const photo = part('.letter-photo');
    const hide = [back, pocket, photo, part('.flap-open')];
    hide.forEach(el => { el.style.visibility = 'hidden'; });

    const move = (el, frames, delay, duration, easing = 'ease-in-out') =>
      el.animate(frames, { delay, duration, easing, fill: 'both' });
    const at = (time, action) => setTimeout(action, time);

    function play() {
      const width = box.clientWidth, height = box.clientHeight;
      const envelope = width * 0.625, middle = height * 0.95 - envelope / 2;
      const scale = Math.min(0.62, envelope * 0.94 / height);
      const place = (y, size, turn = 0) => ({ transform: `translateY(${y}px) rotate(${turn}deg) scale(${size})` });
      const inside = place(middle - height / 2, scale);
      const out = place(height * scale / 2 - height / 2 - height * 0.06, scale, -2);

      // 1. A moment to read the address, then the envelope turns over
      move(front, [{ transform: 'perspective(1100px) rotateY(0)' }, { transform: 'perspective(1100px) rotateY(90deg)' }], 750, 260, 'ease-in');
      at(1010, () => {
        front.style.visibility = 'hidden';
        [back, pocket].forEach(el => {
          el.style.visibility = '';
          // Not held at the end: the same envelope moves again in step 3
          el.animate([{ transform: 'perspective(1100px) rotateY(-90deg)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
        });
      });

      // 2. The flap opens, wax seal and all
      move(part('.flap-closed'), [{ transform: 'perspective(800px) rotateX(0)' }, { transform: 'perspective(800px) rotateX(90deg)' }], 1520, 220, 'ease-in');
      at(1740, () => {
        photo.style.visibility = '';
        part('.flap-closed').style.visibility = 'hidden';
        part('.flap-open').style.visibility = '';
        move(part('.flap-open'), [{ transform: 'perspective(800px) rotateX(-90deg)' }, { transform: 'perspective(800px) rotateX(0)' }], 0, 260, 'ease-out');
      });

      // 3. The photo comes out while the envelope drops away
      photo.animate([
        { ...inside, offset: 0, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
        { ...out, offset: 0.52, easing: 'cubic-bezier(0.4, 0, 0.15, 1)' },
        { ...place(0, 1), offset: 1 }
      ], { delay: 2020, duration: 1330, fill: 'both' });
      [back, pocket].forEach(el => {
        el.animate([{ transform: 'none' }, { transform: `translateY(${envelope * 1.6}px)` }],
          { delay: 2380, duration: 520, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)', fill: 'forwards' });
      });

      // A timer, so the photo is always there even if the browser pauses animation
      at(3400, () => {
        letter.remove();
        box.classList.remove('has-letter');
      });
    }

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      play();
    }, { threshold: 0.6 });
    seen.observe(box);
  }

  // ================== Dishes to start with ==================
  // Choosing a dish in the list fades its photo in
  const photos = [...document.querySelectorAll('.starters-photo .print')];
  const choices = [...document.querySelectorAll('.starters-list button')];
  let shown = 0;
  choices.forEach((button, chosen) => {
    button.addEventListener('click', () => {
      if (chosen === shown) return;
      const before = photos[shown], after = photos[chosen];
      shown = chosen;
      choices.forEach((other, i) => other.setAttribute('aria-pressed', String(i === chosen)));
      photos.forEach(photo => {
        photo.getAnimations().forEach(fade => fade.cancel());
        photo.hidden = photo !== before && photo !== after;
        photo.style.zIndex = photo === after ? 1 : '';
      });
      if (still) { before.hidden = true; return; }
      // The old photo stays solid underneath, so the paper never shines through
      after.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease' })
        .onfinish = () => { before.hidden = true; };
    });
  });

  // ================== Booking date ==================
  // The same rules for the coupon on the home page and the form on the contact page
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
