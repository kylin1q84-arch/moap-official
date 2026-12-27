// Shared artwork for the season board, player archive and award details.
const artwork = new Map([
  ["H001", "three-dragons"],
  ["H002", "one-bamboo"],
  ["H003", "four-winds"],
]);

export function honorTrophyHtml(id, earned = true) {
  const name = artwork.get(id);
  if (!name) return "";
  const base = "./assets/honors/" + name;
  const loop = earned
    ? `<video data-motion="${base}.mp4" muted loop playsinline preload="none" disablepictureinpicture disableremoteplayback></video>`
    : "";
  return `<span class="honor-trophy" data-trophy="${id}" aria-hidden="true"><span class="trophy-art"><img src="${base}.webp" alt="" decoding="async" loading="lazy">${loop}</span></span>`;
}
