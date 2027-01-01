// Shared artwork for the season board, player archive and award details.
const trophies = new Map([
  ["H001", { art: "three-dragons-satin", name: "大三元 · 三元杯", turn: "three-dragons-jade-turn", width: 560 }],
  ["H002", { art: "one-bamboo-satin", name: "幺鸡登顶 · 幺鸡杯", turn: "one-bamboo-dunhuang-turn", width: 448 }],
  ["H003", { art: "four-winds-star", name: "四风拱星 · 四喜杯", turn: "four-winds-star-turn", width: 336 }],
]);

export function honorTrophyName(id) {
  return trophies.get(id)?.name ?? "";
}

export function honorTrophyHtml(id, earned = true) {
  const trophy = trophies.get(id);
  if (!trophy) return "";
  const [theme, cup] = trophy.name.split(" · ");
  const base = "./assets/honors/" + trophy.art;
  const motion = "./assets/honors/" + trophy.turn;
  const loop = earned
    ? `<video data-motion="${motion}.mp4" muted loop playsinline preload="none" data-hd="${motion}-60.mp4" disablepictureinpicture disableremoteplayback data-alpha="split"></video><canvas width="${trophy.width}" height="560"></canvas>`
    : "";
  return `<span class="trophy-figure">
    <span class="honor-trophy" data-trophy="${id}" aria-hidden="true"><span class="trophy-art"><img src="${base}.webp" alt="" decoding="async" loading="lazy">${loop}</span></span>
    <span class="trophy-inscription">${theme}<span class="trophy-divider"> · </span>${cup}</span>
  </span>`;
}
