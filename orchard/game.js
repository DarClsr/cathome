'use strict';
const createOrchard = require('./orchard');
const paintOrchard = require('./garden');
const screen = wx.createCanvas();
const garden = wx.createCanvas();
const drawGarden = paintOrchard(garden);
const cats = wx.createImage();
let game, frame, running = false, visible = true, elapsed = 0, previous;
function resize() {
  const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  const capsule = wx.getMenuButtonBoundingClientRect();
  const inset = Math.max(info.safeArea ? info.safeArea.top : 0, capsule.bottom + 8);
  const bottom = info.safeArea ? Math.max(0, info.windowHeight - info.safeArea.bottom) : 0;
  game.resize(info.windowWidth, info.windowHeight, info.pixelRatio || 1, inset, bottom);
}
function tick(time) {
  if (!running) return;
  if (previous !== undefined) elapsed += Math.max(0, time - previous) / 1000;
  previous = time;
  game.draw(elapsed);
  frame = requestAnimationFrame(tick);
}
function start() {
  if (!game || !visible || running) return;
  running = true;
  previous = undefined;
  frame = requestAnimationFrame(tick);
}
let primaryTouch;
wx.onTouchStart(event => {
  if(!game||!visible||primaryTouch!==undefined||!event.changedTouches.length)return;
  const t=event.changedTouches[0];primaryTouch=t.identifier;game.pointerDown(t.clientX,t.clientY);
});
wx.onTouchMove(event => {
  const t=event.changedTouches.find(t=>t.identifier===primaryTouch);
  if(game&&visible&&t)game.pointerMove(t.clientX,t.clientY);
});
wx.onTouchEnd(event => {
  const t=event.changedTouches.find(t=>t.identifier===primaryTouch);
  if(game&&visible&&t){game.pointerUp(t.clientX,t.clientY);primaryTouch=undefined;}
});
wx.onTouchCancel(() => {primaryTouch=undefined;if(game)game.pointerCancel();});
wx.onWindowResize(() => { if (game) resize(); });
wx.onHide(() => { visible = false; primaryTouch=undefined; if(game)game.pointerCancel(); running = false; if (frame !== undefined) cancelAnimationFrame(frame); frame = undefined; previous = undefined; });
wx.onShow(() => { visible = true; start(); });
cats.onload = () => { game = createOrchard(screen, drawGarden, cats); resize(); game.draw(elapsed); start(); };
cats.onerror = error => { console.error('小猫图片加载失败', error); wx.showModal({ title: '图片加载失败', content: '请检查游戏目录中的 cats.png。', showCancel: false }); };
cats.src = 'cats.png';
