'use strict';
const Port = (() => {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    lerp = (a, b, t) => a + (b - a) * t;
  const len = (x, z) => Math.hypot(x, z),
    diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function random(s = 908) {
    return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
  }
  function rgb(c) {
    if (Array.isArray(c)) return c;
    return [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  }
  const white = 0xffffff,
    iron = 0x444743,
    cream = 0xfbe7c6,
    ochre = 0xbb5a28,
    green = 0x196464,
    night = 0x13242a,
    wood = 0xc69e6f,
    red = 0xce4327;

  // Vertex layout shared with render.js: position, normal, UV, tint and material index.
  class Model {
    constructor() {
      this.v = [];
    }
    pt(p, n, u, v, c, t) {
      this.v.push(...p, ...n, u, v, ...c, t);
    }
    face(a, b, d, e, n, t = 13, c = white, u = 1, v = 1) {
      let col = rgb(c);
      this.pt(a, n, 0, 0, col, t);
      this.pt(b, n, u, 0, col, t);
      this.pt(d, n, u, v, col, t);
      this.pt(a, n, 0, 0, col, t);
      this.pt(d, n, u, v, col, t);
      this.pt(e, n, 0, v, col, t);
    }
    box(x, y, z, w, h, l, t = 13, c = white, scale = 2.8) {
      const a = x - w / 2,
        b = x + w / 2,
        d = z - l / 2,
        e = z + l / 2,
        k = y + h;
      const u = w / scale,
        v = h / scale,
        r = l / scale;
      this.face([a, k, d], [b, k, d], [b, y, d], [a, y, d], [0, 0, -1], t, c, u, v);
      this.face([b, k, e], [a, k, e], [a, y, e], [b, y, e], [0, 0, 1], t, c, u, v);
      this.face([b, k, d], [b, k, e], [b, y, e], [b, y, d], [1, 0, 0], t, c, r, v);
      this.face([a, k, e], [a, k, d], [a, y, d], [a, y, e], [-1, 0, 0], t, c, r, v);
      this.flat(x, k, z, w, l, t, c, u, r);
      if (y > 0.015) this.flat(x, y, z, w, l, t, c, u, r, [0, -1, 0]);
    }
    flat(x, y, z, w, h, t, c = white, u = 1, v = 1, n = [0, 1, 0]) {
      this.face(
        [x - w / 2, y, z + h / 2],
        [x + w / 2, y, z + h / 2],
        [x + w / 2, y, z - h / 2],
        [x - w / 2, y, z - h / 2],
        n,
        t,
        c,
        u,
        v
      );
    }
    panel(x, y, z, w, h, t, c = white, ang = 0, u = 1, v = 1, slant = 0) {
      const dx = Math.cos(ang) * w * 0.5,
        dz = Math.sin(ang) * w * 0.5;
      this.face(
        [x - dx + slant, y + h, z - dz],
        [x + dx + slant, y + h, z + dz],
        [x + dx, y, z + dz],
        [x - dx, y, z - dz],
        [Math.sin(ang), 0, -Math.cos(ang)],
        t,
        c,
        u,
        v
      );
    }
    rod(a, b, r, c, t = 13, r2 = r, N = 7) {
      let dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        l = Math.hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      let j = Math.hypot(dx, dz),
        ux = j ? dz / j : 1,
        uz = j ? -dx / j : 0;
      let vx = dy * uz,
        vy = dz * ux - dx * uz,
        vz = -dy * ux;
      const normal = (i) => {
        const k = (Math.PI * 2 * i) / N,
          C = Math.cos(k),
          S = Math.sin(k);
        return [ux * C + vx * S, vy * S, uz * C + vz * S];
      };
      const add = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s];
      for (let i = 0; i < N; i++) {
        let m = normal(i),
          n = normal(i + 1);
        this.face(
          add(b, m, r2),
          add(b, n, r2),
          add(a, n, r),
          add(a, m, r),
          normal(i + 0.5),
          t,
          c,
          Math.max(0.02, (r * 3) / N),
          l * 0.45
        );
        if (r > 0.115 && r2 > 0)
          this.face(b, add(b, m, r2), add(b, n, r2), b, [dx, dy, dz], t, c, 0.1, 0.1);
      }
    }
  }
  function harbor() {
    const solids = [],
      m = new Model(),
      alpha = new Model(),
      rand = random(13),
      B = m.box.bind(m),
      P = m.panel.bind(m),
      R = m.rod.bind(m),
      F = m.flat.bind(m),
      cover = [];
    function collider(x, z, w, d, h = 10, base = 0) {
      solids.push({
        x0: x - w * 0.5,
        x1: x + w * 0.5,
        z0: z - d * 0.5,
        z1: z + d * 0.5,
        y0: base,
        y1: h,
      });
    }
    function wall(x, z, w, d, h, t = 0, c = white) {
      collider(x, z, w, d, h);
      B(x, -0.04, z, w, h + 0.04, d, t, c);
    }
    function shade(x, z, w, d) {
      alpha.flat(x, 0.018, z, w, d, 28);
    }
    function front(x, y, z, w, h, tex) {
      P(x, y, z, w, h, tex);
    }
    function shop(x, z, w, d, h, id, detail = true) {
      const l = x - w / 2,
        r = x + w / 2,
        a = z - d / 2,
        b = z + d / 2;
      wall(x, z, w, d, h, id === 12 ? 5 : 0, 0xe4d5bb);
      P(x, 0, a - 0.012, w, h, id);
      P(x, 0, b + 0.012, w, h, id, white, Math.PI);
      for (const dir of [-1, 1])
        P(x + dir * (w * 0.5 + 0.013), 0, z, d, h, id, white, (dir * Math.PI) / 2);
      B(x, h - 0.11, z, w + 0.26, 0.19, d + 0.26, 5, cream);
      B(x, h + 0.085, z, w + 0.11, 0.14, d + 0.11, 0, 0xc2a787);
      if (!detail) return;
      for (const i of [-1, 1]) {
        const xx = x + i * (w / 2 - 0.12);
        B(xx, 0, z, 0.32, h + 0.35, d + 0.12, 0, id === 9 ? 0xbcddd1 : 0xdac6a8);
        for (const j of [-1, 1]) B(xx, 0.06, z + j * d * 0.5, 0.49, 0.25, 0.37, 5);
      }
      if (id !== 12)
        for (const k of [-1, 1]) {
          let xx = x + k * (w / 2 + 0.46);
          B(xx, h * 0.51, z, 0.95, 0.115, d * 0.6, 6, wood);
          B(xx + k * 0.39, h * 0.51 + 0.85, z, 0.09, 0.09, d * 0.6, 6, 0xb68c6d);
          for (let j = -7; j <= 7; j++)
            B(xx + k * 0.39, h * 0.51, z + j * d * 0.041, 0.042, 0.86, 0.046, 13, 0x72492e);
          for (let j = -1; j <= 1; j++)
            R(
              [xx - k * 0.42, h * 0.51 - 0.73, z + j * d * 0.26],
              [xx + k * 0.36, h * 0.51, z + j * d * 0.26],
              0.067,
              0x5c3922
            );
        }
      if (rand() < 0.58) {
        let xx = x + rand() * 2 - 1;
        R([xx, h + 0.05, z], [xx, h + 1.88, z], 1.13, 0x333e42, 7, 1.13, 14);
        for (const dy of [0.35, 1.36, 1.82])
          R([xx, h + dy, z], [xx, h + dy + 0.05, z], 1.16, 0x485257, 13, 1.16, 14);
      }
      if (rand() < 0.7) {
        R([x, h, z], [x, h + 3, z], 0.039, iron);
        for (let i = 0; i < 3; i++)
          B(x, h + 2.2 + i * 0.25, z, 1.25 - i * 0.2, 0.037, 0.037, 13, iron);
      }
    }
    function plant(x, z, t, h, angle = 0, flip = 1) {
      let w = h * [0.71, 1.27, 0.94][t - 16];
      let cx = x + (t === 16 ? 0.214 * h * flip * Math.cos(angle) : 0),
        cz = z + (t === 16 ? 0.214 * h * flip * Math.sin(angle) : 0);
      P(cx, -0.08, cz, w * flip, h, t, white, angle);
      shade(x, z, t === 18 ? 2 : 3.7, t === 18 ? 1.5 : 2.6);
    }
    function crate(x, z, w = 1.32, h = 1.19, d = 1.23, y = 0) {
      collider(x, z, w, d, y + h, y);
      B(x, y, z, w, h, d, 6, white, 1.36);
      if (y === 0) {
        shade(x, z, w * 2.15, d * 2.15);
        cover.push([x, z]);
      }
      for (let j of [-1, 1]) {
        for (let i of [-1, 1]) {
          B(x + i * (w * 0.5 - 0.048), y, z + j * d * 0.5, 0.118, h, 0.09, 6, 0xf2d8bd, 0.73);
          B(x + i * w * 0.32, y, z, 0.056, h + 0.02, d + 0.044, 13, iron);
        }
        for (let b of [y + 0.02, y + h - 0.12]) {
          B(x, b, z + (j * d) / 2, w, 0.11, 0.112, 6, cream, 0.74);
          B(x + (j * w) / 2, b, z, 0.08, 0.11, d, 6, cream, 1.1);
        }
        R(
          [x - w * 0.45, y + 0.12, z + j * (d / 2 + 0.013)],
          [x + w * 0.45, y + h - 0.14, z + j * (d / 2 + 0.013)],
          0.066,
          0xb18c61,
          6,
          0.066,
          4
        );
      }
    }
    function drum(x, z, c = red) {
      collider(x, z, 0.69, 0.69, 1.08);
      R([x, 0, z], [x, 1.08, z], 0.366, c, 0, 0.366, 12);
      for (let y of [0.04, 0.3, 0.76, 1.04])
        R([x, y, z], [x, y + 0.043, z], 0.38, 0x403733, 13, 0.38, 12);
      R([x, 0.44, z], [x, 0.61, z], 0.37, 0xf4ecd6, 0, 0.37, 12);
      shade(x, z, 1.5, 1.4);
    }
    function stall(x, z, w, c, side) {
      const k = side,
        d = 2.65;
      for (let s of [-1, 1])
        for (let j of [-1, 1])
          R(
            [x + (k * s * d) / 2, 0, z + (j * w) / 2],
            [x + (k * s * d) / 2, 2.97 + s * 0.28, z + (j * w) / 2],
            0.055,
            0x6d4b34
          );
      m.face(
        [x + (k * d) / 2, 3.26, z - w / 2],
        [x + (k * d) / 2, 3.26, z + w / 2],
        [x - (k * d) / 2, 2.69, z + w / 2],
        [x - (k * d) / 2, 2.69, z - w / 2],
        [0, 1, 0],
        14,
        c,
        1.6,
        1
      );
      P(x - (k * d) / 2, 2.39, z, w, 0.31, 14, c, Math.PI / 2, 1.6, 1);
      B(x, 0.84, z, 1.68, 0.12, w, 6, cream);
      for (let j of [-1, 1]) B(x, 0, z + j * (w / 2 - 0.26), 1.51, 0.86, 0.17, 6);
      collider(x, z, 1.65, w, 0.98);
      shade(x, z, 2.84, w + 1.1);
      for (let j = -1; j <= 1; j++) {
        let q = z + j * w * 0.3;
        B(x, 0.96, q, 1.3, 0.21, w * 0.273, 6);
        for (let i = 0; i < 12; i++) {
          let xx = x + 0.26 * ((i % 4) - 1.5),
            zz = q + 0.25 * (Math.floor(i / 4) - 1);
          R(
            [xx, 1.15, zz],
            [xx, 1.29 + rand() * 0.07, zz],
            0.13,
            [0xe49827, 0x8aa342, 0xd74320][j + 1],
            13,
            0.075,
            6
          );
        }
      }
    }
    function cable(x, z, x2, z2, h, sag, flags) {
      const at = (t) => [lerp(x, x2, t), h - 4 * t * (1 - t) * sag, lerp(z, z2, t)];
      for (let i = 0; i < 16; i++) {
        const p = at(i / 16),
          q = at((i + 1) / 16);
        R(p, q, 0.018, night, 13, 0.018, 3);
        if (flags && i > 0 && i < 15) {
          const b = at((i + 0.72) / 16),
            v = at((i + 0.32) / 16);
          v[1] -= 0.38 + rand() * 0.22;
          v[2] += 0.18;
          m.face(
            p,
            b,
            v,
            v,
            [0, 0.45, -0.8],
            0,
            [0xfdd288, 0x44a59e, 0xc54224, 0xf3f1cf][i % 4],
            0.1,
            0.1
          );
        }
      }
    }
    // Market blocks, arch and watch roofs.
    F(0, -0.008, 32, 48, 76, 3, white, 9.5, 14.6);
    for (let j of [-1, 1]) {
      F(j * 10, 0.002, 12, 8, 34, 4, white, 3.6, 14);
      for (let i = 0; i < 4; i++)
        shop(
          j * (10.8 + [0, 1.6, 0.66, 0.48][i]),
          0.2 + i * 8.17,
          10,
          8.05,
          [6.25, 7.65, 5.56, 6.86][(i + (j === 1 ? 1 : 0)) % 4],
          9 + ((i + (j === 1 ? 2 : 0)) % 3)
        );
      for (let i = 0; i < 5; i++)
        shop(j * (19 + rand() * 2), 31 + i * 8.5, 8, 8.44, 5 + rand() * 5, 9 + (i % 3), false);
    }
    shop(0, -8.6, 14, 7, 6.8, 10);
    stall(-4.05, 7.8, 4.5, white, -1);
    stall(4.58, 16, 4.65, 0xffe0ad, 1);
    stall(-4.5, 21, 4.01, 0xfce3cd, -1);
    crate(3.48, 6.55, 1.6, 1.04);
    crate(4.92, 7.72, 1.31, 1.66);
    drum(2.68, 7.65, green);
    crate(-1.36, 16.4, 1.7, 1.03);
    crate(-2.47, 17.52, 1.55, 1.7);
    drum(-0.11, 16.75);
    crate(4.79, 23, 1.62, 1.55);
    drum(3.65, 22);
    for (let j = 0; j < 5; j++) {
      let z = 2 + j * 6.2;
      cable(-6, z, 6, z + 2.8, 6.2 - (j % 2) * 0.46, 1.2 + j * 0.061, j === 1 || j === 3);
      cable(-6, z - 0.64, 6, z + 1, 5.9, 1.43, false);
    }
    for (const [x, z] of [
      [-5, 3.5],
      [5, 11],
      [-5.1, 13],
      [5, 20],
      [-4, 25],
    ]) {
      plant(x, z, 16, 7.2 + rand() * 2, 0, -Math.sign(x));
      plant(x, z + 0.32, 18, 1.54, 0);
    }
    wall(-3.03, 28, 8.1, 1.7, 4.86, 5);
    wall(6.24, 28, 2.5, 1.7, 4.86, 5);
    B(3, 4.1, 28, 4.1, 0.77, 1.7, 5);
    B(0, 4.87, 28, 14.55, 0.27, 2.1, 0);
    for (let j of [-1, 1]) {
      B(3 + j * 2.14, 0, 28, 0.42, 4.76, 2.08, 0, cream);
      B(3 + j * 2.2, 2.87, 28, 0.65, 0.22, 2.25, 0, cream);
      for (let i = 0; i < 10; i++) {
        let dx = (i + 0.5) * 0.182,
          h = 1.34 * Math.sqrt(1 - (dx / 1.825) ** 2);
        B(3 + j * dx, 2.84 + h, 28, 0.185, 1.48 - h, 1.7, 5);
      }
    }
    P(3, 4.19, 27.085, 3.24, 0.77, 31);
    P(-2.45, 1.4, 27.12, 2.64, 0.83, 30);
    // Abandoned dispatch radio on a supply case.
    crate(2.93, 25.37, 1.04, 0.86, 0.74);
    B(2.93, 0.865, 25.37, 0.54, 0.236, 0.37, 13, 0x202923);
    B(2.93, 0.89, 25.181, 0.28, 0.125, 0.016, 13, [2.0, 1, 0.06]);
    R([3.11, 1.08, 25.42], [3.108, 1.57, 25.42], 0.017, night);
    // Customs yard and open workshop, with a second exit to the sea.
    F(0, 0.003, 43, 29, 24, 4, 0xecdcc8, 12, 9);
    shop(-10.82, 35, 7.66, 10.3, 6, 10);
    shop(11.5, 37.54, 7.28, 8.64, 7.4, 11);
    crate(-3, 36.42, 1.9, 1.23);
    crate(-3.26, 36.45, 1.48, 1.15, 1.13, 1.23);
    crate(5.15, 38.72, 2.6, 1.1, 1.58);
    drum(3.52, 38.25);
    drum(6.33, 34.21, green);
    P(-4.36, 0.01, 31.84, 3.97, 2.61, 19);
    collider(-4.36, 31.9, 3.3, 1.58, 1.9);
    shade(-4.36, 31.9, 5, 4);
    plant(-6.1, 41.79, 17, 9.8);
    plant(-6, 40.94, 18, 1.85);
    plant(7.75, 31.18, 16, 9, 0, -1);
    plant(7.52, 31.2, 18, 2.31);
    for (let x of [-11.5, 11.5]) {
      wall(x, 49, 6.58, 12, 5.1, 1);
      P(x, 0, 42.94, 6.58, 5.2, 12);
    }
    for (const [x, w] of [
      [-5, 6],
      [5, 6],
    ]) {
      wall(x, 44, w, 0.65, 5.38, 0);
      P(x, 0, 43.64, w, 5.2, 12);
      P(x, 0, 44.344, w, 5.2, 12);
    }
    for (let j of [-1, 1]) wall(j * 8, 49.5, 0.63, 11, 5.4, 0);
    B(0, 3.24, 44, 4.3, 2.21, 0.69, 1);
    P(0, 3.45, 43.61, 4.1, 1.29, 30);
    for (let x of [-2.14, 2.14]) B(x, 0, 43.55, 0.25, 5.48, 0.34, 0, 0xe3b35c);
    wall(-6.55, 55, 2.94, 0.55, 5.4, 5);
    wall(3.55, 55, 9.1, 0.55, 5.4, 0);
    B(-3, 3.18, 55, 4, 2.28, 0.6, 7);
    B(0, 5.38, 49.48, 16.98, 0.24, 12.66, 7);
    F(0, 0.012, 49.56, 16.3, 11.4, 8, 0xbbc9c8, 4, 3);
    for (let z of [44.2, 47, 50, 53, 55]) {
      B(0, 4.84, z, 16.18, 0.54, 0.18, 13, iron);
      B(0, 4.8, z, 16.24, 0.075, 0.29, 7, 0x616263);
      if (z === 47 || z === 53)
        for (let x of [-3, 3]) {
          R([x, 4.91, z], [x, 4.15, z], 0.028, iron);
          R([x, 4.16, z], [x, 4, z], 0.15, night, 13, 0.34);
          R([x, 4, z], [x, 3.94, z], 0.29, [4, 3.9, 2], 13, 0.22);
        }
    }
    for (let z of [46.5, 49, 51.6]) {
      crate(-6.6, z, 2, 1.6, 2);
      crate(-6.64, z, 1.87, 1.56, 1.87, 1.6);
    }
    crate(5.27, 46, 3.62, 1.55, 1.43);
    crate(5.93, 52, 2.09, 1.52);
    drum(4.63, 51, green);
    B(1.4, 0.04, 54.2, 3.46, 0.31, 1, 6);
    collider(1.4, 54.2, 3.46, 1, 0.36);
    // Freight terminal. Pick either the fuel works or the crane lane.
    F(0, -0.006, 96, 51, 86, 8, 0xe2cdb1, 13, 23);
    for (let k of [-1, 1]) {
      wall(k * 21.2, 92, 2.4, 77, 3.3, 5, 0xa79b83);
      for (let z = 59; z < 129; z += 7) {
        B(k * 19.87, 0, z, 0.48, 3.72, 0.62, 0, cream);
        B(k * 18.36, 0.002, z, 0.07, 0.014, 4.4, 13, 0xffdb88);
        if (z % 2) plant(k * 20.62, z, 16, 9 + (z % 4), 0.2, -k);
      }
      wall(k * 15, 58, 10, 5, 5.4, 1, 0xbca18a);
      for (let z = 60; z < 126; z += 7) {
        B(k * 2.75, 0.002, z, 0.115, 0.01, 3.6, 13, 0xfde8b7);
        B(k * 2.75 + k * 0.22, 0.002, z, 0.045, 0.01, 3.6, 13, 0xe3b765);
      }
    }
    function unit(x, z, along, color, base = 0, wide = 8.8) {
      let w = along ? 2.85 : wide,
        d = along ? wide : 2.85,
        hh = 2.85;
      B(x, base, z, w, hh, d, 7, color, 2.47);
      collider(x, z, w, d, base + hh, base);
      for (let k of [-1, 1]) {
        for (let y of [base + 0.04, base + 2.68]) B(x, y, z, w + 0.14, 0.15, d + 0.14, 7, color);
        for (let l of [-1, 1])
          B(x + k * (w * 0.5 - 0.035), base, z + l * (d * 0.5 - 0.035), 0.19, hh, 0.19, 7, color);
        for (let i = -1; i <= 1; i += 2) {
          if (along)
            B(x + i * 0.86, base + 0.23, z + (k * 1.005 * d) / 2, 0.093, 2.37, 0.092, 13, 0xa9afab);
          else
            B(x + (k * 1.006 * w) / 2, base + 0.23, z + i * 0.86, 0.095, 2.37, 0.09, 13, 0xa9afab);
        }
        let count = Math.round(wide / 0.39);
        for (let i = 1; i < count; i++) {
          let u = wide * (i / count - 0.5);
          if (along) B(x + k * w * 0.5, base + 0.1, z + u, 0.09, 2.6, 0.124, 7, color);
          else B(x + u, base + 0.1, z + k * d * 0.5, 0.124, 2.6, 0.09, 7, color);
        }
        if (!along) {
          B(x + k * (w / 2 - 1), base + 1.79, z - d * 0.5 - 0.062, 1.09, 0.48, 0.04, 0, 0xfbe8bc);
          for (let j = -3; j <= 3; j++)
            B(
              x + k * (w / 2 - 1) + j * 0.124,
              base + 1.87,
              z - d * 0.5 - 0.09,
              0.039,
              0.28,
              0.012,
              13,
              iron
            );
        }
      }
      if (!base) shade(x, z, w + 3, d + 3);
    }
    const rust = 0xce472c,
      ocean = 0x197586,
      navy = 0x224364,
      mustard = 0xe49d2f;
    unit(0, 71.5, false, navy, 0, 12);
    unit(0, 71.5, false, rust, 2.85, 12);
    unit(0, 79.8, false, mustard, 0, 12);
    unit(0, 76, true, ocean);
    unit(7.4, 78.2, true, rust);
    for (let i = 0; i < 3; i++) unit(18, 69 + i * 9.4, true, [navy, rust, mustard][i]);
    unit(14.2, 72.45, false, navy, 0, 5.77);
    unit(11.32, 87.65, false, rust);
    unit(14, 87.65, false, mustard, 2.85, 5.9);
    crate(4.68, 62);
    drum(3.41, 62, ochre);
    crate(-5.92, 68.1, 1.9, 1.06);
    drum(-8.62, 74, green);
    crate(11.44, 78.7);
    crate(12.91, 78.7, 1.48, 1.71);
    // Western pump house, storage tanks and raised feed pipes.
    for (let [x, z, r] of [
      [-15.7, 69.4, 2.63],
      [-15.8, 76, 2.64],
      [-7.68, 85.7, 1.55],
    ]) {
      R([x, 0.02, z], [x, 6.4, z], r, 0xf9ede1, 7, r, 22);
      for (let y of [0.08, 1, 4.9, 6.32])
        R(
          [x, y, z],
          [x, y + (y === 4.9 ? 0.8 : 0.11), z],
          r + 0.06,
          y === 4.9 ? 0x248783 : iron,
          13,
          r + 0.06,
          22
        );
      R([x, 6.48, z], [x, 7.13, z], r, 0x665842, 7, 0.4, 22);
      collider(x, z, 1.86 * r, 1.86 * r, 7);
      shade(x, z, r * 3, r * 3);
    }
    for (let i = 0; i < 3; i++) {
      let zz = 65 + i * 0.53;
      R([-16, 4.76, zz], [-4, 4.76, zz], 0.21, i === 1 ? 0x2397a0 : iron, 7);
      R([-4, 4.76, zz], [-4, 1.4, zz], 0.23, iron, 7);
    }
    B(-4, 0, 65.5, 1.05, 1.56, 2.3, 7, ocean);
    collider(-4, 65.5, 1.05, 2.3, 1.56);
    wall(-13.2, 88, 10.3, 3.3, 5, 1, 0x779e9b);
    B(-13.2, 4.85, 86, 11, 0.24, 6.9, 7, iron);
    for (let x of [-17.88, -9.32]) B(x, 0, 83.11, 0.22, 5, 0.22, 7);
    for (let z of [79.76, 80.84]) drum(-11.08, z, ochre);
    function consoleBox(x, z, color) {
      B(x, 0.01, z, 1.63, 1.11, 0.76, 7, night);
      collider(x, z, 1.63, 0.76, 1.11);
      B(x, 1.1, z, 1.97, 0.16, 0.95, 7, 0x384143);
      B(x, 1.24, z, 1.33, 0.79, 0.32, 7, 0x19232c);
      B(x, 1.31, z - 0.171, 1.14, 0.62, 0.05, 13, color);
      for (let i = 0; i < 5; i++)
        B(x - 0.39 + i * 0.2, 1.42, z - 0.201, 0.121, 0.09 + i * 0.055, 0.025, 13, cream);
      R([x + 0.81, 1.14, z], [x + 0.81, 3.47, z], 0.046, iron);
      R([x + 0.81, 3, z], [x + 0.81, 3.41, z], 0.11, color);
      shade(x, z, 3, 2);
    }
    consoleBox(-13, 85, [0.05, 1.66, 1.16]);
    consoleBox(13, 85, [1.82, 0.73, 0.07]);
    // Gantry, hanging spreader and suspended steel cargo.
    for (let x of [-16, 16]) {
      for (let z of [92, 103]) {
        B(x, 0, z, 0.82, 13.45, 0.94, 7, mustard);
        B(x, 0, z, 1.3, 1.21, 1.31, 7, night);
        collider(x, z, 1.3, 1.31, 13);
        R([x, 7, z], [x * 0.58, 13.13, z], 0.25, mustard, 7, 0.25, 4);
      }
      B(x, 12.42, 97.5, 0.78, 0.88, 12, 7, mustard);
      R([x, 1, 92], [x, 12, 103], 0.19, mustard, 7, 0.19, 4);
      R([x, 1, 103], [x, 12, 92], 0.19, mustard, 7, 0.19, 4);
    }
    for (let z of [92, 103]) {
      B(0, 12.89, z, 35.96, 1.14, 0.94, 7, mustard);
      B(0, 12.84, z - 0.51, 35.96, 0.13, 0.15, 13, iron);
    }
    B(3, 13.13, 97.5, 8.54, 1.1, 12, 7, iron);
    for (let x of [-0.6, 6.6])
      for (let z of [96.35, 98.65]) R([x, 13.51, z], [x, 7.68, z], 0.048, night);
    unit(3, 97.5, false, ocean, 4.85);
    unit(-8.55, 95.34, false, rust);
    unit(-7.21, 101.26, true, navy);
    unit(11.2, 95.44, true, mustard);
    crate(4.23, 99.42, 2.12, 1.11);
    crate(0.13, 105.1, 1.9, 1.91, 1.72);
    drum(-1.42, 105.46, green);
    for (let j of [-1, 1]) {
      shop(j * 16.04, 115.2, 7.62, 15.24, 6.83, j < 0 ? 11 : 12, false);
      plant(j * 11.1, 111, 16, 9, 0, -j);
      plant(j * 10.81, 111, 18, 1.8);
      crate(j * 5.66, 114.84, 2, 1.11, 1.6);
      drum(j * 7.22, 114.57);
      wall(j * 11.84, 126, 16.32, 1.36, 6.1, 5, 0xd3b396);
      B(j * 3.74, 0, 125.22, 0.37, 6.28, 1.11, 7, iron);
      B(j * 5, 0, 125.16, 1.97, 3.4, 0.37, 7, 0x233c42);
      for (let y of [0.34, 2.93]) B(j * 5, y, 124.95, 2, 0.16, 0.14, 13, mustard);
      R([j * 3.69, 6.52, 126], [j * 3.69, 8.23, 126], 0.082, iron);
      R([j * 3.69, 8.2, 126], [j * 3.69, 8.65, 126], 0.16, [3.4, 0.17, 0.12]);
    }
    B(0, 5.41, 126, 7.42, 1.01, 1.44, 7, 0x284552);
    B(0, 6.19, 126, 40, 0.35, 1.77, 5, cream);
    P(0, 5.51, 125.24, 4.61, 0.84, 15);
    collider(0, 126, 7.42, 1.28, 5.46);
    const door = solids[solids.length - 1];
    door.gate = true;
    crate(1.6, 118.23, 1.38, 0.93);
    cable(-12.55, 112, 12.3, 114, 6.8, 1.61, true);
    for (let j of [-1, 1]) {
      wall(j * 15.53, 131.68, 11, 10.38, 5.46, 0, 0xd7ad88);
      plant(j * 8.71, 129.7, 16, 8, 0, -j);
      F(j * 8, 0.013, 131, 10, 10, 4, cream, 4, 4);
    }
    crate(-3.77, 131.4, 1.61, 1.21);
    drum(4.88, 132);
    const portOffsets = [m.v.length, alpha.v.length, solids.length];

    // Fishing waterfront and lighthouse.
    F(0, 0.016, 62, 33, 14, 4, white, 12, 5);
    for (let j of [-1, 1]) {
      shop(j * 12, 60.7, 5.1, 10.43, 5.82, j > 0 ? 12 : 9);
      for (let i = 0; i < 3; i++)
        plant(j * (8.34 + rand()), 57.12 + i * 5, 16, 8 + rand() * 2.4, 0, -j);
      plant(j * 8.25, 62, 18, 2.61);
      for (let q = 0; q < 4; q++)
        plant(j * (17 + rand() * 6), 6 + q * 13, 17, 10 + rand() * 5, 0.42);
    }
    crate(-4.7, 61, 2.06, 1.19);
    crate(2.5, 58, 1.87, 1.48, 1.48);
    drum(3.91, 58, ochre);
    crate(6.74, 65, 1.93, 1.37);
    for (let j = 0; j < 5; j++) {
      let x = -11,
        z = 72,
        yy = -1 + j * 3.27;
      R(
        [x, yy, z],
        [x, yy + 3.27, z],
        2.7 - j * 0.27,
        j % 2 ? 0xd54a2a : white,
        0,
        2.43 - j * 0.27,
        18
      );
    }
    R([-11, 15.29, 72], [-11, 15.67, 72], 1.95, iron, 13, 1.95, 18);
    R([-11, 15.67, 72], [-11, 17.8, 72], 1.14, [2, 1.7, 1.1], 13, 1.14, 12);
    R([-11, 17.78, 72], [-11, 18.92, 72], 1.66, red, 0, 0.06, 16);
    for (let k = 0; k < 10; k++) {
      let a = k * Math.PI * 0.2,
        x = -11 + 1.26 * Math.sin(a),
        z = 72 + 1.26 * Math.cos(a);
      R([x, 15.67, z], [x, 17.83, z], 0.09, night);
    }
    F(4, 0.035, 74.4, 5.6, 11.7, 6, 0xd7b593, 2.9, 4.7);
    for (let j of [-1, 1]) {
      let x = 4 + j * 2.79;
      wall(x, 74.44, 0.21, 11.38, 0.185, 6);
      for (let z = 69; z <= 80; z += 2.7) R([x, -1, z], [x, 0.96, z], 0.158, wood, 6, 0.158, 8);
      R([x, 0.72, 69], [x, 0.72, 79.92], 0.044, cream);
    }
    for (let x of [1.04, 6.98]) R([x, 0, 68.86], [x, 4.42, 68.86], 0.103, iron);
    P(4, 3.53, 68.8, 6.05, 0.92, 15);
    B(0, -1.12, 69, 35, 1.12, 0.42, 5);
    for (let j of [-1, 1])
      for (let k = 0; k < 3; k++)
        P(j * (8.9 + k * 9), -0.42, 83 + rand() * 18, 6.8, 3.54, 20, 0xcccac9, j * 0.25);
    consoleBox(-6.33, 66.65, [1.7, 1.2, 0.32]);
    for (const [i, v] of [m.v, alpha.v].entries())
      for (let j = portOffsets[i] + 2; j < v.length; j += 12) v[j] += 80;
    for (let i = portOffsets[2]; i < solids.length; i++) {
      solids[i].z0 += 80;
      solids[i].z1 += 80;
    }
    return { m, alpha, solids, cover, door };
  }
  return { Model, harbor, clamp, lerp, diff, len, random, rgb };
})();
if (typeof module !== 'undefined') module.exports = Port;
