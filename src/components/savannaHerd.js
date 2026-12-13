// Positions are in a 1000 × 1000 clearing. Joints and outlines use the
// individual WebP's coordinates. Each child turns in its parent's frame.
export const herd = [
  {
    name: "young-giraffe",
    phase: 1.8,
    swat: -1,
    period: 7.22,
    x: 108,
    y: 166,
    width: 178,
    height: 356,
    opacity: 0.86,
    neck: [177, 327, "M0 0H297V267L229 310Q172 306 117 351H0Z", 50],
    head: [78, 199, "M0 95H148V157L101 178Q79 186 85 235L0 250Z"],
    ears: [[84, 183, "M80 183L85 165L116 150L105 176L91 184Z"]],
    tail: [
      [307, 398, "M308 400L320 390H360V620H306L305 554L305 490L310 422Z"],
      [315, 449, "M309 449H360V620H306L305 554L305 490Z"],
      [315, 506, "M304 506H360V620H306L305 554Z"],
    ],
    shade: [213, 688, 130],
  },
  {
    name: "giraffe",
    phase: 5.4,
    swat: 1,
    period: 6.32,
    x: 351,
    y: 105,
    width: 230,
    height: 460,
    opacity: 0.94,
    neck: [228, 280, "M110 0H360V298L263 277Q201 265 154 294L110 289Z", 55],
    head: [277, 64, "M183 0H360V120L292 90Q272 68 228 74H183Z"],
    ears: [[263, 61, "M264 65L247 77L215 67L215 37L247 52L262 57Z"]],
    tail: [
      [68, 383, "M74 383L67 419L68 481L62 520L55 632H0V344L54 355Z"],
      [57, 439, "M0 439H67L68 481L62 520L55 632H0Z"],
      [53, 491, "M0 491H65L62 520L55 632H0Z"],
    ],
    shade: [163, 690, 149],
  },
  {
    name: "plains",
    phase: 3.1,
    swat: -1,
    period: 5.42,
    x: 45,
    y: 541,
    width: 424,
    height: 318,
    opacity: 0.98,
    neck: [469, 203, "M459 60H720V540H569L526 340L486 298Q465 257 440 242Q435 179 459 60Z", 104],
    head: [624, 354, "M545 393L581 359Q613 350 616 311L659 249H720V540H556Z"],
    ears: [
      [659, 331, "M660 331L662 304L686 276H720V324L665 338Z"],
      [635, 335, "M626 339Q608 300 657 278Q672 313 641 338Z"],
    ],
    tail: [
      [110, 168, "M0 95H99L119 157L107 180L75 244L68 332L57 407H0Z"],
      [78, 210, "M0 210H91L75 244L68 332L57 407H0Z"],
      [47, 257, "M0 257H73L68 332L57 407H0Z"],
    ],
    shade: [299, 499, 283],
  },
  {
    name: "grevy",
    phase: 0.15,
    swat: 1,
    period: 4.52,
    x: 470,
    y: 593,
    width: 480,
    height: 360,
    opacity: 1,
    neck: [250, 215, "M0 0H320L301 122Q263 169 217 237Q172 270 134 271H0Z", 106],
    head: [129, 129, "M0 0H164L154 49Q136 134 134 169L104 244H0Z"],
    ears: [
      [91, 69, "M56 50L46 0H107L104 60L91 73L67 75Z"],
      [130, 76, "M109 63L107 0H159L164 43L147 76L128 80Z"],
    ],
    tail: [
      [615, 188, "M612 190L616 162H720V468H645L636 293L620 220Z"],
      [648, 251, "M628 253L668 240H720V468H645Z"],
      [671, 306, "M638 310L716 298H720V468H645Z"],
    ],
    shade: [380, 523, 273],
  },
];

// Leave a little overlap under each joint, like a shoulder under the mane.
// The torso and all four feet stay on the ground throughout every gesture.
function layer(image, joint, children, extent, overlap) {
  // Crop each moving part once so even the small ears only keep a small bitmap.
  const [x, y, outline, radius = overlap] = joint;
  const left = Math.max(0, x - extent);
  const top = Math.max(0, y - extent);
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(image.naturalWidth, x + extent) - left;
  canvas.height = Math.min(image.naturalHeight, y + extent) - top;
  const ctx = canvas.getContext("2d");
  ctx.translate(-left, -top);
  const region = new Path2D(outline);
  ctx.fillStyle = ctx.createPattern(image, "no-repeat");
  ctx.fill(region);
  if (radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  for (const child of children) ctx.fill(new Path2D(child[2]));
  return { x, y, draw: (target) => target.drawImage(canvas, left, top) };
}

export function articulate(image, { neck, head, ears, tail }) {
  const torso = [0, 0, "M0 0H720V720H0Z"];
  return {
    image,
    body: layer(image, torso, [neck, tail[0]], 720, 0),
    neck: layer(image, neck, [head], 250),
    head: layer(image, head, ears, 176, image.naturalWidth === 720 ? 48 : 26),
    ears: ears.map((joint) => layer(image, joint, [], 90, 7)),
    tail: tail.map((joint, i) => layer(image, joint, tail.slice(i + 1, i + 2), 158, 12)),
  };
}

function turn(ctx, { x, y }, angle) {
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(-x, -y);
}

// Ease into a pose, hold, then ease out. Independent timings leave long
// intervals of stillness between bites, glances and ear flicks.
function gesture(time, period, rise, hold, fall) {
  const t = time % period;
  if (t < 0 || t >= rise + hold + fall) return 0;
  const k = Math.min(1, t / rise, (rise + hold + fall - t) / fall);
  return k * k * (3 - 2 * k);
}

function posture(name, t) {
  const breathe = Math.sin(t * 1.45) * 0.008;
  if (name === "plains") {
    const bite = gesture(t + 0.2, 3.87, 0.54, 0.08, 0.82);
    const lift = gesture(t - 2.7, 15.1, 1.68, 2.3, 1.85);
    const chew = Math.sin(6.8 * t) * 0.018;
    return [-0.34 * lift - 0.062 * bite + breathe, 0.19 * lift + 0.085 * bite + chew];
  }
  if (name === "grevy") {
    const listen = gesture(t + 0.1, 11.7, 1.18, 1.44, 1.89);
    const dip = gesture(t - 5.5, 14.4, 2.12, 1.34, 2.32);
    return [0.126 * listen - 0.15 * dip + breathe, 0.037 * listen + 0.04 * dip + breathe * 2];
  }
  if (name === "giraffe") {
    const reach = gesture(t + 0.6, 13.4, 3.1, 2.22, 3.46);
    const nibble = gesture(t, 2.86, 0.46, 0.13, 0.71);
    return [0.119 * reach + breathe, 0.17 - 0.38 * reach + 0.07 * nibble];
  }
  const look = gesture(t - 1.2, 16.7, 2.36, 3.1, 2.62);
  return [0.145 * look + breathe, -0.28 * look + 0.055 * Math.sin(t * 1.17)];
}

function swish(t, period) {
  const strength = 0.41 + 0.14 * Math.cos(t * 0.76);
  return (
    0.045 * Math.sin(t * 2.2) +
    strength * gesture(t, period, 0.36, 0, 0.59) -
    0.11 * gesture(t - 0.73, period, 0.25, 0, 0.45)
  );
}

export function pose(ctx, rig, animal, time) {
  const [neck, head] = posture(animal.name, time);
  // The brush trails the dock, then carries on briefly as the dock falls.
  const t = time + animal.phase;
  ctx.save();
  rig.tail.forEach((bone, i) => {
    const lag = t - 0.115 * i;
    turn(ctx, bone, animal.swat * swish(lag, animal.period) * [0.43, 0.54, 0.76][i]);
    bone.draw(ctx);
  });
  ctx.restore();

  ctx.save();
  turn(ctx, rig.neck, neck);
  ctx.save();
  turn(ctx, rig.head, head);
  rig.ears.forEach((ear, i) => {
    const twitch = gesture(t + 0.36 * i, 2.7 + animal.period * 0.51 + i, 0.14, 0.045, 0.26);
    ctx.save();
    turn(ctx, ear, (i === 0 ? -0.41 : 0.34) * twitch);
    ear.draw(ctx);
    ctx.restore();
  });
  rig.head.draw(ctx);
  ctx.restore();
  rig.neck.draw(ctx);
  ctx.restore();
  rig.body.draw(ctx);
}
