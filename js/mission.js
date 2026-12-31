'use strict';
const Mission = (function (P) {
  const { clamp, len, diff, random } = P,
    dist = (a, b) => len(a.x - b.x, a.z - b.z);
  // Existing checkpoint ids 0–8 still refer to the original market and depot.
  const spawns = [
    [-1, 12.6, 0],
    [2.46, 18.65, 0],
    [-1.65, 24.75, 0],
    [3.05, 32.51, 1],
    [-1.8, 34.5, 1],
    [5.57, 41.1, 1],
    [-3.55, 42.36, 1],
    [-2.46, 47.54, 1],
    [3.19, 49.61, 1],
    [-1.61, 61.71, 2],
    [5.3, 68.4, 2],
    [-9, 70.53, 2],
    [-10.3, 76, 2],
    [-15.6, 81.7, 2],
    [8.36, 73, 2],
    [14, 76.3, 2],
    [11.44, 83.36, 2],
    [-5.47, 89.2, 3],
    [4.88, 92.1, 3],
    [-2.61, 96.7, 3],
    [7.72, 100.65, 3],
    [-4.7, 106.1, 3],
    [6.68, 109.4, 3],
    [-8.33, 117.4, 3],
    [-1.95, 121.1, 3],
    [6.38, 121.6, 3],
    [1, 130, 4],
    [-5.7, 133, 4],
    [4.22, 135.55, 4],
    [-2.86, 140.8, 4],
    [5.75, 142.2, 4],
    [0.81, 146.2, 4],
    [-7.1, 142.76, 4],
  ];
  const relays = [
    { x: -13, z: 83.85, y: 1.91, kit: 'armor' },
    { x: 13, z: 83.85, y: 1.91, kit: 'drum' },
  ];
  const panels = [
    { x: -5, z: 124.83, y: 1.69, id: 0 },
    { x: 5, z: 124.83, y: 1.69, id: 1 },
  ];
  const destinations = [
    { x: 2.93, z: 24.62, y: 1.25 },
    { x: 0.6, z: 51.45, y: 1.88 },
    relays[0],
    panels[0],
    { x: -6.33, z: 145.49, y: 1.7 },
    { x: 4, z: 158.06, y: 1.72 },
    { x: 0, z: 18, y: 1.45 },
  ];
  const atSea = 6;
  const waves = [
    [{ lane: 0, delay: 0 }],
    [
      { lane: -1, delay: 0 },
      { lane: 1, delay: 1.54 },
    ],
    [
      { lane: 1, delay: 0 },
      { lane: -1, delay: 0.84 },
      { lane: 0, delay: 3.4, heavy: true },
    ],
  ];

  function block(solids, x, z, r, y = 0) {
    if (
      z < -4.62 + r ||
      z > 159.99 - r ||
      Math.abs(x) > (z < 55 || z > 134 ? 14.34 : 19.82) - r ||
      (z > 148.72 && Math.abs(x - 4) > 2.68 - r)
    )
      return true;
    for (const b of solids)
      if (
        !b.open &&
        x > b.x0 - r &&
        x < b.x1 + r &&
        z > b.z0 - r &&
        z < b.z1 + r &&
        y < b.y1 &&
        y + 1.66 > b.y0
      )
        return true;
    return false;
  }
  function visible(solids, a, b, ay = 1.54, by = 1.26, rad = 0) {
    const x = b.x - a.x,
      z = b.z - a.z,
      dx = 1 / (Math.abs(x) < 0.00001 ? 0.00001 : x),
      dz = 1 / (Math.abs(z) < 0.00001 ? 0.00001 : z);
    for (const o of solids) {
      if (o.open || o.y1 < Math.min(ay, by) || o.y0 > Math.max(ay, by)) continue;
      const q = (o.x0 - rad - a.x) * dx,
        r = (o.x1 + rad - a.x) * dx;
      if (Math.min(q, r) > 1 || Math.max(q, r) < 0) continue;
      const s = (o.z0 - rad - a.z) * dz,
        t = (o.z1 + rad - a.z) * dz;
      const l = Math.max(0, Math.min(q, r), Math.min(s, t)),
        h = Math.min(1, Math.max(q, r), Math.max(s, t));
      if (l > h) continue;
      const u = ay + (by - ay) * l,
        v = ay + (by - ay) * h;
      if (Math.min(u, v) <= o.y1 && Math.max(u, v) >= o.y0) return false;
    }
    return true;
  }

  // Cache a half-unit grid for each harbor. Opening the sea gate changes
  // which cells are walkable, so the next route request rebuilds the grid.
  const pathTables = new WeakMap();
  function route(w, a, b) {
    const solid = w.solids;
    const clear = (s, e) =>
      visible(solid, s, e, 0.14, 0.14, 0.32) &&
      (!(e.z > 148.63 || s.z > 148.63) || (Math.abs(s.x - 4) < 2.3 && Math.abs(e.x - 4) < 2.3));
    if (clear(a, b)) return b;
    const W = 88,
      H = 338,
      N = W * H,
      pt = (i) => ({ x: (i % W) / 2 - 22, z: Math.floor(i / W) / 2 - 6 });
    let blocked = pathTables.get(w);
    if (!blocked || blocked.open !== w.door.open) {
      blocked = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const { x, z } = pt(i);
        blocked[i] = block(solid, x, z, 0.34) ? 1 : 0;
      }
      blocked.open = w.door.open;
      pathTables.set(w, blocked);
    }
    function near(p) {
      let i = Math.round((p.z + 6) * 2) * W + Math.round((p.x + 22) * 2);
      if (!blocked[i]) return i;
      for (let d = 1; d < 6; d++)
        for (let j = -d; j <= d; j++)
          for (let k = -d; k <= d; k++) {
            const n = i + j * W + k;
            if (blocked[n] === 0) return n;
          }
      return i;
    }

    // Breadth-first search records a parent for each reachable cell.
    const start = near(a),
      end = near(b),
      q = new Int32Array(N),
      prev = new Int32Array(N);
    let head = 0,
      tail = 1;
    q[0] = start;
    prev[start] = -1;
    while (head < tail) {
      let p = q[head++];
      if (p === end) break;
      for (let d of [1, -1, W, -W]) {
        const n = p + d;
        if (prev[n] === 0 && !blocked[n]) {
          q[tail++] = n;
          prev[n] = p;
        }
      }
    }
    if (prev[end] === 0) return b;

    // Walk backward to the farthest visible waypoint to smooth the route.
    let node = end,
      result = b;
    while (node !== start && node !== -1) {
      result = pt(node);
      if (clear(a, result)) break;
      node = prev[node];
    }
    return result;
  }
  function make(w, opts = {}) {
    const checkpoint = opts.save || {},
      phase = checkpoint.phase || 0;
    const starts = [
      [0, 0, 0.028],
      [3.02, 29.61, -0.14],
      [0.5, 51.4, -0.65],
      [checkpoint.kit === 'armor' ? -12.9 : 12.9, 83.3, checkpoint.kit === 'armor' ? 0.89 : -0.89],
      [0, 127.64, -0.3],
      [-6, 145.26, 1.01],
      [0, 0, 0],
    ];
    const playerStart = starts[phase],
      rng = random(30),
      play = opts.sound || (() => {});
    const initNotes = [
      'in',
      'intel',
      'found',
      checkpoint.kit === 'armor' ? 'armor' : 'drum',
      'beacon',
      'pickup',
      'chase',
    ];
    const g = {
      time: 0,
      elapsed: checkpoint.elapsed || 0,
      phase,
      down: checkpoint.down || 0,
      shots: checkpoint.shots || 0,
      hits: checkpoint.hits || 0,
      sound: play,
      fx: [],
      event: '',
      note: initNotes[phase],
      noteTTL: 4.2,
      world: w,
      level: opts.level || 'story',
      kit: checkpoint.kit || '',
      locks: phase > 3 ? 3 : 0,
      doorLift: phase > 3 ? 1 : 0,
      boatTime: phase === 5 ? 6 : 0,
      wave: 0,
      skiffs: [],
      sunk: 0,
      seaClock: 0,
      waveClock: 0,
      p: {
        x: playerStart[0],
        y: 1.61,
        z: playerStart[1],
        angle: playerStart[2],
        pitch: -0.034,
        health: 150,
        zoom: 0,
        walk: 0,
        pace: 0,
        roll: 0,
        run: 0,
        hurt: 0,
        breath: 0,
        hit: 0,
        cool: 0,
        kick: 0,
        load: 0,
        mag: 36,
        stock: 180,
        vy: 0,
        jump: 0,
        step: 0,
        hold: 0,
      },
      amina: {
        x: phase > 1 ? playerStart[0] + 0.44 : 0.6,
        z: phase > 1 ? playerStart[1] - 1.28 : 51.45,
        step: 0,
        vx: 0,
        vz: 0,
        moving: false,
        gone: phase === atSea,
      },
      enemies: [],
      difficulty: opts.level === 'veteran' ? 1.65 : 1,
    };
    const { p, amina: m } = g;
    if (phase === 4) {
      m.x = -0.51;
      m.z = 127.35;
    }
    w.door.open = phase >= 4;
    function equip() {
      p.max = g.kit === 'armor' ? 225 : 150;
      p.capacity = g.kit === 'drum' ? 60 : 36;
      p.reloadTime = g.kit === 'drum' ? 0.81 : 1.34;
      p.health = p.max;
      p.mag = p.capacity;
      p.stock = Math.max(p.stock, p.capacity * 5);
      p.load = 0;
    }
    equip();
    const cleared =
      checkpoint.rev === 2
        ? checkpoint.cleared || []
        : (checkpoint.cleared || []).filter((n) => n < 9);
    g.enemies = spawns
      .map(([x, z, sector], i) => ({
        x,
        z,
        homeX: x,
        homeZ: z,
        id: i,
        vx: 0,
        vz: 0,
        moving: false,
        alert: false,
        hp: 100,
        step: 0,
        hit: 0,
        burst: 0,
        delay: 0.85 + rng() * 0.84,
        dead: false,
        fall: 0,
        gone: false,
        phase: sector,
      }))
      .filter((e) => e.phase >= Math.min(phase, 5) && !cleared.includes(e.id));
    g.save = () => ({
      rev: 2,
      kit: g.kit,
      phase: g.phase,
      cleared: [
        ...new Set([...cleared, ...g.enemies.filter((e) => e.dead || e.gone).map((e) => e.id)]),
      ],
      elapsed: g.elapsed,
      down: g.down,
      shots: g.shots,
      hits: g.hits,
      level: g.level,
    });
    g.options = () =>
      g.phase === 2
        ? relays
        : g.phase === 3
          ? panels.filter((o) => !(g.locks & (1 << o.id)))
          : [destinations[g.phase]];
    g.goal = () => g.options().reduce((a, b) => (dist(a, p) <= dist(b, p) ? a : b));
    g.sight = (a, b, ay, by, r) => visible(w.solids, a, b, ay, by, r);
    g.message = (name, d = 2.8) => {
      g.note = name;
      g.noteTTL = d;
    };

    // Apply the new objective and equipment before taking the checkpoint.
    function advance(note) {
      g.phase++;
      g.nav = 0;
      g.near = g.blocked = g.waiting = false;
      g.hint = null;
      g.trails = [];
      p.hold = 0;
      play('link');
      for (let e of g.enemies) if (e.phase < g.phase && g.phase !== 5) e.gone = true;
      if (g.phase === 3) equip();
      if (g.phase === 4) {
        w.door.open = true;
        play('impact', 0.74);
      }
      if (g.phase === 5) {
        g.boatTime = 0;
        g.message('pickup');
      }
      if (g.phase === atSea) {
        Object.assign(p, {
          x: 0,
          z: 0,
          pitch: -0.025,
          angle: 0,
          hurt: 0,
          vy: 0,
          roll: 0,
          zoom: 0,
          jump: 0,
          y: 1.72,
          breath: 0,
          pace: 0,
          walk: 0,
          run: 0,
          kick: 0,
        });
        m.gone = true;
        equip();
        play('engine', 0.76);
      }
      p.health = p.max;
      p.stock = Math.max(144, p.stock);
      g.message(note, 4.05);
      opts.checkpoint?.(g.save());
    }

    function move(a, dx, dz, size, y = 0) {
      let x = a.x,
        z = a.z;
      if (!block(w.solids, a.x + dx, a.z, size, y)) a.x += dx;
      if (!block(w.solids, a.x, a.z + dz, size, y)) a.z += dz;
      return len(a.x - x, a.z - z);
    }
    // Use the same picking code for mouse fire, keyboard assist and touch.
    function target(auto, magnet = false) {
      let best = Infinity,
        t = null;
      function check(e, kind, width, height, y, range) {
        const d = dist(p, e),
          da = diff(Math.atan2(e.x - p.x, e.z - p.z), p.angle);
        if (d > range || Math.abs(da) > (kind === 'boat' && auto ? 2.7 : 1.25)) return;
        const lateral = Math.abs(Math.sin(da)) * d,
          h = p.y + Math.tan(p.pitch) * d;
        const cone = auto
          ? kind === 'boat'
            ? 2.7
            : 1.05
          : magnet
            ? kind === 'boat'
              ? 0.085
              : 0.133
            : 0.008;
        if (
          Math.abs(da) > cone + Math.atan2(width, d) ||
          (!auto && Math.abs(h - (kind === 'guard' ? 1.02 : y)) > height + d * cone)
        )
          return;
        let rank = Math.abs(da) * 11 + d * 0.23;
        if (kind === 'lock') rank += 1.45;
        if (rank < best && (kind === 'boat' || visible(w.solids, p, e, p.y, y))) {
          best = rank;
          t = { e, d, da, lateral, h, y, kind };
        }
      }
      if (g.phase === atSea) {
        for (const e of g.skiffs)
          if (e.active && !e.dead) check(e, 'boat', e.heavy ? 2.44 : 1.89, 1.3, 1.11, 36);
      } else {
        for (let e of g.enemies) {
          if (e.dead || e.gone || (e.phase > g.phase && e.z > p.z + 15)) continue;
          check(e, 'guard', 0.41, 0.98, 1.43, 35);
        }
        if (g.phase === 3) for (const e of g.options()) check(e, 'lock', 0.69, 0.69, e.y, 26);
      }
      return t;
    }
    g.target = target;
    function reload() {
      if (!p.load && p.mag < p.capacity && p.stock > 0) {
        p.load = p.reloadTime;
        play('load');
      }
    }
    function sparks(e, n = 6, y = 1.3) {
      for (let k = 0; k < n; k++)
        g.fx.push({
          kind: 'chip',
          x: e.x,
          y,
          z: e.z - 0.4,
          vx: rng() * 5 - 2.5,
          vz: -rng() * 3,
          vy: rng() * 4.6,
          ttl: n > 8 ? 0.44 : 0.14,
        });
    }
    function panelOff(e) {
      if (g.locks & (1 << e.id)) return;
      g.locks |= 1 << e.id;
      play('impact', 0.7, e.id ? 1 : -1);
      sparks(e, 24, 1.7);
      g.fx.push({ kind: 'light', x: e.x, y: 0.1, z: e.z - 0.48, ttl: 0.24, size: 3.2 });
      if (g.locks === 3) advance('beacon');
      else {
        g.nav = 0;
        g.near = false;
        g.hint = null;
        g.message('one', 2.6);
      }
    }
    function fire(lock) {
      if (p.cool > 0 || p.load > 0) return;
      if (!p.mag) {
        reload();
        return;
      }
      const h = target(false, lock),
        a = diff(Math.atan2(m.x - p.x, m.z - p.z), p.angle);
      if (
        !m.gone &&
        dist(m, p) > 0.38 &&
        dist(m, p) < (h?.d || 25) &&
        Math.abs(a) < Math.atan2(0.47, dist(m, p)) &&
        visible(w.solids, p, m, p.y, 1.18)
      ) {
        if (g.note !== 'safe' || g.noteTTL < 0.1) g.message('safe', 1.2);
        p.cool = 0.16;
        return;
      }
      p.mag--;
      g.shots++;
      p.cool = 0.107;
      p.kick = 1;
      play('fire');
      p.pitch += 0.003 * (1 - 0.48 * p.zoom);
      if (h) {
        const e = h.e;
        g.hits++;
        p.hit = 0.145;
        p.finish = false;
        if (h.kind === 'lock') {
          panelOff(e);
          p.finish = true;
        } else if (h.kind === 'boat') {
          e.hp--;
          e.hit = 0.09;
          sparks(e, 5, 0.7);
          p.finish = e.hp <= 0;
          if (p.finish) {
            e.dead = true;
            e.fall = 0;
            g.sunk++;
            play('impact', 0.85, e.lane);
            sparks(e, 24, 1.1);
          } else play('hit', 0.32);
        } else {
          e.hp -= h.h > 1.48 && h.h < 1.96 ? 102 : 62;
          e.hit = 0.105;
          p.finish = e.hp <= 0;
          e.alert = true;
          play(p.finish ? 'confirm' : 'hit', 0.48);
          e.delay += 0.21;
          if (p.finish) {
            e.dead = true;
            g.down++;
          }
          sparks(e);
        }
      }
      if (!p.mag && p.stock) reload();
      if (!p.mag && !p.stock) {
        p.stock = p.capacity * 2;
        reload();
        g.message('reserve');
      }
    }

    function enemies(dt) {
      for (const e of g.enemies) {
        if (e.gone) continue;
        if (e.dead) {
          e.fall += dt;
          if (e.fall > 0.31) e.gone = true;
          continue;
        }
        if (e.phase > g.phase && e.z > p.z + 15) continue;
        e.hit = Math.max(0, e.hit - dt);
        e.burst = Math.max(0, e.burst - dt);
        const d = dist(e, p);
        let seen = d < (g.level === 'veteran' ? 22 : 17.5) && visible(w.solids, e, p, 1.45, p.y);
        if (g.time < 1.32 && g.shots === 0) seen = false;
        let side = Math.sin(g.time * 0.89 + e.id * 3.2),
          ax = e.homeX + side * 1.64 - e.x,
          az = e.homeZ - e.z;
        if (seen) {
          e.alert = true;
          e.delay -= dt * g.difficulty;
          const push = d > 10 ? 0.74 : d < 3 ? -1.4 : 0;
          ax = ((p.x - e.x) * push) / Math.max(d, 0.1) + side * 0.68;
          az = ((p.z - e.z) * push) / Math.max(d, 0.1);
          if (e.delay <= 0) {
            e.burst = 0.11;
            e.delay = 0.93 + rng() * 1.02;
            let side = diff(Math.atan2(e.x - p.x, e.z - p.z), p.angle);
            play('enemy', clamp(1 - d / 24, 0.12, 0.58), Math.sin(side));
            if (rng() < 0.7 - p.run * 0.17 - (p.crouch ? 0.13 : 0) && p.hurt < 0.78) {
              p.health = Math.max(0, p.health - (g.level === 'veteran' ? 16 : 9));
              p.hurt = 1;
              p.impact = side;
              p.breath = 3;
              play('hurt', 0.65);
              if (!p.health) {
                g.event = 'dead';
                return;
              }
            }
          }
        } else {
          e.alert = false;
          e.delay = Math.max(0.65, e.delay);
        }
        if (d < 1.14) {
          ax = e.x - p.x;
          az = e.z - p.z;
        }
        const s = Math.min(1, 1.4 / (len(ax, az) + 0.01));
        e.vx = ax * s;
        e.vz = az * s;
        const step = move(e, dt * e.vx, dt * e.vz, 0.32);
        e.step += step;
        e.moving = step > dt * 0.27;
      }
    }
    function follow(dt) {
      if (g.phase < 2 || g.phase === atSea) return;
      const d = dist(m, p);
      m.moving = false;
      if (d < 1.58) return;
      if (!m.next || m.nav <= 0 || dist(m, m.next) < 0.4) {
        m.next = route(w, m, p);
        m.nav = 0.2;
      }
      m.nav -= dt;
      const speed = Math.min(7.8, 1.36 * (d - 1.3) + 1.38) / Math.max(0.08, dist(m, m.next));
      m.vx = (m.next.x - m.x) * speed;
      m.vz = (m.next.z - m.z) * speed;
      const step = move(m, m.vx * dt, m.vz * dt, 0.255);
      m.step += step;
      m.moving = step > 0.005;
      if (!m.moving) m.nav = 0;
    }
    function tasks(dt, u) {
      if (g.phase >= 4) g.doorLift = Math.min(1, g.doorLift + dt * 0.81);
      if (g.phase === 5) g.boatTime += dt;
      const o = g.goal(),
        d = dist(p, o);
      g.near = d < (g.phase === 3 ? 2.02 : 2.62) && visible(w.solids, p, o, 1.5, 1.48);
      if (!g.hint || g.nav <= 0 || dist(p, g.hint) < 0.67 || g.current !== o) {
        g.current = o;
        g.trails = g.options().map((dest) => ({ dest, via: route(w, p, dest) }));
        g.hint = g.trails.find((q) => q.dest === o).via;
        g.nav = 0.25;
      }
      g.nav -= dt;
      g.blocked =
        g.near &&
        [1, 4, 5].includes(g.phase) &&
        g.enemies.some(
          (e) =>
            !e.dead &&
            !e.gone &&
            dist(e, p) < (g.phase === 1 ? 6.7 : 10.5) &&
            visible(w.solids, p, e, p.y, 1.41)
        );
      g.boarding = g.phase === 5 && g.boatTime < 5.2;
      g.waiting = g.near && g.phase === 5 && (dist(m, p) > 4.1 || g.boarding);
      if (g.near && !g.blocked && !g.waiting && (u.use || d < 1.5)) {
        p.hold += dt;
        if (u.use) p.hold = 1;
        if (p.hold > 0.46) {
          if (g.phase === 2) {
            g.kit = o.kit;
            advance(g.kit);
          } else if (g.phase === 3) {
            p.hold = 0;
            panelOff(o);
          } else advance(['intel', 'found', null, null, 'pickup', 'chase'][g.phase]);
        }
      } else p.hold = 0;
    }
    // The stern is a small moving platform. The attackers steer across the wake.
    function pursuit(dt, u) {
      g.seaClock += dt;
      g.waveClock += dt;
      const t = g.seaClock;
      g.cutTime = Math.max(0, (g.cutTime || 0) - dt * 1.6);
      if (Math.floor((t - dt) * 1.35) !== Math.floor(t * 1.35))
        play('wash', 0.7, Math.sin(t * 4.3));
      if (!g.skiffs.length) {
        g.skiffs = waves[g.wave].map((spec, i) => {
          const hp = spec.heavy ? 15 : 7 + g.wave;
          return {
            ...spec,
            hp,
            max: hp,
            z: 51,
            x: spec.lane * 12,
            age: 0,
            active: false,
            hit: 0,
            burst: 0,
            fall: 0,
            shotIn: 4.7 + i * 0.41,
            seed: i + g.wave * 3,
          };
        });
      }
      const speed = 3.55 * dt;
      p.x = clamp(p.x + speed * (u.side || 0), -1.68, 1.68);
      p.z = clamp(p.z + speed * (u.forward || 0), -1.16, 0.64);
      p.angle = clamp(p.angle, -1.35, 1.35);
      p.pitch = clamp(p.pitch, -0.58, 0.48);
      p.roll = 0.016 * Math.sin(2.7 * t);
      p.walk = t * 3;
      p.pace = 0.4;
      p.y = 1.82 + 0.085 * Math.sin(4.65 * t) - (u.crouch ? 0.39 : 0);
      p.run = 0;
      p.crouch = !!u.crouch;
      if (u.fire) fire(u.lock || u.touch || g.level !== 'veteran');
      for (const e of g.skiffs) {
        if (e.dead) {
          e.fall += dt;
          e.z += dt * 11;
          continue;
        }
        if (g.waveClock < e.delay) continue;
        e.active = true;
        e.age += dt;
        e.hit = Math.max(0, e.hit - dt);
        e.burst = Math.max(0, e.burst - dt);
        const v = e.age,
          l = e.lane;
        e.x =
          l * (8.54 + 1.19 * Math.cos(v * 1.3)) +
          Math.sin(v * 0.91 + e.seed) * (l ? 0.72 : e.heavy ? 1.62 : 5.2);
        e.z = 12 + 3 * Math.sin(v * 0.89 + e.seed) + 38 * Math.exp(-v * 0.412);
        e.bob = 0.29 * Math.sin(t * 4.7 + e.seed);
        e.shotIn -= dt * g.difficulty;
        if (e.shotIn <= 0) {
          e.shotIn = 1.72 + rng() * 0.79;
          e.burst = 0.15;
          play('enemy', 0.75, l);
          if (rng() < (p.crouch ? 0.5 : 0.92) && p.hurt < 0.76) {
            p.health = Math.max(0, p.health - (g.level === 'veteran' ? 19 : 12));
            p.hurt = 1;
            p.breath = 3;
            p.impact = Math.atan2(e.x - p.x, e.z - p.z) - p.angle;
            play('hurt', 0.52);
            if (!p.health) {
              g.event = 'dead';
              return;
            }
          }
        }
      }
      if (g.skiffs.every((e) => e.dead && e.fall > 0.95)) {
        if (g.wave === waves.length - 1) {
          g.event = 'won';
          return;
        }
        g.wave++;
        g.waveClock = 0;
        g.skiffs = [];
        g.message(g.wave === 2 ? 'heavy' : 'pair', 2.42);
        play('engine', 0.49);
        p.health = Math.min(p.max, p.health + 42);
      }
    }

    g.tick = (dt, u = {}) => {
      if (g.event) return g.event;
      g.elapsed += dt;
      g.time += dt;
      g.noteTTL -= dt;
      for (const k of ['cool', 'breath', 'step', 'hit', 'hurt']) p[k] = Math.max(0, p[k] - dt);
      p.kick = Math.max(0, p.kick - dt * 7.14);
      if (p.load > 0) {
        p.load = Math.max(0, p.load - dt);
        if (!p.load) {
          const change = Math.min(p.capacity - p.mag, p.stock);
          p.mag += change;
          p.stock -= change;
        }
      }
      if (!p.breath) p.health = Math.min(p.max, p.health + dt * 19);
      if (u.reload) reload();
      p.zoom += ((u.zoom && !p.load ? 1 : 0) - p.zoom) * Math.min(1, dt * 16);
      let f = u.forward || 0,
        s = u.side || 0;
      p.angle = diff(p.angle + (u.turn || 0) * dt * (2.4 - p.zoom), 0);
      p.pitch = clamp(p.pitch + (u.look || 0) * dt * 1.12, -1.05, 1.03);
      if (u.center) p.pitch *= Math.exp(-dt * 7);
      const stick = !!(u.lock || u.touch);
      if (stick && u.fire) {
        let h = target(!!u.lock || g.phase === atSea, !!u.touch);
        if (h) {
          let ease = Math.min(1, dt * (u.lock ? 15 : 9));
          p.angle += h.da * ease;
          p.pitch += ease * (Math.atan2((h.kind === 'guard' ? 1.37 : h.y) - p.y, h.d) - p.pitch);
        }
      }
      if (g.phase === atSea) pursuit(dt, u);
      else {
        p.crouch = !!u.crouch;
        let walk = len(f, s),
          run = u.run && walk && !u.fire && !u.zoom && !p.crouch;
        p.run += ((run ? 1 : 0) - p.run) * Math.min(1, dt * 11);
        let speed = (p.crouch ? 1.97 : 3.85 + 2.72 * p.run - 1.65 * p.zoom) / Math.max(1, walk),
          dx = (Math.sin(p.angle) * f + Math.cos(p.angle) * s) * speed,
          dz = (Math.cos(p.angle) * f - Math.sin(p.angle) * s) * speed;
        if (u.jump && p.jump === 0) {
          p.vy = 4.33;
          play('foot');
        }
        p.vy -= dt * 12;
        p.jump = Math.max(0, p.jump + p.vy * dt);
        if (!p.jump) p.vy = 0;
        let moved = move(p, dt * dx, dt * dz, 0.325, p.jump);
        p.pace += (Math.min(1, moved / (dt * 3)) - p.pace) * Math.min(1, dt * 9);
        p.walk += moved * 2.41;
        p.y +=
          ((p.crouch ? 1.05 : 1.61) + p.jump + 0.036 * p.pace * Math.sin(p.walk * 2) - p.y) *
          Math.min(1, dt * 21);
        p.roll += (-0.045 * s - p.roll) * Math.min(1, dt * 8);
        if (!p.jump && moved > 0.005 && !p.step) {
          play('foot', 0.46);
          p.step = run ? 0.27 : 0.37;
        }
        if (u.fire) fire(stick || g.level !== 'veteran');
        enemies(dt);
        follow(dt);
        if (!g.event) tasks(dt, u);
      }
      for (let a of g.fx) {
        a.ttl -= dt;
        a.x += dt * a.vx;
        a.z += dt * a.vz;
        a.y += dt * a.vy;
        a.vy -= dt * 7;
      }
      g.fx = g.fx.filter((a) => a.ttl > 0);
      return g.event;
    };
    return g;
  }
  return { make, block, route, visible, destinations, relays, panels, spawns, dist };
})(typeof module !== 'undefined' ? require('./harbor.js') : Port);
if (typeof module !== 'undefined') module.exports = Mission;
