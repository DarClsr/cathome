(function () {
  "use strict";
  const atlas = new Image();
  atlas.src = new URL("idle.png", document.currentScript.src).href;
  const base = document.currentScript.src;
  const banks = new Map();
  window.prepareCatShapes = function (shapes) {
    const active = new Set(shapes);
    for (const id of banks.keys()) if (!active.has(id)) banks.delete(id);
    for (const id of active) {
      if (!id || banks.has(id)) continue;
      const sheets = ["cats", "idle"].map(name => {
        const sheet = new Image();
        sheet.src = new URL("coats/" + name + "-" + id + ".png", base).href;
        return sheet;
      });
      banks.set(id, sheets);
    }
  };
  // Every body shape uses the original four-coat layout.
  window.drawCatFrame = function (ctx, image, shape, frame, row, x, y, w, h, idle=false) {
    const sheets = banks.get(shape);
    if (sheets) {
      const extra = sheets[Number(idle)];
      if (extra.complete && extra.naturalWidth) image = extra;
      else if (idle && sheets[0].naturalWidth) {
        image = sheets[0];
        frame = 0;
      }
    }
    ctx.drawImage(image, frame * 84, row * 84, 84, 84, x, y, w, h);
  };
  window.drawIdleCat = function (ctx, image, row, x, y, size, id, clock, breath=0, shape=0) {
    const phase = (clock + id * 1.713) % 14;
    let frame = -1;
    if (phase < 0.22) frame = 0;
    else if (phase > 3 && phase < 4.1) frame = phase < 3.55 ? 1 : 2;
    else if (phase > 9 && phase < 10.8) frame = 3;
    const ready = atlas.complete && atlas.naturalWidth > 0;
    drawCatFrame(
      ctx,
      frame >= 0 && ready ? atlas : image,
      shape,
      frame >= 0 && ready ? frame : 0,
      row,
      x - 84 * size,
      y - 124 * size * (1 + breath),
      168 * size * (1 + breath),
      168 * size,
      frame >= 0 && ready,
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
