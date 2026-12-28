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

  // ================== Printed photos ==================
  // Each photo prints like a newspaper picture: black dots first, then the colour.
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function press(box) {
    const img = box.querySelector('img');
    box.classList.add('is-ready');
    if (still) return { print() {} };

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    const styles = getComputedStyle(box);
    const ink = styles.color, paper = styles.getPropertyValue('--sheet').trim();
    const onDark = Boolean(box.closest('.visit'));
    let dots = [], width = 0, height = 0, run = 0, printed = false;
    box.appendChild(canvas);
    img.style.opacity = 0;

    // Turn the visible part of the photo into a grid of dots
    function sample() {
      width = box.clientWidth;
      height = box.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      const small = document.createElement('canvas');
      small.width = width;
      small.height = height;
      const sctx = small.getContext('2d', { willReadFrequently: true });
      const fit = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const w = img.naturalWidth * fit, h = img.naturalHeight * fit;
      sctx.drawImage(img, (width - w) * px, (height - h) * py, w, h);
      const data = sctx.getImageData(0, 0, width, height).data;

      const pitch = 4.2, cos = Math.cos(0.4), sin = Math.sin(0.4), reach = width + height;
      dots = [];
      for (let v = -reach; v < reach; v += pitch) {
        for (let u = -reach; u < reach; u += pitch) {
          const x = u * cos - v * sin, y = u * sin + v * cos;
          if (x < 0 || y < 0 || x >= width || y >= height) continue;
          const i = ((y | 0) * width + (x | 0)) * 4;
          dots.push({ x, y, tone: (data[i] * 0.45 + data[i + 1] * 0.4 + data[i + 2] * 0.15) / 255 });
        }
      }
      const tones = dots.map(d => d.tone).sort((a, b) => a - b);
      const low = tones[Math.floor(tones.length * 0.04)], high = tones[Math.floor(tones.length * 0.95)];
      dots.forEach(d => {
        const tone = Math.pow(Math.min(1, Math.max(0, (d.tone - low) / (high - low || 1))), 0.72);
        d.r = pitch * 0.72 * Math.sqrt(onDark ? tone : 1 - tone);
      });
    }

    function draw(progress) {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (const d of dots) {
        const k = Math.min(1, Math.max(0, (progress * 1.4 - d.y / height) / 0.4));
        const r = d.r * k * (2 - k);
        if (r < 0.25) continue;
        ctx.moveTo(d.x + r, d.y);
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    function mask(value) {
      canvas.style.webkitMaskImage = value;
      canvas.style.maskImage = value;
    }

    function finish() {
      printed = true;
      draw(1);
      img.style.opacity = '';
      canvas.style.visibility = 'hidden';
      mask('none');
    }

    function print(speed = 1) {
      const id = ++run;
      printed = false;
      sample();
      draw(0);
      mask('none');
      canvas.style.visibility = '';
      const black = 1000 / speed, colour = 900 / speed;
      let start;
      requestAnimationFrame(function frame(now) {
        if (id !== run || printed) return;
        start ??= now;
        const t = now - start;
        if (t < black) draw(t / black);
        else {
          // The colour rolls down over the finished dots
          if (img.style.opacity !== '') draw(1);
          img.style.opacity = '';
          const edge = Math.min(1, (t - black) / colour) * 125;
          mask(`linear-gradient(transparent ${edge - 25}%, #000 ${edge}%)`);
          if (t >= black + colour) return finish();
        }
        requestAnimationFrame(frame);
      });
      // Never leave a photo blank if the browser pauses animation
      setTimeout(() => { if (id === run && !printed) finish(); }, black + colour + 1200);
    }

    return { print };
  }

  const whenLoaded = img => img.complete ? Promise.resolve() : new Promise(done => {
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });

  const presses = new Map();
  const seen = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      seen.unobserve(entry.target);
      presses.get(entry.target).print();
    });
  }, { threshold: 0.2 });

  document.querySelectorAll('.print').forEach(async box => {
    const img = box.querySelector('img');
    await whenLoaded(img);
    if (!img.naturalWidth) return;
    presses.set(box, press(box));
    if (!box.closest('[hidden]')) seen.observe(box);
  });

  // ================== Dishes to start with ==================
  // Choosing a dish in the list prints its photo
  const photos = [...document.querySelectorAll('.starters-photo .print')];
  const choices = [...document.querySelectorAll('.starters-list button')];
  choices.forEach((button, chosen) => {
    button.addEventListener('click', () => {
      if (!photos[chosen].hidden) return;
      photos.forEach((photo, i) => { photo.hidden = i !== chosen; });
      choices.forEach((other, i) => other.setAttribute('aria-pressed', String(i === chosen)));
      presses.get(photos[chosen])?.print(2);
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
