import React, { useEffect, useRef } from "react";
import { articulate, herd, pose } from "./savannaHerd";

const size = 1000;

function paintGround(ctx, [x, y, radius]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius * 0.089);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#663b1e78");
  shadow.addColorStop(0.66, "#75431840");
  shadow.addColorStop(1, "#87431500");
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// A little grass in front of the hooves catches the same breeze at each depth.
function paintGrass(ctx, [x, y, radius], time) {
  const wind = Math.sin(1.65 * time) * 0.12 + Math.sin(3.71 * time) * 0.045;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius / 260, radius / 260);
  ctx.lineCap = "round";
  for (let i = 0; i < 72; i++) {
    const root = 258 * Math.sin(i * 5.76);
    const base = 6 + 10 * Math.sin(i * 3.97);
    const height = 6 + (1 + Math.cos(i * 2.37)) * 16;
    const bend = height * (0.57 * Math.cos(i * 7.95) + wind);
    ctx.beginPath();
    ctx.moveTo(root, base);
    ctx.quadraticCurveTo(root + bend * 0.25, base - height * 0.67, root + bend, base - height);
    ctx.strokeStyle = ["#ab6328a8", "#f9d286c9", "#ffe5a8cb"][i % 3];
    ctx.lineWidth = 1.5 + (i % 4) * 0.53;
    ctx.stroke();
  }
  ctx.restore();
}

export default function SavannaScene({ paused }) {
  const stage = useRef(null);
  const motion = useRef(null);
  useEffect(() => {
    const clearing = stage.current;
    const canvas = clearing.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let rigs;
    let stopped = true,
      inView = false,
      alive = true;
    let frame = 0,
      last = 0,
      elapsed = 0;

    function paint() {
      if (!rigs || !canvas.width) return;
      const scale = canvas.width / size;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.imageSmoothingQuality = "high";
      herd.forEach((animal, index) => {
        const rig = rigs[index];
        const factor = animal.width / rig.image.naturalWidth;
        ctx.save();
        ctx.translate(animal.x, animal.y);
        ctx.scale(factor, factor);
        ctx.globalAlpha = animal.opacity;
        paintGround(ctx, animal.shade);
        pose(ctx, rig, animal, elapsed);
        paintGrass(ctx, animal.shade, elapsed);
        ctx.restore();
      });
      clearing.dataset.ready = "true";
    }

    function resize() {
      const width = Math.round(clearing.clientWidth * Math.min(devicePixelRatio, 2));
      if (!width) return;
      canvas.width = canvas.height = width;
      paint();
    }
    function tick(now) {
      if (!last || now - last >= 1000 / 30 - 1) {
        if (last) elapsed += Math.min(0.1, (now - last) / 1000);
        last = now;
        paint();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (rigs && inView && !stopped && !document.hidden) frame = requestAnimationFrame(tick);
    }
    motion.current = (value) => {
      stopped = value;
      sync();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(clearing);
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    visibility.observe(clearing);
    document.addEventListener("visibilitychange", sync);
    const animals = [...clearing.querySelectorAll("img")];
    Promise.all(animals.map((animal) => animal.decode()))
      .then(() => {
        if (!alive) return;
        rigs = animals.map((image, index) => articulate(image, herd[index]));
        resize();
        sync();
      })
      .catch(() => {
        // Keep the pre-rendered stills visible if the animation can't initialize.
        rigs = null;
      });
    return () => {
      alive = false;
      motion.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    motion.current?.(paused);
  }, [paused]);

  return (
    <div className="pub-scene" aria-hidden="true">
      <img
        className="pub-daybreak"
        src="/assets/atlas/acacia.webp"
        alt=""
        width="1672"
        height="941"
      />
      <div className="pub-herd" ref={stage}>
        {herd.map(({ name, x, y, width, height, opacity }) => (
          <img
            key={name}
            src={`/assets/atlas/${name}.webp`}
            alt=""
            style={{
              left: `${x / 10}%`,
              top: `${y / 10}%`,
              width: `${width / 10}%`,
              height: `${height / 10}%`,
              opacity,
            }}
          />
        ))}
        <canvas width={size} height={size} />
      </div>
    </div>
  );
}
