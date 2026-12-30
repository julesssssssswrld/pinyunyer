const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", monospace';

// letters from faint to solid; two per level so flat areas still have texture
const RAMP = [
  ['.', "'"], [':', ';'], ['-', '~'], ['=', '!'], ['+', '?'], ['*', 'r'],
  ['o', 'c'], ['x', 'z'], ['O', '0'], ['#', 'k'], ['%', '&'], ['@', 'M'],
];
const DARKEST = 14; // picture brightness below this stays black
const TINT = 0.32; // how much of the picture's colour glows behind each letter

const levelFor = (level) => Math.min(RAMP.length - 1, Math.floor(level * RAMP.length));
const variant = (x, y) => (x * 7 + y * 13) % 5 > 2 ? 1 : 0;

export function glyphFor(level, x, y) {
  return level < DARKEST / 255 ? ' ' : RAMP[levelFor(level)][variant(x, y)];
}

// sizes in device pixels
export function asciiGrid(width, height) {
  const cellW = Math.max(4, Math.floor(Math.min(width / 100, height / (120 * 1.75))));
  const cellH = Math.round(cellW * 1.75);
  return { cellW, cellH, cols: Math.floor(width / cellW), rows: Math.floor(height / cellH) };
}

function countdownBand(stage, flowerTop) {
  const size = stage * 0.19;
  const countdownY = flowerTop - size * 0.85;
  return { countdownY, countdownTop: countdownY - size * 0.45, countdownBottom: countdownY + size * 0.45 };
}

// Where things go, in CSS pixels. "unit" is the step the insects and fireworks move in:
// the stage is 50 units wide and a unit is 1.9 times as tall as it is wide.
export function viewFor(width, height) {
  const stage = Math.min(width, height * 0.56);
  const unit = stage / 50;
  const messageTop = Math.min(56, height * 0.07);
  const lineHeight = Math.min(stage * 0.2, height * 0.072);
  return {
    width,
    height,
    stage,
    stageLeft: (width - stage) / 2,
    unit,
    cols: width / unit,
    rows: height / (unit * 1.9),
    messageTop,
    lineHeight,
    flowerTop: height * 0.36,
    flowerBase: height - 96,
    ...countdownBand(stage, height * 0.36),
  };
}

// The scene is painted onto a small picture, one pixel per letter, then shown as letters.
export class Screen {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.picture = document.createElement('canvas');
    this.art = this.picture.getContext('2d', { willReadFrequently: true });
    this.resize();
  }

  resize() {
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.view = viewFor(width, height);
    this.grid = asciiGrid(this.canvas.width, this.canvas.height);
    this.picture.width = this.grid.cols;
    this.picture.height = this.grid.rows;
    this.frame = this.ctx.createImageData(this.canvas.width, this.canvas.height);
    this.pixels = new Uint32Array(this.frame.data.buffer);
    this.masks = this.buildMasks();
  }

  // the coverage of each letter inside one cell, as [offset, alpha] pairs
  buildMasks() {
    const { cellW, cellH } = this.grid;
    const stride = this.canvas.width;
    const cell = document.createElement('canvas');
    cell.width = cellW;
    cell.height = cellH;
    const ctx = cell.getContext('2d', { willReadFrequently: true });
    ctx.font = `bold ${Math.round(cellH * 0.98)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    return RAMP.map((pair) => pair.map((char) => {
      ctx.clearRect(0, 0, cellW, cellH);
      ctx.fillText(char, cellW / 2, cellH / 2);
      const alpha = ctx.getImageData(0, 0, cellW, cellH).data;
      const offsets = [];
      const alphas = [];
      for (let i = 0; i < cellW * cellH; i++) {
        const a = alpha[i * 4 + 3];
        if (a < 24) continue;
        offsets.push(Math.floor(i / cellW) * stride + (i % cellW));
        alphas.push(Math.min(255, Math.round(a * 1.25)));
      }
      return { offsets: Int32Array.from(offsets), alphas: Uint8Array.from(alphas) };
    }));
  }

  // clears the picture and returns it, ready to be painted in CSS pixels
  begin() {
    const { art } = this;
    art.setTransform(1, 0, 0, 1, 0, 0);
    art.globalCompositeOperation = 'source-over';
    art.globalAlpha = 1;
    art.fillStyle = '#000';
    art.fillRect(0, 0, this.picture.width, this.picture.height);
    art.setTransform(this.dpr / this.grid.cellW, 0, 0, this.dpr / this.grid.cellH, 0, 0);
    return art;
  }

  render() {
    const { cellW, cellH, cols, rows } = this.grid;
    const { pixels, masks } = this;
    const stride = this.canvas.width;
    const data = this.art.getImageData(0, 0, cols, rows).data;
    pixels.fill(0xff000000);
    for (let y = 0, i = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++, i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = r > g ? (r > b ? r : b) : g > b ? g : b;
        if (max < DARKEST) continue;
        // the letter's weight carries the shade, so its colour is lifted towards full strength
        const gain = 1 + (255 / max - 1) * 0.4;
        const cr = r * gain;
        const cg = g * gain;
        const cb = b * gain;
        const mask = masks[levelFor(max / 255)][variant(x, y)];
        const origin = y * cellH * stride + x * cellW;
        const br = (r * TINT) | 0;
        const bg = (g * TINT) | 0;
        const bb = (b * TINT) | 0;
        const back = 0xff000000 | (bb << 16) | (bg << 8) | br;
        for (let start = origin, end = origin + cellH * stride; start < end; start += stride) {
          for (let p = start, stop = start + cellW; p < stop; p++) pixels[p] = back;
        }
        const { offsets, alphas } = mask;
        for (let p = 0; p < offsets.length; p++) {
          const a = alphas[p];
          const pr = br + (((cr - br) * a) >> 8);
          const pg = bg + (((cg - bg) * a) >> 8);
          const pb = bb + (((cb - bb) * a) >> 8);
          pixels[origin + offsets[p]] = 0xff000000 | (pb << 16) | (pg << 8) | pr;
        }
      }
    }
    this.ctx.putImageData(this.frame, 0, 0);
  }

  // small readable text drawn over the picture, in CSS pixels
  label(text, x, y, size, color, align = 'left') {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
