import { trace } from './trace.js';
import { PICTURES } from './cat-data.js';

const FADE = 1.8;
const STRENGTH = 0.5; // cats sit at half opacity, well behind the flower
const HIGH_SHARE = 0.8; // how often a cat aims for the top, where the flower does not hide it

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export class Cats {
  visible = [];
  pictures = [];
  order = [];
  timer = 2;
  still = false;
  max = 0;

  load() {
    PICTURES.forEach((source, i) => {
      const image = new Image();
      image.onload = () => (this.pictures[i] = image);
      image.src = source;
    });
  }

  // keepOut is the band of rows (in pixels) that the countdown or message occupies
  layout(view, keepOut, reduced) {
    this.max = reduced ? 1 : 2;
    this.still = reduced;
    this.view = view;
    this.blocked = { x: view.stageLeft, y: keepOut.top, w: view.stage, h: keepOut.bottom - keepOut.top };
    this.visible = [];
  }

  // the strip near the top that the flower leaves clear: above the countdown, or under the message
  highZone() {
    const { stage, flowerTop, flowerBase } = this.view;
    if (this.blocked.y >= stage * 0.35) return { top: 0, bottom: this.blocked.y };
    const top = this.blocked.y + this.blocked.h;
    return { top, bottom: Math.min(flowerBase, Math.max(flowerTop + stage * 0.2, top + stage * 0.45)) };
  }

  // a random size and place, usually high up and now and then anywhere, so some peek
  // out from behind the flower. Null if nothing free was found.
  place(rng) {
    const { stage, width, flowerBase } = this.view;
    const zone = rng() < HIGH_SHARE ? this.highZone() : { top: 0, bottom: flowerBase };
    const smallest = stage * 0.28;
    const largest = Math.min(stage * 0.68, width, (zone.bottom - zone.top) / 1.1);
    if (largest < smallest) return null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = smallest + rng() * (largest - smallest);
      const h = w * 1.1;
      const box = { x: rng() * (width - w), y: zone.top + rng() * Math.max(0, zone.bottom - zone.top - h), w, h };
      if (!overlaps(box, this.blocked) && !this.visible.some((cat) => overlaps(cat.box, box))) return box;
    }
    return null;
  }

  alpha({ age, life }) {
    return STRENGTH * Math.max(0, Math.min(1, age / FADE, (life - age) / FADE));
  }

  update(dt, rng = Math.random) {
    this.visible.forEach((cat) => (cat.age += dt));
    this.visible = this.visible.filter((cat) => cat.age < cat.life);
    this.timer -= dt;
    if (this.timer > 0 || this.visible.length >= this.max) return;
    // every cat appears once before any repeats
    if (!this.order.length) this.order = PICTURES.map((_, i) => i).sort(() => rng() - 0.5);
    const next = this.order.findIndex((kind) => !this.visible.some((cat) => cat.kind === kind));
    const box = next < 0 ? null : this.place(rng);
    if (!box) {
      this.timer = 0.5;
      return;
    }
    const [kind] = this.order.splice(next, 1);
    this.visible.push({ kind, box, age: 0, life: 7 + rng() * 3 }); trace.hit('cat', true); //> cat
    this.timer = 1 + rng() * 2;
  }

  draw(ctx) {
    for (const cat of this.visible) {
      const picture = this.pictures[cat.kind];
      if (!picture) continue;
      const { x, y, w, h } = cat.box;
      const grow = this.still ? 1 : 0.94 + 0.06 * Math.min(1, cat.age / cat.life);
      const scale = Math.min(w / picture.width, h / picture.height) * grow;
      const width = picture.width * scale;
      const height = picture.height * scale;
      ctx.globalAlpha = this.alpha(cat);
      ctx.drawImage(picture, x + (w - width) / 2, y + (h - height) / 2, width, height);
    }
    ctx.globalAlpha = 1;
  }
}
