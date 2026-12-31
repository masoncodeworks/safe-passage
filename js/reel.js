'use strict';
const Reel = (() => {
  const cuts = [0, 2.2, 4.53, 6.29, 8.58, 10.32, 12, 15];
  const cues = [
    [0, 'impact'],
    [1.71, 'load'],
    [2.85, 'enemy'],
    [3.19, 'fire'],
    [3.32, 'fire'],
    [3.48, 'confirm'],
    [3.66, 'fire'],
    [3.79, 'fire'],
    [4.42, 'impact'],
    [4.95, 'enemy'],
    [5.41, 'fire'],
    [5.55, 'fire'],
    [5.69, 'fire'],
    [6.48, 'link'],
    [8.5, 'foot'],
    [8.87, 'foot'],
    [9.24, 'foot'],
    [9.61, 'foot'],
    [10.31, 'impact'],
    [12, 'impact'],
  ];
  function shot(time) {
    const i = cuts.findIndex((e, i) => time < cuts[i + 1]);
    let k = i < 0 ? 6 : i;
    const t = time - cuts[k],
      u = t / (cuts[k + 1] - cuts[k]),
      pulse = (at) => Math.max(0, 1 - Math.abs(t - at) * 8);
    let p = {
        x: 0,
        y: 1.61,
        z: 0,
        angle: 0,
        pitch: 0,
        zoom: 0,
        load: 0,
        roll: 0,
        pace: 0.65,
        walk: time * 9,
        run: 0,
        jump: 0,
        hurt: 0,
        kick: 0,
        hit: 0,
      },
      g = { p, fx: [], time: time + 4, enemies: [], amina: { gone: true }, camera: k, t, u };
    const cam = (x, y, z, angle, pitch) => Object.assign(p, { x, y, z, angle, pitch });
    const guard = (x, z, burst, fall = -1) =>
      g.enemies.push({
        x,
        z,
        step: time * 2,
        vx: 0,
        vz: 0,
        alert: true,
        burst,
        dead: fall >= 0,
        fall,
        gone: fall > 0.305,
      });
    if (k === 0) {
      cam(
        -0.74 + 1.48 * u,
        3.73 - 1.74 * u,
        -0.56 + 6.08 * u,
        0.097 - 0.09 * u,
        -0.171 + 0.167 * u
      );
      guard(0.4, 16, 0);
    }
    if (k === 1) {
      cam(
        0.27 + 0.68 * u,
        1.57 + 0.029 * Math.sin(t * 21),
        4.3 + 5.76 * u,
        0.027 - 0.09 * u + 0.19 * Math.max(0, t - 1.21),
        -0.041
      );
      guard(0.58, 13.71, pulse(0.65), t - 1.14);
      guard(2.16, 18.85, pulse(1.34), t - 1.66);
      p.kick = Math.max(pulse(0.99), pulse(1.12), pulse(1.46), pulse(1.59));
      p.hit = pulse(1.67) * 0.1;
    }
    if (k === 2) {
      cam(3 - 0.75 * u, 1.63 - 0.13 * u, 28.7 + 4.97 * u, -0.1 - 0.18 * u, -0.032);
      guard(1.33, 36.45, pulse(0.42), t - 1.163);
      guard(5.8, 40, 0);
      p.kick = Math.max(pulse(0.88), pulse(1.02), pulse(1.16));
      p.hit = pulse(1.25) * 0.1;
    }
    if (k === 3) {
      cam(-0.61 + 0.93 * u, 1.52, 45.65 + 3.53 * u, 0.22 - 0.143 * u, -0.096);
      g.amina = { x: 0.6, z: 51.45 };
    }
    if (k === 4) {
      cam(4.84 + u * 0.48, 1.44, 137.49 + 3.6 * u, -0.96 - 0.22 * u, -0.09);
      g.amina = {
        x: 0.34 - u * 0.56,
        z: 140.7 + 2.06 * u,
        moving: true,
        vx: -2.3,
        vz: 3.3,
        step: t * 2.2,
      };
    }
    if (k === 5)
      cam(
        3.24 + u,
        1.58 + 0.032 * Math.cos(t * 14),
        148 + 6.71 * u,
        -0.13 + 0.22 * u,
        0.095 - 0.096 * u
      );
    return g;
  }
  function title(c, g, art, O) {
    let k = g.camera,
      t = g.t,
      u = g.u,
      w = c.canvas.width,
      h = c.canvas.height;
    O.draw(c, g, art, { clean: true, unarmed: k !== 1 && k !== 2 });
    c.save();
    let v = Math.min(w / 1280, h / 720);
    c.scale(v, v);
    w /= v;
    h /= v;
    const draw = (s, x, y, size, col, font, align = 'left') =>
      O.text(c, s, x, y, size, col, align, font);
    if (k === 6) {
      let sc = Math.max(w / 1672, h / 941) * (1 + 0.029 * u);
      c.drawImage(art.cover, (w - sc * 1672) * 0.65, (h - sc * 941) * 0.35, sc * 1672, sc * 941);
      let dark = c.createLinearGradient(0, 0, w * 0.72, 0);
      dark.addColorStop(0, '#041018ef');
      dark.addColorStop(0.54, '#061019b9');
      dark.addColorStop(1, '#070c1200');
      O.rect(c, 0, 0, w, h, dark);
      c.save();
      c.translate(w * 0.064, h * 0.492);
      c.globalAlpha = Math.min(1, 0.18 + t * 6);
      c.translate(0, 20 * Math.exp(-12 * t));
      draw('SAFE', 0, -124, 154, '#fff9ef', 'Bold');
      draw('PASSAGE', 0, 4, 154, '#ffbd54', 'Bold');
      O.rect(c, 3, 116, 305, 57, '#ffbd54');
      draw(O.t('cta'), 155, 144, 30, '#0b1720', 'Bold', 'center');
      c.restore();
    } else {
      let word = k === 0 ? 'tag' : k === 3 ? 'retrieve' : k === 5 ? 'getout' : '';
      if (word) {
        const low = h * 0.79;
        c.globalAlpha = Math.min(1, t * 6 + 0.12, (1 - u) * 10);
        let fade = c.createLinearGradient(0, low - 169, 0, h);
        fade.addColorStop(0, '#06121d00');
        fade.addColorStop(1, '#05121bea');
        O.rect(c, 0, low - 169, w, h - low + 169, fade);
        const left = w * 0.061;
        O.rect(c, left, low - 48, 72, 5, '#ffb441');
        draw(O.t(word), left, low + 4, 50, '#fffaf1', 'Bold');
      }
      O.rect(c, 0, 0, w, h * 0.053, '#04080b');
      O.rect(c, 0, h * 0.947, w, h * 0.053, '#04080b');
    }
    if (k > 0 && t < 0.113)
      O.rect(c, 0, 0, w, h, 'rgba(255,204,113,' + 0.235 * (1 - t / 0.113) + ')');
    c.restore();
  }
  return { shot, title, cues };
})();
if (typeof module !== 'undefined') module.exports = Reel;
