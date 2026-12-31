'use strict';
const AudioBus = (() => {
  const track = new Audio('art/passage.mp3');
  track.loop = true;
  let ctx,
    master,
    noise,
    muted = false,
    focus = true,
    vol = 0.21;
  const data = {};
  function sync() {
    if (master) master.gain.value = muted || !focus ? 0 : 0.67;
    track.volume = vol;
    if (muted || !focus) track.pause();
    else if (ctx) track.play().catch(() => {});
  }
  function start() {
    if (muted) return;
    if (!ctx)
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
        const a = noise.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
        for (let k in samples)
          ctx.decodeAudioData(
            Uint8Array.from(atob(samples[k]), (x) => x.charCodeAt(0)).buffer,
            (b) => (data[k] = b)
          );
      } catch {
        return;
      }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    sync();
  }
  function fx(name, amp = 1, pan = 0) {
    if (!ctx || !focus || muted) return;
    let bus = ctx.createGain();
    bus.gain.value = amp;
    if (ctx.createStereoPanner) {
      let pos = ctx.createStereoPanner();
      pos.pan.value = pan * 0.74;
      pos.connect(master);
      bus.connect(pos);
    } else bus.connect(master);
    function sound(type, hz, end, volume, duration, delay = 0) {
      let now = ctx.currentTime + delay,
        gain = ctx.createGain(),
        n,
        f;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      gain.connect(bus);
      if (data[type]) {
        n = ctx.createBufferSource();
        n.buffer = data[type];
        n.playbackRate.value = hz;
        n.connect(gain);
      } else if (type === 'h') {
        n = ctx.createBufferSource();
        n.buffer = noise;
        n.loop = true;
        f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 0.6;
        n.connect(f);
        f.connect(gain);
      } else {
        n = ctx.createOscillator();
        f = n;
        n.type = 'sine';
        n.connect(gain);
      }
      if (f) {
        f.frequency.setValueAtTime(hz, now);
        f.frequency.exponentialRampToValueAtTime(end, now + duration);
      }
      n.start(now);
      n.stop(now + duration + 0.04);
    }
    if (name === 'fire' || name === 'enemy') {
      if (data.shot) sound('shot', name === 'fire' ? 1.15 : 0.93, 1, 0.82, 1.07);
      sound('h', 2500, 230, 0.81, 0.33);
      sound('b', 165, 36, 0.55, 0.31);
      sound('h', 890, 172, 0.32, 0.53, 0.12);
      sound('h', 4320, 2500, 0.32, 0.085, 0.08);
    } else if (name === 'load') {
      if (data.load) {
        sound('load', 0.79, 1, 0.83, 1.8);
        sound('load', 1.39, 1, 0.89, 1.4, 0.82);
      }
      sound('h', 900, 3800, 0.41, 0.16, 0.56);
      sound('h', 3180, 690, 0.56, 0.14, 1.13);
    } else if (name === 'hit' || name === 'confirm') {
      sound('h', 3270, 840, 0.67, 0.15);
      sound('b', name === 'hit' ? 350 : 950, 195, 0.32, 0.17);
    } else if (name === 'foot') {
      sound('h', 550, 210, 0.46, 0.28);
      sound('h', 2300, 720, 0.21, 0.16, 0.02);
      sound('b', 113, 52, 0.24, 0.22);
    } else if (name === 'hurt') {
      sound('h', 310, 62, 0.91, 0.4);
      sound('b', 155, 37, 0.58, 0.45);
    } else if (name === 'link') {
      sound('h', 1560, 544, 0.48, 0.54);
      sound('b', 890, 890, 0.14, 0.14);
      sound('b', 1190, 1190, 0.12, 0.19, 0.16);
    } else if (name === 'engine') {
      sound('b', 46, 107, 0.28, 2.5);
      sound('b', 92, 197, 0.12, 2.8, 0.11);
      sound('h', 350, 1040, 0.67, 2.86);
      sound('h', 1380, 440, 0.35, 3.5, 0.58);
    } else if (name === 'wash') {
      sound('h', 810, 1870, 0.21, 1.79);
      sound('h', 310, 143, 0.17, 2.6);
      sound('b', 76, 67, 0.094, 1.92);
    } else if (name === 'impact') {
      sound('b', 110, 24, 0.92, 1.95);
      sound('h', 820, 63, 0.91, 1.65);
      sound('h', 2000, 880, 0.29, 0.31);
    } else sound('h', 2410, 1280, 0.24, 0.13);
  }
  return {
    start,
    fx,
    set(v) {
      muted = v;
      if (!muted) start();
      sync();
    },
    mix(x, offset) {
      vol = x;
      if (offset !== undefined) track.currentTime = offset;
      sync();
    },
    focus(x) {
      focus = x;
      sync();
    },
    get muted() {
      return muted;
    },
  };
})();
