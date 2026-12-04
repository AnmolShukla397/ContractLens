import test from "node:test";
import assert from "node:assert/strict";
import {
  createFlow,
  advanceFlow,
  flowSettled,
  flowPath,
} from "../web/fx/liquid-cursor-reveal/motion.mjs";
test("entry begins at the pointer and is already settled", () => {
  const s = createFlow(820, 160);
  assert(flowSettled(s, { x: 820, y: 160 }));
  assert.equal(s.x, 820);
  assert.equal(s.y, 160);
});
test("continuous-time follower agrees at 30, 60 and 120 Hz", () => {
  const results = [30, 60, 120].map((rate) => {
    const s = createFlow(80, 90);
    for (let i = 0; i < rate; i++) advanceFlow(s, { x: 700, y: 200 }, 1 / rate);
    return s;
  });
  for (const s of results) {
    assert(Math.abs(s.x - results[0].x) < 1e-8);
    assert(Math.abs(s.y - results[0].y) < 1e-8);
    assert(Math.abs(s.vx - results[0].vx) < 1e-8);
  }
});
test("a stopped pointer settles instead of pulsing forever", () => {
  const s = createFlow(10, 20),
    target = { x: 800, y: 150 };
  for (let i = 0; i < 240; i++) advanceFlow(s, target, 1 / 120);
  assert(flowSettled(s, target));
  assert(s.activity < 0.0005);
});
test("direction changes keep the path finite and smoothly closed", () => {
  const s = createFlow(400, 140);
  for (let i = 0; i < 240; i++) {
    advanceFlow(
      s,
      { x: i < 120 ? 800 : 50, y: 120 + Math.sin(i / 12) * 50 },
      1 / 120,
    );
    const path = flowPath(s);
    assert(!/NaN|Infinity/.test(path));
    assert.equal((path.match(/ C /g) || []).length, 16);
    assert(path.endsWith(" Z')"));
  }
});
test("long-frame and zero-time updates remain stable", () => {
  const s = createFlow(10, 20);
  advanceFlow(s, { x: 700, y: 200 }, 0);
  assert.equal(s.x, 10);
  advanceFlow(s, { x: 700, y: 200 }, 10);
  assert(s.x > 10 && s.x < 700);
  assert(s.y > 20 && s.y < 200);
});
