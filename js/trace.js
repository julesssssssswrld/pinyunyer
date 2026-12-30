const INTERVAL = 150;

// older lines, higher up, are fainter
export const lineFade = (index, count) => ((index + 1) / count) ** 1.6;

// A source line ending in "//> tag" can be shown in the code strip.
export function parseTags(file, source) {
  const tags = new Map();
  source.split('\n').forEach((line, i) => {
    const match = line.match(/\/\/> ([\w-]+)\s*$/);
    if (!match) return;
    const text = line.slice(0, match.index).replace(/\s*trace\.hit\([^)]*\);/, '').trim();
    tags.set(match[1], { file, line: i + 1, text });
  });
  return tags;
}

export class Trace {
  tags = new Map();
  log = [];
  events = [];
  routine = new Set();
  last = -Infinity;

  add(tags) {
    for (const [tag, info] of tags) this.tags.set(tag, info);
  }

  async load(files) {
    await Promise.all(files.map(async (file) => {
      try {
        const response = await fetch(new URL(file, import.meta.url));
        if (response.ok) this.add(parseTags(file, await response.text()));
      } catch {
        // the code strip stays empty for this file
      }
    }));
  }

  // events are one-off moments; the rest are steps that run over and over
  hit(tag, event = false) {
    if (!event) this.routine.add(tag);
    else if (this.events.length < 6 && !this.events.includes(tag)) this.events.push(tag);
  }

  tick(now) {
    if (now - this.last < INTERVAL) return;
    let tag = this.events.shift();
    if (!tag) {
      tag = this.routine.values().next().value;
      this.routine.delete(tag);
    }
    const info = this.tags.get(tag);
    if (!info) return;
    this.last = now;
    this.log.push(`${info.file}:${info.line}  ${info.text}`);
    if (this.log.length > 5) this.log.shift();
  }

  lines() {
    return this.log;
  }
}

export const trace = new Trace();
