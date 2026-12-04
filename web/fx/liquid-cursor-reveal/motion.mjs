// A critically damped follower solved in continuous time, so pointer velocity
// and deformation do not depend on how many frames the display renders.
const frequency = 24;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

export function createFlow(x, y) {
  return { x, y, vx: 0, vy: 0, activity: 0, phase: 0 };
}

export function advanceFlow(state, target, elapsed) {
  const dt = clamp(elapsed, 0, 0.05);
  if (!dt) return state;
  const decay = Math.exp(-frequency * dt);
  for (const [position, velocity] of [
    ["x", "vx"],
    ["y", "vy"],
  ]) {
    const offset = state[position] - target[position];
    const term = state[velocity] + frequency * offset;
    state[position] = target[position] + (offset + term * dt) * decay;
    state[velocity] = (state[velocity] - frequency * term * dt) * decay;
  }
  const speed = Math.hypot(state.vx, state.vy);
  const activity = Math.min(1, speed / 1200);
  state.activity += (activity - state.activity) * (1 - Math.exp(-dt / 0.1));
  state.phase += dt * (2 + Math.min(speed / 600, 3));
  return state;
}

export function flowSettled(state, target) {
  return (
    Math.hypot(target.x - state.x, target.y - state.y) < 0.02 &&
    Math.hypot(state.vx, state.vy) < 0.05 &&
    state.activity < 0.0005
  );
}

export function flowPath(state) {
  const speed = Math.hypot(state.vx, state.vy);
  const stretch = 1 + state.activity * 0.34;
  const cross = 1 / stretch;
  const nx = speed > 0.01 ? state.vx / speed : 1;
  const ny = speed > 0.01 ? state.vy / speed : 0;
  // A symmetric deformation matrix avoids angle wrapping on direction changes.
  const xx = cross + (stretch - cross) * nx * nx;
  const xy = (stretch - cross) * nx * ny;
  const yy = cross + (stretch - cross) * ny * ny;
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2;
    const ripple =
      1 +
      state.activity *
        (0.05 * Math.sin(angle * 3 + state.phase) +
          0.025 * Math.cos(angle * 5 - state.phase * 0.8));
    const x = Math.cos(angle) * 88 * ripple;
    const y = Math.sin(angle) * 72 * ripple;
    return { x: state.x + xx * x + xy * y, y: state.y + xy * x + yy * y };
  });
  const at = (i) => points[(i + points.length) % points.length];
  const format = (p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  let path = `M ${format(points[0])}`;
  // Periodic Catmull–Rom tangents give the boundary a continuous first derivative.
  for (let i = 0; i < points.length; i++) {
    const previous = at(i - 1),
      from = at(i),
      to = at(i + 1),
      next = at(i + 2);
    const a = {
      x: from.x + (to.x - previous.x) / 6,
      y: from.y + (to.y - previous.y) / 6,
    };
    const b = {
      x: to.x - (next.x - from.x) / 6,
      y: to.y - (next.y - from.y) / 6,
    };
    path += ` C ${format(a)} ${format(b)} ${format(to)}`;
  }
  return `path('${path} Z')`;
}
