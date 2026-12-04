# Liquid-flow correction — 2026-12-01

The front-page comparison lens now enters at the local pointer instead of drifting in from (0,0). A continuous-time damped follower replaces per-frame displacement scaling. Its boundary uses a closed, continuous-tangent curve, velocity-aligned stretching and a small ripple that decays to rest. The native cursor and button targets stay fixed.

Geometry runs through refs in one requestAnimationFrame loop, not React state. Input events are coalesced into the latest point; the loop stops at rest, on exit, offscreen, in hidden tabs and on unmount. The explicit full-reveal button remains usable by keyboard and touch. Reduced motion disables tracking and keeps that button available.

Validation: 19 existing/new engine, CLI and motion-math tests pass; production build passes. Five motion cases cover entry, 30/60/120 Hz agreement, idle settling, reversing direction and long-frame stability. The separate real-browser check exercises fast movement, stop, leave/reentry, keyboard, touch, reduced motion, phone overflow, unchanged hit targets and opening the working comparison view.

The local browser sample observed 100 frames with a 16.7 ms median interval and zero over 50 ms. These are local observations, not a guarantee for other devices. before.json and after.json retain the measurements; screenshots show the actual interface.

Run the focused browser check with Playwright available: node tests/liquid-browser.cjs. An existing Playwright installation can be selected through the PLAYWRIGHT environment variable.
