'use strict';
const assert = require('node:assert/strict');
const P = require('../js/harbor.js'),
  w = P.harbor(),
  M = require('../js/mission.js');

// Drive the regular simulation with synthetic controls, without a canvas or GPU.
function play(level, choice, save = null, assist = false) {
  let snaps = [],
    g = M.make(w, { level, save, checkpoint: (s) => snaps.push(s) });
  const p = g.p;
  let last = -1;
  for (let tick = 0; tick < 60 * 150; tick++) {
    let target = g.phase === 2 ? M.relays[choice] : g.goal(),
      goal = g.trails?.find((q) => q.dest === target)?.via || target,
      near = null,
      d = 17;
    for (let e of g.enemies)
      if (
        !(e.phase > g.phase && e.z > p.z + 15) &&
        !e.dead &&
        !e.gone &&
        M.dist(e, p) < d &&
        g.sight(p, e, p.y, 1.43)
      ) {
        near = e;
        d = M.dist(e, p);
      }
    if (g.phase === 3 && M.dist(target, p) < 16 && g.sight(p, target, p.y, 1.69) && !near)
      near = target;
    if (g.phase === 6) near = g.skiffs.find((e) => e.active && !e.dead) || null;
    let a = near || goal;
    if (g.phase !== 6 || !assist) {
      p.angle = Math.atan2(a.x - p.x, a.z - p.z);
      p.pitch = Math.atan2((g.phase === 6 ? 1.12 : 1.38) - p.y, Math.max(0.8, M.dist(a, p)));
    }
    if (process.env.SHOW && (last !== g.phase || tick % 150 === 0))
      console.log(
        tick,
        g.phase,
        [p.x, p.z, p.health, g.down, g.amina.x, g.amina.z, p.mag, goal.x, goal.z, g.wave, g.sunk]
          .map((k) => +k.toFixed(2))
          .join(' '),
        near?.id,
        g.note
      );
    last = g.phase;
    let event = g.tick(1 / 60, {
      forward: near || g.waiting || g.phase === 6 ? 0 : 1,
      fire: !!near,
      lock: assist,
      run: true,
      use: true,
    });
    if (event) break;
  }
  console.log(
    level,
    choice ? 'east' : 'west',
    'from',
    save?.phase || 0,
    g.event,
    'time',
    g.elapsed.toFixed(1),
    's',
    'skiffs',
    g.sunk,
    'shots',
    g.shots
  );
  assert.equal(g.event, 'won');
  assert.equal(g.phase, 6);
  assert.ok(g.down <= M.spawns.length);
  for (let id of save?.cleared || []) assert.ok(!g.enemies.some((e) => e.id === id));
  assert.equal(g.sunk, 6);
  assert.equal(g.kit, choice ? 'drum' : 'armor');
  return snaps;
}
for (let o of [
  ...M.spawns.map(([x, z]) => ({ x, z })),
  ...M.destinations,
  ...M.relays,
  ...M.panels,
])
  assert.equal(M.block(w.solids, o.x, o.z, 0.31), false);

// Two difficulty levels × two routes × (a fresh start + six saved checkpoints).
for (const mode of ['story', 'veteran'])
  for (let choice of [0, 1]) {
    const snapshots = play(mode, choice, null, true);
    assert.equal(snapshots.length, 6);
    if (!process.env.SHORT) for (const s of snapshots) play(mode, choice, s);
  }

// Without any input the player must eventually lose.
let g = M.make(w);
for (let i = 0; i < 8000; i++) g.tick(1 / 60, {});
assert.equal(g.event, 'dead');
console.log('All campaigns passed.');
// Regression cases for original saves, lock interaction and touch assistance.
{
  const g = M.make(w, { save: { phase: 2, cleared: [0, 1, 7, 9, 10], level: 'story' } });
  assert.ok(g.enemies.find((e) => e.id === 9));
  assert.equal(g.kit, '');
  assert.equal(g.world.door.open, false);
}
{
  const g = M.make(w, { save: { phase: 3, kit: 'drum' } });
  assert.equal(g.p.capacity, 60);
  assert.ok(M.block(w.solids, 0, 126, 0.32));
  for (let lock of M.panels) {
    Object.assign(g.p, { x: lock.x, z: lock.z - 1 });
    g.tick(1 / 60, { use: true });
  }
  assert.equal(g.phase, 4);
  assert.equal(M.block(w.solids, 0, 126, 0.32), false);
}
{
  const g = M.make(w, { save: { phase: 6, kit: 'armor' } });
  assert.equal(g.p.health, 225);
  for (let i = 0; i < 60 * 45 && !g.event; i++) g.tick(1 / 60, { touch: true, fire: true });
  assert.equal(g.event, 'won');
  assert.equal(g.sunk, 6);
}
console.log('Save migration, both locks and touch chase passed.');
