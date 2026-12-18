(() => {
  "use strict";

  const canvas = document.querySelector("canvas"),
    ctx = canvas.getContext("2d"),
    world = createRingWorld();
  const fx = createPawEffects();
  const home = createCatHome();
  const meadow = createMeadow(!!world.elevation);
  let selected = null,
    operated = false,
    hintStart = 0,
    returnBoost = 1,
    doorOpen = 0;
  let arrivedCats = [],
    arrivedIds = new Set(),
    finishedAt = null,
    combo = 0,
    comboAt = -Infinity;

  let lastDispatchSound = -Infinity;
  function sound(name, n) {
    window.catAudio?.play(name, n);
  }
  const image = new Image();
  let imageState = "loading";
  image.onload = () => {
    imageState = "ready";
  };
  image.onerror = () => {
    imageState = "error";
  };
  image.src = "cats.png";

  const dx = [0, -1, 0, 1],
    dy = [1, 0, -1, 0];

  let level = 1,
    cols = 4,
    rows = 4,
    layout = [],
    catScale = 1,
    minGap = 36;

  let sceneTime = 0,
    feedbackUntil = 0,
    previousArrived = 0;
  let cats,
    clock = 0,
    last = 0,
    look = 0,
    target = 0,
    drag = null,
    automatic = false,
    hidden = false,
    nextAuto = 0,
    tip = "",
    tipUntil = 0,
    scale = 1,
    left = 0,
    top = 0,
    frame;

  const perimeter = [];

  function add(x, y) {
    const previous = perimeter[perimeter.length - 1];
    perimeter.push({
      x,
      y,
      s: previous ? previous.s + Math.hypot(x - previous.x, y - previous.y) : 0,
    });
  }

  add(70, 229);
  add(362, 229);

  for (let n = 1; n <= 16; n++) {
    const a = -Math.PI / 2 + (n * Math.PI) / 32;
    add(362 + 26 * Math.cos(a), 255 + 26 * Math.sin(a));
  }
  add(388, 551);

  for (let n = 1; n <= 16; n++) {
    const a = (n * Math.PI) / 32;
    add(362 + 26 * Math.cos(a), 551 + 26 * Math.sin(a));
  }
  add(70, 577);

  for (let n = 1; n <= 16; n++) {
    const a = Math.PI / 2 + (n * Math.PI) / 32;
    add(70 + 26 * Math.cos(a), 551 + 26 * Math.sin(a));
  }
  add(44, 255);

  for (let n = 1; n <= 16; n++) {
    const a = Math.PI + (n * Math.PI) / 32;
    add(70 + 26 * Math.cos(a), 255 + 26 * Math.sin(a));
  }

  let doorOwner = null;
  const crossings = new Map();
  const speed = 200;

  const total = perimeter[perimeter.length - 1].s;

  function reset() {
    meadow.reset();
    selected = null;
    drag = null;
    operated = false;
    hintStart = clock;
    returnBoost = 1;
    doorOpen = 0;
    const definition = RingLevels.get(level);
    cols = definition.cols;
    rows = definition.rows;
    layout = definition.dirs;
    const shapes = RingLevels.shapes(level, layout);
    const coats = RingLevels.coats(shapes);
    prepareCatShapes(shapes);
    catScale = Math.min(1, 3 / Math.max(cols - 1, rows - 1));
    minGap = 36 * catScale;
    cats = layout.map((d, i) => ({
      i,
      cell: i,
      d,
      x: 109 + (i % cols) * (213.9 / (cols - 1)),
      y: 319 + Math.floor(i / cols) * (210 / (rows - 1)),
      leave: null,
      distance: 0,
      velocity: 0,
      stepIndex: -1,
      collision: null,
      coat: coats[i],
      shape: shapes[i],
    }));
    fx.reset();
    home.reset();
    arrivedCats = [];
    arrivedIds.clear();
    finishedAt = null;
    combo = 0;
    comboAt = -Infinity;
    crossings.clear();
    doorOwner = null;

    previousArrived = 0;
    feedbackUntil = 0;
    automatic = false;
    nextAuto = clock;
    tip = "轻点小猫，同向邻居一起出发";
    tipUntil = clock + 5;
  }

  function project(x, y, z = 0) {
    const a = (look * Math.PI) / 35,
      c = Math.cos(a),
      s = Math.sin(a);
    return {
      x: 216 + (x - 216) * c - ((y - 400) * s) / 0.56,
      y: 400 + (x - 216) * s * 0.56 + (y - 400) * c - z - (world.elevation ? world.elevation(x,y) : 0),
    };
  }

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      r = devicePixelRatio || 1;
    canvas.width = Math.round(w * r);
    canvas.height = Math.round(h * r);
    scale = Math.min(w / 432, h / 768);
    left = (w - 432 * scale) / 2;
    top = (h - 768 * scale) / 2;
    ctx.setTransform(scale * r, 0, 0, scale * r, left * r, top * r);
    ctx.imageSmoothingEnabled = false;
  }

  function neighbor(i, d) {
    const cell = cats[i].cell,
      x = (cell % cols) + dx[d],
      y = Math.floor(cell / cols) + dy[d];
    if (x < 0 || x >= cols || y < 0 || y >= rows) return null;
    return (
      cats.find((a) => a.leave === null && a.cell === y * cols + x) || null
    );
  }
  function blocker(a) {
    const x = a.cell % cols,
      y = Math.floor(a.cell / cols);
    let result = null,
      best = Infinity;
    for (const b of cats) {
      if (b === a || b.leave !== null) continue;
      const vx = (b.cell % cols) - x,
        vy = Math.floor(b.cell / cols) - y;
      const along = vx * dx[a.d] + vy * dy[a.d],
        side = vx * dy[a.d] - vy * dx[a.d];
      if (side === 0 && along > 0 && along < best) {
        result = b;
        best = along;
      }
    }
    return result;
  }
  function ringAt(s) {
    s = ((s % total) + total) % total;
    for (let i = 1; i < perimeter.length; i++) {
      const b = perimeter[i],
        a = perimeter[i - 1];
      if (s <= b.s) {
        const t = (s - a.s) / (b.s - a.s);
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        };
      }
    }
    return perimeter[0];
  }

  function ringPosition(x, y) {
    let best = 0,
      distance = Infinity;
    for (let i = 1; i < perimeter.length; i++) {
      const a = perimeter[i - 1],
        b = perimeter[i],
        vx = b.x - a.x,
        vy = b.y - a.y,
        t = Math.max(
          0,
          Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy)),
        ),
        px = a.x + vx * t,
        py = a.y + vy * t,
        dist = Math.hypot(x - px, y - py);
      if (dist < distance) {
        distance = dist;
        best = a.s + (b.s - a.s) * t;
      }
    }
    return best;
  }

  function prepare(a) {
    const end = {
      x: a.d === 1 ? 44 : a.d === 3 ? 388 : a.x,
      y: a.d === 2 ? 229 : a.d === 0 ? 577 : a.y,
    };
    const entry = ringPosition(end.x, end.y),
      exit = 146;
    return {
      end,
      entry,
      straight: Math.hypot(end.x - a.x, end.y - a.y),
      direction:
        (exit - entry + total) % total <= (entry - exit + total) % total
          ? 1
          : -1,
      arc: Math.min(
        (exit - entry + total) % total,
        (entry - exit + total) % total,
      ),
    };
  }

  function send(a, manual = false) {
    if (a.collision || a.leave !== null) return;
    const blocked = blocker(a);
    const cells = new Set();
    for (
      let member = a;
      member && member.leave === null && member.d === a.d;
      member = blocked ? null : neighbor(member.i, a.d ^ 2)
    ) {
      let x = member.cell % cols,
        y = Math.floor(member.cell / cols);
      while (x >= 0 && x < cols && y >= 0 && y < rows) {
        const cell = y * cols + x;
        cells.add(cell);
        if (blocked && cell === blocked.cell) break;
        x += dx[a.d];
        y += dy[a.d];
      }
    }
    if (
      cats.some(
        (c) =>
          c.collision && [...cells].some((cell) => c.collision.cells.has(cell)),
      )
    )
      return;
    if (blocked && blocked.collision) return;

    if (blocked) {
      if (manual) {
        combo = 0;
        comboAt = -Infinity;
      }
      const distance = Math.max(
        0,
        (blocked.x - a.x) * dx[a.d] + (blocked.y - a.y) * dy[a.d] - minGap,
      );
      const destination = blocked.cell - dy[a.d] * cols - dx[a.d];
      const destinationX = a.x + dx[a.d] * distance;
      const destinationY = a.y + dy[a.d] * distance;
      const collision = {
        destination,
        destinationX,
        destinationY,
        cells,
        start: clock,
        contact: clock + 0.12 + distance / 180,
        end: clock + 0.12 + distance / 180 + 0.65,
        source: a,
        target: blocked,
        distance,
        hit: false,
      };
      a.collision = collision;
      blocked.collision = collision;
      tip = "先帮亮圈里的猫让路";
      tipUntil = clock + 2;
      cats.forEach((c) => (c.highlight = c === blocked));
      return;
    }

    let chainIndex = 0;
    for (
      let b = a;
      b && b.leave === null && !b.collision && b.d === a.d;
      b = neighbor(b.i, a.d ^ 2)
    ) {
      b.route = prepare(b);

      b.leave = clock + chainIndex++ * 0.04;
    }
    if (chainIndex && manual) {
      combo = clock - comboAt <= 2 ? combo + 1 : 1;
      comboAt = clock;
      if (combo >= 2) sound("combo", combo);
      if (combo >= 5)
        cats
          .filter((c) => c.leave !== null && !poseAt(c).done)
          .slice(-4)
          .forEach((c) => (c.trailUntil = clock + 1.5));
    }
    if (chainIndex && (!automatic || sceneTime - lastDispatchSound > 0.8)) {
      sound(chainIndex > 1 ? "chain" : "go", chainIndex);
      lastDispatchSound = sceneTime;
    }

    cats.forEach((c) => (c.highlight = false));
  }

  function poseAt(a, at = clock) {
    if (a.collision) {
      const hit = a.collision,
        age = at - hit.contact,
        isSource = a === hit.source;
      const progress = Math.max(
        0,
        Math.min(
          1,
          (at - hit.start - 0.12) /
            Math.max(0.001, hit.contact - hit.start - 0.12),
        ),
      );
      const response = Math.max(0, age - 0.06);
      const pulse =
        age < 0
          ? 0
          : age <= 0.06
            ? 1
            : Math.exp(-response * 7) * Math.cos(response * 19);
      const push =
        age <= 0.06
          ? 0
          : Math.sin(Math.min(1, response / 0.54) * Math.PI) *
            Math.exp(-response * 2);
      const offset = isSource
        ? age < 0
          ? hit.distance * progress * progress
          : Math.max(0, hit.distance - Math.min(6, hit.distance) * push)
        : 3.5 * push;
      return {
        x: a.x + dx[hit.source.d] * offset,
        y: a.y + dy[hit.source.d] * offset,
        angle: Math.atan2(dy[a.d], dx[a.d]),
        moving: isSource && age < 0,
        done: false,
        squash:
          age >= 0
            ? (isSource ? 0.25 : 0.18) * pulse
            : 0.11 * Math.sin(Math.min(1, (at - hit.start) / 0.12) * Math.PI),
        impactAxis: dx[hit.source.d] ? "x" : "y",
        distance: offset,
      };
    }
    if (a.leave === null || at < a.leave)
      return {
        x: a.x,
        y: a.y,
        angle: Math.atan2(dy[a.d], dx[a.d]),
        done: false,
        moving: false,
      };
    const r = a.route,
      d = a.distance;
    if (d < r.straight)
      return {
        x: a.x + dx[a.d] * d,
        y: a.y + dy[a.d] * d,
        angle: Math.atan2(dy[a.d], dx[a.d]),
        done: false,
        moving: true,
      };
    const t = d - r.straight;
    if (t < r.arc) {
      const p = ringAt(r.entry + r.direction * t),
        q = ringAt(r.entry + r.direction * (t + 2));
      return {
        ...p,
        angle: Math.atan2(q.y - p.y, q.x - p.x),
        done: false,
        moving: true,
      };
    }
    return {
      x: 216,
      y: 229 - (t - r.arc),
      angle: -Math.PI / 2,
      done: t - r.arc > 100,
      entering: true,
      moving: true,
    };
  }

  function pill(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 13);
    ctx.fill();
  }

  function text(s, x, y, size = 16, color = "#63442c") {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y);
  }

  function drawCat(a, p) {
    if (p.moving && !p.entering && clock < (a.trailUntil || 0)) {
      const colors = ["#f1a8a5", "#f2d773", "#a6cd90", "#b9b6df"];
      ctx.save();
      for (let k = 1; k <= 7; k++) {
        const point = project(
          p.x - Math.cos(p.angle) * k * 6,
          p.y - Math.sin(p.angle) * k * 6,
        );
        ctx.globalAlpha = (1 - k / 8) * Math.min(1, (a.trailUntil - clock) * 2);
        ctx.fillStyle = colors[(k + a.i) % 4];
        ctx.fillRect(Math.round(point.x) - 2, Math.round(point.y) - 3, 4, 3);
      }
      ctx.restore();
    }

    const q = project(p.x, p.y),
      size =
        catScale *
        (a.shape === 1 || a.shape === 2 ? 0.72 : 0.8) *
        (0.65 + (p.y - 300) * 0.00022) *
        (a.leave !== null
          ? 1 - 0.14 * Math.min(1, Math.max(0, a.distance / a.route.straight))
          : 1);
    const moving = p.moving;
    const phase = (clock + a.i * 1.71) % 6;
    const breath = world.elevation && a.leave === null && !a.collision
      ? Math.sin(clock * 2.8 + a.i * 1.71) * .027
      : !moving && phase < 1 ? Math.sin(phase * Math.PI) * 0.012 : 0;
    const x = q.x,
      y = q.y;
    if (a.highlight) {
      ctx.strokeStyle = "#ffe08a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(
        x,
        y - 21.6 * catScale,
        24 * catScale,
        24 * catScale,
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
    if (!p.entering || p.y >= 183) {
      if (world.elevation) {
        const shadow = project(p.x + 8 * size, p.y + 4 * size);
        ctx.fillStyle = "rgba(49,68,43,.22)";
        ctx.beginPath();
        ctx.ellipse(shadow.x, shadow.y, 23 * size, 9 * size, .15, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = "#5a49252a";
      ctx.beginPath();
      ctx.ellipse(x, y, 15 * size, 3 * size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (image.complete && image.naturalWidth) {
      const direction =
        ((Math.round((p.angle - Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8;
      const row = (a.coat * 8 + direction) * 3 + 1 + Math.round(look),
        f = moving ? 1 + (Math.floor((p.distance ?? a.distance) / 5) % 16) : 0;
      ctx.save();
      if (p.entering) {
        const door = project(216, 183);
        ctx.beginPath();
        ctx.moveTo(-600, door.y);
        ctx.lineTo(door.x - 12, door.y);
        ctx.lineTo(door.x - 12, door.y - 38);
        ctx.lineTo(door.x + 12, door.y - 38);
        ctx.lineTo(door.x + 12, door.y);
        ctx.lineTo(1000, door.y);
        ctx.lineTo(1000, 1200);
        ctx.lineTo(-600, 1200);
        ctx.closePath();
        ctx.clip();
      }
      const age = a.leave === null ? -1 : clock - a.leave;
      const launch =
        age >= 0 && age < 0.24
          ? 0.13 *
            Math.sin((Math.min(1, age / 0.12) * Math.PI) / 2) *
            Math.max(0, 1 - Math.max(0, age - 0.12) / 0.12)
          : 0;
      const squash =
        p.squash ||
        launch ||
        (a.squeeze !== undefined && clock - a.squeeze < 0.4
          ? 0.09 * Math.exp(-(clock - a.squeeze) * 9)
          : 0) ||
        (moving ? Math.sin(((a.distance / 5) * Math.PI) / 8) * 0.025 : 0);
      const turn =
        moving && a.turn ? Math.max(-0.11, Math.min(0.11, a.turn * 0.1)) : 0;
      ctx.translate(x, y);
      ctx.rotate(turn);
      if (p.impactAxis === "x") ctx.scale(1 - squash, 1 + squash * 0.45);
      else if (p.impactAxis === "y") ctx.scale(1 + squash * 0.45, 1 - squash);
      else ctx.scale(1 + squash, 1 - squash);
      ctx.translate(-x, -y);
      if (a.leave === null && !a.collision)
        drawIdleCat(ctx, image, row, x, y, size, a.i, clock, world.elevation ? breath : 0, a.shape);
      else
        drawCatFrame(
          ctx,
          image,
          a.shape,
          f,
          row,
          x - 84 * size,
          y - 124 * size * (1 + breath),
          168 * size,
          168 * size * (1 + breath),
        );
      ctx.restore();
    }
  }

  function updateMotion(dt) {
    for (const a of cats) {
      const hit = a.collision;
      if (!hit) continue;
      if (!hit.hit && clock >= hit.contact) {
        hit.hit = true;
        hit.source.bumpAt = clock;
        const x = hit.source.x + dx[hit.source.d] * hit.distance,
          y = hit.source.y + dy[hit.source.d] * hit.distance;
        fx.impact(
          (x + hit.target.x) / 2,
          (y + hit.target.y) / 2,
          Math.atan2(dy[hit.source.d], dx[hit.source.d]),
          clock,
        );
      }
      if (clock >= hit.end) {
        if (a === hit.source) {
          a.cell = hit.destination;
          a.x = hit.destinationX;
          a.y = hit.destinationY;
        }
        a.collision = null;
      }
    }
    const steps = Math.max(1, Math.ceil(dt / 0.016)),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const at = clock - dt + (i + 1) * h;
      const poses = cats.map((a) => poseAt(a, at));
      if (doorOwner !== null) {
        const owner = cats[doorOwner];
        if (
          poses[doorOwner].done ||
          owner.route.straight + owner.route.arc - owner.distance < -42
        )
          doorOwner = null;
      }
      if (doorOwner === null) {
        const approaching = cats
          .filter(
            (a) =>
              a.leave !== null &&
              at >= a.leave &&
              !a.collision &&
              a.route.straight + a.route.arc - a.distance < 65 &&
              !poses[a.i].done &&
              !poses[a.i].entering &&
              (a.distance >= a.route.straight ||
                (a.route.arc < minGap &&
                  a.route.straight - a.distance <= minGap &&
                  !cats.some(
                    (b) =>
                      b !== a &&
                      b.leave !== null &&
                      at >= b.leave &&
                      !b.collision &&
                      b.distance >= b.route.straight &&
                      !poses[b.i].done &&
                      !poses[b.i].entering &&
                      Math.hypot(
                        poses[b.i].x - a.route.end.x,
                        poses[b.i].y - a.route.end.y,
                      ) < 90,
                  ))),
          )
          .sort(
            (a, b) =>
              Number(b.distance >= b.route.straight) -
                Number(a.distance >= a.route.straight) ||
              a.route.straight +
                a.route.arc -
                a.distance -
                (b.route.straight + b.route.arc - b.distance) ||
              a.i - b.i,
          );
        if (approaching.length) doorOwner = approaching[0].i;
      }

      for (const a of cats) {
        if (a.leave === null || at < a.leave || a.collision) continue;
        const before = poses[a.i];
        if (before.done) continue;
        const age = at - a.leave;
        let desired = age < 0.12 ? 0 : speed * returnBoost;
        const remaining = a.route.straight + a.route.arc + 100 - a.distance;
        if (remaining < 60) desired *= Math.max(0.3, remaining / 60);
        let limit = Infinity;
        if (
          doorOwner !== null &&
          doorOwner !== a.i &&
          a.route.straight + a.route.arc - a.distance < 90 &&
          !before.entering
        ) {
          limit = a.route.straight + a.route.arc - minGap;
        }
        const onRing = a.distance >= a.route.straight;
        for (const b of cats) {
          if (b === a || b.leave === null || at < b.leave || b.collision)
            continue;
          const p = poses[b.i];
          // The doorway is a visual exit, never a collision space.
          if (p.done || before.entering || p.entering) continue;
          const vx = p.x - before.x,
            vy = p.y - before.y,
            separation = Math.hypot(vx, vy);
          const otherRing = b.distance >= b.route.straight;
          const aheadA = a.route.straight + a.route.arc - a.distance;
          const aheadB = b.route.straight + b.route.arc - b.distance;
          const along =
            vx * Math.cos(before.angle) + vy * Math.sin(before.angle);
          const side = Math.abs(
            vx * Math.sin(before.angle) - vy * Math.cos(before.angle),
          );
          const sameLane = Math.cos(p.angle - before.angle) > 0.45;
          let yieldTo = false,
            gap = separation;
          if (onRing && otherRing && a.route.direction === b.route.direction) {
            gap = aheadA - aheadB;
            yieldTo = gap > 0 && gap < 58;
          } else if (!onRing && otherRing) {
            yieldTo = separation < 59 && a.route.straight - a.distance < 55;
          } else if (!onRing && !otherRing && sameLane) {
            yieldTo = along > 0 && along < 48 && side < 20;
            gap = along;
          }
          if (yieldTo) {
            desired = Math.min(desired, Math.max(0, (gap - 24 * catScale) * 8));
            const relative = Math.hypot(
              a.velocity * Math.cos(before.angle) -
                b.velocity * Math.cos(p.angle),
              a.velocity * Math.sin(before.angle) -
                b.velocity * Math.sin(p.angle),
            );
            if (
              separation < 39 &&
              relative > 22 &&
              at > (a.contactUntil || 0) &&
              at > (b.contactUntil || 0)
            ) {
              a.contactUntil = b.contactUntil = at + 0.65;
              a.squeeze = b.squeeze = at;
              a.velocity *= 0.55;
              fx.impact(
                (before.x + p.x) / 2,
                (before.y + p.y) / 2,
                before.angle,
                clock,
              );
            }
          }
          if (!onRing && otherRing) {
            const ringS =
              b.route.entry +
              b.route.direction * (b.distance - b.route.straight);
            const delta =
              ((((ringS - a.route.entry) * b.route.direction) % total) +
                total) %
              total;
            const hold = a.route.straight - minGap;
            if (
              (delta < minGap || delta > total - 90) &&
              a.distance <= hold + 0.01
            ) {
              limit = Math.min(limit, hold);
            }
          }
          if (
            onRing &&
            !otherRing &&
            !(doorOwner === a.i && aheadA < 65) &&
            b.distance > b.route.straight - minGap + 0.01
          ) {
            const ringS =
              a.route.entry +
              a.route.direction * (a.distance - a.route.straight);
            const toEntry =
              ((((b.route.entry - ringS) * a.route.direction) % total) +
                total) %
              total;
            if (toEntry > 0 && toEntry < 90 && toEntry < aheadA - 0.01)
              limit = Math.min(
                limit,
                a.distance + Math.max(0, toEntry - minGap),
              );
          }
          if (onRing && otherRing && a.route.direction === b.route.direction) {
            const gap =
              a.route.straight +
              a.route.arc -
              a.distance -
              (b.route.straight + b.route.arc - b.distance);
            if (gap > 0 && gap < 90)
              limit = Math.min(limit, a.distance + Math.max(0, gap - minGap));
          } else if (!onRing && !otherRing) {
            const vx = p.x - before.x,
              vy = p.y - before.y;
            const along =
              vx * Math.cos(before.angle) + vy * Math.sin(before.angle);
            const side = Math.abs(
              vx * Math.sin(before.angle) - vy * Math.cos(before.angle),
            );
            if (
              Math.cos(p.angle - before.angle) > 0.8 &&
              along > 0 &&
              along < 90 &&
              side < 15
            )
              limit = Math.min(limit, a.distance + Math.max(0, along - minGap));
          }
          if (
            !onRing &&
            !otherRing &&
            Math.abs(Math.cos(p.angle - before.angle)) < 0.2
          ) {
            const horizontal = dx[a.d] !== 0;
            const cx = horizontal ? b.x : a.x,
              cy = horizontal ? a.y : b.y;
            const crossA = (cx - a.x) * dx[a.d] + (cy - a.y) * dy[a.d];
            const crossB = (cx - b.x) * dx[b.d] + (cy - b.y) * dy[b.d];
            if (
              crossA >= 0 &&
              crossA <= a.route.straight &&
              crossB >= 0 &&
              crossB <= b.route.straight
            ) {
              const da = crossA - a.distance,
                db = crossB - b.distance;
              if (da > -minGap && db > -minGap) {
                const key = Math.min(a.i, b.i) + ":" + Math.max(a.i, b.i);
                let owner = crossings.get(key);
                if (owner === undefined) {
                  owner =
                    da < db - 0.01
                      ? a.i
                      : db < da - 0.01
                        ? b.i
                        : Math.min(a.i, b.i);
                  crossings.set(key, owner);
                }
                if (owner !== a.i && da >= 0) {
                  limit = Math.min(
                    limit,
                    Math.max(a.distance, crossA - minGap),
                  );
                  desired = Math.min(desired, Math.max(0, (da - minGap) * 7));
                }
              }
            }
          }
        }

        a.velocity += (desired - a.velocity) * (1 - Math.exp(-h * 10));
        const previousDistance = a.distance;
        const wanted = a.distance + a.velocity * h;
        a.distance = Math.max(a.distance, Math.min(wanted, limit));
        if (a.distance < wanted - 0.001) {
          a.velocity = Math.max(0, (a.distance - previousDistance) / h);
        }
        const after = poseAt(a, at);
        const turnImpulse = Math.atan2(
          Math.sin(after.angle - before.angle),
          Math.cos(after.angle - before.angle),
        );
        a.turn = (a.turn || 0) * Math.exp(-h / 0.15) + turnImpulse * 6;
        const step = Math.floor(a.distance / 40);
        if (step > a.stepIndex && a.velocity > 35 && !after.entering) {
          a.stepIndex = step;
          fx.step(
            after.x,
            after.y,
            after.angle,
            clock,
            a.distance >= a.route.straight,
            0.8 + Math.min(0.4, Math.abs(a.turn) * 2),
          );
        }
      }
    }
  }
  function markerAt(a) {
    return project(a.x - 18.4 * catScale, a.y - 47.2 * catScale);
  }

  function drawMarker(a) {
    const m = markerAt(a);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(Math.max(0.62, 0.8 * catScale), Math.max(0.62, 0.8 * catScale));
    ctx.rotate(Math.atan2(dy[a.d], dx[a.d]) + look * 0.04);
    ctx.strokeStyle = "#70523b";
    ctx.lineWidth = 2;
    ctx.fillStyle = "#fff4cc";
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(6, 0);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const heart = ["0110110","1222221","1322221","1222221","0122210","0012100","0001000"];
  const drop = ["00100","00100","01310","01321","13221","12221","01110"];
  function drawMood(icon, point, age) {
    if (age < 0 || age > .95) return;
    const palette = icon === heart ? ["","#9d4744","#ff7985","#fff4d9"] :
      ["","#466784","#79d6ef","#eaffff"];
    const x = Math.round(point.x), y = Math.round(point.y - age * 18);
    ctx.save();
    ctx.globalAlpha = Math.min(1, age * 10, (.95 - age) * 4);
    icon.forEach((row,j) => {
      for (let i=0;i<row.length;i++) if (row[i] !== "0") {
        ctx.fillStyle = palette[row[i]];
        ctx.fillRect(x+i*2,y+j*2,2,2);
      }
    });
    ctx.restore();
  }
  function drawCombo() {
    const age = clock - comboAt,
      bounce = Math.sin(Math.min(1, age / 0.3) * Math.PI) * 3;
    ctx.save();
    ctx.translate(236, 35 - bounce);
    ctx.strokeStyle = "#fff4d7";
    ctx.lineWidth = 3;
    ctx.font = "bold 15px monospace";
    ctx.strokeText(combo + " 连击", 0, 0);
    ctx.fillStyle = "#b86b32";
    ctx.fillText(combo + " 连击", 0, 0);
    const colors = ["#e9aa55", "#eea5a3", "#96be85", "#c5b0db"];
    for (let i = 0; i < (combo >= 8 ? 14 : 3); i++) {
      const angle = i * 2.4 + age * 2,
        r = combo >= 8 ? 25 + age * 15 : 26;
      ctx.fillStyle = colors[i % 4];
      ctx.fillRect(Math.cos(angle) * r, Math.sin(angle) * 10, 3, 3);
    }
    if (combo >= 3) {
      ctx.fillStyle = "#b78357";
      ctx.fillRect(-8, 12, 15, 4);
      ctx.beginPath();
      ctx.moveTo(7, 14);
      ctx.lineTo(12, 10);
      ctx.lineTo(12, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f5d59c";
      for (let i = 0; i < 3; i++) ctx.fillRect(-5 + i * 4, 11, 1, 6);
    }
    if (combo >= 5)
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = (1 - i / 5) * Math.max(0, 1 - age / 1.3);
        ctx.fillStyle = colors[i % 4];
        ctx.fillRect(-44 - i * 4, 8 - i * 2, 12, 2);
      }
    ctx.restore();
  }
  function tick(stamp) {
    const dt = last ? (stamp - last) / 1000 : 0;
    last = stamp;
    sceneTime += dt;
    if (!hidden) {
      clock += dt;
      updateMotion(dt);
    }
    look += (target - look) * (1 - Math.exp(-dt * 12));
    if (automatic && !hidden && clock >= nextAuto) {
      const a =
        level === 1 &&
        cats[8].leave === null &&
        !cats[8].collision &&
        !blocker(cats[8])
          ? cats[8]
          : cats.find((c) => c.leave === null && !c.collision && !blocker(c));
      if (a) send(a);
      nextAuto = clock + 0.36;
    }
    ctx.clearRect(0, 0, 432, 768);
    returnBoost +=
      ((cats.every((a) => a.leave !== null && a.distance >= a.route.straight) &&
      !cats.some((a) => a.collision)
        ? 1.55
        : 1) -
        returnBoost) *
      (1 - Math.exp(-dt * 3));
    const nearDoor =
      !hidden &&
      cats.some((a) => {
        if (a.leave === null) return false;
        const p = poseAt(a);
        return !p.done && a.route.straight + a.route.arc - a.distance < 100;
      });
    doorOpen += ((nearDoor ? 1 : 0) - doorOpen) * (1 - Math.exp(-dt * 8));
    world.draw(ctx, look, sceneTime, project, doorOpen);
    if (!hidden && imageState === "ready") {
      for (const a of cats)
        if (poseAt(a).done && !arrivedIds.has(a.i)) {
          arrivedIds.add(a.i);
          a.homeAt = clock;
          arrivedCats.push(a);
        }
      home.draw(ctx, image, project, clock, arrivedCats, look, cats.length, world.landmark);
    }
    if (!hidden) fx.drawGround(ctx, project, clock);
    if (imageState !== "ready") {
      world.foreground(ctx, look, sceneTime, project);
      pill(76, 356, 280, 54, "#fff0d4ed");
      text(
        imageState === "error"
          ? "猫咪图片加载失败，请检查 cats.png"
          : "小猫们正在准备出门…",
        216,
        383,
        15,
      );
      frame = requestAnimationFrame(tick);
      return;
    }
    if (
      !cats.some((c) => c.collision) &&
      cats.some((c) => c.leave === null) &&
      !cats.some((c) => c.leave === null && !blocker(c))
    ) {
      automatic = false;
      tip = "路堵住了，点重来";
      tipUntil = clock + 2;
    }
    const states = cats.map((a) => ({ a, p: poseAt(a) }));
    if (!hidden)
      states
        .filter((s) => !s.p.done)
        .sort((a, b) => a.p.y - b.p.y)
        .forEach((s) => {
          drawCat(s.a, s.p);
          if (s.p.moving && !s.p.entering)
            meadow.pass(s.p.x, s.p.y, s.p.angle, sceneTime);
        });
    if (!hidden) fx.drawAir(ctx, project, clock);
    world.foreground(ctx, look, sceneTime, project);
    meadow.draw(ctx, project, sceneTime);
    if (!hidden && world.elevation) {
      for (const {a,p} of states) {
        if (a.bumpAt !== undefined && a.leave === null && clock-a.bumpAt < 1.08)
          drawMood(drop,project(p.x+16*catScale,p.y,42*catScale),clock-a.bumpAt-.12);
      }
      for (const a of arrivedCats) {
        if (clock-a.homeAt < .95)
          drawMood(heart,project(209+(a.i%2 ? 29 : -29),183,48),clock-a.homeAt);
      }
    }
    if (!hidden) drawPreview();
    if (!hidden)
      cats.filter((a) => a.leave === null && !a.collision).forEach(drawMarker);
    const arrived = states.filter((s) => s.p.done).length;
    if (arrived === cats.length) {
      automatic = false;
      if (finishedAt === null) finishedAt = clock;
    }
    if (!hidden) {
      pill(17, 18, 128, 34, "#fff3d9ed");
      text("橘子小院 · " + level, 81, 35, 14);
      pill(326, 18, 89, 34, "#fff3d9ed");
      text("到家 " + arrived + "/" + cats.length, 370, 35, 14);
      const message =
        clock < tipUntil && (tip.includes("亮圈") || tip.includes("路堵"))
          ? tip.includes("路堵")
            ? tip
            : "先帮挡路猫让路"
          : "点猫送它回家";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff9e9";
      if (combo < 2 || clock - comboAt > 2) ctx.strokeText(message, 236, 35);
      ctx.fillStyle = "#6d593e";
      if (combo < 2 || clock - comboAt > 2) ctx.fillText(message, 236, 35);
      else drawCombo();
      if (arrived > previousArrived) {
        sound(arrived === cats.length ? "win" : "home");
        feedbackUntil = sceneTime + 0.8;
        previousArrived = arrived;
      }
      if (!world.elevation && sceneTime < feedbackUntil) {
        const p = project(216, 183);
        ctx.save();
        ctx.globalAlpha = (feedbackUntil - sceneTime) / 0.8;
        ctx.fillStyle = "#ffe7a0";
        ctx.fillRect(p.x - 11, p.y - 22, 22, 24);
        text(
          "♥",
          p.x,
          p.y - 30 - (0.8 - feedbackUntil + sceneTime) * 20,
          16,
          "#efa18b",
        );
        ctx.restore();
      }
      if (arrived === cats.length && clock - finishedAt >= 1) {
        pill(87, 335, 258, 90, "#fff1d8ef");
        text("全部回家啦！", 216, 368, 26);
        pill(146, 384, 140, 32, "#f4b35a");
        text("下一关 →", 216, 400, 16);
      }
    }
    const buttons = hidden
      ? [{ x: 177, w: 78, s: "恢复猫咪" }]
      : [
          { x: 24, w: 118, s: "重来" },
          {
            x: 157,
            w: 118,
            s:
              previousArrived === cats.length
                ? "再演示一次"
                : automatic
                  ? "停止派猫"
                  : "演示回家",
          },
          { x: 290, w: 118, s: "隐藏猫咪" },
        ];
    for (const b of buttons) {
      pill(b.x, 712, b.w, 44, "#9b754bd9");
      pill(
        b.x,
        708,
        b.w,
        44,
        b.s === "演示回家" || b.s === "停止派猫" ? "#f4b35aed" : "#fff0d4ed",
      );
      ctx.strokeStyle = "#a47745";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(b.s, b.x + b.w / 2, 730);
    }
    frame = requestAnimationFrame(tick);
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left - left) / scale,
      y: (e.clientY - r.top - top) / scale,
    };
  }

  function tap(p) {
    if (
      !hidden &&
      cats.every((a) => poseAt(a).done) &&
      finishedAt !== null &&
      clock - finishedAt >= 1 &&
      p.x >= 146 &&
      p.x <= 286 &&
      p.y >= 384 &&
      p.y <= 416
    ) {
      sound("tap");
      level++;
      reset();
      return;
    }
    if (p.y >= 704 && p.y <= 756) {
      if (hidden) {
        if (p.x >= 177 && p.x <= 255) {
          sound("tap");
          hidden = false;
        }
        return;
      }
      if (p.x >= 24 && p.x <= 142) {
        sound("tap");
        reset();
      } else if (p.x >= 157 && p.x <= 275) {
        sound("tap");
        if (cats.every((a) => poseAt(a).done)) {
          reset();
          automatic = true;
        } else automatic = !automatic;
        nextAuto = clock;
      } else if (p.x >= 290 && p.x <= 408) {
        sound("tap");
        hidden = true;
        selected = null;
      }
      return;
    }
    if (hidden || cats.every((a) => poseAt(a).done)) return;
    const hit = hitCat(p);
    if (hit) send(hit, true);
  }
  function hitCat(p) {
    const hit = cats
      .filter((a) => a.leave === null)
      .map((a) => {
        const q = project(a.x, a.y),
          m = markerAt(a),
          h = project(a.x + dx[a.d] * 14.4 * catScale, a.y - 31.2 * catScale);
        return {
          a,
          d: Math.min(
            Math.pow((p.x - q.x) / 22, 2) + Math.pow((p.y - q.y + 20) / 26, 2),
            Math.pow((p.x - h.x) / 22, 2) + Math.pow((p.y - h.y) / 22, 2),
            Math.hypot(p.x - m.x, p.y - m.y) / 13,
          ),
        };
      })
      .filter((h) => h.d <= 1)
      .sort((a, b) => a.d - b.d)[0];
    return hit?.a || null;
  }
  function drawPreview() {
    const hint =
      level === 1 && !operated && clock - hintStart >= 3 ? cats[8] : null;
    const a = selected || hint;
    if (!a || a.leave !== null || a.collision) return;
    const p = project(a.x, a.y);
    ctx.strokeStyle = "#fff1b0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 19 * catScale + 4, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!selected) {
      text("一队出发", p.x, p.y - 54 * catScale, 12, "#fff5cc");
      return;
    }
    const block = blocker(a),
      route = prepare(a),
      distance = block
        ? Math.max(
            0,
            (block.x - a.x) * dx[a.d] + (block.y - a.y) * dy[a.d] - minGap,
          )
        : route.straight;
    ctx.fillStyle = block ? "#eeb781" : "#fff3c6";
    for (let d = 10; d < distance; d += 10) {
      const q = project(a.x + dx[a.d] * d, a.y + dy[a.d] * d);
      ctx.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3);
    }
    if (block) {
      const q = project(block.x, block.y);
      text("×", q.x, q.y - 38 * catScale, 18, "#aa6849");
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (drag || !e.isPrimary) return;
    const p = pos(e);
    operated = true;
    selected = hidden ? null : hitCat(p);
    drag = {
      id: e.pointerId,
      ...p,
      start: look,
      moved: false,
    };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = pos(e);
    if (Math.hypot(p.x - drag.x, p.y - drag.y) > 7) drag.moved = true;
    if (drag.moved) selected = null;
    else if (selected && hitCat(p) !== selected) selected = null;
    if (drag.moved)
      target = Math.max(-1, Math.min(1, drag.start + (p.x - drag.x) / 140));
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const p = pos(e);
    if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 8) {
      if (selected && hitCat(p) === selected) send(selected, true);
      else if (p.y >= 704 || finishedAt !== null) tap(p);
    }
    selected = null;
    drag = null;
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
    selected = null;
  });
  window.addEventListener("blur", () => {
    drag = null;
    selected = null;
  });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(frame);
    last = 0;
    drag = null;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  });
  reset();
  resize();
  frame = requestAnimationFrame(tick);
})();
