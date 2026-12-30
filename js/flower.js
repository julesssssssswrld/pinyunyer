import { trace } from './trace.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const BELL_COUNT = 8;
const TIP_BUDS = 2; // the smallest bells at the tip stay closed
const BELL_AT = [0.4, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.98];
const STAGE_DELAYS = [0, 0.5, 1, 1.6];
const STAGE_SIZE = [0, 0.25, 0.42, 0.72, 1];

export function bloomState(seconds) {
  const bells = Array.from({ length: BELL_COUNT }, (_, i) => {
    const age = seconds - 3.8 - i * 0.25;
    const stage = STAGE_DELAYS.filter((delay) => age >= delay).length;
    return i >= BELL_COUNT - TIP_BUDS ? Math.min(stage, 2) : stage;
  });
  return { stem: clamp((seconds - 1) / 3), leaf: clamp((seconds - 0.5) / 3), bells };
}

const bezier = (points, t) => {
  let level = points;
  while (level.length > 1) {
    level = level.slice(1).map((p, i) => [level[i][0] + (p[0] - level[i][0]) * t, level[i][1] + (p[1] - level[i][1]) * t]);
  }
  return level[0];
};

export class Flower {
  layout(view) {
    this.view = view;
    this.base = view.flowerBase;
    this.height = view.flowerBase - view.flowerTop;
    const at = (u, v) => [view.stageLeft + u * view.stage, view.flowerTop + v * this.height];
    this.stem = [at(0.33, 1), at(0.16, 0.4), at(0.42, -0.18), at(0.95, 0.2)];
    this.leaves = [
      { base: at(0.33, 1), tip: at(0.04, 0.26), left: at(-0.06, 0.72), right: at(0.34, 0.56) },
      { base: at(0.34, 1), tip: at(0.96, 0.68), left: at(0.45, 0.58), right: at(0.76, 1.04) },
    ];
    this.state = bloomState(0);
    this.time = null;
    this.hanging = [];
    this.spots = [];
  }

  // sway is a clock in seconds, or null to keep the plant still
  update(seconds, sway) {
    const next = bloomState(seconds);
    next.bells.forEach((stage, i) => {
      if (stage > this.state.bells[i]) {
        this.state.bells[i] = stage; trace.hit('bell-grow', true); //> bell-grow
      }
    });
    this.state = next;
    this.time = sway;
  }

  offset(y) {
    if (this.time === null) return 0;
    const lift = clamp((this.base - y) / this.height);
    return Math.sin(this.time * 1.1) * this.view.stage * 0.012 * lift * lift;
  }

  point(t) {
    const [x, y] = bezier(this.stem, t);
    return [x + this.offset(y), y];
  }

  drawBack(ctx) {
    this.leaves.forEach((leaf) => this.drawLeaf(ctx, leaf));
    this.drawStem(ctx);
  }

  drawStem(ctx) {
    const grown = this.state.stem;
    if (!grown) return;
    const thick = this.view.stage * 0.026;
    ctx.lineCap = 'round';
    let [px, py] = this.point(0);
    for (let i = 1; i <= 40; i++) {
      const t = (i / 40) * grown;
      const [x, y] = this.point(t);
      for (const [width, color, shift] of [[1, '#2f7d2c', 0], [0.5, '#8fe05a', -0.18]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = thick * width * (1 - t * 0.6);
        ctx.beginPath();
        ctx.moveTo(px + thick * shift, py);
        ctx.lineTo(x + thick * shift, y);
        ctx.stroke();
      }
      px = x; py = y; trace.hit('stem'); //> stem
    }
  }

  drawLeaf(ctx, { base, tip, left, right }) {
    const grown = this.state.leaf;
    if (!grown) return;
    // a young leaf is a short narrow spike that widens as it lengthens
    const scale = ([x, y], width = 1) => {
      const along = [base[0] + (tip[0] - base[0]) * 0.5, base[1] + (tip[1] - base[1]) * 0.5];
      const wide = 0.3 + 0.7 * grown * width;
      return [
        base[0] + (along[0] - base[0] + (x - along[0]) * wide) * grown + this.offset(y) * 0.6,
        base[1] + (along[1] - base[1] + (y - along[1]) * wide) * grown,
      ];
    };
    const end = scale(tip);
    const one = scale(left);
    const two = scale(right);
    const middle = [(one[0] + two[0]) / 2, (one[1] + two[1]) / 2];

    const shade = ctx.createLinearGradient(one[0], one[1], two[0], two[1]);
    shade.addColorStop(0, '#1d5a2a');
    shade.addColorStop(0.45, '#4fae3c');
    shade.addColorStop(0.55, '#2b7a30');
    shade.addColorStop(1, '#123d22');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(base[0], base[1]);
    ctx.quadraticCurveTo(one[0], one[1], end[0], end[1]);
    ctx.quadraticCurveTo(two[0], two[1], base[0], base[1]);
    ctx.fill();

    // the midrib and the parallel veins that run the length of the leaf
    ctx.lineWidth = this.view.stage * 0.008;
    for (const [side, color] of [[0, '#c4f28a'], [-0.5, '#86d65c'], [0.5, '#63bd48'], [-0.75, '#3f8f38'], [0.75, '#2f7a35']]) {
      const to = side < 0 ? one : two;
      const bend = Math.abs(side);
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(base[0], base[1]);
      ctx.quadraticCurveTo(middle[0] + (to[0] - middle[0]) * bend, middle[1] + (to[1] - middle[1]) * bend, end[0], end[1]);
      ctx.stroke();
    }
  }

  // where a bell's pedicel leaves the stem, where the bell hangs, and how big it is
  hang(i) {
    const [sx, sy] = this.point(BELL_AT[i]);
    const unit = this.view.stage;
    const size = unit * 0.155 * (i >= BELL_COUNT - TIP_BUDS ? 0.55 : 1 - i * 0.035);
    const drop = unit * (i % 2 ? 0.21 : 0.035);
    return { sx, sy, x: sx + unit * 0.012, y: sy + drop, size };
  }

  drawBells(ctx) {
    this.state.bells.forEach((stage, i) => {
      if (!stage || BELL_AT[i] > this.state.stem) return;
      const { sx, sy, x, y, size } = this.hang(i);
      const swing = this.time === null ? 0 : Math.sin(this.time * 1.7 + i * 0.8) * 0.1;
      ctx.strokeStyle = '#6cc04a';
      ctx.lineWidth = this.view.stage * 0.009;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(x + size * 0.25, sy, x, y);
      ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(swing);
      const s = size * STAGE_SIZE[stage];
      if (stage < 3) this.drawBud(ctx, s * 1.3);
      else this.drawBell(ctx, s, stage === 4 ? 1 : 0.55);
      ctx.restore();
    });
  }

  drawBud(ctx, size) {
    const shade = ctx.createRadialGradient(-size * 0.12, size * 0.3, 0, 0, size * 0.4, size * 0.55);
    shade.addColorStop(0, '#f4ffe8');
    shade.addColorStop(1, '#6faf5a');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.4, size * 0.34, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // a round white cup with curled scallops; "flare" is how far the rim has opened
  drawBell(ctx, s, flare) {
    const rim = 0.82;
    const curl = 0.1 + 0.16 * flare;
    const shade = ctx.createRadialGradient(-s * 0.16, s * 0.36, 0, -s * 0.04, s * 0.45, s * 0.66);
    shade.addColorStop(0, '#ffffff');
    shade.addColorStop(0.35, '#eef9f3');
    shade.addColorStop(0.72, '#a9d0c0');
    shade.addColorStop(1, '#4f7d70');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-s * 0.42, 0, -s * 0.52, s * 0.35, -s * 0.45, s * rim);
    ctx.quadraticCurveTo(-s * (0.5 + curl * 0.6), s * (rim + 0.1), -s * (0.42 + curl), s * (rim + 0.06));
    for (let k = 0; k < 4; k++) {
      const from = -0.45 + k * 0.225;
      ctx.quadraticCurveTo(s * (from + 0.02), s * (rim + 0.26), s * (from + 0.12), s * (rim + 0.12));
      ctx.quadraticCurveTo(s * (from + 0.18), s * rim, s * (from + 0.225), s * (rim + 0.1));
    }
    ctx.quadraticCurveTo(s * (0.5 + curl * 0.6), s * (rim + 0.1), s * 0.45, s * rim);
    ctx.bezierCurveTo(s * 0.52, s * 0.35, s * 0.42, 0, 0, 0);
    // a black edge keeps neighbouring bells apart once they become letters
    ctx.lineWidth = s * 0.13;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000';
    ctx.stroke();
    ctx.fill();
    ctx.strokeStyle = '#7fb3a0';
    ctx.lineWidth = s * 0.05;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.05, s * 0.06);
      ctx.quadraticCurveTo(side * s * 0.24, s * 0.4, side * s * 0.2, s * 0.78);
      ctx.stroke();
    }
    // the shaded mouth and the yellow stamens inside it
    ctx.fillStyle = '#3f6b55';
    ctx.beginPath();
    ctx.ellipse(0, s * (rim + 0.04), s * 0.3 * flare, s * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe36b';
    for (const dx of [-0.12, 0, 0.12]) ctx.fillRect(s * dx - s * 0.035, s * (rim + 0.02), s * 0.07, s * 0.09);
  }

  // where each bell hangs, in units, and the spot a bee clings to just under it
  bells() {
    const { unit } = this.view;
    return this.state.bells.map((stage, i) => {
      const bell = (this.hanging[i] ??= {});
      const { x, y, size } = this.hang(i);
      bell.x = x / unit;
      bell.y = (y + size * 1.05) / (unit * 1.9);
      bell.open = stage === 4;
      return bell;
    });
  }

  perches() {
    if (this.state.leaf < 1) return [];
    const { unit } = this.view;
    let n = 0;
    for (const { base, tip, left, right } of this.leaves) {
      for (const t of [0.5, 0.8]) {
        const middle = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
        const [x, y] = bezier([base, middle, tip], t);
        const spot = (this.spots[n++] ??= {});
        spot.x = (x + this.offset(y) * 0.6) / unit;
        spot.y = (y - unit) / (unit * 1.9);
      }
    }
    return this.spots;
  }
}
