// The WebP beneath the video remains visible until the first frame plays.
// Playback is limited to visible awards in the active view or open detail header.
const stillMode = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
const visible = new Set();
const tracked = new Set();

function updatePlayback(video) {
  const active = visible.has(video) && !document.hidden && !stillMode.matches &&
    !navigator.connection?.saveData && (video.closest(".profile-honor-modal-header") ||
      (video.closest(".view.active") && !document.body.classList.contains("modal-open")));
  if (!active) {
    if (!video.paused) video.pause();
    return;
  }
  if (!video.paused || video.error) return;
  video.muted = true;
  if (!video.hasAttribute("src")) video.src = video.dataset.motion;
  // A browser in power-saving mode may disallow muted inline playback.
  video.play().catch(() => video.classList.remove("is-playing"));
}

const observer = typeof IntersectionObserver === "function" && new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!tracked.has(target)) continue;
    if (isIntersecting) visible.add(target);
    else visible.delete(target);
    updatePlayback(target);
  }
});

function updateAll() {
  tracked.forEach(updatePlayback);
}

export function refreshHonorMotion() {
  if (!observer) return;
  for (const video of tracked) {
    if (video.isConnected) continue;
    observer.unobserve(video);
    tracked.delete(video);
    visible.delete(video);
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  for (const video of document.querySelectorAll(".honor-trophy video[data-motion]")) {
    if (tracked.has(video)) continue;
    tracked.add(video);
    video.addEventListener("playing", () => video.classList.add("is-playing"));
    video.addEventListener("error", () => video.classList.remove("is-playing"));
    observer.observe(video);
  }
  updateAll();
}

document.addEventListener("visibilitychange", updateAll);
stillMode.addEventListener?.("change", updateAll);
navigator.connection?.addEventListener?.("change", updateAll);
new MutationObserver(updateAll).observe(document.body, {attributes:true, attributeFilter:["class"]});
