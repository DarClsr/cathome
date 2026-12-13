(function () {
  "use strict";
  let audio,
    master,
    noise,
    ambience,
    muted = false;
  const lastPlay = new Map();
  try {
    muted = localStorage.getItem("cat-game-muted") === "1";
  } catch (_) {
    /* Storage may be unavailable in private embeds. */
  }
  const button = document.getElementById("sound-toggle");
  function updateButton() {
    if (!button) return;
    button.textContent = muted ? "♪ ×" : "♪";
    button.setAttribute("aria-pressed", String(muted));
    button.setAttribute("aria-label", muted ? "开启游戏声音" : "静音游戏声音");
    button.title = muted ? "开启游戏声音" : "静音游戏声音";
  }
  function tone(hz, end, duration, volume, delay = 0, type = "sine") {
    const t = audio.currentTime + delay,
      o = audio.createOscillator(),
      g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + duration + 0.01);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  function noiseHit(road) {
    const t = audio.currentTime,
      n = audio.createBufferSource(),
      f = audio.createBiquadFilter(),
      g = audio.createGain();
    n.buffer = noise;
    f.type = "lowpass";
    f.frequency.value = road ? 780 : 1250;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(road ? 0.065 : 0.035, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    n.connect(f);
    f.connect(g);
    g.connect(master);
    n.start(t);
    n.stop(t + 0.09);
    n.onended = () => {
      n.disconnect();
      f.disconnect();
      g.disconnect();
    };
    tone(road ? 130 : 185, 85, 0.075, 0.026);
  }
  function play(name, n = 1) {
    if (muted || !audio || audio.state !== "running" || document.hidden) return;
    const now = audio.currentTime,
      gap = name === "step" ? 0.09 : name === "collision" ? 0.11 : 0.08;
    if (now - (lastPlay.get(name) ?? -100) < gap) return;
    lastPlay.set(name, now);
    if (name === "step") {
      noiseHit(Boolean(n));
      return;
    }
    if (name === "collision") {
      tone(470, 145, 0.14, 0.13);
      return;
    }
    if (name === "go") {
      tone(560, 830, 0.09, 0.055);
      tone(830, 490, 0.17, 0.045, 0.075);
      return;
    }
    if (name === "chain") {
      const count = Math.min(5, Math.max(2, Math.floor(n) || 2));
      for (let i = 0; i < count; i++)
        tone(
          360 * Math.pow(2, i / 7),
          440 * Math.pow(2, i / 7),
          0.12,
          0.042,
          i * 0.065,
        );
      return;
    }
    if (name === "combo") {
      const pitch = 440 * Math.pow(2, Math.min(10, Math.max(0, n - 1)) / 12);
      tone(pitch, pitch * 1.12, 0.11, 0.034);
      tone(pitch * 1.5, pitch * 1.5, 0.15, 0.025, 0.065);
      return;
    }
    if (name === "home") {
      tone(1046, 1035, 0.32, 0.052);
      tone(1568, 1550, 0.25, 0.022, 0.055);
      return;
    }
    if (name === "win") {
      [523, 659, 784, 1046, 784, 1046].forEach((hz, i) =>
        tone(hz, hz * 0.998, 0.3, i === 5 ? 0.075 : 0.052, i * 0.15),
      );
      return;
    }
    if (name === "tap") tone(540, 730, 0.065, 0.035);
  }
  window.catAudio = { play };
  function startAmbience() {
    ambience = audio.createBufferSource();
    ambience.buffer = noise;
    ambience.loop = true;
    const low = audio.createBiquadFilter(),
      high = audio.createBiquadFilter(),
      g = audio.createGain();
    low.type = "lowpass";
    low.frequency.value = 1100;
    high.type = "highpass";
    high.frequency.value = 240;
    g.gain.value = 0.019;
    ambience.connect(high);
    high.connect(low);
    low.connect(g);
    g.connect(master);
    ambience.start();
    setInterval(() => {
      if (!muted && !document.hidden && audio.state === "running")
        tone(620 + Math.random() * 260, 350, 0.16, 0.012);
    }, 3900);
  }
  function unlock() {
    if (document.hidden) return;
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!audio) {
      audio = new A();
      master = audio.createGain();
      master.gain.value = muted ? 0 : 0.75;
      master.connect(audio.destination);
      noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      startAmbience();
    }
    if (audio.state === "suspended") audio.resume();
  }
  document.addEventListener("pointerdown", unlock, { passive: true });
  document.addEventListener("keydown", unlock, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!audio) return;
    if (document.hidden) audio.suspend();
    else unlock();
  });
  if (button) {
    button.onpointerdown = (e) => e.stopPropagation();
    button.onclick = (e) => {
      e.stopPropagation();
      unlock();
      muted = !muted;
      if (master) {
        master.gain.cancelScheduledValues(audio.currentTime);
        master.gain.setValueAtTime(muted ? 0 : 0.75, audio.currentTime);
      }
      try {
        localStorage.setItem("cat-game-muted", muted ? "1" : "0");
      } catch (_) {
        /* Keep the current toggle usable without storage. */
      }
      updateButton();
    };
  }
  updateButton();
  function sound() {
    play("collision");
  }
  window.createPawEffects = function () {
    let marks = [],
      particles = [],
      rings = [],
      seed = 731;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function reset() {
      marks = [];
      particles = [];
      rings = [];
      seed = 731;
    }
    function step(x, y, angle, clock, road, strength = 1, silent = false) {
      if (!silent) play("step", road);
      const c = Math.cos(angle),
        s = Math.sin(angle);
      x -= c * 8;
      y -= s * 8;
      for (let i = 0; i < (road ? 3 : 1); i++) {
        const side = (i - 1) * 3;
        marks.push({
          x: x - c * i * 3 - s * side,
          y: y - s * i * 3 + c * side,
          c,
          s,
          t: clock + i * 0.025,
          life: road ? 0.55 : 0.36,
          size: (road ? 2.8 : 1.8) * strength,
          road,
        });
      }
      for (let i = 0; i < 4; i++) {
        const spread = (random() - 0.5) * 15;
        particles.push({
          x,
          y,
          t: clock,
          life: 0.4 + random() * 0.2,
          vx: -c * (5 + random() * 10) - s * spread,
          vy: -s * (5 + random() * 10) + c * spread,
          vz: 15 + random() * 13,
          size: i < 2 ? 2 : 1,
          color:
            !road && i < 2
              ? ["#5b9e40", "#c2eb75"][i]
              : ["#fff1c9", "#a97d45"][i % 2],
        });
      }
      if (marks.length > 240) marks = marks.slice(-240);
      if (particles.length > 600) particles = particles.slice(-600);
    }
    function impact(x, y, angle, clock) {
      sound();
      rings.push({ x, y, t: clock });
      step(x, y, angle - Math.PI / 2, clock, true, 1.15, true);
      step(x, y, angle + Math.PI / 2, clock, true, 1.15, true);
      for (let i = 0; i < 3; i++)
        particles.push({
          x: x + (i - 1) * 12,
          y,
          t: clock,
          life: 0.52 + i * 0.04,
          vx: (i - 1) * 34,
          vy: -10 + i * 6,
          vz: 34 + i * 5,
          star: true,
          z: 39 + i * 5,
          color: i === 1 ? "#fffbe6" : "#fff27d",
        });
    }
    function puff(ctx, x, y, r, color) {
      x = Math.round(x);
      y = Math.round(y);
      r = Math.max(1, Math.round(r));
      ctx.fillStyle = color;
      ctx.fillRect(
        x - r,
        y - Math.ceil(r * 0.45),
        r * 2 + 1,
        Math.ceil(r * 0.9) + 1,
      );
      ctx.fillRect(
        x - Math.ceil(r * 0.65),
        y - Math.ceil(r * 0.8),
        Math.ceil(r * 1.3) + 1,
        Math.ceil(r * 1.5) + 1,
      );
    }
    function drawGround(ctx, project, clock) {
      marks = marks.filter((p) => clock - p.t < p.life);
      rings = rings.filter((p) => clock - p.t < 0.38);
      ctx.save();
      for (const p of marks) {
        const t = clock - p.t,
          u = t / p.life;
        if (t < 0) continue;
        const q = project(p.x - p.c * t * 11, p.y - p.s * t * 11, 1 + u * 4);
        ctx.globalAlpha = (p.road ? 0.88 : 0.6) * Math.pow(1 - u, 0.65);
        const r = 1.2 * (p.size + u * (p.road ? 4.2 : 2));
        puff(ctx, q.x, q.y, r, p.road ? "#b89965" : "#94b65c");
        puff(ctx, q.x - 1, q.y - 1, r * 0.77, p.road ? "#fff0ce" : "#dfedb2");
      }
      for (const p of rings) {
        const u = Math.max(0, (clock - p.t) / 0.38),
          r = 3 + 13 * Math.sin((u * Math.PI) / 2);
        ctx.globalAlpha = 0.6 * (1 - u);
        for (let i = 0; i < 9; i++) {
          const a = (i * Math.PI * 2) / 9,
            q = project(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0);
          puff(ctx, q.x, q.y, 2 - u, i % 2 ? "#f4dfac" : "#d9c28b");
        }
      }
      ctx.restore();
    }
    function star(ctx, x, y, r, color) {
      ctx.fillStyle = "#bc843e";
      ctx.fillRect(x - r - 1, y - 1, r * 2 + 3, 3);
      ctx.fillRect(x - 1, y - r - 1, 3, r * 2 + 3);
      ctx.fillRect(x - 2, y - 2, 5, 5);
      ctx.fillStyle = "#f3c65d";
      ctx.fillRect(x - r, y - 1, r * 2 + 1, 3);
      ctx.fillRect(x - 1, y - r, 3, r * 2 + 1);
      ctx.fillStyle = color;
      ctx.fillRect(x - 2, y - 1, 5, 3);
      ctx.fillRect(x - 1, y - 2, 3, 5);
    }
    function drawAir(ctx, project, clock) {
      particles = particles.filter((p) => clock - p.t < p.life);
      ctx.save();
      for (const p of rings) {
        const t = clock - p.t;
        if (t < 0 || t > 0.12) continue;
        ctx.globalAlpha = 1 - t / 0.12;
        const q = project(p.x, p.y, 35);
        star(ctx, Math.round(q.x), Math.round(q.y), 4, "#fffbe1");
        ctx.strokeStyle = "#fff9d5";
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI + (i * Math.PI) / 5,
            r = 10 + t * 55,
            q = project(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 40),
            e = project(
              p.x + Math.cos(a) * (r + 5),
              p.y + Math.sin(a) * (r + 5),
              42,
            );
          ctx.beginPath();
          ctx.moveTo(Math.round(q.x), Math.round(q.y));
          ctx.lineTo(Math.round(e.x), Math.round(e.y));
          ctx.stroke();
        }
      }
      for (const p of particles) {
        const t = Math.max(0, clock - p.t),
          u = t / p.life,
          z = Math.max(0, (p.z || 0) + p.vz * t - 55 * t * t),
          q = project(p.x + p.vx * t, p.y + p.vy * t, z),
          x = Math.round(q.x),
          y = Math.round(q.y);
        ctx.globalAlpha = Math.min(1, (1 - u) * 3);
        if (p.star) star(ctx, x, y, u < 0.65 ? 4 : 3, p.color);
        else {
          ctx.fillStyle = p.color;
          ctx.fillRect(x, y, p.size, p.size);
        }
      }
      ctx.restore();
    }
    return { reset, step, impact, drawGround, drawAir };
  };
})();
