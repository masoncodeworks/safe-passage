'use strict';
(() => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => document.querySelectorAll(s);
  const movie = $('#movie'),
    main = $('#lobby'),
    stage = $('#city'),
    glass = $('#hud'),
    ctx = glass.getContext('2d'),
    panel = $('#panel'),
    modal = $('#modal'),
    end = $('#end'),
    buttons = $('#buttons');
  const { clamp } = Port,
    sound = AudioBus,
    art = {};
  const dictionary = {
    coast: 'EAST AFRICAN COAST',
    kicker: 'Solo campaign   /   7 objectives',
    story:
      'Amina’s last signal came from the market. Find her, break through the freight yard and outrun the patrol boats.',
    difficulty: 'Difficulty',
    storyMode: 'Story',
    veteran: 'Veteran',
    loading: 'Loading…',
    begin: 'Start mission',
    continue: 'Continue',
    trailer: 'Watch trailer',
    controls: 'How to play',
    skip: 'Skip',
    use: 'Interact',
    pause: 'Paused',
    replay: 'Restart checkpoint',
    back: 'Back',
    resume: 'Resume',
    exit: 'Main menu',
    retry: 'Try again',
    dead: 'Mission failed',
    won: 'Amina is safe',
    thanks:
      'The last patrol boat falls behind. Amina takes the radio, calls home and says, “I’m safe.”',
    elapsed: 'Mission time',
    accuracy: 'Accuracy',
    again: 'Play again',
    controls1:
      'Move with the left stick. Drag the right side to look. Hold the big button to shoot, use the smaller sight to zoom. Stand close to interact. Choose one relay, then disable both gate locks. At sea, hold fire to track the boats.',
    controls2:
      'Follow the markers. Choose armor or a drum magazine in the yard. Shoot both red locks. At sea, hold J to track boats. Drag to turn if mouse capture is unavailable.',
    confirm: 'Restart mission?',
    clear: 'Starting over will replace the saved checkpoint on this device.',
    unavailable:
      'This game needs WebGL 2. Open the link in a recent browser with graphics acceleration enabled.',
    fallback: 'Drag to look, or use the arrow keys. Hold J for assist fire.',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    storyHint: 'Story  /  Regenerating health and generous aim assist',
    hardHint: 'Veteran  /  Faster enemy fire, tighter aim',
    noFull: 'Full screen is unavailable here.',
    miss: 'An asset could not load. Tap here to retry.',
  };
  const guide = [
    ['Move', 'W A S D'],
    ['Look', 'Mouse / ← → ↑ ↓'],
    ['Fire / Zoom', 'LMB / RMB'],
    ['Assist fire', 'J'],
    ['Interact / Reload', 'E / R'],
    ['Run / Crouch', 'Shift / C'],
    ['Jump / Recenter', 'Space / Q'],
    ['Pause / Sound', 'Esc (P) / M'],
  ];
  const prefs = { level: 'story', quiet: false, save: null };
  try {
    Object.assign(prefs, JSON.parse(localStorage.getItem('kisiwa-save-1') || '{}'));
  } catch {}
  const save = () => {
    try {
      localStorage.setItem('kisiwa-save-1', JSON.stringify(prefs));
    } catch {}
  };
  let touch = matchMedia('(pointer:coarse),(hover:none)').matches;
  let w,
    draw,
    g,
    mode = 'home',
    open = '',
    ready = false,
    prev = 0,
    acc = 0,
    frame = 0,
    quality = 1,
    slow = 0,
    filmStart,
    filmPrevious,
    noticeTimer;
  const tr = (k) => dictionary[k] || k;
  const code = (a, b) =>
    '<button class="' +
    (b ? 'primary' : 'second') +
    '" data-btn="' +
    a +
    '">' +
    tr(a) +
    '</button>';
  const row = (a, b) =>
    '<div class="row"><span>' + a + '</span><kbd dir="ltr">' + b + '</kbd></div>';
  function message(s, ms = 2400) {
    clearTimeout(noticeTimer);
    let n = $('#status');
    n.textContent = s;
    n.hidden = false;
    noticeTimer = setTimeout(() => (n.hidden = true), ms);
  }
  function clock(s) {
    return Math.floor(s / 60) + 'm ' + String(Math.floor(s % 60)).padStart(2, '0') + 's';
  }
  function updateMenu() {
    document.body.classList.toggle('mute', prefs.quiet);
    $('#level').textContent = tr(prefs.level === 'story' ? 'storyMode' : 'veteran');
    const best = prefs.best?.[prefs.level];
    $('#record').textContent = best ? 'BEST   ' + clock(best) : '18:40   /   EAT';
    $('#resumeSave span').textContent = prefs.save
      ? 'Continue  ·  0' + (1 + prefs.save.phase)
      : 'Continue';
    $('#resumeSave').hidden = !prefs.save;
    $('#resumeSave').disabled = $('#begin').disabled = !ready;
    $('#begin span').dataset.i = ready ? 'begin' : 'loading';
    $$('[data-i]').forEach((el) => {
      if (el.dataset.i !== 'continue') el.textContent = tr(el.dataset.i);
    });
    $('#audio').setAttribute('aria-label', tr(prefs.quiet ? 'soundOn' : 'soundOff'));
  }
  function screen(current) {
    mode = current;
    main.hidden = current !== 'home';
    end.hidden = current !== 'end';
    stage.hidden = glass.hidden = !['run', 'reel', 'pause'].includes(current);
    movie.hidden = current !== 'movie';
    buttons.hidden = current !== 'run';
    $('#mobile').hidden = !touch;
    $('#skip').hidden = current !== 'reel' && current !== 'movie';
  }
  function hide() {
    modal.hidden = true;
    open = '';
  }
  function popup(title, html) {
    open = title;
    modal.hidden = false;
    panel.innerHTML = '<h2>' + tr(title) + '</h2>' + html;
    panel.scrollTop = 0;
    if (!touch) panel.querySelector('button')?.focus({ preventScroll: true });
  }
  function manual() {
    popup(
      'controls',
      '<p>' +
        tr(touch ? 'controls1' : 'controls2') +
        '</p>' +
        (touch ? '' : guide.map((a) => row(a[0], a[1])).join('')) +
        '<div class="stack">' +
        code('back', true) +
        '</div>'
    );
  }

  // Scale the 3D world separately so the text stays sharp on slower devices.
  function size() {
    const cw = innerWidth,
      ch = innerHeight;
    let hi = Math.min(devicePixelRatio || 1.1, 1800 / cw, 1280 / ch),
      r = Math.min(1.35, 1540 / cw, 1010 / ch) * quality;
    if (hi < 1 && cw < 1440) hi = 1;
    stage.width = Math.round(cw * r);
    stage.height = Math.round(ch * r);
    glass.width = Math.round(cw * hi);
    glass.height = Math.round(ch * hi);
    if (g && mode === 'pause') render();
  }
  // Literal file paths also let the offline builder embed each image.
  const images = {
    arms: 'art/arms.webp',
    cover: 'art/cover.webp',
    ending: 'art/ending.webp',
    town: 'art/town.webp',
    sky: 'art/sky.webp',
  };

  function loadAll() {
    return Promise.all(
      Object.entries(images).map(
        ([name, url]) =>
          new Promise((ok, bad) => {
            const img = (art[name] = new Image());
            img.onload = ok;
            img.onerror = () => bad(Error(name));
            img.src = url;
          })
      )
    );
  }

  const held = new Set(),
    tap = {},
    active = new Map();
  let fire = false,
    zoom = false,
    sx = 0,
    sy = 0;
  function clearKeys() {
    held.clear();
    for (let k of Object.keys(tap)) tap[k] = false;
    fire = zoom = false;
    sx = sy = 0;
    active.clear();
    $('#stick i').style.transform = 'none';
  }
  function unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function fallback() {
    if (mode !== 'run' || !g) return;
    g.needDrag = true;
    if (g.time > 11) message(tr('fallback'));
  }
  function lock() {
    if (touch || document.pointerLockElement) return;
    if (!glass.requestPointerLock) {
      fallback();
      return;
    }
    try {
      glass.requestPointerLock()?.catch(fallback);
    } catch {
      fallback();
    }
  }
  function toggleSound() {
    prefs.quiet = !prefs.quiet;
    movie.muted = prefs.quiet;
    sound.set(prefs.quiet);
    save();
    updateMenu();
    message(tr(prefs.quiet ? 'soundOff' : 'soundOn'), 1000);
  }
  function home() {
    movie.pause();
    hide();
    screen('home');
    clearKeys();
    unlock();
    updateMenu();
    sound.mix(0.17);
    g = null;
    $('#status').hidden = true;
  }
  function pause() {
    if (mode !== 'run' && mode !== 'pause') return;
    screen('pause');
    clearKeys();
    unlock();
    sound.mix(0.08);
    popup(
      'pause',
      '<p>' +
        Overlay.t('goal' + g.phase) +
        '</p><div class="stack">' +
        code('resume', true) +
        code('replay') +
        code('controls') +
        code('exit') +
        '</div>'
    );
  }
  function resume() {
    hide();
    screen('run');
    sound.mix(g.phase === 6 ? 0.36 : 0.22);
    clearKeys();
    acc = 0;
    prev = performance.now();
    lock();
  }
  function begin(snap) {
    if (!ready) return;
    sound.start();
    sound.mix(0.22, 0);
    g = Mission.make(w, {
      save: snap,
      level: snap?.level || prefs.level,
      sound: sound.fx,
      checkpoint: (v) => {
        prefs.save = v;
        save();
      },
    });
    if (!snap) {
      prefs.save = g.save();
      save();
    }
    $('#status').hidden = true;
    size();
    resume();
    render();
  }
  function finish(won) {
    screen('end');
    clearKeys();
    unlock();
    sound.mix(won ? 0.46 : 0.09);
    sound.fx(won ? 'link' : 'impact');
    if (won) {
      prefs.save = null;
      save();
      let s = Math.floor(g.elapsed);
      prefs.best = prefs.best || {};
      const record = !prefs.best[g.level] || g.elapsed < prefs.best[g.level];
      if (record) {
        prefs.best[g.level] = g.elapsed;
        save();
      }
      end.innerHTML =
        '<div><div class="eyebrow">KISIWA &nbsp; / &nbsp; 07 — 07</div><h2>' +
        tr('won') +
        '</h2><p>' +
        tr('thanks') +
        '</p>' +
        row(record ? 'Personal best' : tr('elapsed'), clock(s)) +
        row('Route', g.kit === 'armor' ? 'Pump house' : 'Crane lane') +
        row('Boats stopped', g.sunk + ' / 6') +
        row(tr('accuracy'), Math.round((100 * g.hits) / Math.max(1, g.shots)) + '%') +
        code('exit', true) +
        '</div>';
    } else {
      end.hidden = true;
      stage.hidden = glass.hidden = false;
      popup(
        'dead',
        '<p>' +
          Overlay.t('goal' + g.phase) +
          '</p><div class="stack">' +
          code('retry', true) +
          code('exit') +
          '</div>'
      );
    }
  }
  function inEngine() {
    if (mode !== 'movie') return;
    if (!ready) {
      home();
      message('The trailer could not load. Please try again.');
      return;
    }
    movie.pause();
    screen('reel');
    sound.start();
    sound.mix(0.65, 21);
    filmStart = performance.now();
    filmPrevious = -0.03;
    size();
    const shot = Reel.shot(0);
    draw(shot);
    Reel.title(ctx, shot, art, Overlay);
  }
  function startReel() {
    $('#status').hidden = true;
    clearKeys();
    hide();
    screen('movie');
    sound.mix(0);
    movie.muted = prefs.quiet;
    try {
      movie.currentTime = 0;
      movie.play().catch(inEngine);
    } catch {
      inEngine();
    }
  }
  movie.addEventListener('ended', () => {
    if (mode === 'movie') home();
  });
  movie.addEventListener('error', inEngine);
  movie.addEventListener('click', () => {
    if (movie.paused) movie.play().catch(inEngine);
    else movie.pause();
  });
  function onClose() {
    if (open === 'controls' && mode === 'pause') pause();
    else if (open === 'pause') resume();
    else if (open === 'dead') home();
    else hide();
  }
  const act = {
    audio: toggleSound,
    full: async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        message(tr('noFull'));
      }
    },
    level: () => {
      prefs.level = prefs.level === 'story' ? 'veteran' : 'story';
      updateMenu();
      message(tr(prefs.level === 'story' ? 'storyHint' : 'hardHint'));
      save();
    },
    begin: () =>
      prefs.save
        ? popup(
            'confirm',
            '<p>' +
              tr('clear') +
              '</p><div class="stack">' +
              code('again', true) +
              code('back') +
              '</div>'
          )
        : begin(),
    again: () => begin(),
    resumeSave: () => begin(prefs.save),
    resume,
    retry: () => begin(prefs.save),
    replay: () => begin(prefs.save),
    exit: home,
    back: onClose,
    controls: manual,
    learn: manual,
    film: startReel,
    skip: home,
    pause,
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.key || b.disabled) return;
    if (b.dataset.error) {
      location.reload();
      return;
    }
    if (b.id !== 'audio') {
      sound.start();
      sound.fx('click');
    }
    act[b.dataset.btn || b.id]?.();
  });
  document.addEventListener('keydown', (e) => {
    const code = e.code;
    if (e.repeat && code !== 'Tab') return;
    if (code === 'KeyM') {
      toggleSound();
      return;
    }
    if (mode === 'reel' || mode === 'movie') {
      if (['Escape', 'Space', 'Enter'].includes(code)) {
        e.preventDefault();
        home();
      }
      return;
    }
    if (open) {
      if (code === 'Escape' || (open === 'pause' && code === 'KeyP')) onClose();
      return;
    }
    if (mode === 'home' && code === 'Enter' && document.activeElement === document.body) {
      if (ready) act.begin();
      return;
    }
    if (mode !== 'run' || e.ctrlKey || e.metaKey) return;
    if (code === 'Escape' || code === 'KeyP') {
      pause();
      return;
    }
    if (['F11', 'F12', 'Tab'].includes(code)) return;
    e.preventDefault();
    held.add(code);
    if (code === 'KeyE') tap.use = true;
    if (code === 'KeyR') tap.reload = true;
    if (code === 'Space') tap.jump = true;
    if (code === 'KeyJ') tap.shot = true;
  });
  document.addEventListener('keyup', (e) => held.delete(e.code));
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && mode === 'run' && !touch) pause();
  });
  function rotate(dx, dy, isTouch = false) {
    const p = g.p,
      s = (1 - 0.41 * p.zoom) * (isTouch ? 3.5 / Math.min(innerWidth, innerHeight) : 0.00248);
    p.angle += dx * s;
    if (g.phase === 6) p.angle = clamp(p.angle, -1.35, 1.35);
    p.pitch = clamp(p.pitch - dy * s, -1.04, 0.995);
  }
  function stick(e) {
    const b = $('#stick').getBoundingClientRect(),
      dx = e.clientX - b.left - b.width * 0.5,
      dy = e.clientY - b.top - b.height * 0.5,
      r = Math.max(b.width * 0.33, Math.hypot(dx, dy));
    sx = dx / r;
    sy = -dy / r;
    $('#stick i').style.transform =
      'translate(' + sx * b.width * 0.3 + 'px,' + -sy * b.height * 0.3 + 'px)';
  }
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && !touch) {
      touch = true;
      $('#mobile').hidden = false;
    }
    if (mode !== 'run' || e.target.closest('#pause')) return;
    let btn = e.target.closest('[data-key]'),
      joy = e.target.closest('#stick');
    let key =
      btn?.dataset.key ||
      (joy ? 'stick' : e.pointerType === 'touch' ? 'look' : e.button === 2 ? 'zoom' : 'fire');
    if (
      e.pointerType === 'touch' &&
      !btn &&
      !joy &&
      e.clientX < innerWidth * 0.365 &&
      e.clientY > innerHeight * 0.4
    )
      key = 'stick';
    if (key === 'fire') {
      fire = true;
      tap.shot = true;
    } else if (key === 'zoom') zoom = true;
    else if (key === 'stick') stick(e);
    else tap[key] = true;
    active.set(e.pointerId, { x: e.clientX, y: e.clientY, key });
    if (!document.pointerLockElement)
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch {}
    e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => {
    if (mode !== 'run') return;
    if (document.pointerLockElement) {
      if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400)
        rotate(e.movementX, e.movementY);
      return;
    }
    let k = active.get(e.pointerId);
    if (!k) return;
    if (k.key === 'stick') stick(e);
    else if (['look', 'fire', 'zoom'].includes(k.key))
      rotate(e.clientX - k.x, e.clientY - k.y, e.pointerType === 'touch');
    k.x = e.clientX;
    k.y = e.clientY;
  });
  function lift(e) {
    const k = active.get(e.pointerId);
    active.delete(e.pointerId);
    if (k?.key === 'stick') {
      sx = sy = 0;
      $('#stick i').style.transform = 'none';
    }
    if (k?.key === 'fire' || e.pointerType === 'mouse') fire = false;
    if (k?.key === 'zoom' || e.pointerType === 'mouse') zoom = false;
  }
  for (const name of ['pointercancel', 'pointerup']) document.addEventListener(name, lift);
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => {
    if (mode === 'run') pause();
    clearKeys();
  });
  document.addEventListener('visibilitychange', () => {
    sound.focus(!document.hidden);
    if (document.hidden && mode === 'run') pause();
  });
  window.addEventListener('resize', size);
  stage.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (mode === 'run') pause();
  });
  stage.addEventListener('webglcontextrestored', () => {
    draw = Scene.Renderer(stage, w, art, Port);
    size();
  });
  const key = (s) => Number(held.has(s));
  function step() {
    const lock = key('KeyJ');
    const was = g.phase;
    const state = g.tick(1 / 60, {
      forward: key('KeyW') - key('KeyS') + sy,
      side: key('KeyD') - key('KeyA') + sx,
      turn: key('ArrowRight') - key('ArrowLeft'),
      look: key('ArrowUp') - key('ArrowDown'),
      zoom: zoom || key('KeyZ'),
      use: tap.use || key('KeyE'),
      jump: tap.jump,
      reload: tap.reload,
      fire: fire || tap.shot || lock,
      lock,
      touch,
      center: key('KeyQ'),
      run: key('ShiftLeft') || key('ShiftRight') || sy > 0.93,
      crouch: key('KeyC') || key('ControlLeft'),
    });
    tap.use = tap.shot = tap.reload = tap.jump = false;
    if (was !== g.phase && g.phase === 6) {
      clearKeys();
      sound.mix(0.36, 20);
      g.cutTime = 1;
    }
    if (state) {
      render();
      finish(state === 'won');
    }
  }
  function render() {
    draw(g);
    Overlay.draw(ctx, g, art, { touch });
    $('#use').hidden = !g.near || g.blocked || g.waiting;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - prev) / 1000;
    prev = now;
    if (!ready || !['run', 'reel'].includes(mode)) return;
    if (dt > 0.06) slow += dt > 0.15 ? 4 : 1;
    else slow = Math.max(0, slow - 1);
    if (slow >= 9 && quality > 0.46) {
      quality = Math.max(0.45, quality * (dt > 0.15 ? 0.59 : 0.82));
      size();
      slow = 0;
    }
    if (mode === 'reel') {
      let t = Math.max(0, (now - filmStart) / 1000);
      if (t >= 15) {
        home();
        return;
      }
      for (let [time, name] of Reel.cues) if (filmPrevious < time && t >= time) sound.fx(name);
      filmPrevious = t;
      const frame = Reel.shot(t);
      draw(frame);
      Reel.title(ctx, frame, art, Overlay);
      return;
    }
    // The simulation runs at 60 Hz. Limit catch-up after a long browser stall.
    acc += clamp(dt, 0, 0.14);
    while (acc >= 1 / 60 && mode === 'run') {
      step();
      acc -= 1 / 60;
    }
    if (mode === 'run') render();
  }
  updateMenu();
  if (prefs.quiet) sound.set(true);
  size();
  loadAll()
    .then(() => {
      w = Port.harbor();
      draw = Scene.Renderer(stage, w, art, Port);
      ready = true;
      updateMenu();
      requestAnimationFrame(loop);
    })
    .catch((e) => {
      console.error(e);
      $('#begin span').textContent = e.message === 'WebGL2' ? tr('unavailable') : tr('miss');
      $('#begin').disabled = false;
      $('#begin').dataset.error = '1';
    });
})();
