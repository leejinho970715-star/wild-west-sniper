export function createAudio() {
  const melody = [196, 247, 294, 392, 220, 262, 330, 440, 185, 220, 294, 370, 196, 247, 294, 330];
  let context;
  let output;
  let muted = false;
  let playing = false;
  let timer;
  let next = 0;
  let beat = 0;

  function tone(from, to, duration, volume, kind, time = context.currentTime) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = kind;
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    gain.gain.setValueAtTime(.001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + .012);
    gain.gain.exponentialRampToValueAtTime(.001, time + duration);
    oscillator.connect(gain).connect(output);
    oscillator.start(time);
    oscillator.stop(time + duration + .01);
  }

  function schedule() {
    if (muted || document.hidden || context?.state !== 'running') return;
    const step = playing ? .15 : .23;
    next = Math.max(next, context.currentTime + .01);
    while (next < context.currentTime + .17) {
      const note = melody[beat % melody.length];
      tone(note * 2, note * 2, step * 1.17, .035, 'triangle', next);
      if (beat % 4 === 0) tone(note / 2, note / 2, .24, .085, 'sine', next);
      if (playing && beat % 2 === 1) tone(150, 55, .095, .07, 'sine', next);
      next += step;
      beat += 1;
    }
  }

  function syncGain() {
    if (output) output.gain.setTargetAtTime(muted || document.hidden ? 0 : .58, context.currentTime, .03);
  }
  function unlock() {
    if (muted || document.hidden) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        context = new Audio();
        output = context.createGain();
        output.connect(context.destination);
        syncGain();
      }
      timer ??= window.setInterval(schedule, 80);
      if (context.state !== 'running') void context.resume().then(schedule).catch(() => {});
    } catch { /* Gameplay is available without audio. */ }
  }
  document.addEventListener('visibilitychange', syncGain);
  window.addEventListener('pagehide', () => { window.clearInterval(timer); timer = null; });
  window.addEventListener('pageshow', () => { if (context) unlock(); });

  return {
    unlock,
    playing(active) { playing = active; },
    mute(value) { muted = value; syncGain(); if (!muted) unlock(); },
    effect(kind) {
      if (muted || !context || context.state === 'closed') return;
      if (kind === 'hedgehog') tone(320, 700, .19, .16, 'triangle');
      else if (kind === 'gold') [523, 659, 784].forEach((note, i) => tone(note, note, .23, .13, 'triangle', context.currentTime + i * .075));
      else if (kind === 'mushroom') tone(220, 73, .29, .13, 'square');
      else if (kind === 'empty') tone(180, 90, .13, .09, 'triangle');
      else if (kind === 'finish') [660, 523, 392].forEach((note, i) => tone(note, note, .3, .13, 'triangle', context.currentTime + i * .1));
      else tone(390, 610, .12, .1, 'triangle');
    },
  };
}
