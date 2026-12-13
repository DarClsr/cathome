(function () {
  "use strict";
  window.createMeadow = function (gardenButterflies = false) {
    let blades = [],
      tracks = new Map();
    const cloudCanvas = document.createElement("canvas");
    cloudCanvas.width = 228;
    cloudCanvas.height = 108;
    const cloudCtx = cloudCanvas.getContext("2d");
    const lobes = [
      [-46, 3, 42, 24],
      [-15, -12, 48, 30],
      [27, -6, 45, 26],
      [56, 8, 31, 20],
    ];
    for (let y = 0; y < 108; y += 2)
      for (let x = 0; x < 228; x += 2) {
        let alpha = 0;
        for (const [dx, dy, rx, ry] of lobes) {
          const d = Math.hypot((x + 1 - 114 - dx) / rx, (y + 1 - 54 - dy) / ry);
          alpha = Math.max(
            alpha,
            d < 0.78
              ? 0.22
              : d < 0.94
                ? 0.16
                : d < 1.1
                  ? 0.085
                  : d < 1.22
                    ? 0.03
                    : 0,
          );
        }
        if (alpha) {
          cloudCtx.fillStyle = "rgba(82,103,125," + alpha + ")";
          cloudCtx.fillRect(x, y, 2, 2);
        }
      }
    function reset() {
      blades = [];
      tracks.clear();
    }
    function pass(x, y, angle, time) {
      if (x < 76 || x > 356 || y < 264 || y > 548) return;
      const key = Math.round(x / 14) + ":" + Math.round(y / 14);
      if (time - (tracks.get(key) ?? -100) < 0.5) return;
      tracks.set(key, time);
      blades.push({ x, y, angle, t: time });
      if (blades.length > 100) blades = blades.slice(-100);
      if (tracks.size > 450)
        for (const [k, t] of tracks) if (time - t > 2) tracks.delete(k);
    }
    function dot(ctx, x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }
    function draw(ctx, project, time) {
      ctx.save();
      // A cached fine-pixel silhouette drifts continuously under the world camera.
      const clouds = [
        { x: ((time * 27 + 160) % 760) - 160, y: 306 },
        { x: ((time * 25 + 460) % 760) - 160, y: 475 },
        { x: ((time * 28 + 660) % 760) - 160, y: 592 },
      ];
      for (const cloud of clouds) {
        const origin = project(cloud.x, cloud.y, 0),
          ux = project(cloud.x + 1, cloud.y, 0),
          uy = project(cloud.x, cloud.y + 1, 0);
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.transform(
          ux.x - origin.x,
          ux.y - origin.y,
          uy.x - origin.x,
          uy.y - origin.y,
          origin.x,
          origin.y,
        );
        ctx.drawImage(cloudCanvas, -114, -54);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      blades = blades.filter((p) => time - p.t < 1.25);
      for (const p of blades) {
        const u = Math.max(0, (time - p.t) / 1.25),
          bend = Math.sin(((1 - u) * Math.PI) / 2) * 4;
        for (let side = -1; side <= 1; side += 2) {
          const x = p.x - Math.sin(p.angle) * side * 7,
            y = p.y + Math.cos(p.angle) * side * 7;
          const a = project(x, y, 0),
            b = project(
              x - Math.sin(p.angle) * side * bend,
              y + Math.cos(p.angle) * side * bend,
              3 - bend * 0.4,
            );
          ctx.globalAlpha = (1 - u) * 0.8;
          ctx.strokeStyle = side < 0 ? "#6f9f45" : "#c0d982";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(Math.round(a.x), Math.round(a.y));
          ctx.lineTo(Math.round(b.x), Math.round(b.y));
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      for (let i = 0; !gardenButterflies && i < 2; i++) {
        const t = time * 0.36 + i * 2.3,
          x = 216 + Math.sin(t * 0.75) * 130,
          y = 414 + Math.cos(t * 0.61 + i) * 105,
          z = 16 + Math.sin(t * 2) * 6;
        const q = project(x, y, z),
          open = Math.sin(time * 9 + i) > 0;
        dot(
          ctx,
          q.x - (open ? 4 : 2),
          q.y - 2,
          open ? 3 : 1,
          3,
          i ? "#fff0b1" : "#e4c5ed",
        );
        dot(ctx, q.x + 1, q.y - 2, open ? 3 : 1, 3, i ? "#f4d27e" : "#b18ac4");
        dot(ctx, q.x, q.y - 1, 1, 3, "#6f6548");
      }
      // Source screen heights match the actual canopies; z and ground Y cancel at birth.
      const sources = [
        [91, 130],
        [354, 138],
        [18, 672],
        [354, 682],
        [80, 140],
        [344, 148],
        [8, 688],
        [366, 699],
      ];
      const silhouette = [
        "           #",
        "        ### ",
        "      ##### ",
        "    ####### ",
        "  #######   ",
        "#######     ",
        "  ##        ",
      ];
      for (let i = 0; i < sources.length; i++) {
        const age = (time + i * 0.81 + 1.1) % 6.5,
          duration = 5.2,
          u = age / duration;
        if (u > 1) continue;
        const [sx, sy] = sources[i],
          back = i % 4 < 2;
        const sway = (Math.sin(age * 2 + i) - Math.sin(i)) * 13;
        const x = sx + age * (back ? 8 : 4) + sway;
        const height = back ? 65 : 40;
        const y = sy + height + u * (back ? 95 : 5),
          z = height * (1 - u);
        const shadow = project(x + 3, y + 2, 0),
          q = project(x, y, z);
        const fade = Math.min(1, age * 5, (duration - age) * 2.5);
        ctx.globalAlpha = 0.17 * fade;
        dot(ctx, shadow.x - 3, shadow.y, 7, 2, "#5f6347");
        ctx.globalAlpha = 0.97 * fade;
        const colors =
          i % 3 === 0
            ? ["#94592e", "#e99836", "#ffe395"]
            : i % 3 === 1
              ? ["#96722e", "#efc24e", "#fff0a9"]
              : ["#8b512f", "#d97932", "#ffc976"];
        const flip = 0.35 + 0.65 * Math.abs(Math.cos(age * 2.3 + i));
        ctx.save();
        ctx.translate(Math.round(q.x), Math.round(q.y));
        ctx.scale(flip, 1);
        // Asymmetric diagonal blade with a narrow pointed tip and trailing petiole.
        for (let yy = 0; yy < 7; yy++)
          for (let xx = 0; xx < 12; xx++) {
            if (silhouette[yy][xx] !== "#") continue;
            const interior =
              yy > 0 &&
              yy < 6 &&
              xx > 0 &&
              xx < 11 &&
              silhouette[yy][xx - 1] === "#" &&
              silhouette[yy][xx + 1] === "#" &&
              silhouette[yy - 1][xx] === "#" &&
              silhouette[yy + 1][xx] === "#";
            dot(ctx, xx - 6, yy - 3, 1, 1, interior ? colors[1] : colors[0]);
          }
        dot(ctx, -6, 3, 3, 1, colors[0]);
        dot(ctx, -7, 4, 2, 1, colors[0]);
        for (let v = 0; v < 6; v++)
          dot(ctx, v - 3, 2 - Math.floor(v * 0.6), 1, 1, colors[2]);
        dot(ctx, 0, -1, 1, 2, colors[2]);
        ctx.restore();
      }
      ctx.restore();
    }
    return { reset, pass, draw };
  };
})();
