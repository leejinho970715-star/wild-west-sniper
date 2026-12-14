import { createAudio } from './audio.js';
import { modes } from './modes.js';

const get = id => document.getElementById(id);
const field = get('field');
const ctx = field.getContext('2d');
const audio = createAudio();
const mode = document.body.dataset.game;
const game = modes[mode];
const storageKey = `arcade-best-${mode}`;
const locale = document.documentElement.lang;
const portrait = matchMedia('(max-width: 700px) and (orientation: portrait)');
const sceneWidth = 960;
const sceneHeight = 540;
let viewLeft = 0;
let down;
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

function fitField() {
  const width = portrait.matches ? game.portraitWidth : sceneWidth;
  viewLeft = (sceneWidth - width) / 2;
  field.width = width;
  field.style.setProperty('--field-ratio', `${width} / ${sceneHeight}`);
  state.bounds = [viewLeft, viewLeft + width];
  down = null;
}

function hud() {
  const labels = [...game.hud(state), ['Best', best]];
  const value = labels.map(([key, n]) => `<span>${key} <b>${typeof n === 'number' ? n.toLocaleString(locale) : n}</b></span>`).join('');
  if (get('hud').innerHTML !== value) get('hud').innerHTML = value;
}

function show(next, heading, summary, button) {
  phase = next;
  document.body.dataset.phase = phase;
  get('overlay').hidden = phase === 'playing';
  const titleHeading = get('heading');
  titleHeading.textContent = heading;
  if (heading === title) titleHeading.setAttribute('lang', 'en');
  else titleHeading.removeAttribute('lang');
  get('summary').textContent = summary;
  get('start').textContent = button;
  audio.playing(phase === 'playing');
}

function start() {
  if (phase !== 'paused') {
    state = game.reset();
    fitField();
    get('notice').hidden = true;
  }
  show('playing', title, description, 'Start game');
  if (portrait.matches) window.scrollTo(0,0);
  audio.unlock();
  audio.effect('ui');
  field.focus({ preventScroll:true });
  hud();
}

function pause() {
  if (phase === 'playing') {
    down = null;
    clearHeld();
    show('paused', 'Paused', '', 'Resume');
    get('start').focus({ preventScroll:true });
  }
}

function finish() {
  clearHeld();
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
const controlIcons = { left:'◀', right:'▶', zoom:'⊕', tag:'◎', bounce:'↑', moveLeft:'◀', moveRight:'▶', boost:'↑', hint:'!', pause:'Ⅱ' };
const controlButtons = [...game.controls, ['pause', 'Paused']].map(([action, name]) =>
  `<button data-action="${action}" type="button"><span aria-hidden="true">${controlIcons[action]}</span>${name}</button>`).join('');
const controls = get('controls');
controls.innerHTML = `<div class="control-keys">${controlButtons}</div><p class="control-hint"><span class="keyboard-hint">${game.hint}</span><span class="touch-hint">${game.touchHint}</span></p>`;
const hintButton = controls.querySelector('[data-action="hint"]');
const held = new Map();
const isHold = action => action === 'moveLeft' || action === 'moveRight' || action === 'boost';
function hold(source, action) {
  if (held.has(source)) return;
  held.set(source,action);
  command(action);
}
function release(source) {
  const action = held.get(source);
  if (!action) return;
  held.delete(source);
  if (![...held.values()].includes(action)) command(`${action}Up`);
}
function clearHeld() {
  for (const source of held.keys()) release(source);
}
controls.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (isHold(action)) {
    if (event.detail === 0) command(`${action}Pulse`);
  } else {
    command(action);
    if (action === 'hint' && state.hintUsed) button.disabled = true;
  }
});
controls.addEventListener('pointerdown',event => {
  const button = event.target.closest('[data-action]');
  if (event.button !== 0 || phase !== 'playing' || !isHold(button?.dataset.action)) return;
  button.setPointerCapture(event.pointerId);
  hold(event.pointerId,button.dataset.action);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  controls.addEventListener(type,event => release(event.pointerId));
}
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
  if (isHold(action)) hold(event.code,action);
  else if (!event.repeat || action.startsWith('pan')) command(action);
});
document.addEventListener('keyup',event => release(event.code));
window.addEventListener('blur',clearHeld);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function point(event) {
  const box = field.getBoundingClientRect();
  const scale = Math.min(box.width / field.width, box.height / sceneHeight);
  const dx = (box.width - field.width * scale) / 2;
  const dy = (box.height - sceneHeight * scale) / 2;
  return { x:viewLeft+(event.clientX-box.left-dx)/scale, y:(event.clientY-box.top-dy)/scale };
}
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
  command(down.moved ? 'swipe' : 'tap',{ ...at, dx:at.x-down.startX, dy:at.y-down.startY, touch:event.pointerType === 'touch' });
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
    if (hintButton) hintButton.disabled = state.hintUsed;
    if (state.ended) finish();
    hud();
  }
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,field.width,sceneHeight);
  ctx.translate(-viewLeft,0);
  game.draw(ctx,state,background,prop,reduced);
  requestAnimationFrame(frame);
}
portrait.addEventListener('change', fitField);
fitField();
hud();
requestAnimationFrame(frame);
