/* Ozgun ikonlar ve animasyonlu emojiler (tamami SVG, dis dosya yok) */
const Art = (() => {
  const wrap = (body, cls = "ic") => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
  const ICON = {
    gem: '<path d="M22 14h56l18 26-46 50L4 40Z" fill="#35e0c2" stroke="#0b5f55" stroke-width="6"/><path d="M22 14l12 26 16-26 16 26 12-26M4 40h92M34 40l16 50 16-50" fill="none" stroke="#bafff2" stroke-width="3"/>',
    gold: '<circle cx="50" cy="50" r="44" fill="#ffc933" stroke="#9a6400" stroke-width="7"/><circle cx="50" cy="50" r="28" fill="#ffe27a"/><path d="M50 28l6 15 16 1-12 11 4 16-14-9-14 9 4-16-12-11 16-1Z" fill="#c98a00"/>',
    evo: '<circle cx="50" cy="50" r="44" fill="#a23bff" stroke="#46107d" stroke-width="7"/><path d="M34 20Q70 40 34 62Q24 72 34 82M66 20Q30 40 66 62Q76 72 66 82" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M40 33h20M40 50h20M40 68h20" stroke="#ffd6ff" stroke-width="5"/>',
    cup: '<path d="M28 12h44v24q0 26-22 30-22-4-22-30Z" fill="#ffc933" stroke="#8a5600" stroke-width="6"/><path d="M28 20H10q0 26 24 28M72 20h18q0 26-24 28" fill="none" stroke="#ffc933" stroke-width="8"/><path d="M43 64h14v14h14v12H29V78h14Z" fill="#e09a00" stroke="#8a5600" stroke-width="5"/>',
    drop: '<path d="M50 6Q86 48 86 64a36 30 0 0 1-72 0Q14 48 50 6Z" fill="#d93bff" stroke="#5b0d7a" stroke-width="7"/>',
    chest: '<path d="M10 42q2-28 40-28t40 28Z" fill="#c9772f" stroke="#5a2f0c" stroke-width="6"/><rect x="10" y="42" width="80" height="44" rx="6" fill="#a85d1f" stroke="#5a2f0c" stroke-width="6"/><path d="M26 18v68M74 18v68" stroke="#ffc933" stroke-width="8"/><rect x="40" y="36" width="20" height="22" rx="4" fill="#ffc933" stroke="#8a5600" stroke-width="4"/>',
    shop: '<path d="M12 40l8-26h60l8 26Z" fill="#ff5c5c"/><path d="M12 40q10 16 19 0 9 16 19 0 9 16 19 0 9 16 19 0" fill="#fff"/><path d="M20 52h60v36H20Z" fill="#ffd27a"/><path d="M42 62h16v26H42Z" fill="#7a4a1d"/>',
    team: '<path d="M32 12L8 28l10 18 10-5v47h44V41l10 5 10-18-24-16q-18 16-36 0Z" fill="#4db8ff" stroke="#0d3f7a" stroke-width="6"/><path d="M44 46h12v32H44Z" fill="#fff"/>',
    battle: '<circle cx="50" cy="50" r="42" fill="#fff" stroke="#1b1b22" stroke-width="7"/><path d="M50 32l17 13-6 20H39l-6-20Z" fill="#1b1b22"/><path d="M50 32V9M67 45l22-8M61 65l13 20M39 65L26 85M33 45l-22-8" stroke="#1b1b22" stroke-width="6"/>',
    style: '<path d="M14 74L10 22l24 24 16-34 16 34 24-24-4 52Z" fill="#ffc933" stroke="#8a5600" stroke-width="6"/><rect x="14" y="74" width="72" height="14" rx="4" fill="#ff5c9d"/>',
    pass: '<path d="M10 24h80v18a9 9 0 0 0 0 18v18H10V60a9 9 0 0 0 0-18Z" fill="#b96bff" stroke="#43127a" stroke-width="6"/><path d="M50 32l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="#fff"/>',
    smile: '<circle cx="50" cy="50" r="44" fill="#ffd93b" stroke="#7a4d00" stroke-width="7"/><circle cx="35" cy="40" r="7"/><circle cx="65" cy="40" r="7"/><path d="M28 60q22 26 44 0Z" fill="#7a1f1f"/>' };
  ICON.club = '<path d="M50 6L12 20v28q4 32 38 46 34-14 38-46V20Z" fill="#ff8a3d" stroke="#7a2f00" stroke-width="7"/><circle cx="50" cy="38" r="11" fill="#fff"/><path d="M30 70q2-20 20-20t20 20Z" fill="#fff"/>';
  const icon = (n, cls) => wrap(ICON[n], cls);

  const eye = (x, y = 42) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="9" fill="#1a1320"/><circle cx="${x + 2}" cy="${y - 3}" r="2.5" fill="#fff"/>`;
  const EYES = {
    dot: eye(35) + eye(65),
    happy: '<path d="M26 44q9-14 18 0M56 44q9-14 18 0" fill="none" stroke="#1a1320" stroke-width="6" stroke-linecap="round"/>',
    wink: eye(35) + '<path d="M56 43q9-9 18 0" fill="none" stroke="#1a1320" stroke-width="6" stroke-linecap="round"/>',
    angry: eye(35, 46) + eye(65, 46) + '<path d="M22 28l24 12M78 28L54 40" stroke="#1a1320" stroke-width="7" stroke-linecap="round"/>',
    shades: '<path d="M18 34h64v6q-2 16-16 16t-15-15h-2q-1 15-15 15T18 40Z" fill="#111"/><path d="M24 39l12 0-8 10Z" fill="#fff8"/>',
    big: '<g fill="#fff" stroke="#1a1320" stroke-width="3"><circle cx="35" cy="40" r="13"/><circle cx="65" cy="40" r="13"/></g><circle cx="35" cy="40" r="5"/><circle cx="65" cy="40" r="5"/>',
    star: [35, 65].map(x => `<path d="M${x} 29l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1Z" fill="#fff200" stroke="#a15c00" stroke-width="2"/>`).join(""),
    heart: [35, 65].map(x => `<path d="M${x} 52q-22-15-8-23 6-2 8 5 2-7 8-5 14 8-8 23Z" fill="#ff2d6f"/>`).join("") };
  const MOUTH = {
    smile: '<path d="M32 66q18 16 36 0" fill="none" stroke="#1a1320" stroke-width="6" stroke-linecap="round"/>',
    laugh: '<path d="M27 60h46q-3 28-23 28T27 60Z" fill="#6e1423"/><path d="M36 80q14-10 28 0-14 12-28 0Z" fill="#ff6b81"/><path d="M29 61h42v6H29Z" fill="#fff"/>',
    sad: '<path d="M34 76q16-16 32 0" fill="none" stroke="#1a1320" stroke-width="6" stroke-linecap="round"/>',
    o: '<ellipse cx="50" cy="72" rx="11" ry="14" fill="#4a0d1a"/>',
    flat: '<path d="M36 70h28" stroke="#1a1320" stroke-width="6" stroke-linecap="round"/>',
    smirk: '<path d="M36 72q18 6 32-10" fill="none" stroke="#1a1320" stroke-width="6" stroke-linecap="round"/>' };
  const anim = (attr, values, dur) => `<animate attributeName="${attr}" values="${values}" dur="${dur}" repeatCount="indefinite"/>`;
  const EXTRA = {
    tear: `<circle cx="30" cy="54" r="5" fill="#59c8ff">${anim("cy", "52;88", ".9s")}${anim("opacity", "1;0", ".9s")}</circle>`,
    crown: '<path d="M26 22L22 0l16 10L50-4l12 14 16-10-4 22Z" fill="#ffc933" stroke="#8a5600" stroke-width="3"/>',
    fire: `<path d="M20 26Q14 0 32 10 34-8 50 2 66-8 68 10 86 0 80 26 50 8 20 26Z" fill="#ff7a00">${anim("fill", "#ff7a00;#ffd000;#ff3d00;#ff7a00", ".5s")}</path>`,
    mask: '<path d="M8 32h84v22H8Z" fill="#161a2e"/><g fill="#fff"><ellipse cx="35" cy="43" rx="9" ry="5"/><ellipse cx="65" cy="43" rx="9" ry="5"/></g>',
    question: `<text x="80" y="24" font-size="34" font-weight="900" fill="#fff" stroke="#000" stroke-width="2">?${anim("y", "26;16;26", "1s")}</text>`,
    antenna: `<path d="M38 14L28-2M62 14L72-2" stroke="#2d6b2d" stroke-width="5"/><circle cx="28" cy="0" r="6" fill="#d6ff3f">${anim("r", "4;8;4", ".8s")}</circle><circle cx="72" cy="0" r="6" fill="#d6ff3f">${anim("r", "8;4;8", ".8s")}</circle>`,
    cup: '<g transform="translate(58 58) scale(.42)">' + ICON.cup + "</g>",
    spark: [[10, 16], [88, 22], [86, 82], [12, 80]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff">${anim("opacity", "0;1;0", .6 + i * .2 + "s")}</circle>`).join("") };
  // [id, enderlik, renk, goz, agiz, animasyon, ek]
  const EMOJI = [
    ["happy", 0, "#ffd93b", "happy", "smile", "bounce"], ["laugh", 0, "#ffd93b", "happy", "laugh", "shake"], ["wink", 0, "#ffd93b", "wink", "smirk", "tilt"], ["sad", 0, "#8fd0ff", "dot", "sad", "droop", "tear"],
    ["angry", 1, "#ff6b4a", "angry", "sad", "shake"], ["cool", 1, "#ffd93b", "shades", "smirk", "tilt"], ["wow", 1, "#ffc9de", "big", "o", "pulse"], ["meh", 1, "#cfd6e6", "dot", "flat", "tilt"],
    ["love", 2, "#ffb3c7", "heart", "smile", "pulse"], ["star", 2, "#ffb52e", "star", "laugh", "bounce"], ["cry", 2, "#6fb7ff", "happy", "o", "shake", "tear"], ["champ", 2, "#8ee26b", "happy", "laugh", "bounce", "cup"],
    ["ninja", 3, "#8b7bd8", "dot", "flat", "float", "mask"], ["alien", 3, "#7ee081", "big", "smile", "float", "antenna"], ["puzzle", 3, "#4fd6d0", "big", "flat", "tilt", "question"], ["ghost", 3, "#eef1ff", "dot", "o", "float", "spark"],
    ["king", 4, "#ffcf33", "shades", "laugh", "bounce", "crown"], ["inferno", 4, "#ff5a1f", "angry", "laugh", "pulse", "fire"], ["legend", 4, "#ffe566", "star", "smirk", "spin", "spark"], ["emperor", 4, "#c77dff", "heart", "laugh", "float", "crown"]
  ].map(([id, rarity, color, eyes, mouth, move, extra]) => ({ id, rarity, color, eyes, mouth, move, extra }));
  function emoji(id) {
    const e = EMOJI.find(x => x.id === id);
    return `<svg class="emo ${e.move}" viewBox="-6 -12 112 118" role="img" aria-label="${id}"><circle cx="50" cy="52" r="44" fill="${e.color}" stroke="#2a1c3a" stroke-width="5"/><ellipse cx="34" cy="24" rx="16" ry="9" fill="#fff6"/>${EYES[e.eyes]}${MOUTH[e.mouth]}${EXTRA[e.extra] || ""}</svg>`;
  }
  return { icon, emoji, EMOJI };
})();
