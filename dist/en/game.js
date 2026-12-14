import { createAudio } from './audio.js';
import { modes } from './modes.js';

const get = id => document.getElementById(id);
const field = get('field');
const ctx = field.getContext('2d');
const audio = createAudio();
const game = modes[document.body.dataset.game];
const storageKey = `arcade-best-${document.body.dataset.game}`;
const locale = document.documentElement.lang;
const background = new Image();
const prop = new Image();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
background.src = './art/stage.jpg';
if (game.prop) prop.src = `./art/${game.prop}`;
const title = get('heading').textContent;
const description = get('summary').textContent;
const guide = get('guide');
let state = game.reset();
let phase = 'intro';
let last = 0;
let best = 0;
let muted = false;
let timer;
try { best = Number(localStorage.getItem(storageKey)) || 0; } catch {}

function hud() {
  const labels = [...game.hud(state), ['Best', best]];
  const value = labels.map(([key, n]) => `<span>${key} <b>${typeof n === 'number' ? n.toLocaleString(locale) : n}</b></span>`).join('');
  if (get('hud').innerHTML !== value) get('hud').innerHTML = value;
}

function show(next, heading, summary, button) {
  phase = next;
  get('overlay').hidden = phase === 'playing';
  get('heading').textContent = heading;
  get('summary').textContent = summary;
  get('start').textContent = button;
  audio.playing(phase === 'playing');
}

function start() {
  if (phase !== 'paused') {
    state = game.reset();
    get('notice').hidden = true;
  }
  show('playing', title, description, 'Start game');
  audio.unlock();
  audio.effect('ui');
  field.focus({ preventScroll:true });
  hud();
}

function pause() {
  if (phase === 'playing') show('paused', 'Paused', game.help, 'Resume');
}

function finish() {
  if (state.score > best) {
    best = state.score;
    try { localStorage.setItem(storageKey, String(best)); } catch {}
  }
  audio.effect('finish');
  const score = state.score.toLocaleString(locale);
  show('ended', state.won ? 'All stages cleared!' : 'Game over', `Final score ${score}`, 'Play again');
  get('start').focus({ preventScroll:true });
}

function notify(message, sound = 'ui') {
  audio.effect(sound);
  if (!message) return;
  get('notice').textContent = message;
  get('notice').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { get('notice').hidden = true; }, 1100);
}

function command(action, point) {
  if (action === 'pause') { pause(); return; }
  if (phase === 'playing' && !guide.open) game.input(state, action, point, notify);
}

get('instructions').textContent = game.help;
get('controls').innerHTML = `<span>${game.hint}</span>` + [...game.controls, ['pause', 'Paused']].map(([action, name]) => `<button data-action="${action}" type="button">${name}</button>`).join('');
get('controls').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (button) command(button.dataset.action);
});
get('start').addEventListener('click', start);
get('guide-button').addEventListener('click', () => { pause(); guide.showModal(); });
get('sound').addEventListener('click', () => {
  muted = !muted;
  audio.mute(muted);
  get('sound').setAttribute('aria-pressed', String(muted));
  get('sound').textContent = muted ? 'Sound off' : 'Sound on';
});
document.addEventListener('click', event => { if (event.isTrusted) audio.unlock(); }, true);
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || guide.open) return;
  if (event.isTrusted) audio.unlock();
  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (phase === 'paused') start();
    else pause();
    return;
  }
  const action = game.keys[event.code];
  if (phase !== 'playing' || !action || (event.code === 'Space' && event.target.closest('button'))) return;
  event.preventDefault();
  if (!event.repeat || action.startsWith('pan')) command(action);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function point(event) {
  const box = field.getBoundingClientRect();
  const scale = Math.min(box.width / 960, box.height / 540);
  const dx = (box.width - 960 * scale) / 2;
  const dy = (box.height - 540 * scale) / 2;
  return { x:(event.clientX-box.left-dx)/scale, y:(event.clientY-box.top-dy)/scale };
}
let down;
field.addEventListener('pointerdown', event => {
  if (event.button !== 0 || down || phase !== 'playing') return;
  const at = point(event);
  down = { ...at, id:event.pointerId, moved:false, startX:at.x, startY:at.y };
  field.setPointerCapture(event.pointerId);
  command('down', at);
});
field.addEventListener('pointermove', event => {
  const at = point(event);
  if (down?.id === event.pointerId) {
    if (Math.hypot(at.x-down.startX, at.y-down.startY) >= 10) down.moved = true;
    if (down.moved) command('drag', { x:at.x, y:at.y, dx:at.x-down.x, dy:at.y-down.y });
    Object.assign(down,at);
  } else if (event.pointerType === 'mouse') command('hover',at);
});
field.addEventListener('pointerup', event => {
  if (down?.id !== event.pointerId) return;
  const at = point(event);
  command(down.moved ? 'swipe' : 'tap',{ ...at, dx:at.x-down.startX, dy:at.y-down.startY });
  down = null;
});
for (const event of ['pointercancel','lostpointercapture']) field.addEventListener(event,()=>{down=null;});
field.addEventListener('wheel',event => {
  if (phase !== 'playing' || !game.keys.KeyZ) return;
  event.preventDefault();
  command('zoom',point(event));
},{passive:false});

function frame(now) {
  const dt = last ? Math.min(.05,(now-last)/1000) : 0;
  last = now;
  if (phase === 'playing') {
    game.update(state,dt,notify);
    if (state.ended) finish();
    hud();
  }
  ctx.clearRect(0,0,960,540);
  game.draw(ctx,state,background,prop,reduced);
  requestAnimationFrame(frame);
}
hud();
requestAnimationFrame(frame);
