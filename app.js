// NaNaBaNaNa web deck: navigation, section motion graphics, synthesized sound effects.
// Keys: → / Space / click = next · ← = back · F = fullscreen · M = mute · N = speaker notes · P = print/PDF
(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll(':scope > section')];
  const SECTIONS = window.DECK_SECTIONS || {};
  const fx = document.getElementById('fx');
  let cur = -1, busy = false, muted = false, started = false;

  // ---------- layout ----------
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${s})`;
    stage.style.left = (innerWidth - 1920 * s) / 2 + 'px';
    stage.style.top = (innerHeight - 1080 * s) / 2 + 'px';
  }
  addEventListener('resize', fit); fit();
  slides.forEach((s, i) => s.querySelectorAll('.pg').forEach(p => p.dataset.n = i + 1));
  slides.forEach(s => { const on = s.querySelectorAll('.seg-on'); if (on.length) on[on.length - 1].classList.add('cur'); });

  // ---------- sound (all synthesized with Web Audio; nothing to license) ----------
  let ac, master;
  function audio() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 1.0;
      const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  const now = () => ac.currentTime;
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function osc(type, f0, f1, t, dur, peak, a = 0.005) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, a, peak, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + a + dur + 0.05);
  }
  let noiseBuf;
  function noise(t, dur, peak, type, f0, f1, q = 1) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, Math.min(0.08, dur / 3), peak, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.1);
  }
  const SFX = {
    whoosh(d = 0, up = true) { const t = now() + d; noise(t, 0.42, 0.45, 'bandpass', up ? 350 : 2200, up ? 2600 : 380, 1.4); },
    pop(d = 0, k = 0) { const t = now() + d, f = 520 * Math.pow(1.122, k); osc('sine', f * 1.6, f * 0.55, t, 0.12, 0.35); noise(t, 0.03, 0.08, 'highpass', 3000); },
    tick(d = 0) { const t = now() + d; osc('square', 2400, 0, t, 0.018, 0.035, 0.001); },
    ding(d = 0, f = 1320) { const t = now() + d; osc('triangle', f, 0, t, 0.6, 0.18); osc('sine', f * 1.5, 0, t, 0.45, 0.07); },
    boing(d = 0) { const t = now() + d; const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(560, t + 0.12); o.frequency.exponentialRampToValueAtTime(260, t + 0.55);
      l.frequency.value = 18; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency); env(g, t, 0.01, 0.38, 0.6); o.connect(g); g.connect(master);
      o.start(t); l.start(t); o.stop(t + 0.7); l.stop(t + 0.7); },
    arp(d = 0, notes = [523, 659, 784, 1047], type = 'triangle', step = 0.085, peak = 0.16) { notes.forEach((f, i) => osc(type, f, 0, now() + d + i * step, 0.38, peak)); },
    chime(d = 0, notes = [784, 988, 1175, 1568]) { notes.forEach((f, i) => { const t = now() + d + i * 0.14; [1, 2.76, 5.4].forEach((r, j) => osc('sine', f * r, 0, t, 1.4 / (j + 1), 0.12 / (j + 1), 0.004)); }); },
    paper(d = 0) { for (let i = 0; i < 4; i++) noise(now() + d + i * 0.07, 0.09, 0.16, 'bandpass', 1800 + Math.random() * 1600, 900, 0.8); },
    popper(d = 0) { const t = now() + d; noise(t, 0.12, 0.4, 'highpass', 900); osc('sine', 300, 90, t, 0.12, 0.3); for (let i = 0; i < 9; i++) osc('sine', 2200 + Math.random() * 2600, 0, t + 0.08 + Math.random() * 0.55, 0.12, 0.05); },
    scribble(d = 0) { const t = now() + d; for (let i = 0; i < 5; i++) noise(t + i * 0.06, 0.07, 0.12, 'bandpass', 2500 + Math.random() * 2500, 0, 2); },
    tada(d = 0) { const t = now() + d; [523, 659, 784, 1047].forEach((f, i) => { const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(800, t); fl.frequency.exponentialRampToValueAtTime(3200, t + 0.25);
      env(g, t + i * 0.02, 0.03, 0.09, 1.1); o.connect(fl); fl.connect(g); g.connect(master); o.start(t); o.stop(t + 1.3); }); },
  };
  function play(name, ...a) { if (muted || !started || !ac) return; try { SFX[name](...a); } catch (e) {} }

  // ---------- the game's own music stems, layered in sync (Sound slide) ----------
  const STEMS = ['kitchen', 'livingroom', 'balcony', 'flower'];
  const PRIME = 2112 / 48000, LOOP = 28 * 4 * 60 / 115; // AAC priming, 28 bars at 115 BPM
  const mus = { buf: {}, src: {}, gain: {}, bus: null };
  async function loadMusic() {
    mus.bus = ac.createGain(); mus.bus.gain.value = muted ? 0 : 1.0; mus.bus.connect(ac.destination);
    await Promise.all(STEMS.map(async n => { try { const r = await fetch(`assets/music/${n}.m4a`); mus.buf[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('music', n, e); } }));
  }
  function stemStart(n, t) {
    if (mus.src[n] || !mus.buf[n]) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = mus.buf[n]; s.loop = true;
    s.loopStart = PRIME; s.loopEnd = n === 'flower' ? mus.buf[n].duration : PRIME + LOOP;
    g.gain.value = 0.0001; s.connect(g); g.connect(mus.bus); s.start(t, PRIME); mus.src[n] = s; mus.gain[n] = g;
  }
  function stemGain(n, v, fade) { const g = mus.gain[n]; if (!g) return; const t = now(); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), t); g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0001), t + fade); }
  // ---------- the game's own walk / grab sound effects (buttons on the Sound slide) ----------
  const GSFX = { walk: [1, 2, 3, 4, 5], grab: [1, 2, 3, 4] }, gsfx = { walk: [], grab: [] }, gLast = {};
  async function loadGameSfx() {
    await Promise.all(Object.entries(GSFX).flatMap(([k, ns]) => ns.map(async i => { try { const r = await fetch(`assets/sfx/${k}${i}.m4a`); gsfx[k].push(await ac.decodeAudioData(await r.arrayBuffer())); } catch (e) { console.warn('sfx', k, i, e); } })));
  }
  function playGameSfx(k) {
    if (!ac || muted || !gsfx[k] || !gsfx[k].length) return;
    if (ac.state === 'suspended') ac.resume();
    const list = gsfx[k]; let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === gLast[k]) i = (i + 1) % list.length; gLast[k] = i;
    const steps = k === 'walk' ? 3 : 1;                       // walk: a short run of steps
    for (let n = 0; n < steps; n++) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = list[(i + n) % list.length]; g.gain.value = 1.0; s.connect(g); g.connect(ac.destination); s.start(now() + n * 0.28); }
  }
  function layers(count) { // how many bars are showing on the Sound slide
    if (!ac || !mus.bus) return;
    if (count >= 1 && !mus.src.kitchen) { const t = now() + 0.05; ['kitchen', 'livingroom', 'balcony'].forEach(n => stemStart(n, t)); }
    if (count >= 4 && !mus.src.flower) stemStart('flower', now() + 0.05);
    stemGain('kitchen', count >= 1 && count < 4 ? 1 : 0, count >= 4 ? 2 : 0.4);
    stemGain('livingroom', count >= 2 && count < 4 ? 1 : 0, 1.2);
    stemGain('balcony', count >= 3 && count < 4 ? 1 : 0, 1.2);
    stemGain('flower', count >= 4 ? 1 : 0, count >= 4 ? 1.5 : 0.8);
    if (count === 0) { const old = { ...mus.src }; STEMS.forEach(n => { delete mus.src[n]; delete mus.gain[n]; }); setTimeout(() => Object.values(old).forEach(s => { try { s.stop(); } catch (e) {} }), 1500); }
  }

  // ---------- helpers ----------
  const firstDelay = el => { const s = getComputedStyle(el).animationDelay.split(',')[0]; return s.endsWith('ms') ? parseFloat(s) / 1000 : parseFloat(s) || 0; };
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => { while (timers.length) clearTimeout(timers.pop()); };
  function mk(tag, cls, css, parent = fx, text) { const e = document.createElement(tag); if (cls) e.className = cls; Object.assign(e.style, css); if (text) e.textContent = text; parent.appendChild(e); return e; }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const PAL = ['#FFD45A', '#F29BB0', '#5E8C3F', '#E8772E', '#9CC57E', '#FFF4DA'];

  // ---------- per-slide moments (pops, count-ups, special sounds) ----------
  function slideMoments(s) {
    s.querySelectorAll('.pop').forEach((el, k) => { const d = firstDelay(el); later(d * 1000, () => play('pop', 0, k)); });
    s.querySelectorAll('.n').forEach((el, k, all) => {
      const final = el.dataset.final || (el.dataset.final = el.textContent.trim());
      const target = parseInt(final.replace(/[^0-9]/g, ''), 10); if (!target) return;
      const host = el.closest('.pop') || el; const d = firstDelay(host) * 1000 + 120, dur = 1100;
      el.textContent = '0';
      later(d, () => { const t0 = performance.now(); let lastTick = 0;
        const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(target * e);
          if (t - lastTick > 75 && p < 1) { lastTick = t; play('tick'); }
          if (p < 1) requestAnimationFrame(step); else { el.textContent = final; if (k === all.length - 1) play('ding', 0, 1320); } };
        requestAnimationFrame(step); });
    });
    s.querySelectorAll('[data-from]').forEach((el, k, all) => {
      const final = el.dataset.final || (el.dataset.final = el.textContent.trim());
      const from = parseFloat(el.dataset.from), to = parseFloat(final), dec = (final.split('.')[1] || '').length;
      el.textContent = from.toFixed(dec);
      const d = firstDelay(el) * 1000 + 450, dur = 1000;
      later(d, () => { const t0 = performance.now(); let lastTick = 0;
        const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = (from + (to - from) * e).toFixed(dec);
          if (t - lastTick > 70 && p < 1) { lastTick = t; play('tick'); }
          if (p < 1) requestAnimationFrame(step); else { el.textContent = final; play('ding', 0, to > from ? 1320 + k * 120 : 990); } };
        requestAnimationFrame(step); });
    });
    if (s.id === 'friends') { [0.4, 0.5, 0.6].forEach(d => later(d * 1000 + 120, () => play('scribble'))); later(960, () => play('tada')); }
    if (s.id === 'wr-movement') later(700, () => play('arp', 0, [392, 370, 349, 330], 'triangle', 0.16, 0.12));
    if (s.id === 'thanks-cohort') later(150, () => { play('popper'); burst(s, 60); });
    if (s.id === 'end') later(300, () => play('chime', 0, [659, 784, 988, 1319]));
    if (s.id === 'cover' && started) later(250, () => play('boing'));
  }

  function burst(s, n) { // confetti on top of a slide
    const box = mk('div', '', { position: 'absolute', inset: '0', zIndex: 3, pointerEvents: 'none' }, s);
    for (let i = 0; i < n; i++) {
      const w = rnd(14, 30), c = mk('div', 'b', { left: '960px', top: '560px', width: w + 'px', height: w * rnd(0.4, 1) + 'px', background: PAL[i % PAL.length], borderRadius: i % 3 ? '4px' : '50%' }, box);
      const a = rnd(-Math.PI, 0), v = rnd(500, 1100), x = Math.cos(a) * v, y = Math.sin(a) * v;
      c.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${x}px,${y}px) rotate(${rnd(-360, 360)}deg)`, offset: 0.45 }, { transform: `translate(${x * 1.25}px,${y + 900}px) rotate(${rnd(-720, 720)}deg)`, opacity: 0 }],
        { duration: rnd(1800, 2600), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
    later(2800, () => box.remove());
  }

  // ---------- section motion graphics (cover → reveal) ----------
  // Each returns {cover: ms until screen is covered, total: ms until done}
  const TRANS = {
    game(title, sub) { // banana stripes sweep, title bounces in
      play('whoosh', 0); play('boing', 0.35); play('arp', 0.55, [392, 523, 659, 784]);
      const cols = ['#E8772E', '#FFD45A', '#2A1A0B'];
      cols.forEach((c, i) => { const b = mk('div', 'b', { left: '-400px', top: '-300px', width: '3200px', height: '1700px', background: c, transform: 'rotate(-12deg) translateX(-3400px)' });
        b.animate([{ transform: 'rotate(-12deg) translateX(-3400px)' }, { transform: 'rotate(-12deg) translateX(0)', offset: 0.35 }, { transform: 'rotate(-12deg) translateX(0)', offset: 0.7 }, { transform: 'rotate(-12deg) translateX(3600px)' }],
          { duration: 1900, delay: i * 90, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }); });
      text(title, sub, '#FFD45A', '#EAD9B5', 420, 1150, 'bounce');
      return { cover: 760, total: 2050 };
    },
    process(title, sub) { // stack of paper cards
      play('paper', 0); play('paper', 0.35); play('ding', 0.6, 880);
      const cols = ['#FBE6B4', '#FFFBEF', '#FFF4DA'];
      cols.forEach((c, i) => { const b = mk('div', 'b', { left: '-60px', top: '-60px', width: '2040px', height: '1200px', background: c, border: '6px solid #2A1A0B', borderRadius: '40px', boxShadow: '0 -20px 0 rgba(42,26,11,.15)' });
        const r = [-4, 3, 0][i];
        b.animate([{ transform: `translateY(1300px) rotate(${r * 3}deg)` }, { transform: `translateY(0) rotate(${r}deg)`, offset: 0.4 }, { transform: `translateY(0) rotate(${r}deg)`, offset: 0.72 }, { transform: `translateY(-1400px) rotate(${-r * 2}deg)` }],
          { duration: 1900, delay: i * 110, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }); });
      text(title, sub, '#2A1A0B', '#A8461A', 520, 1100, 'rise');
      return { cover: 880, total: 2150 };
    },
    ours(title, sub) { // Wrapped-style blob bloom
      play('whoosh', 0); play('arp', 0.25, [523, 659, 784, 1047, 1319], 'square', 0.07, 0.07); play('pop', 0.9, 6);
      mk('div', 'b', { inset: '0', width: '1920px', height: '1080px', background: '#1E120A' }).animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 2100, fill: 'forwards' });
      for (let i = 0; i < 14; i++) { const d = rnd(380, 900), x = rnd(-200, 1900), y = rnd(-200, 1000);
        const b = mk('div', 'b', { left: x - d / 2 + 'px', top: y - d / 2 + 'px', width: d + 'px', height: d + 'px', borderRadius: '50%', background: PAL[i % 5] });
        b.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)', offset: 0.3 }, { transform: 'scale(1) translate(20px,-20px)', offset: 0.7 }, { transform: 'scale(0)' }], { duration: 2000, delay: i * 30, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'forwards' }); }
      text(title, sub, '#FFF4DA', '#FFD45A', 560, 1050, 'pop', '#2A1A0B');
      return { cover: 700, total: 2200 };
    },
    cohort(title, sub) { // iris + confetti burst + game names
      play('whoosh', 0); play('popper', 0.45); play('arp', 0.6, [587, 740, 880, 1175, 1480], 'triangle', 0.08, 0.14);
      const iris = mk('div', 'b', { left: '0', top: '0', width: '1920px', height: '1080px', background: '#24452B' });
      iris.animate([{ clipPath: 'circle(0px at 50% 50%)' }, { clipPath: 'circle(1200px at 50% 50%)', offset: 0.32 }, { clipPath: 'circle(1200px at 50% 50%)', offset: 0.72, opacity: 1 }, { clipPath: 'circle(1200px at 50% 50%)', opacity: 0 }], { duration: 2100, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
      (window.DECK_GAMES || []).forEach((g, i) => { const y = 120 + (i % 4) * 230 + (i > 3 ? 110 : 0), fromL = i % 2 === 0;
        const c = mk('div', 'b', { top: y + 'px', left: fromL ? '-700px' : '1920px', font: "400 46px 'Lilita One', Georgia, sans-serif", color: '#2A1A0B', background: PAL[i % 5], padding: '10px 26px', borderRadius: '999px', whiteSpace: 'nowrap' }, fx, g);
        const dx = fromL ? 2700 : -2700;
        c.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: 1900, delay: 250 + i * 60, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }); });
      later(450, () => burst(fx, 80));
      text(title, sub, '#FFD45A', '#FFF4DA', 560, 1100, 'pop', '#24452B');
      return { cover: 720, total: 2250 };
    },
    thanks(title, sub) { // flower bloom
      play('chime', 0.1); play('whoosh', 0.9, false);
      mk('div', 'b', { inset: '0', width: '1920px', height: '1080px', background: '#FFF4DA' }).animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 2300, fill: 'forwards' });
      const N = 12;
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < N; i++) {
        const p = mk('div', 'b', { left: '960px', top: '540px', width: ring ? '300px' : '460px', height: ring ? '140px' : '210px', marginTop: ring ? '-70px' : '-105px', borderRadius: '50%', background: ring ? '#FFD45A' : '#F29BB0', transformOrigin: '0 50%' });
        const a = i * (360 / N) + ring * 15;
        p.animate([{ transform: `rotate(${a}deg) scale(0)`, opacity: 1 }, { transform: `rotate(${a + 30}deg) scale(1.6)`, offset: 0.4, opacity: 1 }, { transform: `rotate(${a + 45}deg) scale(1.7)`, offset: 0.72, opacity: 1 }, { transform: `rotate(${a + 90}deg) scale(4)`, opacity: 0 }],
          { duration: 2200, delay: ring * 120 + i * 18, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'forwards' }); }
      const c = mk('div', 'b', { left: '860px', top: '440px', width: '200px', height: '200px', borderRadius: '50%', background: '#E8772E' });
      c.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)', offset: 0.35 }, { transform: 'scale(1)', offset: 0.72 }, { transform: 'scale(0)' }], { duration: 2200, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' });
      text(title, sub, '#2A1A0B', '#A8461A', 600, 1100, 'rise', null, 180);
      return { cover: 900, total: 2350 };
    },
  };
  function text(title, sub, color, subColor, delay, hold, mode, plate, top) {
    const t = mk('div', 'fxt', { color, top: (top || 430) + 'px' }, fx, title);
    if (plate) t.style.textShadow = `0 8px 0 ${plate}`;
    const s = mk('div', 'fxs', { color: subColor, top: ((top || 430) + 210) + 'px' }, fx, sub || '');
    const inK = mode === 'bounce' ? [{ transform: 'translateY(-500px)', opacity: 0 }, { transform: 'translateY(30px)', opacity: 1, offset: 0.6 }, { transform: 'translateY(0)', opacity: 1 }]
      : mode === 'pop' ? [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }]
      : [{ transform: 'translateY(80px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }];
    [t, s].forEach((el, i) => { el.style.opacity = 0;
      el.animate(inK, { duration: 520, delay: delay + i * 120, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' })
        .finished.then(() => el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-40px)' }], { duration: 320, delay: hold - 520 - i * 120, fill: 'forwards' })); });
  }

  // ---------- navigation ----------
  function show(i, dir = 1) {
    if (i < 0 || i >= slides.length || i === cur || busy) return;
    clearTimers();
    const prev = slides[cur], next = slides[i], sec = SECTIONS[next.id];
    const swap = () => {
      if (prev && prev.querySelector('[data-layer]')) layers(0);
      if (prev) prev.querySelectorAll('video').forEach(v => { v.pause(); });
      next.querySelectorAll('video').forEach(v => { v.pause(); v.currentTime = 0; });
      next.querySelectorAll('.fragment').forEach(f => f.classList.remove('visible'));
      if (prev) { prev.classList.remove('active', 'fwd', 'back'); prev.classList.add('leaving'); setTimeout(() => prev.classList.remove('leaving'), 400); }
      next.classList.remove('fwd', 'back'); void next.offsetWidth; next.classList.add('active', dir > 0 ? 'fwd' : 'back');
      cur = i; history.replaceState(null, '', '#' + (i + 1));
      document.getElementById('bar').style.width = ((i + 1) / slides.length * 100) + '%';
      document.getElementById('notes').textContent = `${i + 1} / ${slides.length}\n\n` + (next.querySelector('aside')?.textContent.trim() || '');
    };
    if (sec && dir > 0 && TRANS[sec.fx]) {
      busy = true; fx.innerHTML = '';
      const r = TRANS[sec.fx](sec.title, sec.sub);
      setTimeout(() => { next.classList.add('hold'); swap(); }, r.cover);
      setTimeout(() => { next.classList.remove('hold'); slideMoments(next); }, r.total - 650);
      setTimeout(() => { fx.innerHTML = ''; busy = false; }, r.total + 50);
    } else {
      if (prev) play('whoosh', 0, dir > 0);
      swap(); slideMoments(next);
    }
  }
  function go(d) { // step through click-by-click reveals before changing slide
    const s = slides[cur];
    const vid = s && s.querySelector('video');
    if (vid && d > 0 && !busy && vid.paused && !vid.ended && vid.currentTime < 0.1) { vid.muted = muted; vid.play(); return; } // first → plays the clip
    if (s && !busy) {
      const frags = [...s.querySelectorAll('.fragment')], shown = frags.filter(f => f.classList.contains('visible'));
      if (d > 0 && shown.length < frags.length) { frags[shown.length].classList.add('visible'); onFrag(s, shown.length + 1); return; }
      if (d < 0 && shown.length > 0) { shown[shown.length - 1].classList.remove('visible'); onFrag(s, shown.length - 1); return; }
    }
    show(cur + d, d);
  }
  function onFrag(s, count) { if (s.querySelector('[data-layer]')) layers(count); else play('pop', 0, count); }
  addEventListener('keydown', e => {
    if (!started) { begin(); return; }
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); go(1); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); go(-1); }
    else if (k === 'Home') show(0, -1); else if (k === 'End') show(slides.length - 1, 1);
    else if (k === 'f' || k === 'F') toggleFS();
    else if (k === 'm' || k === 'M') toggleMute();
    else if (k === 'n' || k === 'N') document.body.classList.toggle('notes');
    else if (k === 'p' || k === 'P') window.print();
  });
  stage.addEventListener('click', e => { if (!started) return;
    const sb = e.target.closest && e.target.closest('[data-sfx]'); if (sb) { playGameSfx(sb.dataset.sfx); sb.classList.remove('hit'); void sb.offsetWidth; sb.classList.add('hit'); return; }
    if (e.target.tagName === 'VIDEO') { const v = e.target; v.muted = muted; if (v.paused) v.play(); else v.pause(); return; } const r = stage.getBoundingClientRect(); go(e.clientX < r.left + r.width * 0.25 ? -1 : 1); });
  let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 1800); });
  function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(el._t); el._t = setTimeout(() => el.style.opacity = 0, 1200); }
  function toggleMute() { muted = !muted; if (mus.bus) mus.bus.gain.setTargetAtTime(muted ? 0 : 1.0, now(), 0.05); toast(muted ? 'Sound off (M)' : 'Sound on (M)'); document.getElementById('bmute').textContent = muted ? 'Sound: off' : 'Sound: on'; }
  function toggleFS() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }
  document.getElementById('bprev').onclick = () => go(-1);
  document.getElementById('bnext').onclick = () => go(1);
  document.getElementById('bmute').onclick = toggleMute;
  document.getElementById('bfs').onclick = toggleFS;
  document.getElementById('bnotes').onclick = () => document.body.classList.toggle('notes');
  document.getElementById('bpdf').onclick = () => window.print();

  function begin() {
    if (started) return; started = true; audio(); loadMusic(); loadGameSfx(); play('chime', 0, [784, 1047]); toast('Sound on · press M to mute');
    const st = document.getElementById('start'); st.style.pointerEvents = 'none'; st.style.transition = 'opacity .4s'; st.style.opacity = 0; setTimeout(() => st.remove(), 450);
    const h = parseInt(location.hash.slice(1), 10);
    const i = h >= 1 && h <= slides.length ? h - 1 : 0;
    cur = -1; slides.forEach(s => s.classList.remove('active'));
    show(i, 1);
  }
  document.getElementById('start').addEventListener('click', begin);
  window.NB = { mus, slides }; // for debugging in the console
  window.addEventListener('beforeprint', () => slides.forEach(s => s.querySelectorAll('.n').forEach(el => { if (el.dataset.final) el.textContent = el.dataset.final; })));
})();
