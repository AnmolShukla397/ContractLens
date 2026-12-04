import React, { useEffect, useRef } from "react";
import { createFlow, advanceFlow, flowSettled, flowPath } from "./motion.mjs";
import "./effect.css";

export default function LiquidReveal({
  base,
  reveal,
  open = false,
  label = "Interactive comparison lens",
}) {
  const ref = useRef(),
    layer = useRef(),
    forced = useRef(open);
  forced.current = open;

  useEffect(() => {
    const el = ref.current,
      ink = layer.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover:hover) and (pointer:fine)");
    let frame = 0,
      last = 0,
      inside = false,
      visible = true,
      flow = null;
    let previousPath = "";
    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const clamp = (value, max) => Math.max(0, Math.min(max, value));
    const canTrack = () =>
      visible && !document.hidden && fine.matches && !reduce.matches;

    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
    function hide(instant = false) {
      stop();
      inside = false;
      ink.style.transitionDuration = instant ? "0ms" : "";
      ink.style.opacity = "0";
      if (instant) ink.style.clipPath = "inset(50% 50% 50% 50%)";
    }
    function draw(time) {
      frame = 0;
      if (forced.current || !inside || !canTrack()) return;
      // One local-coordinate read per painted frame, rather than per input event.
      const bounds = el.getBoundingClientRect();
      target.x = clamp(pointer.x - bounds.left, bounds.width);
      target.y = clamp(pointer.y - bounds.top, bounds.height);
      if (!flow) flow = createFlow(target.x, target.y);
      const dt = last ? (time - last) / 1000 : 0;
      last = time;
      advanceFlow(flow, target, dt);
      if (flow.x < 0 || flow.x > bounds.width) {
        flow.x = clamp(flow.x, bounds.width);
        flow.vx = 0;
      }
      if (flow.y < 0 || flow.y > bounds.height) {
        flow.y = clamp(flow.y, bounds.height);
        flow.vy = 0;
      }
      const settled = flowSettled(flow, target);
      if (settled) {
        flow.x = target.x;
        flow.y = target.y;
        flow.vx = flow.vy = flow.activity = 0;
      }
      const path = flowPath(flow);
      if (path !== previousPath) {
        ink.style.clipPath = path;
        previousPath = path;
      }
      ink.style.transitionDuration = "";
      ink.style.opacity = "1";
      if (!settled) frame = requestAnimationFrame(draw);
      else last = 0;
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function move(event) {
      if (forced.current || !canTrack() || event.pointerType === "touch")
        return;
      if (!inside) {
        // Enter at the actual pointer. Never fly in from a stale corner/exit.
        flow = null;
        previousPath = "";
        last = 0;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      inside = true;
      schedule();
    }
    function leave() {
      if (!forced.current) hide();
      else {
        stop();
        inside = false;
      }
    }
    function sync() {
      stop();
      if (forced.current) {
        ink.style.transitionDuration = "0ms";
        ink.style.clipPath = "inset(0)";
        ink.style.opacity = "1";
      } else if (!canTrack()) hide(true);
      else if (inside) {
        previousPath = "";
        schedule();
      } else hide(true);
    }
    function visibility() {
      if (document.hidden) {
        inside = false;
        flow = null;
      }
      sync();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        inside = false;
        flow = null;
      }
      sync();
    });
    const resize = new ResizeObserver(() => {
      if (inside && canTrack() && !forced.current) schedule();
    });
    observer.observe(el);
    resize.observe(el);
    el.addEventListener("pointerenter", move);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("lenschange", sync);
    reduce.addEventListener("change", sync);
    fine.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);
    sync();
    return () => {
      stop();
      observer.disconnect();
      resize.disconnect();
      el.removeEventListener("pointerenter", move);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("lenschange", sync);
      reduce.removeEventListener("change", sync);
      fine.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    ref.current?.dispatchEvent(new Event("lenschange"));
  }, [open]);
  return (
    <div className="fx-liquid" ref={ref} aria-label={label}>
      <div>{base}</div>
      <div ref={layer} className="fx-liquid-ink" aria-hidden="true" inert>
        {reveal}
      </div>
    </div>
  );
}
