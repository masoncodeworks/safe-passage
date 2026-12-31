'use strict';
const Scene = (() => {
  const src = {};
  const header = `#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye;
uniform vec4 ori;
uniform vec2 lens;
uniform float clock;
uniform float underway;
uniform float flare;
uniform sampler2D atlas;
uniform sampler2D sky;
uniform sampler2D depths;
`;
  const vary = ` vec3 pos;
@ vec3 nrm;
@ vec2 tex;
@ vec3 tint;
flat @ float mat;
`;
  const vert =
    header +
    `layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 color;
layout(location=4) in float id;
out` +
    vary.replaceAll('@', 'out') +
    `
vec3 sunmap(vec3 a){return vec3((a.x+.93*a.y)/27.,(a.z-.69*a.y-82.)/99.,.87-a.y/12.);}
void main(){
 pos=point;nrm=normal;tint=color;tex=uv;mat=id;
 vec3 d=point-eye;
 float u=dot(d.xz,vec2(ori.x,-ori.y)), f=dot(d.xz,ori.yx);
 float v=d.y*ori.z-f*ori.w,z=f*ori.z+d.y*ori.w;
 gl_Position=vec4(u*lens.x,v*lens.y,z*1.00075-.099,z);
}`;
  const frag =
    header +
    `in` +
    vary.replaceAll('@', 'in') +
    `
out vec4 outColor;
vec4 sampleMat(){
 vec2 cell=vec2(mod(mat,8.),floor(mat/8.));
 vec2 sz=vec2(.125,.25);
 vec2 co=cell+(.0115+fract(tex)*.977);
 return textureGrad(atlas,co*sz,dFdx(tex)*sz,dFdy(tex)*sz);
}
float lit(){
 vec3 p=pos+nrm*.022;
 vec2 addr=vec2((p.x+.93*p.y)/54.+.5,(p.z-.69*p.y-82.)/198.+.5);
 float d=.935-p.y/24.-.0012;
 float s=0.;
 for (int i=0;i<4;i++){
   vec2 stepper=vec2(float(i%2)-.5,float(i/2)-.5);
   s+=step(d,texture(depths,addr+stepper*.00055).x);
 }
 return s*.25;
}
void main(){
 vec4 al=sampleMat();
 if(mat==29.&&underway>.5&&tint.b>3.){
  float speckle=fract(52.982*fract(dot(floor(tex*127.),vec2(.06711,.00584))));
  outColor=vec4(.78,.94,1.,al.a*(.26+speckle*.69));return;
 }
 if(mat==28.||mat==29.){outColor=al*vec4(tint,1.);return;}
 if(al.a<.40)discard;
 vec3 v=pos-eye;
 float dist=length(v);
 vec3 ray=v/max(dist,.01);
 vec3 sun=normalize(vec3(-.93,1.,.69));
 float direct=underway>.5?1.:lit(),nl=dot(nrm,sun);
 float hemi=.52+.48*max(nrm.y,0.);
 vec3 base=al.rgb*tint;
 vec3 amb=mix(vec3(.41,.485,.58),vec3(.54,.596,.637),hemi);
 vec3 l=amb+vec3(.97,.713,.414)*max(0.,nl)*direct+vec3(.18,.12,.065)*direct;
 if(mat>=16.&&mat<=27.){
  l=mix(vec3(.81,.852,.88),vec3(1.19,1.064,.89),direct);
  if(mat>=22.)l+=vec3(.08,.042,.016);
 }else if(mat==3.){
   vec2 co=pos.xz*vec2(1.,.53)+pos.zx*.153;
   float dust=sin(co.y*2.)*cos(co.x*.54)*.12+sin(co.x+co.y*2.)*.053;
   base*=1.+dust;
 }
 if(mat<16.&&nrm.y<.5)l*=.67+.33*smoothstep(-.07,1.09,pos.y);
 if(underway<.5&&pos.z>43.62&&pos.z<55.22&&abs(pos.x)<8.1){
   float q=length(vec2(abs(pos.x)-3.,abs(pos.z-50.)-3.));
   l+=vec3(.83,.565,.283)/(1.+q*q*.48);
 }
 vec3 col=base*l;
 col+=vec3(1.,.54,.21)*flare*pow(max(0.,1.-dist*.16),2.);
 col=col*1.091-.044;
 col=max(col,vec3(.032,.05,.056));
 float haze=1.-exp(-pow(dist*.021,1.5));
 float scatter=pow(max(0.,dot(normalize(vec3(-.65,.21,1.)),ray)),8.);
 vec3 fog=mix(vec3(.782,.715,.60),vec3(1.14,.827,.53),scatter);
 col=mix(col,fog,haze*.835);
 col+=vec3(1.,.60,.29)*scatter*(.047+.08*haze);
 outColor=vec4(col,1.);
}`;
  src.main = [vert, frag];
  src.shadow = [
    vert.replace('vec4(u*lens.x,v*lens.y,z*1.00075-.099,z)', 'vec4(sunmap(point),1.)'),
    frag.slice(0, frag.indexOf('float lit()')) +
      `void main(){if(mat>=16.&&sampleMat().a<.48)discard;outColor=vec4(1.);}`,
  ];
  src.sky = [
    header +
      `out vec2 v;
void main(){v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,.99999,1.);}`,
    header +
      `
in vec2 v;
out vec4 outColor;
void main(){
 vec2 q=v/lens;
 float f=ori.z-q.y*ori.w;
 vec3 dir=normalize(vec3(ori.x*q.x+ori.y*f,q.y*ori.z+ori.w,f*ori.x-ori.y*q.x));
 float a=atan(dir.x,dir.z),b=asin(dir.y);
 float u=.447+a*.32;u=abs(fract(u*.5)*2.-1.);
 float h=.754-b*.83;
 if(h>.754){
  h=.76+.23*(1.-exp(-abs(b)*3.4));
  h+=sin((h*290.+clock*2.)+sin(a*95.+clock))*min(.006,-b*.08);
  u+=.002*sin(clock*.9+130.*h);
 }
 vec3 skyCol=texture(sky,vec2(u,clamp(h,.001,.998))).rgb;
 if(underway>.5&&dir.y<-.001){
   vec2 sea=eye.xz-dir.xz*eye.y/dir.y;
   float depth=length(sea-eye.xz);
   vec2 q=vec2(sea.x,sea.y-clock*10.5);
   float w=sin(q.x*1.38+q.y*.47)+.28*sin(q.x*4.7-q.y*1.6);
   float u=sin(q.y*2.32+w*2.3+clock*1.8)+.58*cos(q.y*4.15-q.x*2.15+clock*.87);
   vec3 details=texture(sky,vec2(.44+.39*sin(q.x*.061+q.y*.032+.015*u),.87+.114*sin(q.y*.139+.14*w+.028*u))).rgb;
   float grain=fract(131.3*fract(17.32*dot(floor(q*vec2(17.,24.)),vec2(.0288,.04645))));
   float ripple=sin(q.y*11.4+w*3.3+u*6.2)*.7+grain*.66-.33;
   float glint=smoothstep(.88,1.55,u+.24*ripple);
   float stern=max(0.,sea.y-1.5);
   float swash=abs(abs(sea.x+.16*w)-1.77-.246*stern);
   float foam=1.-smoothstep(.15,1.42+.074*stern,swash-.3*u);
   foam*=smoothstep(1.1,4.1,stern)*(1.-smoothstep(14.,39.,stern));
   foam+=.38*(1.-smoothstep(.63,2.6,abs(sea.x)))*(1.-smoothstep(1.3,12.,stern));
   float sun=pow(max(0.,dot(normalize(dir.xz),normalize(vec2(-.48,1.)))),16.);
   vec3 seaCol=mix(vec3(.026,.155,.237),vec3(.046,.49,.495),.5+.26*u+.11*w+.047*ripple);
   seaCol=mix(seaCol,vec3(.99,.69,.4),glint*(.14+.81*sun));
   seaCol=mix(seaCol,details*vec3(.9,1.1,1.16),.48);
   seaCol+=sun*vec3(.27,.084,.037);
   seaCol=mix(seaCol,vec3(.79,.91,.946),clamp(foam*(.34+.58*grain+.27*ripple+.24*w),0.,1.));
   skyCol=mix(seaCol,skyCol,smoothstep(31.,121.,depth));
 }
 outColor=vec4(skyCol*vec3(1.06,1.03,.98),1.);
}`,
  ];
  // The camera faces the stern. Buoys, white water and the shoreline move
  // away from the launch. Hulls and spray are built in the same 3D space.
  function openWater(g, a, b) {
    const t = g.seaClock,
      pi = Math.PI;
    const B = a.box.bind(a),
      R = a.rod.bind(a),
      F = a.flat.bind(a);
    const dark = 0x182731,
      paint = 0xf1e6d6,
      rim = 0x909899,
      red = 0xc83816;
    const pulse = (x, y, z, size, col) =>
      b.panel(x, y - size * 0.5, z, size, size, 29, col, -g.p.angle);
    const spray = (x, y, z, d, c = 0xf9fafd) =>
      b.flat(x, y, z, d * 1.73, d * 2.14, 29, [1.05, 1.82, 3.1]);
    // A worn teak swim deck, stern rail, rubber fenders and metal cleats.
    B(0, -0.55, -1.37, 5.18, 0.81, 7.05, 7, 0x204c56);
    F(0, 0.267, -1.41, 5.08, 6.99, 6, 0xaca694, 3, 3);
    B(0, 0.28, 2.07, 5.27, 0.41, 0.24, 0, paint);
    B(0, 0.66, 2.07, 5.27, 0.11, 0.29, 7, dark);
    for (let k of [-1, 1]) {
      B(k * 2.49, 0.28, -1, 0.27, 0.51, 6.23, 0, paint);
      R([k * 2.48, 0.85, -2], [k * 2.48, 0.85, 2.1], 0.088, rim);
      for (let j = 0; j < 3; j++) {
        let x = k * (0.68 + j * 0.865);
        R([x, 0.68, 2.09], [x, 1.03, 2.09], 0.038, rim);
      }
      R([k * 0.52, 1.03, 2.09], [k * 2.48, 1.03, 2.09], 0.045, rim);
      R([k * 2.48, 1.03, 2.09], [k * 2.48, 1.03, -2], 0.045, rim);
      B(k * 1.77, 0.71, 2.24, 0.59, 0.32, 0.26, 7, red);
      // Palm-covered islands and guides alongside the moving channel.
      for (let j = 0; j < 4; j++) {
        const z = ((t * 5.3 + j * 23 + (k + 1) * 5.71) % 92) - 9;
        const x = k * (27 + Math.cos(j + 1) * 5.2);
        for (let i = 0; i < 4; i++) {
          let xx = x + k * (i - 1.3) * 1.83,
            zz = z + i * 1.4,
            h = 1.83 + 1.4 * Math.sin(i * 4 + j * 2);
          R([xx, -1.8, zz], [xx, h, zz], 5.64, 0x876846, 5, 2.92, 7);
          a.panel(xx, h - 0.73, zz, 5.41, 2.96, 18, 0x94ad79, -k * 0.61);
          if (i % 2) a.panel(xx - k * 1.2, h - 0.72, zz, 5.48 * k, 7.9, 16, 0xaed890, -k * 0.66);
        }
        const r = k * 13.75,
          y = Math.sin(z * 2.81) * 0.12;
        R([r, y - 0.4, z], [r, y + 0.37, z], 0.61, k < 0 ? 0xcd3821 : 0x069282, 7, 0.42, 9);
        R([r, y + 0.34, z], [r, y + 1.32, z], 0.16, paint);
        R([r, y + 1.17, z], [r, y + 1.44, z], 0.19, k < 0 ? [3.3, 0.18, 0.06] : [0.14, 2, 1.6]);
        if (Math.sin(4.2 * t) > 0)
          pulse(r, y + 1.36, z - 0.14, 1.18, k < 0 ? [2, 0.3, 0.16] : [0.24, 2.3, 2.7]);
      }
    }
    for (const e of g.skiffs) {
      if (!e.active || e.fall > 1.32) continue;
      const x = e.x,
        z = e.z,
        y = (e.bob || 0) * 0.5 - 0.85 * e.fall * e.fall;
      const scale = e.heavy ? 1.25 : 1,
        col = e.hit > 0 ? [2.4, 1.7, 1.12] : e.heavy ? 0xd08c19 : 0x344b53;
      // Tapered bow, raised outriggers and a pilot behind the windscreen.
      for (let k of [-1, 1]) {
        const X = x + k * 1.45 * scale,
          Q = x + k * 1.78 * scale,
          front = z - 2.81;
        a.face(
          [x, y + 1.03, front],
          [X, y + 0.82, z - 0.66],
          [x + k * 0.86 * scale, y - 0.14, z - 0.6],
          [x, y + 0.02, front + 0.62],
          [k * 0.72, 0, -0.7],
          7,
          col
        );
        a.face(
          [x, y + 1.01, front],
          [X, y + 0.83, z - 0.66],
          [X, y + 0.84, z + 2.3],
          [x, y + 0.84, z + 2.3],
          [0, 1, 0],
          7,
          col
        );
        R([x, y + 0.98, front], [X, y + 0.74, z - 0.66], 0.22, dark, 7, 0.34, 9);
        R([X, y + 0.74, z - 0.66], [X, y + 0.62, z + 2.41], 0.34, dark, 7, 0.33, 9);
        R([x, y + 0.77, front], [X, y + 0.51, z - 0.67], 0.065, red);
        R([X, y + 0.74, z - 0.71], [X, y + 1.17, z - 0.71], 0.046, rim);
        R([X, y + 1.17, z - 0.71], [X, y + 1.09, z + 1.47], 0.051, rim);
        B(x + k * 0.96, y + 0.4, z + 2, 0.52, 1.2, 0.61, 7, dark);
        for (let i = 0; i < 15; i++) {
          const f = (t * 1.7 + i * 0.617) % 1;
          let dx = k * (0.06 + f * 1.8 + Math.cos(i * 4 + t * 7) * 0.26),
            dy = 0.8 * Math.sin(f * pi) * (1 + 0.28 * Math.sin(i * 2)) + y;
          if (i % 2 === 0)
            b.panel(
              Q + dx,
              dy - 0.19,
              z - 1.16 + f * 4.7,
              0.35 + f * 0.49,
              0.42 + f * 0.71,
              29,
              [1.1, 1.77, 3.2],
              -g.p.angle
            );
          spray(X + dx, 0.04, z - 1.16 + f * 5, 0.66 + f, [1.5, 1.96, 2.24]);
        }
      }
      B(x, y + 0.37, z + 0.52, 2.37 * scale, 0.51, 3.45, 7, col);
      B(x, y + 0.83, z + 0.84, 1.43, 1.01, 0.98, 7, col);
      B(x, y + 1.56, z + 0.23, 1.44, 0.47, 0.07, 13, 0x386679);
      R([x + 0.77, y + 1, z + 0.75], [x + 0.77, y + 3.28, z + 0.75], 0.04, rim);
      B(x + 1.02, y + 2.78, z + 0.77, 0.57, 0.34, 0.07, 0, red);
      a.panel(x - 0.49, y + 0.79, z - 0.77, 0.84, 1.76, 23, 0xe6f8fc, -g.p.angle);
      if (e.heavy) {
        B(x, y + 2.56, z + 0.72, 2.79, 0.13, 2.56, 7, col);
        for (let k of [-1, 1]) B(x + k * 1.23, y + 0.81, z - 0.16, 0.084, 1.78, 0.1, 13, dark);
      }
      if (e.burst > 0) pulse(x - 0.58, y + 2.14, z - 1.06, 1.21, [3, 2.1, 1]);
      if (e.dead) {
        let r = 6.42 * Math.sin(Math.min(1, e.fall / 0.73) * pi);
        if (r > 0.08) pulse(x, y + 1.28, z - 2.81, r, [4.3, 1.8, 0.24]);
        for (let j = 0; j < 12; j++) {
          let yy = y + e.fall * (j * 0.38 + 2.3),
            xx = x + Math.sin(j * 5) * e.fall * 3.3,
            zz = z - 1.33 + Math.cos(j) * 1.81;
          R(
            [xx, yy, zz],
            [xx + 0.1, yy + 0.42, zz],
            0.42,
            j % 3 ? [3.4, 1.27, 0.25] : 0x292423,
            5,
            0.15,
            5
          );
        }
      }
    }
  }
  function sceneObjects(g, P) {
    const a = new P.Model(),
      b = new P.Model(),
      t = g.time;
    const { x, z, angle } = g.p;
    const distance = (e) => Math.hypot(e.x - x, e.z - z);
    function human(e, civilian) {
      if (e.gone || distance(e) < 0.32) return;
      const near = distance(e),
        walk = e.moving && !e.dead,
        phase = Math.sin((e.step || 0) * 3.6);
      const moveSide = walk && Math.abs(e.vx * Math.cos(angle) - e.vz * Math.sin(angle)) > 1.1;
      const turn = e.vx * Math.cos(angle) - e.vz * Math.sin(angle) > 0;
      let tex = civilian
        ? moveSide
          ? 27
          : walk
            ? 26
            : 25
        : moveSide && !e.alert
          ? 24
          : e.alert || e.burst
            ? 23
            : 22;
      if (e.dead) tex = 22;
      const falling = e.dead ? Math.min(1, e.fall * 2.7) : 0;
      const jump = walk ? 0.033 * Math.abs(phase) : 0.006 * Math.sin(t * 2.9 + e.x);
      const h = (civilian ? 1.72 : 1.83) * (1 - falling * 0.72) + jump;
      const w = h * [0.47, 0.46, 0.65, 0.394, 0.455, 0.82][tex - 22];
      let y = e.z > 148 ? 0.056 : 0.023;
      const ang = -angle;
      const k = moveSide ? (turn ? -1 : 1) : walk && phase < 0 ? -1 : 1;
      const c = e.hit > 0 ? [1.72, 1.55, 1.3] : [1, 1, 1];
      a.panel(e.x, y, e.z, w * k, h, tex, c, ang, 1, 1, falling * 0.84);
      if (near < 30) b.flat(e.x, y + 0.01, e.z, 1.32, 0.79, 28);
      if (e.burst > 0 && !e.dead)
        b.panel(e.x - 0.12, y + 1.22, e.z - 0.17, 0.65, 0.65, 29, [2, 1.6, 1.2], ang);
    }
    if (g.phase === 6) openWater(g, a, b);
    else {
      g.enemies.forEach((e) => human(e, false));
      human(g.amina, true);
      const lift = g.doorLift ?? 1;
      if (lift < 1) {
        a.box(0, lift * 5.1, 126, 7.23, 5.5 - lift * 5.1, 1, 7, 0x25404b);
        for (let j = 0; j < 12; j++) {
          const y = lift * 5.1 + 0.43 * j;
          if (y < 5.42) a.box(0, y, 125.42, 7.21, 0.065, 0.17, 7, j % 4 ? 0x182834 : 0xe79326);
        }
      }
      for (let j = 0; j < 2; j++) {
        let sign = j ? 1 : -1,
          x = 5 * sign,
          z = 124.81,
          green = (g.locks ?? 3) & (1 << j);
        let color = green ? [0.12, 2.8, 1.1] : [3.1, 0.091, 0.013];
        a.box(x, 1.07, z, 1.29, 1.27, 0.28, 7, 0x252627);
        a.box(x, 1.23, z - 0.17, 0.96, 0.93, 0.12, 13, color);
        a.box(x, 1.32, z - 0.247, 0.13, 0.74, 0.048, 13, 0xffebae);
        if (!green) a.box(x - 0.07, 1.65, z - 0.25, 0.62, 0.13, 0.06, 13, 0xffedce);
        b.panel(
          x,
          0.1,
          z - 0.29,
          3.45,
          3.45,
          29,
          green ? [0.05, 0.87, 0.56] : [1.95, 0.14, 0.04],
          -angle
        );
        if (g.phase === 2) {
          b.panel(
            13 * sign + 0.81,
            2.25,
            84.86,
            1.86,
            1.86,
            29,
            j ? [2, 1, 0.13] : [0.12, 2.66, 2.3],
            -angle
          );
        }
      }
      if (g.phase === 5 || g.camera !== undefined) {
        const drift = Math.pow(Math.max(0, 1 - (g.boatTime ?? 6) / 5.22), 2);
        a.panel(
          4 + drift * 16,
          -0.41 + 0.078 * Math.sin(t * 1.8),
          161.45 + drift * 21,
          6.35,
          3.6,
          20
        );
        const beam = t * 2.57;
        b.panel(-11, 13.3, 152, 7.3, 7.3, 29, [1.3, 0.87, 0.2], -angle);
        b.panel(
          4 + drift * 16,
          1.42,
          160.97 + drift * 21,
          1.66,
          1.66,
          29,
          [0.1, 1.77 + Math.sin(beam * 4), 1.52],
          -angle
        );
      }
      a.panel(29 - ((t * 2.9) % 78), 15.3 + Math.sin(0.82 * t) * 1.21, 40, 7.13, 3.24, 21);
      if (g.phase >= 2) a.panel(-40 + ((t * 4.7) % 88), 16.2, 134, 8.11, 3.83, 21);
    }

    for (const s of g.fx) {
      if (s.kind === 'chip') a.box(s.x, s.y, s.z, 0.031, 0.026, 0.022, 13, [1.9, 1.12, 0.44]);
      if (s.kind === 'light') b.panel(s.x, s.y, s.z, s.size, s.size, 29, [1.4, 1.2, 1], -angle);
    }
    return [a, b];
  }
  function uniform(p, aspect) {
    const zoom = p.zoom || 0,
      y = 1 / Math.tan((aspect < 1 ? 0.657 : 0.522) - zoom * 0.179);
    return {
      eye: [p.x, p.y, p.z],
      ori: [Math.cos(p.angle), Math.sin(p.angle), Math.cos(p.pitch), Math.sin(p.pitch)],
      lens: [y / aspect, y],
    };
  }
  function Renderer(canvas, world, art, P) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) throw Error('WebGL2');
    let programs = {};
    for (const [key, pair] of Object.entries(src)) {
      const p = gl.createProgram();
      pair.forEach((s, i) => {
        const sh = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(sh, s);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      gl.useProgram(p);
      programs[key] = p;
      ['atlas', 'sky', 'depths'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i));
    }
    function tex(i, img) {
      const a = gl.createTexture(),
        T = gl.TEXTURE_2D;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(T, a);
      gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, img ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
      gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, img ? gl.LINEAR : gl.NEAREST);
      if (img) {
        gl.texImage2D(T, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(T, gl.TEXTURE_MAX_LEVEL, 5);
        gl.generateMipmap(T);
      }
      return a;
    }
    tex(0, art.town);
    tex(1, art.sky);
    const D = 2048;
    const sun = tex(2);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.DEPTH_COMPONENT24,
      D,
      D,
      0,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null
    );
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sun, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    function object(model) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      let buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      let p = 0;
      [3, 3, 2, 3, 1].forEach((n, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, p);
        p += n * 4;
      });
      if (model) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(model.v), gl.STATIC_DRAW);
      return (dynamic) => {
        gl.bindVertexArray(vao);
        if (dynamic) {
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dynamic.v), gl.DYNAMIC_DRAW);
        }
        gl.drawArrays(gl.TRIANGLES, 0, (dynamic || model).v.length / 12);
      };
    }
    const town = object(world.m),
      shades = object(world.alpha),
      actors = object(),
      bursts = object();

    // The sun and buildings stay fixed. Reuse one depth map for the entire run.
    gl.useProgram(programs.shadow);
    gl.viewport(0, 0, D, D);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    town();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    function use(p, u, time, flash, sea) {
      gl.useProgram(p);
      for (const n of ['eye', 'ori', 'lens'])
        gl['uniform' + u[n].length + 'fv'](gl.getUniformLocation(p, n), u[n]);
      gl.uniform1f(gl.getUniformLocation(p, 'underway'), sea ? 1 : 0);
      gl.uniform1f(gl.getUniformLocation(p, 'clock'), time);
      gl.uniform1f(gl.getUniformLocation(p, 'flare'), flash);
    }
    return (g) => {
      const u = uniform(g.p, canvas.width / canvas.height);
      const [A, B] = sceneObjects(g, P);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      use(programs.sky, u, g.time, 0, g.phase === 6);
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      use(programs.main, u, g.time, g.p.kick, g.phase === 6);
      if (g.phase !== 6) town();
      actors(A);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      if (g.phase !== 6) shades();
      bursts(B);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    };
  }
  return { src, Renderer, sceneObjects, uniform };
})();
if (typeof module !== 'undefined') module.exports = Scene;
