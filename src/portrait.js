/* Prosedurel portre ve saha sprite'i. Forma rengi yalnizca kit parametresinden gelir:
   kit = {primary, secondary, gk, accent}. Karakter verisi renk icermez, bu yuzden
   900 karakterin tamami tek secimle aninda boyanir. */
const Portrait = (() => {
  const HAIR = [
    "", // 0 kel
    "M28 40Q30 16 50 17Q70 16 72 40Q62 27 50 28Q38 27 28 40Z",
    "M27 44Q22 12 52 14Q80 14 73 44Q70 28 58 26Q45 34 30 30Z",
    "M29 36Q28 24 36 22L38 10L45 19L50 6L55 19L64 10L63 22Q73 26 71 36Q50 24 29 36Z",
    "M28 42Q14 34 24 24Q22 10 38 14Q46 4 58 12Q76 8 76 24Q88 34 72 42Q70 26 50 27Q30 26 28 42Z",
    "M27 40Q26 14 50 15Q76 14 74 42L80 72L70 66L69 36Q50 24 31 36L30 66L20 72Z",
    "M43 28Q40 2 50 3Q60 2 57 28Z",
    "M28 38Q30 18 50 18Q70 18 72 38Q50 28 28 38ZM68 22Q92 24 84 54Q80 34 68 30Z",
    "M28 40Q28 18 50 18Q72 18 72 40L68 30L62 34L57 27L50 33L43 27L38 34L32 30Z",
    "M28 40Q30 20 50 19Q70 20 72 40Q70 26 50 25Q30 26 28 40ZM41 14a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z"];
  const FACE = [
    "", // kas yeterli
    '<path d="M38 60Q50 56 62 60Q50 63 38 60Z" fill="H"/>',
    '<path d="M32 58Q34 76 50 77Q66 76 68 58Q62 68 50 65Q38 68 32 58Z" fill="H"/>',
    '<path d="M63 40l7 12" stroke="#8d3d35" stroke-width="2"/>',
    '<g fill="#8d5a3b"><circle cx="37" cy="53" r="1"/><circle cx="41" cy="55" r="1"/><circle cx="60" cy="55" r="1"/><circle cx="64" cy="53" r="1"/></g>',
    '<path d="M45 70h10l-5 7Z" fill="H"/>',
    '<g stroke="A" stroke-width="3"><path d="M32 52l10 3M68 52l-10 3"/></g>',
    '<path d="M36 39l13 4M64 39l-13 4" stroke="#111" stroke-width="3"/>'];
  const ACC = [
    "",
    '<path d="M28 34Q50 25 72 34v6Q50 31 28 40Z" fill="A"/>',
    '<circle cx="27" cy="55" r="3" fill="A"/>',
    '<g fill="none" stroke="#111" stroke-width="2"><rect x="34" y="43" width="13" height="9" rx="3"/><rect x="53" y="43" width="13" height="9" rx="3"/><path d="M47 46h6"/></g>',
    '<rect x="44" y="52" width="12" height="3" rx="1" fill="#fff"/>',
    '<path d="M35 82Q50 96 65 82" fill="none" stroke="#f2c14e" stroke-width="2.5"/>',
    '<path d="M29 30Q50 6 71 30Q50 22 29 30Z" fill="A"/>',
    '<path d="M31 77Q50 90 69 77l-2 9Q50 97 33 86Z" fill="A"/>'];
  const BOOT = ["#111111","#f5f5f5","#ffcc00","#ff3d71","#00d1b2","#7c4dff"];

  const HAT = {
    none: "", band: '<path d="M28 33Q50 23 72 33v6Q50 29 28 39Z" fill="A"/>',
    cap: '<path d="M27 34Q28 10 50 11Q72 10 73 34ZM60 30h26v6H60Z" fill="A"/>',
    phones: '<path d="M24 50Q22 14 50 15Q78 14 76 50" fill="none" stroke="#222" stroke-width="5"/><g fill="A"><rect x="19" y="42" width="10" height="18" rx="4"/><rect x="71" y="42" width="10" height="18" rx="4"/></g>',
    party: '<path d="M36 27L50 1L64 27Z" fill="#ff4fa3"/><circle cx="50" cy="4" r="4" fill="#ffe14d"/>',
    horns: '<path d="M32 28Q20 20 24 4Q30 18 42 22ZM68 28Q80 20 76 4Q70 18 58 22Z" fill="#d7263d"/>',
    halo: '<ellipse cx="50" cy="11" rx="20" ry="6" fill="none" stroke="#ffe14d" stroke-width="4"/>',
    crown: '<path d="M30 28L28 6L40 18L50 3L60 18L72 6L70 28Z" fill="#ffc933" stroke="#a86b00" stroke-width="2"/>' };

  function svg(p, kit, evolved) {
    const shirt = p.role === "GK" ? kit.gk : kit.primary;
    const fill = s => s.replace(/"H"/g, `"${p.hairColor}"`).replace(/"A"/g, `"${kit.accent}"`);
    const hair = HAIR[p.hairStyle] ? `<path d="${HAIR[p.hairStyle]}" fill="${p.hairColor}"/>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="100" height="120" role="img" aria-label="${p.name}">
<defs><radialGradient id="g" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${evolved ? "#d46bff" : "#7fd4ff"}"/><stop offset="1" stop-color="${evolved ? "#3a1266" : "#1c3f9e"}"/></radialGradient></defs><rect width="100" height="120" rx="8" fill="url(#g)"/>
<path d="M12 120Q14 84 36 78L50 86L64 78Q86 84 88 120Z" fill="${shirt}"/>
<path d="M45 85h10v35H45Z" fill="${kit.secondary}"/>
<path d="M36 78L50 92L64 78L58 75L50 83L42 75Z" fill="${kit.secondary}"/>
<path d="M42 68h16v12l-8 7-8-7Z" fill="${p.skinTone}"/>
<ellipse cx="50" cy="48" rx="22" ry="26" fill="${p.skinTone}"/>
<g fill="#161616"><circle cx="41" cy="47" r="2.6"/><circle cx="59" cy="47" r="2.6"/></g>
<path d="M36 41h10M54 41h10" stroke="${p.hairColor}" stroke-width="2.2"/>
<path d="M50 49l-2 8h4M43 64Q50 68 57 64" fill="none" stroke="#5b2c25" stroke-width="1.6"/>
${fill(FACE[p.faceFeature])}${hair}${fill(ACC[p.accessory])}${fill(HAT[kit.hat || "none"])}
<rect x="72" y="104" width="20" height="8" rx="3" fill="${BOOT[p.bootStyle]}"/></svg>`;
  }

  const cache = new Map();
  function url(p, kit, evolved) {
    const k = [p.id, kit.primary, kit.secondary, kit.gk, kit.accent, kit.hat, +!!evolved].join();
    if (!cache.has(k)) {
      if (cache.size > 600) cache.clear();
      cache.set(k, "data:image/svg+xml," + encodeURIComponent(svg(p, kit, evolved)));
    }
    return cache.get(k);
  }

  /* 2.5D sprite: hacim isik gradyanlariyla verilir (ust-sol isik) */
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), m = f < 0 ? 0 : 255, q = Math.abs(f);
    return "rgb(" + [16, 8, 0].map(k => Math.round(((n >> k) & 255) * (1 - q) + m * q)).join() + ")";
  }
  function ball3(c, x, y, r, col) {
    const g = c.createRadialGradient(x - r * .4, y - r * .45, r * .1, x, y, r * 1.1);
    g.addColorStop(0, shade(col, .45)); g.addColorStop(.55, col); g.addColorStop(1, shade(col, -.45));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  function capsule(c, x1, y1, x2, y2, w, col) {
    c.lineCap = "round"; c.strokeStyle = shade(col, -.45); c.lineWidth = w;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = col; c.lineWidth = w * .65; c.beginPath(); c.moveTo(x1 - w * .12, y1); c.lineTo(x2 - w * .12, y2); c.stroke();
  }
  function sprite(c, x, y, p, kit, t, scale = 1, moving = true) {
    const sw = moving ? Math.sin(t * 11 + p.id) : 0, shirt = p.role === "GK" ? kit.gk : kit.primary;
    c.save(); c.translate(x, y); c.scale(scale, scale);
    c.fillStyle = "#0005"; c.beginPath(); c.ellipse(3, 14, 14, 6, 0, 0, 7); c.fill();
    for (const s of [-1, 1]) {
      capsule(c, s * 4, 4, s * 5, 12 + s * sw * 3, 6, p.skinTone);
      ball3(c, s * 5 + 1, 13 + s * sw * 3, 3.6, BOOT[p.bootStyle]);
    }
    capsule(c, -9, -6, -13, 3 + sw * 4, 5.5, p.skinTone); capsule(c, 9, -6, 13, 3 - sw * 4, 5.5, p.skinTone);
    const g = c.createLinearGradient(-11, -8, 11, 6);
    g.addColorStop(0, shade(shirt, .35)); g.addColorStop(.5, shirt); g.addColorStop(1, shade(shirt, -.45));
    c.fillStyle = g; c.strokeStyle = "#0008"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-10, -9); c.quadraticCurveTo(0, -13, 10, -9); c.lineTo(7, 6); c.quadraticCurveTo(0, 9, -7, 6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = kit.secondary; c.fillRect(-2, -10, 4, 16); c.fillRect(-7.5, 4, 15, 4);
    ball3(c, 0, -17, 9, p.skinTone);
    if (p.hairStyle) {
      c.fillStyle = p.hairColor; c.beginPath();
      if (p.hairStyle === 6) c.ellipse(0, -26, 2.5, 6, 0, 0, 7);
      else c.ellipse(0, -21, 9.6, p.hairStyle === 4 || p.hairStyle === 5 ? 8 : 5.5, 0, Math.PI, 0);
      c.fill();
    }
    c.fillStyle = "#111"; c.fillRect(-4.5, -17, 2.4, 3); c.fillRect(2, -17, 2.4, 3);
    hat(c, kit.hat, kit.accent);
    c.restore();
  }
  function hat(c, h, acc) {
    const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); };
    if (h === "band") { c.fillStyle = acc; c.fillRect(-9, -23, 18, 3.5); }
    if (h === "cap") { c.fillStyle = acc; c.beginPath(); c.ellipse(0, -22, 10, 8, 0, Math.PI, 0); c.fill(); c.fillRect(3, -24, 12, 3); }
    if (h === "phones") { c.strokeStyle = "#222"; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -18, 11, Math.PI, 0); c.stroke(); ball3(c, -10, -17, 3.6, acc); ball3(c, 10, -17, 3.6, acc); }
    if (h === "party") poly("#ff4fa3", [[-6, -24], [0, -39], [6, -24]]);
    if (h === "horns") { poly("#d7263d", [[-8, -22], [-11, -33], [-3, -25]]); poly("#d7263d", [[8, -22], [11, -33], [3, -25]]); }
    if (h === "halo") { c.strokeStyle = "#ffe14d"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, -32, 10, 3, 0, 0, 7); c.stroke(); }
    if (h === "crown") poly("#ffc933", [[-8, -23], [-9, -33], [-4, -28], [0, -35], [4, -28], [9, -33], [8, -23]]);
  }
  const BALLS = { classic: ["#ffffff", "#1b1b22"], melon: ["#3fae4a", "#14521f"], ice: ["#bdefff", "#2b8fd6"],
    fire: ["#ffb02e", "#b91c1c"], galaxy: ["#6d3fd1", "#e9d5ff"], gold: ["#ffcf33", "#9a6400"] };
  function ball(c, x, y, r, skin, spin, lift = 0) {
    const [base, mark] = BALLS[skin] || BALLS.classic;
    c.fillStyle = "#0006"; c.beginPath(); c.ellipse(x + 3 + lift * .3, y + r * .8, r * (1 - lift / 60), r * .45, 0, 0, 7); c.fill();
    y -= lift;
    ball3(c, x, y, r, base);
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = mark;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * 1.57, px = x + Math.cos(a) * r * .72, py = y + Math.sin(a) * r * .72;
      c.beginPath(); c.arc(px, py, r * .26, 0, 7); c.fill();
    }
    c.beginPath(); c.arc(x, y, r * .28, 0, 7); c.fill();
    c.fillStyle = "#fff8"; c.beginPath(); c.ellipse(x - r * .35, y - r * .45, r * .28, r * .18, -.6, 0, 7); c.fill();
    c.restore();
  }
  return { svg, url, sprite, ball, ball3 };
})();
