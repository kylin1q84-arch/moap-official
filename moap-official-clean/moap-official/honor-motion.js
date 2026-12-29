// The WebP beneath the video remains visible until the first frame plays.
// Playback is limited to visible awards in the active view or open detail header.
const stillMode = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
const visible = new Set();
const tracked = new Set();
const turns = new WeakMap();

// Both halves come from the same decoded frame. The right half is coverage,
// so the page background stays visible through the rotating mountain.
function startTurn(video) {
  if (turns.has(video)) return;
  const canvas = video.nextElementSibling;
  const { width, height } = canvas;
  const buffer = document.createElement("canvas");
  buffer.width = width * 2;
  buffer.height = height;
  const source = buffer.getContext("2d", { willReadFrequently: true });
  const target = canvas.getContext("2d");
  if (!source || !target || video.videoWidth !== width * 2 || video.videoHeight !== height) {
    video.pause();
    return;
  }

  let pending, lastTime = -1;
  const nativeFrames = typeof video.requestVideoFrameCallback === "function";
  function draw() {
    if (video.paused || !turns.has(video)) return;
    try {
      if (video.readyState >= 2 && (nativeFrames || lastTime !== video.currentTime)) {
        source.drawImage(video, 0, 0);
        const frame = source.getImageData(0, 0, width * 2, height);
        const pixels = frame.data, stride = width * 4;
        for (let row = 0; row < pixels.length; row += stride * 2) {
          for (let i = row; i < row + stride; i += 4) {
            const alpha = pixels[i + stride];
            pixels[i + 3] = alpha < 5 ? 0 : alpha > 250 ? 255 : alpha;
          }
        }
        target.putImageData(frame, 0, 0, 0, 0, width, height);
        video.parentElement.classList.add("is-turning");
        lastTime = video.currentTime;
      }
      pending = nativeFrames ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    } catch {
      // A restricted canvas must never expose the packed video.
      video.pause();
      showStill(video);
    }
  }
  turns.set(video, () => {
    if (pending !== undefined) {
      if (nativeFrames) video.cancelVideoFrameCallback(pending);
      else cancelAnimationFrame(pending);
    }
    video.parentElement?.classList.remove("is-turning");
    turns.delete(video);
  });
  draw();
}

function stopTurn(video) {
  turns.get(video)?.();
}

function showStill(video) {
  video.classList.remove("is-playing");
  stopTurn(video);
}

function updatePlayback(video) {
  const active = visible.has(video) && !document.hidden && !stillMode.matches &&
    !navigator.connection?.saveData && (video.closest(".profile-honor-modal-header") ||
      (video.closest(".view.active") && !document.body.classList.contains("modal-open")));
  if (!active) {
    if (!video.paused) video.pause();
    stopTurn(video);
    return;
  }
  if (!video.paused || video.error) return;
  video.muted = true;
  if (!video.hasAttribute("src")) video.src = video.dataset.motion;
  // A browser in power-saving mode may disallow muted inline playback.
  video.play().catch(() => {
    if (video.paused) showStill(video);
  });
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
    stopTurn(video);
    video.removeAttribute("src");
    video.load();
  }
  for (const video of document.querySelectorAll(".honor-trophy video[data-motion]")) {
    if (tracked.has(video)) continue;
    tracked.add(video);
    video.addEventListener("playing", () => {
      if (video.paused || !tracked.has(video)) return;
      if (video.dataset.alpha === "split") return startTurn(video);
      video.classList.add("is-playing");
    });
    video.addEventListener("pause", () => { if (video.paused) stopTurn(video); });
    video.addEventListener("error", () => showStill(video));
    observer.observe(video);
  }
  updateAll();
}

document.addEventListener("visibilitychange", updateAll);
stillMode.addEventListener?.("change", updateAll);
navigator.connection?.addEventListener?.("change", updateAll);
new MutationObserver(updateAll).observe(document.body, {attributes:true, attributeFilter:["class"]});
