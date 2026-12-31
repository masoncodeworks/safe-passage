'use strict';
const Overlay = (() => {
  const copy = {
    mission: 'MISSION',
    safe: 'Hold your fire. Amina is in front of you.',
    in: 'Find the radio by the market arch. It’s our last lead on Amina.',
    intel: 'Amina’s in Depot 03, just beyond the arch.',
    found: 'Amina   /   The pier lost power. Either relay can bring it back.',
    armor: 'Armor fitted   /   225 health. Shoot the two red gate locks.',
    drum: 'Drum fitted   /   60 rounds and faster reloads. Hit the red locks.',
    one: 'One lock left. Shoot the other red panel.',
    beacon: 'Gate open. Call the boat from the lighthouse radio.',
    pickup: 'Boat inbound. Take Amina down the pier.',
    chase: 'Amina is at the helm. Keep the patrol boats off our stern.',
    pair: 'Two more boats coming up on both sides.',
    heavy: 'Last group. Watch for the armored boat in the middle.',
    reserve: 'Emergency ammunition equipped.',
    secure: 'Clear nearby guards',
    wait: 'Wait for Amina',
    arriving: 'Boat approaching',
    reload: 'RELOADING',
    goal0: 'Reach the market radio',
    goal1: 'Free Amina in Depot 03',
    goal2: 'Power either relay',
    goal3: 'Break both gate locks',
    goal4: 'Call the rescue boat',
    goal5: 'Board with Amina',
    goal6: 'Stop the pursuit',
    use0: 'Listen to the radio',
    use1: 'Free Amina',
    use2: 'Power relay',
    use3: 'Disable lock',
    use4: 'Call the rescue boat',
    use5: 'Board together',
    tag: 'KISIWA  /  EAST AFRICAN COAST',
    retrieve: 'FIND AMINA',
    getout: 'GET HER HOME',
    cta: 'PLAY NOW',
    look: 'W A S D   Move    /    Arrows   Look    /    J   Assist fire',
    move: 'W A S D   Move    /    Mouse   Look    /    J   Assist fire',
    drag: 'Move on the left. Drag the right side to look.',
    low: 'TAKE COVER',
  };

  const t = (k) => copy[k] || k;
  const amber = '#ffc359',
    aqua = '#60f5d5';
  function rect(c, x, y, w, h, f) {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  }
  function text(c, msg, x, y, s, col = '#fff', align = 'left', font = 'Regular', max = 3000) {
    c.save();
    c.textBaseline = 'middle';
    c.textAlign = align;
    c.direction = 'ltr';
    c.font = s + 'px ' + font + ', sans-serif';
    c.fillStyle = col;
    c.shadowColor = '#071018e8';
    c.shadowBlur = 5;
    c.shadowOffsetY = 1;
    c.fillText(msg, x, y, max);
    c.restore();
  }
  function line(c, color, w, ...v) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = w;
    c.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
    c.stroke();
  }
  function glow(c, x, y, r, col, out = '#ff601000') {
    let a = c.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, col);
    a.addColorStop(1, out);
    rect(c, x - r, y - r, 2 * r, 2 * r, a);
  }
  function project(p, loc, width, height) {
    let x = loc.x - p.x,
      z = loc.z - p.z,
      y = (loc.y ?? 1.36) - p.y;
    const f = Math.cos(p.angle) * z + Math.sin(p.angle) * x,
      r = x * Math.cos(p.angle) - z * Math.sin(p.angle);
    let d = f * Math.cos(p.pitch) + y * Math.sin(p.pitch),
      u = y * Math.cos(p.pitch) - f * Math.sin(p.pitch);
    let scale = (height * 0.5) / Math.tan((width / height < 1 ? 0.657 : 0.522) - p.zoom * 0.179);
    return {
      x: width * 0.5 + (scale * r) / Math.max(0.01, d),
      y: height * 0.5 - (scale * u) / Math.max(0.01, d),
      d,
    };
  }
  function lens(c, w, h, time, hurt = 0) {
    const k = Math.max(h * 0.77, w * 0.6);
    const shade = c.createRadialGradient(w * 0.5, h * 0.43, k * 0.23, w * 0.5, h * 0.43, k);
    shade.addColorStop(0, '#00101200');
    shade.addColorStop(0.62, '#0315230e');
    shade.addColorStop(1, hurt > 0.04 ? 'rgba(138,9,0,' + (0.14 + 0.66 * hurt) + ')' : '#050d19a3');
    rect(c, 0, 0, w, h, shade);
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 1; i < 44; i++) {
      let x = (i * 528.096 + time * 6 + i * 4 + Math.sin(i + time * 0.8) * 14) % w,
        y = h - ((i * 391.08 + time * ((i % 6) * 2 + 9)) % h);
      c.globalAlpha = 0.38 * (0.5 + 0.5 * Math.cos(i + time));
      rect(c, x, y, 1.1 + (i % 3) * 0.55, 1.1 + (i % 3) * 0.49, '#ffdf91');
    }
    c.restore();
  }
  function gear(c, g, w, h, art, cinema) {
    const p = g.p,
      at = g.time,
      z = p.zoom;
    const lowered = g.near && !g.blocked ? 1 : 0;
    const d = Math.min(1, Math.sin((1 - p.load / (p.reloadTime || 1.34)) * Math.PI)),
      sway = Math.sin(p.walk),
      chop = Math.abs(Math.cos(p.walk)),
      k = p.kick;
    const gw = (w < h ? Math.min(h * 0.99, w * 1.46) : h * 1.17) * (1 + z * 0.12),
      gh = gw * 0.563;
    const x =
      w * 0.5 + gw * (0.075 - 0.064 * z + 0.015 * sway * p.pace + 0.049 * d) + 2 * Math.cos(at * 2);
    const y =
      h -
      (gw / (1 + z * 0.12)) * 0.317 +
      h * (0.13 * p.run + 0.19 * lowered + 0.239 * d - 0.047 * z) +
      2 * Math.sin(at * 1.9) +
      chop * p.pace * 8.7 -
      17 * k;
    c.save();
    c.translate(x, y);
    c.rotate(0.019 * sway * p.pace + p.roll - 0.28 * d + 0.13 * p.run + 0.044 * k);
    if (k > 0.16) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.min(1, k * 1.24);
      glow(c, 0, 0, 93, '#ffad44e9');
      c.fillStyle = '#fff5bf';
      c.beginPath();
      let n = 9;
      for (let j = 0; j < 2 * n; j++) {
        let a = (j * Math.PI) / n + at * 57,
          r = j % 2 ? 6 : 23 + 22 * Math.abs(Math.sin(j * 2.412 + at * 18));
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.67);
      }
      c.fill();
      c.restore();
    }
    c.drawImage(art.arms, -gw * 0.136, -gh * 0.162, gw, gh);
    c.restore();
    if (z > 0.06) {
      c.save();
      c.translate(w * 0.5, h * 0.5 + h * (1 - z) * 0.46);
      c.globalAlpha = z;
      let size = Math.min(w, h) * 0.321;
      c.beginPath();
      c.roundRect(-size * 0.515, -size * 0.435, size * 1.03, size * 0.87, size * 0.16);
      c.lineWidth = size * 0.061;
      c.strokeStyle = '#141e20';
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = '#465150';
      c.stroke();
      c.fillStyle = '#00bca10d';
      c.fill();
      c.restore();
    }
  }
  function sight(c, p, w, h) {
    c.save();
    c.translate(w / 2, h / 2);
    let gap = 5 + p.kick * 8 + p.pace * 3;
    c.shadowColor = '#121419';
    c.shadowBlur = 2;
    for (let i = 0; i < 4; i++) {
      if (p.zoom < 0.68) line(c, '#fff', 1.65, 0, gap, 0, gap + 6);
      c.rotate(Math.PI / 2);
    }
    c.beginPath();
    c.arc(0, 0, p.zoom > 0.5 ? 2.83 : 1.67, 0, 6.29);
    c.fillStyle = p.zoom > 0.5 ? '#ff351c' : '#fff';
    c.fill();
    if (p.hit) {
      for (let i = 0; i < 4; i++) {
        line(c, p.finish ? '#ff723d' : '#fff', 2.6, 7, 7, 14, 14);
        c.rotate(Math.PI / 2);
      }
    }
    if (p.hurt) {
      c.rotate(p.impact);
      c.globalAlpha = p.hurt;
      line(c, '#ff4426', 5.5, -42, -106, 0, -119, 42, -106);
    }
    c.restore();
  }
  function marker(c, p, target, w, h, color, tag, clampView = true) {
    let r = project(p, target, w, h),
      { x, y, d } = r;
    let shift = x < 48 || x > w - 48 || d < 0.12;
    if (!clampView && (shift || d < 1)) return;
    if (shift) {
      let offset = Math.atan2(target.x - p.x, target.z - p.z) - p.angle;
      let s = Math.sin(offset) > 0 ? 1 : -1;
      y = h * 0.42;
      x = s === 1 ? w - 49 : 49;
      line(c, color, 3, x + 13 * s, y - 7, x + s * 21, y, x + 13 * s, y + 7);
    }
    y = Math.min(h * 0.72, Math.max(100, y));
    c.save();
    c.shadowColor = '#000b';
    c.shadowBlur = 4;
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    c.fillStyle = '#111c20a1';
    c.fillRect(-9, -9, 18, 18);
    c.lineWidth = 2.3;
    c.strokeStyle = color;
    c.strokeRect(-9, -9, 18, 18);
    rect(c, -2.7, -2.7, 5.4, 5.4, color);
    c.restore();
    text(c, tag, x, y + 29, 15, '#fff', 'center', 'Mono');
  }
  function draw(c, g, art, { touch = false, clean = false, unarmed = false } = {}) {
    const rw = c.canvas.width,
      rh = c.canvas.height,
      ratio = rw / rh;
    const scale = ratio < 1 ? rw / 480 : Math.min(rh / 628, rw / 1030),
      w = rw / scale,
      h = rh / scale;
    const p = g.p;
    c.clearRect(0, 0, rw, rh);
    c.save();
    c.scale(scale, scale);
    if (!unarmed) gear(c, g, w, h, art, clean);
    lens(c, w, h, g.time, p.hurt);
    if (g.cutTime > 0) {
      c.save();
      c.globalAlpha = g.cutTime;
      rect(c, 0, 0, w, h, '#06141c');
      c.restore();
    }
    if (!unarmed) sight(c, p, w, h);
    if (clean) {
      c.restore();
      return;
    }
    let band = c.createLinearGradient(0, 0, 0, 132);
    band.addColorStop(0, '#031018be');
    band.addColorStop(1, '#00111b00');
    rect(c, 0, 0, w, 132, band);
    const sea = g.phase === 6;
    const pad = touch ? 17 : 32,
      y = touch ? 22 : 37;
    if (!sea) {
      const o = g.goal(),
        list = g.trails?.length ? g.trails : [{ dest: o, via: o }];
      if (!g.near) {
        const split =
          list.length === 2 &&
          g.phase === 2 &&
          p.z < 73.5 &&
          Math.hypot(list[0].via.x - list[1].via.x, list[0].via.z - list[1].via.z) > 2;
        const sent = [];
        if (g.phase === 3 && p.z > 103) {
          for (const dest of g.options()) {
            const q = project(p, dest, w, h);
            if (q.d > 1 && q.x > 62 && q.x < w - 62 && q.y > 105 && q.y < h * 0.76) {
              const r = Math.min(54, 14 + 580 / q.d);
              c.save();
              c.shadowColor = '#000';
              c.shadowBlur = 6;
              line(
                c,
                '#ffb466',
                2.7,
                q.x - 8,
                q.y - r - 13,
                q.x,
                q.y - r - 4,
                q.x + 8,
                q.y - r - 13
              );
              text(c, 'LOCK', q.x, q.y - r - 25, 14, '#ffc180', 'center', 'Mono');
              c.restore();
            } else marker(c, p, dest, w, h, '#ff805a', 'LOCK');
          }
        } else {
          for (let { dest, via } of [...list].sort(
            (a, b) => Number(b.dest === o) - Number(a.dest === o)
          )) {
            if (!split && dest !== o) continue;
            let label = Math.round(Math.hypot(dest.x - p.x, dest.z - p.z)) + ' m',
              col = g.phase === 1 ? aqua : amber;
            if (g.phase === 2 && (split || p.z > 65)) {
              label = dest.kit === 'armor' ? 'ARMOR' : 'DRUM';
              col = dest.kit === 'armor' ? aqua : amber;
            }
            const waypoint =
              Math.hypot(via.x - dest.x, via.z - dest.z) > 1.12 ? { ...via, y: 1.09 } : dest;
            const projected = project(p, waypoint, w, h);
            const px =
              projected.d > 0
                ? Math.min(w - 49, Math.max(49, projected.x))
                : Math.sin(Math.atan2(waypoint.x - p.x, waypoint.z - p.z) - p.angle) > 0
                  ? w - 49
                  : 49;
            if (sent.some((u) => Math.abs(u - px) < 92)) continue;
            sent.push(px);
            marker(c, p, waypoint, w, h, col, label);
          }
        }
      }
      if (g.phase >= 2) marker(c, p, { ...g.amina, y: 2.11 }, w, h, aqua, 'AMINA', false);
      if (g.blocked)
        for (let e of g.enemies)
          if (
            !e.dead &&
            !e.gone &&
            Math.hypot(e.x - p.x, e.z - p.z) < 10.6 &&
            g.sight(p, e, p.y, 1.41)
          )
            marker(c, p, { ...e, y: 2.18 }, w, h, '#ff7b4a', '!');
    } else {
      for (const e of g.skiffs) {
        if (!e.active || e.dead) continue;
        const col = e.shotIn < 0.55 ? '#ff7047' : amber;
        let q = project(p, { x: e.x, z: e.z, y: e.heavy ? 3.46 : 3.22 }, w, h);
        if (q.d < 1 || q.x < 51 || q.x > w - 51 || q.y > h * 0.79 || q.y < 95) {
          marker(c, p, { ...e, y: 2.7 }, w, h, col, '!');
          continue;
        }
        const bw = e.heavy ? 91 : 62;
        rect(c, q.x - bw / 2 - 2, q.y - 7, bw + 4, 10, '#0a1621d6');
        rect(c, q.x - bw / 2, q.y - 5, (bw * e.hp) / e.max, 6, col);
        if (e.heavy) text(c, 'ARMORED', q.x, q.y - 20, 14, '#ffe8bc', 'center', 'Mono');
      }
    }

    let grad = c.createLinearGradient(pad, 0, pad + 299, 0);
    grad.addColorStop(0, '#071a22c9');
    grad.addColorStop(1, '#0c1b2600');
    rect(c, pad, y - 5, 302, 63, grad);
    rect(c, pad, y - 5, 3, 63, amber);
    text(
      c,
      (sea ? 'OPEN WATER' : g.phase < 2 ? 'OLD TOWN' : g.phase < 4 ? 'FREIGHT YARD' : 'HARBOR') +
        '   /   0' +
        (g.phase + 1) +
        ' OF 07',
      pad + 15,
      y + 10,
      13,
      amber,
      'left',
      'Mono'
    );
    text(c, t('goal' + g.phase), pad + 15, y + 36, 22, '#fff', 'left', 'Regular');
    const extra = sea
      ? 'WAVE ' + (1 + g.wave) + ' / 3     ' + g.sunk + ' OF 6 STOPPED'
      : g.phase === 3
        ? (g.locks ? '1 / 2' : '0 / 2') + '   RED LOCKS'
        : g.phase === 2
          ? 'WEST   ARMOR    /    EAST   DRUM'
          : '';
    if (extra) text(c, extra, pad + 15, y + 76, 14, '#ffeabb', 'left', 'Mono');
    if (w > 1020) {
      const deg = ((((p.angle * 180) / Math.PI) % 360) + 360) % 360;
      c.save();
      c.translate(w / 2, y + 5);
      for (let i = Math.floor(deg / 5) * 5 - 30; i <= deg + 30; i += 5) {
        let x = (i - deg) * 5.5,
          theta = (i + 360) % 360,
          major = theta % 15 === 0;
        c.globalAlpha = Math.min(1, (182 - Math.abs(x)) / 65);
        rect(c, x, 0, 1, major ? 10 : 5, '#fdf8ea');
        if (major)
          text(
            c,
            ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][theta / 45] || String(theta),
            x,
            24,
            14,
            theta % 45 ? '#fff' : amber,
            'center',
            'Mono'
          );
      }
      c.restore();
      line(c, amber, 2.5, w / 2 - 4, y - 7, w / 2, y - 2, w / 2 + 4, y - 7);
    }
    const bottom = touch ? 105 : 40;
    if (!touch) {
      let v = c.createLinearGradient(0, h - 102, 0, h);
      v.addColorStop(0, '#07111b00');
      v.addColorStop(1, '#050f18b1');
      rect(c, 0, h - 102, w, 102, v);
    }
    let x = touch ? w * 0.5 - 135 : pad + 9,
      yy = touch ? h - 42 : h - bottom;
    text(c, '+', x, yy - 12, 25, aqua, 'left', 'Bold');
    text(c, '' + Math.ceil(p.health), x + 23, yy - 12, 24, 'white', 'left', 'Bold');
    let bar = touch ? 108 : 179;
    for (let j = 0; j < 10; j++) {
      rect(c, x + j * (bar / 10), yy + 8, bar / 10 - 2.5, 5, '#0a1822cc');
      rect(
        c,
        x + j * (bar / 10),
        yy + 8,
        (bar / 10 - 2.5) * Math.max(0, Math.min(1, (p.health * 10) / p.max - j)),
        5,
        p.health < 50 ? '#ff6644' : aqua
      );
    }
    if (g.phase >= 2 && !sea && !touch)
      text(
        c,
        'AMINA   /   ' + Math.round(Math.hypot(g.amina.x - p.x, g.amina.z - p.z)) + ' m',
        x,
        yy - 43,
        13,
        aqua,
        'left',
        'Mono'
      );
    let ax = touch ? w * 0.5 + 119 : w - pad - 6;
    text(
      c,
      String(p.mag).padStart(2, '0'),
      ax - 63,
      yy - 10,
      43,
      p.mag < 8 ? amber : '#fff',
      'right',
      'Bold'
    );
    text(c, '/ ' + p.stock, ax, yy - 7, 17, '#eee', 'right', 'Mono');
    for (let i = 0; i < 6; i++)
      rect(c, ax - 110 + i * 18, yy + 8, 15, 4, i < (p.mag * 6) / p.capacity ? amber : '#172125da');
    if (p.load > 0) {
      rect(c, w / 2 - 65, h / 2 + 60, 130, 3, '#16262a');
      rect(c, w / 2 - 65, h / 2 + 60, 130 * (1 - p.load / (p.reloadTime || 1.34)), 3, amber);
      text(c, t('reload'), w / 2, h / 2 + 82, 16, amber, 'center', 'Mono');
    }
    function message(msg, cy, color = '#fff', size = 18) {
      const wide = Math.min(w - 26, Math.max(180, msg.length * 9.2 + 40));
      rect(c, (w - wide) / 2, cy - 20, wide, 40, '#041218cf');
      text(c, msg, w / 2, cy + 1, size, color, 'center', 'Regular', wide - 22);
    }
    if (g.near)
      message(
        g.blocked
          ? t('secure')
          : g.waiting
            ? t(g.boarding ? 'arriving' : 'wait')
            : (touch ? '' : '[ E ]   ') +
              (g.phase === 2
                ? g.goal().kit === 'armor'
                  ? 'Power relay + armor'
                  : 'Power relay + drum'
                : t('use' + g.phase)),
        h * 0.65,
        amber,
        21
      );
    else if (!sea && p.health < 39 && p.breath > 0) message(t('low'), h * 0.64, '#ffac74');
    if (g.noteTTL > 0)
      message(t(g.note), touch ? 141 : h * 0.826, g.note === 'found' ? aqua : '#fff');
    else if (g.phase === 2 && !g.near && p.z < 74.2)
      message(
        'Choose armor for 225 health or a drum for 60 rounds.',
        touch ? 141 : h * 0.833,
        '#ffe1a5',
        17
      );
    else if (sea && g.sunk === 0)
      message(
        touch
          ? 'Hold fire to track the patrol boat.'
          : 'Aim at the pursuit boats or hold J for assist fire.',
        touch ? 141 : h * 0.84,
        '#ffe5b1',
        17
      );
    else if (g.time < 11 && g.phase === 0)
      message(
        t(touch ? 'drag' : g.needDrag ? 'look' : 'move'),
        touch ? 122 : h * 0.85,
        '#ffe5b1',
        16
      );
    c.restore();
  }
  return { draw, text, rect, glow, lens, line, copy, t };
})();
if (typeof module !== 'undefined') module.exports = Overlay;
