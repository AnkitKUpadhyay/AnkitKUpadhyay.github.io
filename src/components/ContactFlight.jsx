import React, { useEffect, useRef } from "react";
import { Mail } from "lucide-react";
import { profile } from "../data/site";
import { drawKingfisher, reflectFlight } from "./kingfisher";

const { sin, cos } = Math;
const limit = (n) => Math.max(-1, Math.min(1, n));

// Travel through a broad arc, hover over the water and bank back upstream.
// The route is independent of the wingbeat so the same pass never repeats exactly.
function route(time) {
  return {
    x: 0.76 * cos(time * 0.58 + 1) + 0.18 * sin(time * 1.44),
    y: -0.15 - 0.64 * sin(time * 0.89 + 0.33) + 0.19 * sin(time * 1.88),
    depth: 0.84 + 0.15 * cos(time * 0.61 - 0.83),
  };
}

export default function ContactFlight({ paused }) {
  const scene = useRef(null);
  const motion = useRef(null);

  useEffect(() => {
    const stage = scene.current;
    const link = stage.querySelector("a");
    const canvas = link.querySelector("canvas");
    const reflection = stage.querySelector(".flight-reflection");
    const water = reflection.getContext("2d");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const atlas = new Image();
    const position = { x: 0, y: 0, depth: 1 };
    let width, height, span;
    let frame = 0,
      last = 0,
      time = 0,
      phase = 0.52;
    let vx = 0,
      vy = 0,
      swing = -0.23,
      angularSpeed = 0;
    let target = null,
      held = false,
      stopped = true,
      visible = false,
      ready = false;

    function render(dt) {
      const hovering = held || link.matches(":focus-visible");
      if (!hovering) {
        time += dt;
        if (target && time > target.until) target = null;
        const aim = target || route(time);
        const spring = target ? 33 : 18;
        vx += (spring * (aim.x - position.x) - 7 * vx) * dt;
        vy += (spring * (aim.y - position.y) - 7 * vy) * dt;
        position.x = limit(position.x + vx * dt);
        position.y = limit(position.y + vy * dt);
        position.depth += (aim.depth - position.depth) * 2 * dt;
      } else {
        const brake = Math.exp(-6 * dt);
        vx *= brake;
        vy *= brake;
      }

      // Leave room for a fully spread wing and the hanging envelope.
      const size = position.depth;
      const x = Math.max(0, width / 2 - span * size * 0.59) * position.x;
      const y = Math.max(0, height / 2 - span * size * 0.666) * position.y;
      link.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      const climb = limit(-vy);
      const glide = Math.min(1, Math.max(0, -climb) * 1.42);
      const beats = 1.42 + climb * 0.32 + 0.15 * sin(time * 2.6);
      phase += dt * Math.PI * 2 * beats * (1 - 0.22 * cos(phase));
      const pitch = 0.03 + climb * 0.18 + 0.105 * limit(vx) + 0.018 * cos(phase);
      // Gravity pulls the seal below the beak, with lag and air drag on each dive.
      const rest = -0.28 + 0.16 * limit(vx) + 0.05 * sin(phase - 0.45);
      angularSpeed += (42 * (rest - swing) - 6 * angularSpeed) * dt;
      swing += angularSpeed * dt;
      drawKingfisher(ctx, atlas, {
        phase,
        pitch,
        swing,
        size,
        lift: 0.97 - glide * 0.66,
        yaw: 0.48 + 0.14 * sin(time * 0.91),
        bank: 0.21 + limit(vx) * 0.19,
      });
      if (water) reflectFlight(water, canvas, x, y, span, phase * 0.13);
    }
    function resize() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      span = link.offsetWidth;
      canvas.width = canvas.height = Math.round(
        ((span * 2200) / 1536) * Math.min(Math.max(devicePixelRatio, 1.5), 2),
      );
      // In short windows, the waterline is below the flight area.
      reflection.width = reflection.clientWidth;
      reflection.height = height < stage.parentElement.clientHeight ? 0 : reflection.clientHeight;
      if (ready) render(0);
    }
    function tick(now) {
      const delta = now - last;
      if (!last || delta >= 1000 / 60 - 1) {
        render(last ? Math.min(delta / 1000, 0.06) : 0);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (ready && visible && !document.hidden && !stopped) frame = requestAnimationFrame(tick);
    }
    function approach(event) {
      if (stopped || held || link.contains(event.target)) return;
      const box = stage.getBoundingClientRect();
      target = {
        x: limit((event.clientX - box.left - width / 2) / Math.max(1, width / 2 - span * 0.57)),
        y: limit((event.clientY - box.top - height / 2) / Math.max(1, height / 2 - span * 0.61)),
        depth: 0.96,
        until: time + 1.7,
      };
    }
    function hover(event) {
      held = event.pointerType === "mouse" && event.type === "pointerenter";
      target = null;
    }

    motion.current = (value) => {
      stopped = value;
      sync();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibility.observe(stage);
    stage.addEventListener("pointermove", approach);
    stage.addEventListener("pointerdown", approach);
    link.addEventListener("pointerenter", hover);
    link.addEventListener("pointerleave", hover);
    document.addEventListener("visibilitychange", sync);
    atlas.onload = () => {
      ready = true;
      resize();
      link.dataset.ready = "true";
      sync();
    };
    atlas.src = "/assets/atlas/kingfisher-flight.webp";
    return () => {
      motion.current = null;
      atlas.onload = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      stage.removeEventListener("pointermove", approach);
      stage.removeEventListener("pointerdown", approach);
      link.removeEventListener("pointerenter", hover);
      link.removeEventListener("pointerleave", hover);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    motion.current?.(paused);
  }, [paused]);

  return (
    <div ref={scene} className="contact-flight">
      <canvas className="flight-reflection" aria-hidden="true" />
      <a className="letter-bird" href={`mailto:${profile.email}`} aria-label="Email Ankit Upadhyay">
        <img src="/assets/atlas/kingfisher-letter.webp" alt="" width="760" height="760" />
        <canvas aria-hidden="true" />
        <span aria-hidden="true">
          <Mail size={15} />
          Email Ankit
        </span>
      </a>
    </div>
  );
}
