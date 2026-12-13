(function () {
  "use strict";
  const atlas = new Image();
  const farm = typeof createFarm3D === "function";
  atlas.src = new URL(farm ? "../farm3d/gestures.png" : "idle.png", document.currentScript.src).href;
  const swish = [3,4,5,5,4,3,-1,6,7,8,8,7,6,-1,3,4,3,-1];
  const stretch = [9,10,11,12,12,12,12,11,10,9];
  const twitch = [2,1,2,-1,2,1,2];
  function gesture(t) {
    if (t < .19) return 0;
    if (t >= .55 && t < 1.99) return swish[Math.floor((t-.55)/.08)] ?? -1;
    if (t >= 2.65 && t < 3.14) return twitch[Math.floor((t-2.65)/.07)] ?? -1;
    if (t >= 3.5 && t < 3.72) return 0;
    if (t >= 4 && t < 5.2) return stretch[Math.floor((t-4)/.12)] ?? -1;
    if (t >= 5.9 && t < 7.34) return swish[Math.floor((t-5.9)/.08)] ?? -1;
    return -1;
  }
  window.drawIdleCat = function (ctx, image, row, x, y, size, id, clock, breath=0) {
    const phase = (clock + id * 1.713) % 14;
    let frame = -1;
    if (farm) frame = gesture((clock + id * 3.057 + .65) % 8);
    else if (phase < 0.22) frame = 0;
    else if (phase > 3 && phase < 4.1) frame = phase < 3.55 ? 1 : 2;
    else if (phase > 9 && phase < 10.8) frame = 3;
    const ready = atlas.complete && atlas.naturalWidth > 0;
    ctx.drawImage(
      frame >= 0 && ready ? atlas : image,
      frame >= 0 && ready ? frame * 84 : 0,
      row * 84,
      84,
      84,
      x - 84 * size,
      y - 124 * size * (1 + breath),
      168 * size * (1 + breath),
      168 * size,
    );
    if (!farm && id % 5 === 0 && phase > 9.4 && phase < 10.6) {
      const t = phase - 9.4;
      ctx.save();
      ctx.globalAlpha = Math.sin((t / 1.2) * Math.PI) * 0.8;
      ctx.fillStyle = "#fff6d4";
      ctx.font = "bold " + Math.max(8, Math.round(10 * size)) + "px monospace";
      ctx.fillText(
        id % 2 ? "z" : "♡",
        Math.round(x + 21 * size),
        Math.round(y - 67 * size - t * 6),
      );
      ctx.restore();
    }
  };
})();
