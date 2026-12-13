// Coordinates follow the 1254px painting. The top half is the bird in profile,
// the bottom half is the spread wing, shoulder on the left and primaries on the right.
const plate = 1254;
const { sin, cos } = Math;

// Integrate each wing out from the shoulder in 3D. The elbow leads, the wrist
// folds on recovery and the primaries trail it. Project adjacent cross sections
// onto the canvas, keeping their shared edge continuous as the wing turns.
function wing(ctx, atlas, side, phase, lift, yaw, bank) {
  const ratio = atlas.width / plate;
  const chordX = cos(yaw) * 0.92;
  const chordY = -sin(yaw) * sin(bank) + 0.1;
  const segments = 32;
  const step = 1200 / segments;
  let x = side > 0 ? 575 : 540;
  let y = side > 0 ? 296 : 234;
  ctx.save();
  if (side < 0) ctx.globalAlpha = 0.94;
  for (let i = 0; i < segments; i++) {
    const reach = (i + 0.5) / segments;
    const wrist = 1 / (1 + Math.exp((0.42 - reach) * 9));
    const beat = phase - 0.23 * wrist - 0.22 * reach;
    const recovery = Math.max(0, -sin(beat)) * lift;
    const angle = 0.16 + lift * cos(beat) * 1.06 - wrist * recovery * 0.17;
    const sweep = 0.14 + wrist * 0.07 + recovery * (0.3 - 0.31 * wrist);
    const forward = sin(sweep);
    const vertical = -sin(angle) * cos(sweep);
    const depth = side * cos(angle) * cos(sweep);
    const dx = 0.81 * (forward * cos(yaw) + depth * sin(yaw));
    const dy = 0.81 * (vertical * cos(bank) + (depth * cos(yaw) - forward * sin(yaw)) * sin(bank));
    ctx.save();
    ctx.transform(dx, dy, chordX, chordY, x, y);
    // A small overlap avoids antialiasing seams at high wing speeds.
    ctx.drawImage(
      atlas,
      (30 + i * step) * ratio,
      730 * ratio,
      (step + 5) * ratio,
      486 * ratio,
      0,
      -72,
      step + 5,
      486,
    );
    ctx.restore();
    x += dx * step;
    y += dy * step;
  }
  ctx.restore();
}

function paper(ctx) {
  const shade = ctx.createLinearGradient(0, 0, 0, 274);
  shade.addColorStop(0, "#fff9e7");
  shade.addColorStop(0.56, "#ebcf9b");
  shade.addColorStop(1, "#fff3d7");
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#804728";
  ctx.lineWidth = 6;
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.roundRect(-218, 0, 436, 274, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff3d6";
  ctx.strokeStyle = "#bb844b";
  ctx.lineWidth = 4;
  const pocket = new Path2D("M-213 267 L0 101 L213 267Z");
  ctx.fill(pocket);
  ctx.stroke(pocket);
  ctx.fillStyle = "#74412640";
  ctx.fill(new Path2D("M-213 10L-2 189L215 10Z"));
  ctx.fillStyle = "#fffae9";
  const flap = new Path2D("M-214 6 L-13 155Q0 165 13 155L214 6Z");
  ctx.fill(flap);
  ctx.stroke(flap);
  const wax = ctx.createRadialGradient(-13, 129, 4, 0, 146, 42);
  wax.addColorStop(0, "#f3532f");
  wax.addColorStop(0.78, "#bb281d");
  wax.addColorStop(1, "#731921");
  ctx.fillStyle = wax;
  ctx.beginPath();
  ctx.arc(0, 146, 40, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = "#ff9f70";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 146, 31, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "#ffdb98";
  ctx.fill(new Path2D("M0 166 C-40 137 -12 122 0 139 C12 122 40 137 0 166Z"));
}

export function drawKingfisher(ctx, atlas, { phase, lift, yaw, bank, pitch, swing, size }) {
  const width = ctx.canvas.width;
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, width);
  ctx.save();
  ctx.translate(width / 2, width / 2);
  const scale = (width / 2200) * size;
  ctx.scale(scale, scale);
  ctx.rotate(pitch);
  // The body rises slightly as the wings push down.
  ctx.translate(-504, -298 + 22 * lift * cos(phase - 0.72));
  wing(ctx, atlas, -1, phase, lift, yaw, bank);
  // The letter hangs by its top edge at the tip of the bill. Its weight
  // keeps it upright independently of the bird's changing pitch.
  ctx.save();
  ctx.translate(45, 316);
  ctx.rotate(swing - pitch);
  ctx.translate(-70, -5);
  paper(ctx);
  ctx.restore();
  ctx.drawImage(atlas, 0, 0, atlas.width, atlas.height / 2, 0, 0, plate, plate / 2);
  wing(ctx, atlas, 1, phase, lift, yaw, bank);
  ctx.restore();
}

// Compress the inverted reflection into broken horizontal bands of light.
export function reflectFlight(ctx, bird, x, y, span, time) {
  const { width, height } = ctx.canvas;
  if (!width || !height) return;
  ctx.clearRect(0, 0, width, height);
  const length = (span * 2200) / 1536;
  const center = Math.max(height * 0.56 - y * 0.58, y + span * 0.77 - height * 0.25);
  ctx.save();
  ctx.translate(width / 2 + x, center);
  ctx.scale(1, -0.49);
  const band = 6;
  const ratio = bird.width / length;
  for (let row = 0; row < length; row += band) {
    const wave = sin(row * 0.1 + time * 2.43) + cos(row * 0.36 - time * 3.87);
    ctx.globalAlpha = 0.17 + 0.09 * sin(row * 0.71 + time * 2);
    ctx.drawImage(
      bird,
      0,
      row * ratio,
      bird.width,
      band * ratio,
      -length / 2 + wave * 9,
      row - length / 2,
      length,
      band * 0.86,
    );
  }
  ctx.restore();
}
