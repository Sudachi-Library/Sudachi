// The board (Zest 1.1.0 board.js pattern): on a wide screen (1600 px and up, the owner's 1440p monitor) a right-hand column sits
// beside every tab with what you'd otherwise switch tabs for — tonight's pick, the shelf with +1, the week as rings, what needs
// you, up next, this week's finishes and quick actions — and it leaves out whatever the open tab already shows. Phones never
// see it.
import { h, toast, DAY_NAMES, fmtDate } from './util.js';
import * as M from './media.js';
import * as P from './picks.js';
import * as CZ from './custom.js';
import { ctx, S, up } from './bits.js';
import { coverEl, tierBadge, progressText } from './ui.js';
import { weekRings, needsYou, ringSvg, plusMenu, STEP } from './today-ui.js';
import { finishSheet, logSheet, addSheet } from './item-ui.js';

export const WIDE = '(min-width: 1600px)';
const STEP_L = { show: '+1 ep', anime: '+1 ep', manga: '+1 ch', book: '+10 p', game: '+1 h', album: '+1 track' };
/** Which blocks each tab hides because it shows them already. */
const SKIP = { today: ['next', 'shelf', 'week', 'needs'], review: ['week', 'done'], backlog: [], library: [], more: [] };

const card = (cls, title, ...body) => h('section', { class: `bd-card ${cls}` }, h('div', { class: 'bd-h' }, title), ...body);
function next(res) {
  const p = res.picks[0]; if (!p) return null; const m = S().media[p.id];
  return card('bd-pick', h('span', {}, 'Tonight'), h('span', { class: `daychip d-${res.day.kind}` }, res.day.label),
    h('button', { class: 'bd-next', onClick: () => ctx.openItem(m.id) }, coverEl(m, 'xs'), h('span', { class: 'grow' }, h('b', {}, M.shown(m)), h('span', { class: 'tiny dim' }, `⏱ ${p.label}`)), h('span', { class: 'bd-go', 'aria-hidden': 'true' }, '›')));
}
function shelf() {
  const list = M.nowPlaying(S()).slice(0, 5); if (!list.length) return null;
  return card('bd-shelf', h('span', {}, 'On the shelf'), ...list.map(m => h('div', { class: 'bd-line' }, coverEl(m, 'xs'),
    h('button', { class: 'grow bd-lt', onClick: () => ctx.openItem(m.id) }, h('b', { class: 'small' }, M.shown(m)), h('span', { class: 'tiny dim' }, progressText(m) || M.statusWord(m.kind, m.status))),
    STEP[m.kind] ? h('button', { class: 'btn sm', 'aria-label': `${STEP_L[m.kind]} on ${M.shown(m)}`, onClick: (e) => { const r = M.logProgress(S(), m.id, { n: STEP[m.kind] }); up(() => r.state); if (r.finished) finishSheet(m.id); else ctx.cheer(e.currentTarget); } }, STEP_L[m.kind]) : null)));
}
function week() {
  const { rings, w } = weekRings(S(), new Date());
  return card('bd-week', h('span', {}, 'This week'), h('div', { class: 'bd-rings', role: 'button', tabindex: '0', onClick: () => ctx.go('review') },
    ...rings.map(r => h('div', { class: `wk-ring r-${r.id}` }, ringSvg(r.n / r.of), h('b', {}, String(r.n)), h('span', { class: 'tiny' }, r.label)))), h('div', { class: 'tiny dim' }, M.countLine(w) || 'Nothing logged yet'));
}
function needs() {
  const all = needsYou(S(), new Date()); if (!all.length) return null;
  return card('bd-needs', h('span', {}, 'Needs you'), ...all.slice(0, 3).map(x => h('div', { class: 'bd-line' }, h('span', { class: 'ny-i', 'aria-hidden': 'true' }, x.icon), h('span', { class: 'grow small' }, x.title), h('button', { class: 'btn sm', onClick: x.run }, x.act))),
    all.length > 3 ? h('button', { class: 'btn ghost sm', onClick: () => ctx.go('today') }, `${all.length - 3} more on Today`) : null);
}
function upNext(res) {
  const rest = res.picks.slice(1, 5); if (!rest.length) return null;
  return card('bd-up', h('span', {}, 'Up next'), ...rest.map(p => { const m = S().media[p.id]; return h('button', { class: 'bd-line bd-row', onClick: () => ctx.openItem(m.id) }, coverEl(m, 'xs'), h('span', { class: 'grow' }, h('b', { class: 'small' }, M.shown(m)), h('span', { class: 'tiny dim' }, p.label))); }));
}
function done() {
  const w = M.thisWeek(S(), new Date()); if (!w.finished.length) return null;
  return card('bd-done', h('span', {}, 'Finished this week'), ...w.finished.slice(0, 5).map(m => h('button', { class: 'bd-line bd-row', onClick: () => ctx.openItem(m.id) }, coverEl(m, 'xs'), h('span', { class: 'grow small' }, M.shown(m)), tierBadge(m.finishScore || m.score, { auto: m.auto }))));
}
function actions() {
  const a = (icon, label, fn) => h('button', { class: 'bd-act', onClick: fn }, h('span', { class: 'bd-ai', 'aria-hidden': 'true' }, icon), label);
  return card('bd-acts', h('span', {}, 'Quick'), h('div', { class: 'bd-actgrid' }, a('✚', 'Log', logSheet), a('＋', 'Add', () => addSheet()), a('🧠', 'Brain dump', () => ctx.go('backlog', 'dump')), a('⇣', 'Import', () => ctx.importSheet()), a('📊', 'Review', () => ctx.go('review')), a('⋯', 'Everything', plusMenu)));
}
export function renderBoard(view) {
  const s = S(); if (!Object.keys(s.media || {}).length) return [actions()];
  const res = P.picksFor(s, new Date(), { n: 6, kinds: CZ.visibleKinds(s) }), skip = SKIP[view] || [];
  const blocks = { next: () => next(res), shelf, week, needs, up: () => upNext(res), done, actions };
  return Object.entries(blocks).filter(([id]) => !skip.includes(id)).map(([id, fn]) => { try { return fn(); } catch (e) { console.warn('board', id, e); return null; } }).filter(Boolean);
}
