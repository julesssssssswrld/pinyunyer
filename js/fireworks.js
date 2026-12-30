import { trace } from './trace.js';

const MAX_SPARKS = 450;
const COLORS = ['#ff5d8f', '#ffd166', '#6ee7ff', '#b5ff6b', '#c792ff', '#ff9f43', '#ffffff'];

export class Fireworks {
  rockets = [];
  sparks = [];
  wait = 0;
  slow = false;

  get count() {
    return this.sparks.length;
  }

  update(dt, launchPoints, rng = Math.random) {
    const events = [];
    // a tab coming back from the background resumes where it was
    const step = Math.min(dt, 0.05);
    this.wait -= step;
    if (this.wait <= 0 && launchPoints.length) {
      const from = launchPoints[Math.floor(rng() * launchPoints.length)];
      const top = 3 + rng() * Math.max(3, from.y - 17);
      this.rockets.push({ x: from.x, y: from.y, vx: (rng() - 0.5) * 8, top, color: COLORS[Math.floor(rng() * COLORS.length)] }); trace.hit('launch', true); //> launch
      events.push({ type: 'launch' });
      this.wait = this.slow ? 1.6 + rng() : 0.35 + rng() * 0.6;
    }

    this.rockets = this.rockets.filter((rocket) => {
      rocket.y -= 30 * step;
      rocket.x += rocket.vx * step;
      if (rocket.y > rocket.top) return true;
      this.burst(rocket, rng);
      events.push({ type: 'burst', x: rocket.x, y: rocket.y });
      return false;
    });

    this.sparks = this.sparks.filter((spark) => {
      spark.life -= step;
      spark.vx *= 1 - 1.6 * step;
      spark.vy = spark.vy * (1 - 1.6 * step) + 5 * step;
      spark.x += spark.vx * step;
      spark.y += spark.vy * step;
      return spark.life > 0;
    });
    return events;
  }

  burst({ x, y, color }, rng) {
    const size = Math.min((this.slow ? 30 : 70) + Math.floor(rng() * 30), MAX_SPARKS - this.sparks.length);
    const second = COLORS[Math.floor(rng() * COLORS.length)]; trace.hit('burst', true); //> burst
    for (let i = 0; i < size; i++) {
      const angle = (i / size) * Math.PI * 2;
      const speed = i % 3 ? 22 + rng() * 9 : 10 + rng() * 6;
      this.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: (Math.sin(angle) * speed) / 1.9, life: 1.1 + rng() * 0.8, color: i % 3 ? color : second });
    }
  }

  draw(ctx, unit) {
    const tall = unit * 1.9;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const streak = (x, y, vx, vy, width, color, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo((x - vx) * unit, (y - vy) * tall);
      ctx.lineTo(x * unit, y * tall);
      ctx.stroke();
    };
    for (const rocket of this.rockets) streak(rocket.x, rocket.y, 0, -3, unit * 0.5, rocket.color, 0.9);
    for (const spark of this.sparks) {
      streak(spark.x, spark.y, spark.vx * 0.09, spark.vy * 0.09, unit * (0.35 + Math.min(1, spark.life) * 0.55), spark.color, Math.min(1, spark.life * 1.3));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
