// The planes come alive: they lean to the cursor, twirl when you touch them, and settle again. Loaded by site.js the first time somebody moves.
// Each plane keeps its still picture until the live one has drawn exactly the same pose, so nobody sees the change
import { studioSoon, turn, POSE } from './plane.js?v=14';

export async function fly(boxes, tap) {
  const draw = await studioSoon(); if (!draw) return;
  const spring = (k, c) => ({ x: 0, v: 0, to: 0, step(dt) { this.v += ((this.to - this.x) * k - this.v * c) * dt; this.x += this.v * dt; return Math.abs(this.v) + Math.abs(this.to - this.x) > .0015; }, rest() { this.x = this.to; this.v = 0; } });
  const planes = boxes.map((box) => {
    const c = document.createElement('canvas'), img = box.querySelector('img'); c.setAttribute('aria-hidden', 'true');
    return { box, img, c, g: c.getContext('2d'), pose: POSE[box.dataset.pose], over: false, seen: false, on: false, yaw: spring(60, 11), pitch: spring(60, 11), roll: spring(52, 9), x: spring(46, 9), y: spring(46, 9), spin: spring(17, 6.4), hop: spring(40, 7) };
  });
  const parts = (p) => [p.yaw, p.pitch, p.roll, p.x, p.y, p.spin, p.hop];
  function paint(p) {
    const w = p.box.clientWidth, px = Math.round(w * Math.min(2, devicePixelRatio || 1)); if (!px) return;
    if (p.c.width !== px) p.c.width = p.c.height = px; else p.g.clearRect(0, 0, px, px);
    const [a, b, r] = p.pose; p.g.drawImage(draw(turn(a + p.yaw.x, b + p.pitch.x, r + p.roll.x + p.spin.x), px), 0, 0);
    p.c.style.transform = `translate(${(p.x.x * w).toFixed(2)}px,${((p.y.x - p.hop.x) * w).toFixed(2)}px)`;
    if (!p.on) { p.on = true; p.box.append(p.c); p.img.style.visibility = 'hidden'; }
  }
  let raf = 0, was = 0, at = null;
  function loop(now) {
    const dt = Math.min(.034, (now - was) / 1000 || .016); was = now; raf = 0; let busy = false;
    if (at) aim();
    for (const p of planes) { if (!p.seen) continue; let moving = false; for (const s of parts(p)) for (let i = 0; i < 2; i++) moving = s.step(dt / 2) || moving; if (moving) { busy = true; p.still = false; paint(p); } else if (!p.still) { p.still = true; parts(p).forEach((s) => s.rest()); if (!p.spin.to || Math.abs(p.spin.to) > 6) p.spin.x = p.spin.to = 0; paint(p); } }
    if (busy) raf = requestAnimationFrame(loop);
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(loop); } };
  // Where the pointer is, seen from the plane: 0 in its middle, 1 at the tip of its wing
  const from = (p, x, y) => { const r = p.box.getBoundingClientRect(), w = r.width || 1; return [(x - r.left - w / 2) / (w * .40), (y - r.top - w / 2) / (w * .26), r]; };
  function twirl(p, dir) { p.spin.to += dir * Math.PI * 2; p.spin.v += dir * 5; p.hop.v += .55; p.yaw.v += dir * .9; p.still = false; go(); }
  function aim() {
    for (const p of planes) {
      if (!p.seen) continue; const [x, y] = from(p, at.x, at.y), d = Math.hypot(x, y), near = Math.max(0, 1 - Math.max(0, d - .5) / 2.2), k = near * near * (3 - 2 * near);
      // it turns its nose to the cursor, banks into the turn and drifts a little towards it
      const cx = Math.max(-1.4, Math.min(1.4, x)), cy = Math.max(-1.6, Math.min(1.6, y)); p.yaw.to = -cx * .20 * k; p.pitch.to = -cy * .20 * k; p.roll.to = (cx * .30 + cy * .16) * k; p.x.to = cx * .045 * k; p.y.to = cy * .04 * k;
      const inside = d < (p.over ? 1.35 : 1); if (inside && !p.over && Math.abs(p.spin.to - p.spin.x) < 1.2) twirl(p, (at.dx || 1) < 0 ? -1 : 1); p.over = inside;
    }
  }
  const rest = () => { at = null; for (const p of planes) { p.over = false; p.yaw.to = p.pitch.to = p.roll.to = p.x.to = p.y.to = 0; } go(); };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || !planes.some((p) => p.seen)) return; at = { x: e.clientX, y: e.clientY, dx: e.movementX }; go(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', rest);
  // A tap or a click on a plane: another twirl. A finger that scrolls is not a tap, and buttons keep their own click
  let down = null; const hit = (x, y, dx) => { for (const p of planes) if (p.seen) { const [a, b] = from(p, x, y); if (Math.hypot(a, b) < 1.25) { twirl(p, dx < 0 ? -1 : 1); return true; } } return false; };
  addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, { passive: true });
  addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && e.timeStamp - down.t < 500 && !e.target.closest('a,button,dialog')) hit(e.clientX, e.clientY, 1); down = null; }, { passive: true });
  addEventListener('resize', () => planes.forEach((p) => { if (p.on) paint(p); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { const p = planes.find((q) => q.box === e.target); p.seen = e.isIntersecting; if (p.seen && !p.on) (p.img.complete ? Promise.resolve() : p.img.decode().catch(() => {})).then(() => paint(p)); }), { rootMargin: '80px' });
  planes.forEach((p) => io.observe(p.box));
  if (tap) setTimeout(() => hit(tap.x, tap.y, 1), 60);
}
