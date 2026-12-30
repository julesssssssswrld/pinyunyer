import { Screen } from './screen.js';
import { targetTime, formatCountdown } from './time.js';
import { Flower } from './flower.js';
import { Insects } from './insects.js';
import { Cats } from './cats.js';
import { Fireworks } from './fireworks.js';
import { Sound } from './audio.js';
import { trace, lineFade } from './trace.js';

const MESSAGE = ['HAPPY', 'NEW', 'YEAR', 'TWIN!'];
const MESSAGE_COLORS = ['#ffd166', '#ff6b9d', '#6ee7ff', '#b5ff6b'];
const SIGNATURE = '- julesssssssswrld';

const canvas = document.getElementById('scene');
const button = document.getElementById('sound');
const description = document.getElementById('text');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const screen = new Screen(canvas);
const flower = new Flower();
const insects = new Insects();
const cats = new Cats();
const fireworks = new Fireworks();
const sound = new Sound();
fireworks.slow = reduced;

const target = targetTime(location.search, Date.now());
const lateVisit = Date.now() >= target;
let newYear = lateVisit;
let bloom = 0;
let clock = 0;
let last = 0;
let described = '';

function layout() {
  screen.resize();
  flower.layout(screen.view);
  insects.reset(screen.view, reduced);
  layoutCats();
  fireworks.rockets = [];
  fireworks.sparks = [];
}

// cats keep clear of the countdown, or of the message once it is up
function layoutCats() {
  const { view } = screen;
  const band = newYear
    ? { top: 0, bottom: view.messageTop + view.lineHeight * 4 }
    : { top: view.countdownTop, bottom: view.countdownBottom };
  cats.layout(view, band, reduced);
}

function drawCountdown(art, text) {
  const { stageLeft, stage, countdownY } = screen.view;
  art.textAlign = 'center';
  art.textBaseline = 'middle';
  art.font = '900 100px ui-monospace, Menlo, Consolas, monospace';
  const size = (100 * stage * 0.94) / art.measureText(text).width;
  art.font = `900 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  art.fillStyle = '#3fae78';
  art.fillText(text, stageLeft + stage / 2, countdownY);
}

function drawMessage(art) {
  const { stageLeft, stage, messageTop, lineHeight } = screen.view;
  const x = stageLeft + stage / 2;
  art.textAlign = 'center';
  art.textBaseline = 'middle';
  art.font = `900 ${lineHeight * 1.02}px "Arial Black", Roboto, system-ui, sans-serif`;
  art.lineJoin = 'round';
  art.strokeStyle = '#000';
  art.lineWidth = lineHeight * 0.22;
  MESSAGE.forEach((word, i) => {
    const y = messageTop + lineHeight * (i + 0.5);
    art.strokeText(word, x, y, stage * 0.94);
    art.fillStyle = MESSAGE_COLORS[i];
    art.fillText(word, x, y, stage * 0.94);
  });
}

function describe(remaining) {
  const minutes = Math.ceil(remaining / 60000);
  const text = newYear
    ? `Happy New Year Twin! ${SIGNATURE}`
    : `${Math.floor(minutes / 60)} hours ${minutes % 60} minutes until 1 January 2027 ${SIGNATURE}`;
  if (text !== described) description.textContent = described = text;
}

function frame(now) {
  const dt = Math.min((now - (last || now)) / 1000, 0.05);
  last = now;
  clock += dt;
  bloom += dt * (lateVisit ? 2 : 1);
  const remaining = target - Date.now();
  if (!newYear && remaining <= 0) {
    newYear = true; trace.hit('midnight', true); //> midnight
    insects.scatter();
    layoutCats();
  }

  flower.update(bloom, reduced ? null : clock);
  insects.update(dt, flower);
  cats.update(dt);
  if (newYear) {
    const open = bloom >= 6.5 ? flower.bells().filter((bell) => bell.open) : [];
    for (const event of fireworks.update(dt, open)) {
      if (event.type === 'launch') sound.launch();
      else sound.burst();
    }
  }
  sound.tick(newYear);

  const art = screen.begin(); trace.hit('frame'); //> frame
  if (!newYear) {
    const text = formatCountdown(remaining).replaceAll(' ', ''); trace.hit('countdown'); //> countdown
    drawCountdown(art, text);
  }
  cats.draw(art);
  flower.drawBack(art);
  flower.drawBells(art);
  const { unit, width, height } = screen.view;
  insects.draw(art, unit);
  if (newYear) drawMessage(art);
  fireworks.draw(art, unit);
  screen.render();

  screen.label(SIGNATURE, width / 2, height - 80, 15, '#f2f2f2', 'center');
  trace.tick(now);
  const fits = Math.floor((width - 16) / 6);
  trace.lines().forEach((line, i, lines) => {
    const fade = lineFade(i, lines.length);
    screen.label(`> ${line}`.slice(0, fits), 8, height - 10 - (lines.length - 1 - i) * 13, 10, `rgba(61, 255, 122, ${fade})`);
  });

  describe(remaining);
  requestAnimationFrame(frame);
}

// phones only allow sound after a tap; iPhones need the listener on the tapped element itself
function onTap(event) {
  if (!sound.ready) sound.unlock();
  else if (event.currentTarget === button) sound.toggle();
  else if (sound.on) sound.context.resume();
  button.setAttribute('aria-pressed', String(sound.on));
}
canvas.addEventListener('click', onTap);
button.addEventListener('click', onTap);

layout();
cats.load();
new ResizeObserver(() => {
  const { clientWidth, clientHeight } = canvas;
  if (Math.round(clientWidth * screen.dpr) !== canvas.width || Math.round(clientHeight * screen.dpr) !== canvas.height) layout();
}).observe(canvas);
trace.load(['main.js', 'flower.js', 'insects.js', 'cats.js', 'fireworks.js', 'audio.js']);
requestAnimationFrame(frame);
