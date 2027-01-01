// Draws every valley's track as an SVG page, to see a layout without the game.
// Usage: node games/branch-line/tools/draw.mjs out.html
import { writeFileSync } from 'node:fs';
import { loadRules } from '../../../shared/tools/rules.mjs';
const { VALLEYS, Line } = loadRules(import.meta.url, '../../../shared/basics.js', '../../../shared/random.js', '../valleys.js', '../sim.js');
const page = VALLEYS.map(v => {
  const line = new Line(v), dot = (x, y, fill, text) => `<circle cx="${x}" cy="${y}" r=".32" fill="${fill}"/><text x="${x + 0.3}" y="${y - 0.35}" font-size=".6">${text}</text>`;
  return `<h3>${v.name}</h3><svg width="900" viewBox="0 0 28 15" style="background:#eee">${line.edges.map(e => `<polyline points="${e.pts.map(p => p.map(n => n.toFixed(2)).join()).join(' ')}" fill="none" stroke="#345" stroke-width=".25"/>`).join('')}${line.places.map(p => dot(p.x, p.y, 'teal', p.id)).join('')}${line.controls.map(c => dot(c.x, c.y, c.type === 'signal' ? 'red' : 'orange', c.type === 'signal' ? '' : c.node.id)).join('')}${line.crossings.map(c => dot(c.x, c.y, 'magenta', '')).join('')}</svg>`;
});
writeFileSync(process.argv[2], `<!DOCTYPE html><meta charset="utf-8"><body style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font:12px sans-serif">${page.map(p => `<div>${p}</div>`).join('')}`);
