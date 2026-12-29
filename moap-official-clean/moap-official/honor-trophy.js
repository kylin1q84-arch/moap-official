// Shared artwork for the season board, player archive and award details.
const trophies = new Map([
  ["H001", { art: "three-dragons", name: "大三元 · 三元杯" }],
  ["H002", { art: "one-bamboo", name: "幺鸡登顶 · 幺鸡杯", turn: "one-bamboo-turn" }],
  ["H003", { art: "four-winds", name: "四风拱星 · 四喜杯" }],
]);

export function honorTrophyName(id) {
  return trophies.get(id)?.name ?? "";
}

export function honorTrophyHtml(id, earned = true) {
  const trophy = trophies.get(id);
  if (!trophy) return "";
  const [theme, cup] = trophy.name.split(" · ");
  const base = "./assets/honors/" + trophy.art;
  const motion = trophy.turn ? "./assets/honors/" + trophy.turn : base;
  const loop = earned
    ? `<video data-motion="${motion}.mp4" muted loop playsinline preload="none" disablepictureinpicture disableremoteplayback${trophy.turn ? ' data-alpha="split"' : ''}></video>${trophy.turn ? '<canvas width="448" height="560"></canvas>' : ''}`
    : "";
  return `<span class="trophy-figure">
    <span class="honor-trophy" data-trophy="${id}" aria-hidden="true"><span class="trophy-art"><img src="${base}.webp" alt="" decoding="async" loading="lazy">${loop}</span></span>
    <span class="trophy-inscription">${theme}<span class="trophy-divider"> · </span>${cup}</span>
  </span>`;
}
