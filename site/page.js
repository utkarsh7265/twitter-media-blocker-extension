/* What belongs to this page only. The engine is in kit/. */
(() => {
  const $ = (q, e = document) => e.querySelector(q);
  const $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const { clamp, spring, pull } = window.Living.tools;
  const STORE = $('.cta').href;
  const TURN = 0.6; // where the pictures go, also in the data-beat and data-sky of #story

  /* The sentence breathes by weight, a little deeper when the pointer is near. */
  window.Living.part('breathe', (page, el) => {
    const near = spring();
    const depth = +el.dataset.breathe || 1;
    return {
      el,
      name: 'breathe',
      step(t, dt) {
        if (page.calm || !page.near(el, 0)) return;
        const r = page.rect(el);
        const { x, y, seen } = page.pointer;
        const inside = seen && x > r.left && x < r.right && y > r.top && y < r.bottom;
        pull(near, inside ? 1 : 0, 30, 0.9, dt);
        el.style.setProperty(
          '--b',
          Math.round(420 + (Math.sin(t * 1.4) + 1) * 32 * depth + near.x * 70)
        );
      }
    };
  });

  /* The driveway: a clean picture under a dirty one, and a jet that rubs the dirty one out. */
  window.Living.part('driveway', (page, el) => {
    if (page.calm) return null;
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
    return {
      el,
      name: 'driveway',
      step(time, dt) {
        if (!ready || !page.near(el, 0)) return;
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
      },
      stop: () => view.remove()
    };
  });

  /* The story copy of the extension is a clone of the one people can use. */
  const live = $('#live');
  const shown = live.cloneNode(true);
  shown.removeAttribute('id');
  $('[data-demo] [data-ui]').append(shown);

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

  /* On a phone the story copy is one column, and the camera visits one piece at a time. */
  if (innerWidth < 760) {
    $('[data-demo]').dataset.size = '430 1700';
    $$('[data-step]').forEach((s, i) =>
      Object.assign(s.dataset, { look: ['.p1', '.p2', '.p1', '.pop'][i], zoom: 9 })
    );
  }

  /* The pile: pictures land one by one round the headline, never on it. */
  window.Living.formation('pile', (i, c) => {
    const [r0, r1, r2, r3] = c.r,
      phone = c.W < 760;
    const u = clamp((c.p - (i / c.n) * 0.42) * 14),
      land = 1 - (1 - u) ** 3;
    const w = c.size * (0.8 + r2 * 0.5),
      h = w * c.ratio,
      a = i * 2.39996;
    let x = Math.cos(a) * c.W * (0.3 + r0 * 0.24),
      y = Math.sin(a) * c.H * (0.28 + r1 * 0.24);
    const bx = c.W * (phone ? 0.5 : 0.235) + w * 0.56,
      by = c.H * (phone ? 0.17 : 0.25) + h * 0.66,
      up = c.H * 0.04;
    if (Math.abs(x) < bx && Math.abs(y - up) < by) {
      if (phone || i % 3 === 0) y = up + (y > up ? 1 : -1) * (by + r3 * c.H * 0.12);
      else x = Math.sign(x) * (bx + r3 * c.W * 0.1);
    }
    if (!phone && y < -c.H * 0.24 && Math.abs(x) < 130 + w * 0.6)
      x = (x < 0 ? -1 : 1) * (130 + w * (0.62 + r0 * 0.4));
    return [
      x,
      y + Math.sin(c.t * 0.9 + i) * 3,
      i * 1.5 + (1 - land) * 500,
      0,
      0,
      (r3 - 0.5) * 0.7,
      w,
      h,
      u > 0 ? 1 : 0,
      0.05
    ];
  });

  const page = window.Living.mount('[data-living]');

  const STEPS = [
    [{ hi: 1, hv: 1, blur: 1 }, ['blur'], 'peek'],
    [{ hi: 1, hv: 1, cr: 1 }, ['cr'], 'shown'],
    [{ hi: 1, hv: 1, blur: 1, ka: 1 }, ['ka']],
    [{ hi: 1, hv: 1, blur: 1, ka: 1, tr: 1, hc: 1 }, ['tr', 'hc']]
  ];
  const demo = $('[data-demo]');
  const show = (i) => {
    $$('.media', shown).forEach((m) => m.classList.remove('peek', 'shown'));
    set(shown, STEPS[i][0], STEPS[i][1]);
  };
  show(0);
  demo.addEventListener('living:step', (e) => show(e.detail.index));
  demo.addEventListener('living:tap', (e) => {
    const { index, target } = e.detail;
    if (STEPS[index][2]) $(target, shown).classList.add(STEPS[index][2]);
  });

  /* The pictures go at the turn and stay gone. The key brings them back until the scroll changes its mind. */
  const story = page.tracks.find((t) => t.el.id === 'story');
  const hook = page.tracks[0];
  const key = $('#key');
  let past = null,
    choice = null,
    off = false;
  page.add({
    name: 'pictures',
    step() {
      $('.lead').style.setProperty('--rise', page.calm ? 0 : hook.p.toFixed(4));
      if (story.p >= TURN !== past) {
        past = story.p >= TURN;
        choice = null;
        if (past) press();
      }
      off = choice ?? past;
      page.root.classList.toggle('pics-off', off);
      const label = off ? 'Bring them back' : 'Hide the pictures';
      if ($('#keylabel').textContent !== label) $('#keylabel').textContent = label;
    }
  });
  /* Hidden cards are not drawn. */
  const cards = page.get('cards');
  const draw = cards?.step;
  if (draw) cards.step = (t, dt) => off || draw(t, dt);

  /* While the camera moves, the browser slides one finished picture of the demo. It redraws it sharp on arrival. */
  const ui = shown.parentNode;
  let was = '',
    moved = 0;
  page.add({
    name: 'camera',
    step(t) {
      if (ui.style.transform !== was) {
        was = ui.style.transform;
        moved = t;
      }
      ui.classList.toggle('is-moving', t - moved < 0.15);
    }
  });
  const press = () => {
    key.classList.add('is-down');
    setTimeout(() => key.classList.remove('is-down'), 220);
  };
  const flip = () => {
    press();
    if (past) choice = !(choice ?? past);
    else
      scrollTo({
        top: story.el.offsetTop + (story.el.offsetHeight - page.h) * 0.74,
        behavior: 'instant'
      });
  };
  key.addEventListener('click', flip);
  addEventListener('keydown', (e) => {
    if (!e.altKey || e.code !== 'KeyM' || e.repeat) return;
    const r = story.el.getBoundingClientRect();
    if (r.top <= 0 && r.bottom > page.h * 0.5) flip();
    else if (page.near(live, 0)) quickToggle();
    else return;
    e.preventDefault();
  });

  /* The button in the bar shows up when neither of the big ones is on screen. */
  const big = $$('.act .cta');
  const seen = new Set();
  const io = new IntersectionObserver((l) => {
    l.forEach((e) => seen[e.isIntersecting ? 'add' : 'delete'](e.target.closest('section')));
    page.root.classList.toggle('show-cta', !seen.size);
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
