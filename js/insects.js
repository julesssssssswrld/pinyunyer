import { trace } from './trace.js';

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const between = (a, b, rng) => a + rng() * (b - a);
const WING_COLORS = ['#ff9a3c', '#62c6ff'];

export class Insects {
  bees = [];
  butterflies = [];

  reset(screen, reduced, rng = Math.random) {
    this.cols = screen.cols;
    this.rows = screen.rows;
    this.speed = reduced ? 0.6 : 1;
    this.time = 0;
    this.bees = Array.from({ length: reduced ? 1 : 3 }, (_, i) => ({ state: 'away', wait: 4 + i * 3 + rng(), x: -5, y: 10, visits: 0, pollen: 0, target: null, phase: rng() * 7 }));
    this.butterflies = Array.from({ length: reduced ? 1 : 2 }, (_, i) => ({ state: 'away', wait: 2 + i * 6 + rng(), x: -8, y: 20, target: null, phase: rng() * 7, color: WING_COLORS[i] }));
  }

  offscreen(rng) {
    return { x: rng() < 0.5 ? -8 : this.cols + 8, y: between(4, this.rows * 0.7, rng) };
  }

  anywhere(rng) {
    return { x: between(3, this.cols - 4, rng), y: between(this.rows * 0.2, this.rows * 0.75, rng) };
  }

  scatter() {
    for (const insect of [...this.bees, ...this.butterflies]) {
      if (insect.state === 'away') continue;
      insect.state = 'flee';
      insect.target = { x: insect.x < this.cols / 2 ? -10 : this.cols + 10, y: insect.y - 8 };
    }
  }

  // returns true on arrival
  move(insect, dt, speed, wobble) {
    const dx = insect.target.x - insect.x;
    const dy = (insect.target.y - insect.y) * 1.9;
    const distance = Math.hypot(dx, dy);
    const step = speed * this.speed * dt;
    insect.facing = dx < 0 ? -1 : 1;
    if (distance <= step + 0.3) {
      insect.x = insect.target.x;
      insect.y = insect.target.y;
      return true;
    }
    const near = Math.min(1, distance / 8);
    insect.x += (dx / distance) * step + Math.cos(this.time * 7 + insect.phase) * wobble * near * dt;
    insect.y += ((dy / distance) * step + Math.sin(this.time * 11 + insect.phase) * wobble * near * dt) / 1.9;
    return false;
  }

  enter(insect, rng) {
    Object.assign(insect, this.offscreen(rng));
  }

  update(dt, flower, rng = Math.random) {
    this.time += dt;
    const open = flower.bells().filter((bell) => bell.open);
    this.bees.forEach((bee) => this.updateBee(bee, dt, open, rng));
    const perches = flower.perches();
    this.butterflies.forEach((b) => this.updateButterfly(b, dt, perches, rng));
  }

  updateBee(bee, dt, open, rng) {
    if (bee.state === 'away') {
      bee.wait -= dt;
      if (bee.wait > 0) return;
      this.enter(bee, rng);
      Object.assign(bee, { state: 'wander', visits: 0, pollen: 0, planned: 2 + Math.floor(rng() * 3), target: this.anywhere(rng) });
    } else if (bee.state === 'wander') {
      const arrived = this.move(bee, dt, 11, 9);
      const bell = open.length && rng() < dt * 1.5 ? pick(open, rng) : null;
      if (bell) {
        bee.state = 'fly';
        bee.target = bell;
      } else if (arrived) bee.target = this.anywhere(rng);
    } else if (bee.state === 'fly') {
      if (this.move(bee, dt, 12, 7)) {
        bee.state = 'cling'; bee.clingLeft = between(1, 3, rng); trace.hit('bee-cling', true); //> bee-cling
      }
    } else if (bee.state === 'cling') {
      bee.x = bee.target.x + Math.sin(this.time * 45) * 0.15;
      bee.y = bee.target.y;
      bee.clingLeft -= dt;
      if (bee.clingLeft > 0) return;
      bee.visits++; bee.pollen = bee.visits; trace.hit('pollen', true); //> pollen
      const others = open.filter((bell) => bell !== bee.target);
      if (bee.visits >= bee.planned || !others.length) {
        bee.state = 'leave';
        bee.target = this.offscreen(rng);
      } else {
        bee.state = 'fly';
        bee.target = pick(others, rng);
      }
    } else if (this.move(bee, dt, bee.state === 'flee' ? 30 : 12, 7)) {
      bee.wait = bee.state === 'flee' ? between(6, 9, rng) : between(3, 8, rng);
      bee.state = 'away';
    }
  }

  updateButterfly(b, dt, perches, rng) {
    if (b.state === 'away') {
      b.wait -= dt;
      if (b.wait > 0) return;
      this.enter(b, rng);
      b.state = 'wander';
      b.target = this.anywhere(rng);
      b.stops = 1 + Math.floor(rng() * 2);
    } else if (b.state === 'wander') {
      if (!this.move(b, dt, 6, 16)) return;
      if (perches.length && b.stops > 0 && rng() < 0.6) {
        b.state = 'fly';
        b.target = pick(perches, rng);
      } else if (b.stops <= 0) {
        b.state = 'leave';
        b.target = this.offscreen(rng);
      } else b.target = this.anywhere(rng);
    } else if (b.state === 'fly') {
      if (this.move(b, dt, 6, 12)) {
        b.state = 'perch'; b.rest = between(4, 7, rng); trace.hit('butterfly-land', true); //> butterfly-land
      }
    } else if (b.state === 'perch') {
      b.x = b.target.x;
      b.y = b.target.y;
      b.rest -= dt;
      if (b.rest > 0) return;
      b.stops--;
      b.state = 'wander';
      b.target = this.anywhere(rng);
    } else if (this.move(b, dt, b.state === 'flee' ? 24 : 8, 14)) {
      b.wait = b.state === 'flee' ? between(6, 10, rng) : between(5, 12, rng);
      b.state = 'away';
    }
  }

  draw(ctx, unit) {
    for (const b of this.butterflies) {
      if (b.state === 'away') continue;
      // slow open and close at rest, quick irregular flaps in the air
      const beat = b.state === 'perch' ? this.time * 2.4 : this.time * 13 + Math.sin(this.time * 3 + b.phase) * 2;
      ctx.save();
      ctx.translate(b.x * unit, b.y * unit * 1.9);
      drawButterfly(ctx, unit * 4.8, 0.15 + 0.85 * Math.abs(Math.cos(beat / 2)), b.color);
      ctx.restore();
    }
    for (const bee of this.bees) {
      if (bee.state === 'away') continue;
      ctx.save();
      ctx.translate(bee.x * unit, bee.y * unit * 1.9);
      ctx.scale(bee.facing < 0 ? -1 : 1, 1);
      drawBee(ctx, unit * 3, Math.sin(this.time * 70), bee.pollen);
      ctx.restore();
    }
  }
}

function oval(ctx, x, y, rx, ry, color, turn = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

// seen from the side, facing right
function drawBee(ctx, s, wing, pollen) {
  oval(ctx, -s * 0.35, -s * (0.75 + wing * 0.25), s * 0.32, s * 0.6, 'rgba(200, 235, 255, 0.65)', -0.6 - wing * 0.3);
  oval(ctx, s * 0.15, -s * (0.8 + wing * 0.25), s * 0.28, s * 0.55, 'rgba(225, 245, 255, 0.75)', 0.35 + wing * 0.3);
  oval(ctx, -s * 0.45, s * 0.05, s * 0.75, s * 0.55, '#ffc928', -0.15);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-s * 0.45, s * 0.05, s * 0.75, s * 0.55, -0.15, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#4a2c0a';
  for (const x of [-0.95, -0.5, -0.05]) ctx.fillRect(s * x, -s, s * 0.18, s * 2);
  ctx.restore();
  oval(ctx, s * 0.35, -s * 0.1, s * 0.4, s * 0.4, '#d98e12');
  oval(ctx, s * 0.82, -s * 0.02, s * 0.3, s * 0.32, '#8a6a3a');
  oval(ctx, s * 0.92, -s * 0.1, s * 0.09, s * 0.11, '#ffffff');
  if (pollen) oval(ctx, -s * 0.05, s * 0.65, s * (0.08 + 0.07 * Math.min(pollen, 4)), s * (0.08 + 0.06 * Math.min(pollen, 4)), '#ff7a12');
}

// seen from above; "open" squeezes the wings as they rise
function drawButterfly(ctx, s, open, color) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * open, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 0.25, -s * 1.1, s * 1.25, -s * 0.95, s * 1.05, -s * 0.25);
    ctx.quadraticCurveTo(s * 0.8, s * 0.1, 0, s * 0.05);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, s * 0.05);
    ctx.bezierCurveTo(s * 0.9, s * 0.05, s * 0.95, s * 0.8, s * 0.4, s * 0.8);
    ctx.quadraticCurveTo(s * 0.1, s * 0.6, 0, s * 0.1);
    ctx.fill();
    oval(ctx, s * 0.68, -s * 0.42, s * 0.2, s * 0.17, '#fff4c2');
    oval(ctx, s * 0.45, s * 0.42, s * 0.13, s * 0.13, '#3a1c10');
    ctx.restore();
  }
  oval(ctx, 0, s * 0.05, s * 0.09, s * 0.55, '#c9a27a');
}
