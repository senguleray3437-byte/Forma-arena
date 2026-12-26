/* Her gucun ne yaptigini gosteren 2.4 sn'lik dongu animasyonu */
function playDemo(canvas, effect, p, kit, ballSkin) {
  const c = canvas.getContext("2d"), foe = { ...kit, primary: "#4b5563", secondary: "#d1d5db", hat: "none" };
  const lerp = (a, b, q) => a + (b - a) * Math.max(0, Math.min(1, q)), t0 = performance.now();
  (function frame(now) {
    if (!canvas.isConnected) return;
    const time = (now - t0) / 1000, k = (time % 2.4) / 2.4, on = k > .25;
    const g = c.createLinearGradient(0, 0, 0, 140); g.addColorStop(0, "#2f9e4f"); g.addColorStop(1, "#4fc46a");
    c.fillStyle = g; c.fillRect(0, 0, 280, 140);
    c.fillStyle = "#fff"; c.fillRect(268, 40, 8, 60); c.fillRect(4, 40, 8, 60);
    let x = 60, y = 90, bx = 140, by = 100, ex = 200, ey = 80, q = (k - .25) / .55, skin = ballSkin;
    const ring = (cx, cy, r, col) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); };
    const aura = col => { if (on) ring(x, y - 4, 24 + Math.sin(time * 12) * 3, col); };
    if (effect === "speed") { x = on ? lerp(60, 130, q * 2) : lerp(40, 60, k * 4); aura("#ffe14d"); if (on) bx = lerp(140, 265, q * 2 - 1); if (on && q < .5) { c.fillStyle = "#ffffff99"; for (let i = 0; i < 4; i++) c.fillRect(x - 40 - i * 8, y - 14 + i * 8, 22, 3); } }
    if (effect === "fire" || effect === "rocket") { x = on ? (effect === "rocket" ? 120 : lerp(60, 122, q * 3)) : 60; const s = effect === "rocket" ? q * 1.6 : q * 2 - .7; bx = lerp(140, 270, s); by = lerp(100, 75, s); if (on && s > 0) for (let i = 1; i < 7; i++) Portrait.ball3(c, bx - i * 9, by + i * 2, 9 - i, "#ff7a00"); aura("#ff7a00"); }
    if (effect === "magnet") { if (on) { bx = lerp(140, 75, q); for (let i = 0; i < 3; i++) ring(x, y, 70 - ((time * 60 + i * 22) % 60), "#ff5cc8aa"); } }
    if (effect === "stun" || effect === "freeze") { ex = 150; bx = on ? lerp(105, 260, q * 2 - .8) : 105; x = on ? lerp(70, 180, q - .2) : 70; if (on) { if (effect === "stun") ring(60, 86, q * 140, "#ffe14d"); else { c.fillStyle = "#bfeaff66"; c.fillRect(0, 0, 280, 140); } } }
    if (effect === "blink") { bx = 180; if (on) { x = 160; if (q < .3) { ring(60, 86, 30 * q * 3, "#b07cff"); ring(160, 86, 30 - 90 * q, "#b07cff"); } bx = lerp(180, 265, q * 2 - .8); } }
    if (effect === "shield") { ex = lerp(230, 85, k * 2.2); aura("#7ee8ff"); if (on) bx = lerp(100, 260, q * 2 - 1); x = on ? lerp(60, 90, q) : 60; bx = on ? bx : 100; }
    if (effect === "curve") { x = on ? lerp(60, 122, q * 3) : 60; const s = q * 1.8 - .5; bx = lerp(140, 270, s); by = 100 - Math.sin(Math.max(0, Math.min(1, s)) * Math.PI) * 75; ex = 215; }
    if (effect === "wall") { x = 90; y = 110; bx = k < .55 ? lerp(260, 66, k / .55) : lerp(66, 220, (k - .55) * 2.2); by = 75; ex = 240; if (on) { c.fillStyle = "#8ee8ff"; c.fillRect(48, 35, 10, 75); c.fillStyle = "#fff8"; c.fillRect(50, 38, 3, 69); } }
    if (effect === "clone") { x = 70; y = 112; bx = on ? lerp(110, 265, q * 1.8 - .8) : 110; by = on ? 60 : 110; if (on) Portrait.sprite(c, lerp(70, 100, q * 3), lerp(112, 55, q * 3), p, kit, time, 1.2); }
    if (effect === "energy") { c.fillStyle = "#0008"; c.fillRect(60, 14, 160, 16); c.fillStyle = "#d93bff"; c.fillRect(62, 16, on ? lerp(50, 156, q * 2) : 50, 12); if (on) for (let i = 0; i < 4; i++) Portrait.ball3(c, lerp(x, 90 + i * 30, q * 2 - i * .1), lerp(y, 22, q * 2 - i * .1), 6, "#d93bff"); }
    if (effect !== "clone" && effect !== "energy") {
      const frozen = on && (effect === "freeze" || (effect === "stun" && q > .25));
      Portrait.sprite(c, ex, ey, { ...p, id: p.id + 3, hairStyle: 1, role: "FWD" }, foe, time, 1.2, !frozen);
      if (frozen) { c.fillStyle = effect === "stun" ? "#ffe14d" : "#8ee8ffaa"; c.font = "22px system-ui"; c.textAlign = "center"; c.fillText(effect === "stun" ? "✦ ✦" : "❄", ex, ey - 38); }
    }
    Portrait.sprite(c, x, y, p, kit, time, 1.3);
    Portrait.ball(c, bx, by, 9, skin, time * 8);
    requestAnimationFrame(frame);
  })(t0);
}
