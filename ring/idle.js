(function () {
  "use strict";
  const atlas = new Image();
  atlas.src = new URL("idle.png", document.currentScript.src).href;
  window.drawIdleCat = function (ctx, image, row, x, y, size, id, clock, breath=0) {
    const phase = (clock + id * 1.713) % 14;
    let frame = -1;
    if (phase < 0.22) frame = 0;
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
    if (id % 5 === 0 && phase > 9.4 && phase < 10.6) {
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
