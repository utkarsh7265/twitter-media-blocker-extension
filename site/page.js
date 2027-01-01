(() => {
  const $ = (q, e = document) => e.querySelector(q);
  const $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const main = $('main');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = innerWidth < 760;
  const STORE = $('.cta').href;
  const TURN = 0.6; // where the pictures go, also in the data-at of #story

  /* Everything that moves follows one number: Y, the scroll position, slightly smoothed. */
  let Y = scrollY,
    vh = 0,
    sky = [];
  const pointer = { x: -999, y: -999 };
  addEventListener('pointermove', (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY }), {
    passive: true
  });

  main.classList.add('js');
  const scenes = $$('.scene').map((el) => ({
    el,
    pin: $('.pin', el),
    beats: $$('[data-at]', el).map((b) => ({ el: b, at: b.dataset.at.split(' ').map(Number) })),
    p: 0,
    near: false
  }));
  const [hook, story, day, close] = scenes;

  const measure = () => {
    vh = innerHeight;
    for (const s of scenes) {
      s.top = s.el.offsetTop;
      s.end = s.top + s.el.offsetHeight;
      s.run = s.el.offsetHeight - s.pin.offsetHeight;
    }
    /* the colour of the page at each scroll position */
    const inside = (s, at) => s.top + s.run * at;
    sky = [
      [inside(story, 0.17), [217, 228, 232]],
      [inside(story, 0.2), [243, 164, 140]],
      [inside(story, 0.58), [255, 79, 43]],
      [inside(story, TURN) - 0.01, [255, 79, 43]],
      [inside(story, TURN), [16, 22, 26]],
      [inside(day, 0.2), [16, 22, 26]],
      [inside(day, 1), [43, 68, 80]],
      [day.end - vh * 0.75, [43, 68, 80]],
      [day.end - vh * 0.2, [238, 241, 238]],
      [close.top - vh * 0.75, [238, 241, 238]],
      [close.top - vh * 0.2, [226, 255, 59]]
    ];
    placeCards();
    aim(false);
  };

  const paintSky = () => {
    const i = sky.findIndex(([y]) => y > Y);
    const [y1, c1] = sky.at(i < 0 ? -1 : i);
    const [y0, c0] = sky[i < 1 ? (i < 0 ? sky.length - 1 : 0) : i - 1];
    const t = y1 > y0 ? clamp((Y - y0) / (y1 - y0)) : 0;
    const c = c0.map((v, k) => Math.round(mix(v, c1[k], t)));
    main.style.setProperty('--sky', `rgb(${c})`);
    main.classList.toggle('on-dark', c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 118);
  };

  /* The driveway: a clean picture under a dirty one, and a jet that rubs the dirty one out. */
  const driveway = (() => {
    const el = $('.video');
    const W = 480,
      H = 600,
      ROW = 54,
      SWEEP = 1.9,
      LOOP = Math.ceil(H / ROW) * SWEEP + 1.5;
    const canvas = (w = W, h = H) =>
      Object.assign(document.createElement('canvas'), { width: w, height: h });
    const view = canvas(),
      dirt = canvas(),
      wet = canvas();
    const x = view.getContext('2d'),
      d = dirt.getContext('2d'),
      w = wet.getContext('2d');
    const load = (src) => Object.assign(new Image(), { src });
    const clean = load(el.dataset.clean),
      dirty = load(el.dataset.dirty);
    let t = 0,
      last = null,
      ready = false;
    view.setAttribute('aria-hidden', 'true');
    const restart = () => {
      t = 0;
      last = null;
      w.clearRect(0, 0, W, H);
      d.globalCompositeOperation = 'source-over';
      d.drawImage(dirty, 0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
    };
    const line = (c, a, b, width, style) => {
      c.lineCap = 'round';
      c.lineWidth = width;
      c.strokeStyle = style;
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      c.stroke();
    };
    const at = (time) => {
      const row = Math.floor(time / SWEEP),
        u = (time / SWEEP) % 1,
        e = u * u * (3 - 2 * u);
      return [
        W * (row % 2 ? 0.97 - 0.94 * e : 0.03 + 0.94 * e),
        20 + row * ROW + Math.sin(time * 5) * 4
      ];
    };
    Promise.all([clean.decode(), dirty.decode()]).then(
      () => {
        restart();
        /* open on a job half done */
        for (let i = 0; i < 260; i++) wash(1 / 30);
        ready = true;
      },
      () => {}
    );
    function wash(dt) {
      t += dt;
      if (t > LOOP) restart();
      const p = at(t);
      last = last || p;
      line(d, last, p, 66, 'rgba(0,0,0,.4)');
      line(d, last, p, 56, '#000');
      w.globalCompositeOperation = 'destination-out';
      w.fillStyle = `rgba(0,0,0,${dt * 0.5})`;
      w.fillRect(0, 0, W, H);
      w.globalCompositeOperation = 'source-over';
      line(w, last, p, 58, '#18222a');
      last = p;
      return p;
    }
    return (dt) => {
      if (!ready) return;
      const [px, py] = wash(dt);
      x.drawImage(clean, 0, 0, W, H);
      x.globalAlpha = 0.36;
      x.drawImage(wet, 0, 0);
      x.globalAlpha = 1;
      x.drawImage(dirt, 0, 0);
      const nx = px + 34,
        ny = py + 92,
        hand = [W * 0.86 + px * 0.16, H + 60];
      for (let i = 0; i < 120; i++) {
        const k = Math.random(),
          s = 1 - k;
        x.fillStyle = `rgba(255,255,255,${0.08 + Math.random() * 0.2})`;
        x.beginPath();
        x.arc(
          nx + (px - nx) * s + (Math.random() - 0.5) * 64 * s,
          ny + (py - ny) * s + (Math.random() - 0.5) * 16,
          2 + s * 8 * Math.random(),
          0,
          7
        );
        x.fill();
      }
      line(x, [nx - 16, ny + 26], [hand[0] - 30, hand[1]], 12, 'rgba(0,0,0,.28)');
      line(x, [nx, ny], hand, 11, '#22262a');
      line(x, [nx, ny], [nx + 7, ny + 26], 15, '#e0b22a');
      el.style.setProperty('--t', (t / LOOP).toFixed(3));
      if (!view.parentNode) {
        $('img', el).after(view);
        el.classList.add('is-playing');
      }
    };
  })();

  /* The story copy of the extension is a clone of the one people can use. */
  const live = $('#live');
  const shown = live.cloneNode(true);
  shown.removeAttribute('id');
  $('.ui').append(shown);

  /* set(copy, settings): the same seven settings, and the same rules, as content.js */
  const read = (xt) =>
    Object.fromEntries($$('.pop label', xt).map((l) => [l.dataset.k, $('input', l).checked]));
  const set = (xt, s, hot = []) => {
    $$('.pop label', xt).forEach((l) => {
      const on = !!s[l.dataset.k];
      $('input', l).checked = on;
      xt.classList.toggle(l.dataset.k, on);
      l.classList.toggle('hot', hot.includes(l.dataset.k));
    });
    if (!s.cr) $$('.shown', xt).forEach((e) => e.classList.remove('shown'));
    if (!s.blur) $$('.peek', xt).forEach((e) => e.classList.remove('peek'));
  };

  const touch = matchMedia('(hover: none)').matches;
  const hint = $('#hint');
  const changed = () => {
    const s = read(live);
    set(live, s);
    hint.textContent = !Object.values(s).some(Boolean)
      ? "That's X as it comes."
      : s.cr && (s.hi || s.hv)
        ? 'Click where a picture should be.'
        : s.blur && (s.hi || s.hv)
          ? touch
            ? 'Tap a picture to see through the blur.'
            : 'Hover over a picture.'
          : '';
  };
  const quickToggle = () => {
    const s = read(live),
      on = !(s.hi || s.hv);
    set(live, { ...s, hi: on, hv: on });
    changed();
  };
  set(live, read(live));
  live.addEventListener('change', changed);
  live.addEventListener('click', (e) => {
    const m = e.target.closest('.media');
    if (!m) return;
    const s = read(live);
    if (s.cr) m.classList.add('shown');
    else if (s.blur && touch) m.classList.toggle('peek');
  });

  /* The pile: pictures land one by one round the headline, never on it. */
  const pile = $('.pile');
  const ink = pile.getContext('2d');
  const SIZE = phone ? 170 : 250,
    RATIO = 2 / 3,
    PAD = 40;
  const cards = Array.from({ length: phone ? 34 : 72 }, (_, i) => {
    const r = [1, 2, 3, 4].map((k) => {
      const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
      return n - Math.floor(n);
    });
    return {
      r,
      x: 0,
      y: 0,
      w: SIZE * (0.8 + r[2] * 0.5),
      turn: (r[3] - 0.5) * 0.7,
      in: 0,
      dx: 0,
      dy: 0
    };
  });
  let faces = [],
    dpr = 1;

  /* Each picture is drawn once with its round corners and shadow, then only stamped. */
  const face = (img) => {
    const w = SIZE * 1.3,
      h = w * RATIO;
    const c = document.createElement('canvas');
    c.width = (w + PAD * 2) * dpr;
    c.height = (h + PAD * 2) * dpr;
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    x.beginPath();
    x.roundRect(PAD, PAD, w, h, 11);
    x.shadowColor = 'rgba(0,0,0,.45)';
    x.shadowBlur = 26 * dpr;
    x.shadowOffsetY = 12 * dpr;
    x.fill();
    x.shadowColor = 'transparent';
    x.clip();
    x.drawImage(img, PAD, PAD, w, h);
    return c;
  };
  const pictures = 'driveway2 raccoon wait chart shot concert pizza breaking sunset meme'.split(
    ' '
  );
  Promise.all(
    pictures.map(async (name) => {
      const img = Object.assign(new Image(), { src: `img/${name}.webp` });
      await img.decode();
      return img;
    })
  ).then(
    (l) => (faces = l.map(face)),
    () => {}
  );

  function placeCards() {
    const W = pile.clientWidth,
      H = pile.clientHeight;
    dpr = Math.min(devicePixelRatio, 1.5);
    pile.width = W * dpr;
    pile.height = H * dpr;
    cards.forEach((c, i) => {
      const [r0, r1, r2, r3] = c.r,
        h = c.w * RATIO,
        a = i * 2.39996;
      let x = Math.cos(a) * W * (0.3 + r0 * 0.24),
        y = Math.sin(a) * H * (0.28 + r1 * 0.24);
      /* the room the headline needs */
      const bx = W * (phone ? 0.5 : 0.235) + c.w * 0.56,
        by = H * (phone ? 0.17 : 0.25) + h * 0.66,
        up = -H * 0.04;
      if (Math.abs(x) < bx && Math.abs(y - up) < by) {
        if (phone || i % 3 === 0) y = up + (y > up ? 1 : -1) * (by + r3 * H * 0.12);
        else x = Math.sign(x) * (bx + r3 * W * 0.1);
      }
      /* and the room the button needs */
      const key = phone ? 110 : 180;
      if (y > H * 0.24 && Math.abs(x) < key + c.w * 0.6)
        x = (x < 0 ? -1 : 1) * (key + c.w * (0.62 + r2 * 0.4));
      c.x = W / 2 + x;
      c.y = H / 2 + y;
    });
  }

  const drawPile = (t, dt) => {
    const p = (story.p - 0.19) / 0.81,
      ease = 1 - Math.exp(-8 * dt);
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(0, 0, pile.width, pile.height);
    cards.forEach((c, i) => {
      /* scrolling says which cards are in; each then lands in its own time */
      c.in += ((p > (i / cards.length) * 0.48) - c.in) * (calm ? 1 : ease);
      const u = c.in;
      if (u < 0.01 || !faces.length) return;
      /* cards lean away from the pointer */
      const ax = c.x - pointer.x,
        ay = c.y - pointer.y,
        far = Math.hypot(ax, ay) || 1,
        push = calm ? 0 : (clamp(1 - far / 150) ** 2 * 46) / far;
      c.dx += (ax * push - c.dx) * ease;
      c.dy += (ay * push - c.dy) * ease;
      const bob = calm ? 0 : Math.sin(t * 0.9 + i) * 3;
      const k = (c.w / (SIZE * 1.3)) * (1 + 0.5 * (1 - u) ** 3);
      const f = faces[i % faces.length];
      ink.globalAlpha = Math.min(1, u * 2.5);
      ink.setTransform(dpr, 0, 0, dpr, (c.x + c.dx) * dpr, (c.y + c.dy + bob) * dpr);
      ink.rotate(c.turn);
      ink.scale(k / dpr, k / dpr);
      ink.drawImage(f, -f.width / 2, -f.height / 2);
    });
  };

  /* The four steps of the demo: the switches, which of them to mark, what to look at, what to tap. */
  const STEPS = [
    { on: 'hi hv blur', hot: 'blur', look: '.p1', zoom: 1.5, tap: '.p1 .media', then: 'peek' },
    { on: 'hi hv cr', hot: 'cr', look: '.p2', zoom: 1.5, tap: '.p2 .media', then: 'shown' },
    { on: 'hi hv blur ka', hot: 'ka', look: '.xt' },
    { on: 'hi hv blur ka tr hc', hot: 'tr hc', look: '.xt' }
  ];
  /* on a phone the camera visits one piece at a time */
  if (phone)
    ['.p1', '.p2', '.p1', '.pop'].forEach((look, i) => Object.assign(STEPS[i], { look, zoom: 9 }));
  const view = $('.frame'),
    ui = $('.ui'),
    hand = document.createElement('div');
  hand.className = 'hand';
  hand.innerHTML =
    '<svg viewBox="0 0 20 24"><path d="M2 2v17l4.6-4.1L9.4 21l3-1.3-2.8-6H16z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  ui.append(hand);
  let step = -1,
    tap = 0;

  /* where something is inside the demo, whatever the camera is doing */
  const place = (q) => {
    const a = ui.getBoundingClientRect(),
      b = $(q, ui).getBoundingClientRect(),
      k = a.width / ui.offsetWidth;
    return { x: (b.x - a.x) / k, y: (b.y - a.y) / k, w: b.width / k, h: b.height / k };
  };
  function aim(glide) {
    const { look, zoom = 1, tap: target } = STEPS[Math.max(0, step)];
    const W = view.clientWidth,
      H = view.clientHeight,
      w = ui.offsetWidth,
      h = ui.offsetHeight,
      box = place(look),
      whole = Math.min(W / w, H / h),
      k = Math.max(whole, Math.min(whole * zoom, (W * 0.94) / box.w, (H * 0.94) / box.h));
    /* centre on it, but never show past the edge */
    const slide = (room, full, mid) =>
      full * k <= room ? (room - full * k) / 2 : clamp(room / 2 - mid * k, room - full * k, 0);
    ui.style.transition = glide ? '' : 'none';
    ui.style.transform = `translate(${slide(W, w, box.x + box.w / 2)}px, ${slide(H, h, box.y + box.h / 2)}px) scale(${k})`;
    hand.style.opacity = target ? 1 : 0;
    if (!target) return;
    const t = place(target);
    hand.style.transform = `translate(${t.x + t.w * 0.6}px, ${t.y + t.h * 0.6}px)`;
  }
  const go = (i) => {
    const s = STEPS[i],
      first = step < 0;
    step = i;
    $$('.steps li').forEach((l, j) => l.classList.toggle('is-now', j === i));
    $$('.peek, .shown', shown).forEach((m) => m.classList.remove('peek', 'shown'));
    set(shown, Object.fromEntries(s.on.split(' ').map((k) => [k, 1])), s.hot.split(' '));
    aim(!first);
    clearTimeout(tap);
    if (s.tap)
      tap = setTimeout(() => {
        if (!calm) hand.animate({ scale: [1, 0.8, 1] }, 260);
        $(s.tap, shown).classList.add(s.then);
      }, 1100);
  };

  /* The pictures go at the turn and stay gone. The key brings them back until the scroll changes its mind. */
  const key = $('#key'),
    label = $('#keylabel'),
    lead = $('.lead'),
    poke = $('.poke');
  let past = null,
    choice = null,
    off = false;
  const press = () => {
    key.classList.add('is-down');
    setTimeout(() => key.classList.remove('is-down'), 220);
  };
  const turn = () => {
    if (story.p >= TURN !== past) {
      past = story.p >= TURN;
      choice = null;
      if (past) press();
    }
    off = choice ?? past;
    main.classList.toggle('pics-off', off);
    const text = off ? 'Bring them back' : 'Hide the pictures';
    if (label.textContent !== text) label.textContent = text;
  };
  const flip = () => {
    press();
    if (past) choice = !(choice ?? past);
    else scrollTo({ top: story.top + story.run * 0.74, behavior: 'instant' });
  };
  key.addEventListener('click', flip);
  addEventListener('keydown', (e) => {
    if (!e.altKey || e.code !== 'KeyM' || e.repeat) return;
    const r = live.getBoundingClientRect();
    if (scrollY >= story.top && scrollY < story.end - vh * 0.5) flip();
    else if (r.top < vh && r.bottom > 0) quickToggle();
    else return;
    e.preventDefault();
  });

  /* The one clock. */
  let then = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = clamp((now - then) / 1000, 0.001, 0.05),
      gap = scrollY - Y;
    then = now;
    /* glide after the wheel, but jump straight to a place far away */
    Y =
      calm || Math.abs(gap) < 0.1 || Math.abs(gap) > vh * 1.5
        ? scrollY
        : Y + gap * (1 - Math.exp(-9 * dt));
    for (const s of scenes) {
      s.p = clamp((Y - s.top) / s.run);
      s.near = scrollY > s.top - vh && scrollY < s.end;
      s.el.classList.toggle('is-near', s.near);
      for (const { el, at } of s.beats)
        el.classList.toggle('is-on', (s.p >= at[0] || !at[0]) && (s.p < at[1] || at[1] === 1));
    }
    paintSky();
    turn();
    if (hook.near) {
      lead.style.setProperty('--rise', calm ? 0 : hook.p);
      if (!calm) driveway(dt);
    }
    if (story.near) {
      poke.style.setProperty('--u', clamp(story.p / 0.19));
      if (!off && story.p >= 0.19) drawPile(now / 1000, dt);
    }
    const i = Math.min(3, Math.floor(day.p * 4));
    if (day.near && i !== step) go(i);
  };
  measure();
  new ResizeObserver(measure).observe(main);
  addEventListener('resize', measure);
  frame(then);

  /* The button in the bar shows up when neither of the big ones is on screen. */
  const big = $$('.act .cta');
  const seen = new Set();
  const io = new IntersectionObserver((l) => {
    l.forEach((e) => seen[e.isIntersecting ? 'add' : 'delete'](e.target.closest('section')));
    main.classList.toggle('show-cta', !seen.size);
  });

  /* Phones can't install it, so their button copies the link. */
  if (/Android|iPhone|iPad|Mobile/.test(navigator.userAgent)) {
    big.forEach((a, i) => {
      const b = Object.assign(document.createElement('button'), {
        className: 'cta',
        type: 'button',
        textContent: 'Copy the link for later'
      });
      const note = $('.note', a.parentNode);
      note.textContent = 'It installs in Chrome on a computer.';
      b.addEventListener('click', () => {
        Promise.resolve()
          .then(() => navigator.clipboard.writeText(STORE))
          .then(
            () => {
              note.textContent = 'Copied. Open it on your computer.';
            },
            () => {
              const link = Object.assign(document.createElement('a'), {
                href: STORE,
                textContent: 'the link'
              });
              note.replaceChildren("Couldn't copy. Press and hold ", link, ' instead.');
            }
          );
      });
      a.replaceWith(b);
      big[i] = b;
    });
  }
  big.forEach((b) => io.observe(b));
})();
