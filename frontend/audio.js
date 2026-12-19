'use strict';

// Unlock on a gesture, but keep the login screen silent until the save is ready.
const gameAudio = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  const preference = 'fengjia.sound';
  let enabled = true, entered = false, ctx, master, noise, wind, waves, rainBed, rainLevel = 0;
  const streams = [];
  let lastStep = -1, lastHit = -1, nextMix = 0;
  try { enabled = localStorage.getItem(preference) !== 'off'; } catch {}

  let scoreEnabled = true, inNight = () => false, scoreBus, echo;
  try { scoreEnabled = localStorage.getItem('fj-score') !== 'off'; } catch {}

  // Six eighth notes per bar. Bass, open fifths and the three chime notes E, A, C#.
  const chords = {
    A: [-12,-5,0,4], D: [-7,0,5,9], E: [-5,2,7,11], F: [-15,-8,-3,0],
    B: [-10,-3,2,5], C: [-8,-1,4,7]
  };
  const harmony = 'ADFEDAEE' + 'FDACBDEE' + 'ADFEDAEA' + 'DCEFDEAA';
  const tune = [
    [7,,,12,,16],[14,,12,9],[4,,7,9,,12],[11],
    [9,,,12,,14],[16,,19,16,,12],[14,,11,7,,9],[11],
    [16,,,19,,21],[21,,19,16,,14],[12,,16,19],[16,,14,11],
    [9,,14,17,,16],[14,,,12,,9],[11,,14,19,,16],[14],
    [7,,9,12,,16],[14,,12,9,,7],[4,,7,9,,12],[11,,7,4],
    [5,,9,12,,14],[16,,19,16,,12],[11,,14,7,,9],[12],
    [21,,19,14,,12],[16,,14,11,,7],[11,,14,19],[16,,12,9],
    [5,,,9,,12],[14,,11,7,,11],[12], []
  ];
  let beat = 0, nextBeat = 0, sounding = false;
  function instrument(pitch, at, level, length, attack) {
    const hz = 220 * 2 ** (pitch / 12);
    for (const ratio of [1, 2.002, 3.006]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = hz * ratio;
      play(osc, osc, at, length / Math.sqrt(ratio), level / (ratio * ratio), attack, scoreBus);
    }
  }
  function scheduleScore() {
    const active = scoreEnabled && audible() && inNight();
    const now = ctx.currentTime;
    if (active !== sounding) {
      sounding = active;
      scoreBus.gain.setTargetAtTime(active ? 1 : 0, now, active ? .25 : .047);
      if (active) nextBeat = now + .06;
    }
    if (!active) return;
    // Schedule against the audio clock. Skip missed time after long GPU stalls.
    if (nextBeat < now) nextBeat = now + .02;
    while (nextBeat < now + .36) {
      const bar = Math.floor(beat / 6), slot = beat % 6;
      const chord = chords[harmony[bar]];
      if (!slot) instrument(chord[0], nextBeat, .038, 3.6, .23);
      if (slot !== 0 && bar !== tune.length-1)
        instrument(chord[[0,1,2,3,2,1][slot]], nextBeat, .013, 1.9, .018);
      const lead = tune[bar][slot];
      if (lead !== undefined) instrument(lead, nextBeat, .035, 2.75, .045);
      nextBeat += .397;
      beat = (beat + 1) % (6 * tune.length);
    }
  }

  function audible() {
    return entered && enabled && !document.hidden && ctx?.state === 'running';
  }

  function wake() {
    if (!enabled || !Context || document.hidden) return;
    try {
      if (!ctx) {
        ctx = new Context();
        ctx.onstatechange = start;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      start();
    } catch { /* Browsers with audio disabled can still run the game. */ }
  }

  function start() {
    if (master || !audible()) return;
    master = ctx.createGain();
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    wind = ambience(390, .085, .097);
    waves = ambience(1150, .025, .164);
    rainBed = ambience(3750, 0, .217);
    scoreBus = ctx.createGain();
    scoreBus.gain.value = 0;
    scoreBus.connect(master);
    echo = ctx.createDelay();
    echo.delayTime.value = .596;
    const reflection = ctx.createGain();
    reflection.gain.value = .16;
    scoreBus.connect(echo).connect(reflection).connect(master);
    setInterval(scheduleScore, 110);
    music(-5, 2, 7);
  }

  function filteredNoise(hz) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = .85;
    source.connect(filter);
    return {source, filter};
  }

  // Slow independent swells keep the wind and the shore out of sync.
  function ambience(hz, volume, rate, output = master) {
    const {source, filter} = filteredNoise(hz);
    const swell = ctx.createOscillator(), depth = ctx.createGain();
    const envelope = ctx.createGain(), level = ctx.createGain();
    swell.frequency.value = rate;
    depth.gain.value = .36;
    envelope.gain.value = .64;
    level.gain.value = volume;
    swell.connect(depth).connect(envelope.gain);
    filter.connect(envelope).connect(level).connect(output);
    source.start(0, Math.random() * 3);
    swell.start();
    return level.gain;
  }

  function play(source, output, when, length, peak, attack, bus = master) {
    const vol = ctx.createGain();
    vol.gain.setValueAtTime(0, when);
    vol.gain.linearRampToValueAtTime(peak, when + attack);
    vol.gain.exponentialRampToValueAtTime(.0001, when + length);
    output.connect(vol).connect(bus);
    source.start(when, source.buffer ? Math.random() * 3 : 0);
    source.stop(when + length);
  }

  function note(n = 0, length = .55, delay = 0, volume = .085) {
    if (!audible() || !master) return;
    const hz = 330 * 2 ** (n / 12);
    for (const ratio of [1, 2.004]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = hz * ratio;
      play(osc, osc, ctx.currentTime + delay, length / ratio,
           ratio === 1 ? volume : .22 * volume, .012);
    }
  }

  function rustle(hz, end, length, volume, attack = .012) {
    if (!audible() || !master) return;
    const {source, filter} = filteredNoise(hz), time = ctx.currentTime;
    filter.frequency.setValueAtTime(hz, time);
    filter.frequency.exponentialRampToValueAtTime(end, time + length);
    play(source, filter, time, length, volume, attack);
  }

  function thump(hz, volume) {
    const osc = ctx.createOscillator(), time = ctx.currentTime;
    osc.frequency.setValueAtTime(hz, time);
    osc.frequency.exponentialRampToValueAtTime(hz * .44, time + .115);
    play(osc, osc, time, .16, volume, .006);
  }

  function move(touchdown, surface, listener, gliding, landed, yaw, cascades) {
    if (!audible() || !master) return;
    const now = ctx.currentTime;
    if (now >= nextMix) {
      nextMix = now + .12;
      const indoors = surface === 'wood';
      wind.setTargetAtTime(indoors ? .018 : gliding ? .19 : .085, now, .35);
      waves.setTargetAtTime(indoors ? .002 : .012 + .105 / (1 + Math.max(0, listener.y)), now, .6);
      // The scene loads after login. Allocate a loop per waterfall only once.
      for (let i = 0; i < cascades.length; i++) {
        if (!streams[i]) {
          const pan = ctx.createStereoPanner?.();
          pan?.connect(master);
          streams[i] = {pan: pan?.pan, level: ambience(1750, 0, .23 + i * .04, pan || master)};
        }
        const [x, y, z] = cascades[i], {pan, level} = streams[i];
        const dx = x - listener.x, dz = z - listener.z;
        const distance = Math.hypot(dx, dz, y - listener.y);
        const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        pan?.setTargetAtTime(right / Math.max(1, distance), now, .09);
        level.setTargetAtTime(indoors ? 0 : .23 * Math.max(0, 1 - distance / 26) ** 2, now, .25);
      }
    }
    if (surface === 'air' || (!landed && (!touchdown || now - lastStep < .1))) return;
    const water = surface === 'water';
    lastStep = now;
    const k = (.9 + .2 * Math.random()) * (landed ? 1.55 : 1);
    if (water) {
      rustle(780, 3800, .48, .38 * k, .05);
      rustle(420, 180, .36, .42 * k);
    } else {
      const hard = surface === 'stone' || surface === 'wood';
      thump((surface === 'wood' ? 230 : 155) * (.94 + Math.random() * .12), .095 * k);
      rustle(hard ? 2600 : 1400, hard ? 950 : 450, hard ? .105 : .205, .24 * k);
    }
  }

  function hit() {
    if (!audible() || !master || ctx.currentTime - lastHit < .055) return;
    lastHit = ctx.currentTime;
    thump(215, .19);
    rustle(3700, 240, .215, .46);
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
    if (master) master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, .008);
    if (enabled) wake();
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (enabled) wake();
  });
  window.addEventListener('pointerdown', wake, true);
  window.addEventListener('touchend', wake, true);
  return {
    wake, toggle, note, move, hit,
    rain(level) {
      if (!rainBed || level === rainLevel) return;
      rainLevel = level;
      rainBed.setTargetAtTime(.135 * level, ctx.currentTime, .35);
    },
    nightMusic(condition) { inNight = condition; },
    toggleScore() {
      scoreEnabled = !scoreEnabled;
      try { localStorage.setItem('fj-score', scoreEnabled ? 'on' : 'off'); } catch {}
    },
    get scoreLabel() { return scoreEnabled ? '开' : '关'; },
    firework() {
      if (!audible() || !master) return;
      thump(118, .063);
      rustle(1280, 260, .85, .19, .024);
    },
    enter() { entered = true; start(); },
    swoosh() { rustle(650, 2900, .34, .33, .063); },
    get label() { return !Context ? '不可用' : enabled ? '开' : '关'; }
  };
})();

function tone(...args) { gameAudio.note(...args); }
function music(...notes) { notes.forEach((n, i) => tone(n, 1.6, .14 * i)); }
