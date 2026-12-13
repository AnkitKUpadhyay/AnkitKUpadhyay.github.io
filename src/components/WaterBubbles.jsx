import React, { useRef } from "react";

// The same buoyancy animation drives the slow reef vents and short trails
// released by a tap. Keep only a handful of temporary bubbles on screen.
const vents = [
  [11, 5, 11, 4],
  [13, 9, 13, 7],
  [12, 4, 11, 3.4],
  [41, 6, 12, 8],
  [43, 3, 14, 9.8],
  [38, 4, 12, 2],
  [79, 4, 10, 5],
  [83, 7, 13, 2],
  [80, 11, 12, 3.5],
  [85, 5, 12, 9],
  [82, 3, 14, 3.4],
  [81, 3, 10, 3.9],
];

export default function WaterBubbles() {
  const trail = useRef(null);

  function release(event) {
    if (document.documentElement.dataset.motion === "paused" || event.button !== 0) return;
    const host = trail.current;
    const area = host.getBoundingClientRect();
    if (host.childElementCount > 20) return;
    for (let i = 0; i < 7; i++) {
      const bubble = document.createElement("i");
      bubble.className = "air-bead";
      bubble.style.left = event.clientX - area.left + (Math.random() - 0.5) * 34 + "px";
      bubble.style.top = event.clientY - area.top + (Math.random() - 0.5) * 22 + "px";
      bubble.style.width = 4 + Math.random() * 11 + "px";
      bubble.style.animationDuration = 1.6 + Math.random() * 2.4 + "s";
      bubble.style.animationDelay = i * 0.055 + "s";
      bubble.style.setProperty("--drift", (Math.random() - 0.5) * 100 + "px");
      bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
      host.append(bubble);
    }
  }

  return (
    <div className="water-bubbles" aria-hidden="true" onPointerDown={release}>
      {vents.map(([left, size, seconds, delay], index) => (
        <i
          className="air-bead"
          key={index}
          style={{
            left: left + "%",
            width: size + "px",
            animationDuration: seconds + "s",
            animationDelay: -delay + "s",
            "--drift": (index % 2 ? -25 : 18) + "px",
          }}
        />
      ))}
      <div className="bubble-trail" ref={trail} />
    </div>
  );
}
