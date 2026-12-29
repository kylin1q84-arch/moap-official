// The WebP beneath the video remains visible until the first frame plays.
// Playback is limited to visible awards in the active view or open detail header.
const stillMode = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
const visible = new Set();
const tracked = new Set();
const turns = new WeakMap();

// The HD loop carries RGB on the left and a synchronized alpha mask on the right.
// Keep the original canvas available for browsers without WebGL or 60 fps decoding.
const hdTurns = new WeakMap();
let preferStandard = false;

function prepareHD(video) {
  if (!video.dataset.hd || preferStandard || navigator.deviceMemory < 4 ||
      navigator.hardwareConcurrency <= 2 || /^(slow-)?2g$/.test(navigator.connection?.effectiveType)) return;
  const standard = video.nextElementSibling;
  const canvas = standard.cloneNode(false);
  canvas.width = standard.width * 1.5;
  canvas.height = standard.height * 1.5;
  let gl;
  const lost = () => useStandard(video);
  function dispose() {
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.replaceWith(standard);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    hdTurns.delete(video);
  }
  try {
    gl = canvas.getContext("webgl", {alpha:true, premultipliedAlpha:true, depth:false, antialias:false});
    if (!gl) return;
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec2 p;
      varying vec2 uv;
      void main() {
        gl_Position = vec4(p, 0., 1.);
        uv = (p * vec2(1., -1.) + 1.) * vec2(.25, .5);
      }`);
    attach(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform sampler2D film;
      varying vec2 uv;
      void main() {
        float a = texture2D(film, uv + vec2(.5, 0.)).r;
        a = a < .019 ? 0. : (a > .981 ? 1. : a);
        gl_FragColor = vec4(texture2D(film, uv).rgb * a, a);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Trophy shader unavailable");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    if (gl.getError() !== gl.NO_ERROR) throw new Error("Trophy initialization failed");
    let first = true;
    function render() {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (first && gl.getError() !== gl.NO_ERROR) throw new Error("Trophy texture unavailable");
      first = false;
    }
    standard.replaceWith(canvas);
    canvas.addEventListener("webglcontextlost", lost);
    hdTurns.set(video, { render, dispose });
  } catch {
    dispose();
  }
}

// Never request both files up front. Keep the angular position if the device
// loses its graphics context or cannot decode the HD stream smoothly.
function useStandard(video) {
  const hd = hdTurns.get(video);
  const position = video.currentTime;
  video.pause();
  showStill(video);
  if (!hd) return;
  hd.dispose();
  video.src = video.dataset.motion;
  if (position > 0) video.currentTime = position;
  updatePlayback(video);
}

function standardPainter(canvas) {
  const { width, height } = canvas;
  const buffer = document.createElement("canvas");
  buffer.width = width * 2;
  buffer.height = height;
  const source = buffer.getContext("2d", { willReadFrequently: true });
  const target = canvas.getContext("2d");
  if (!source || !target) return;
  return video => {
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
  };
}

function startTurn(video) {
  if (turns.has(video)) return;
  const canvas = video.nextElementSibling;
  const hd = hdTurns.get(video);
  const render = hd?.render ?? standardPainter(canvas);
  if (!render || video.videoWidth !== canvas.width * 2 || video.videoHeight !== canvas.height) {
    useStandard(video);
    return;
  }
  let pending, lastTime = -1, sampleStart = video.currentTime, frames = 0;
  const nativeFrames = typeof video.requestVideoFrameCallback === "function";
  function draw() {
    if (video.paused || !turns.has(video)) return;
    try {
      if (video.readyState >= 2 && (nativeFrames || lastTime !== video.currentTime)) {
        render(video);
        video.parentElement.classList.add("is-turning");
        lastTime = video.currentTime;
        // Measure only advancing video, excluding network stalls, pauses and loop boundaries.
        if (hd) {
          const elapsed = lastTime - sampleStart;
          frames++;
          if (elapsed >= 4 && frames < elapsed * 32) {
            preferStandard = true;
            useStandard(video);
            return;
          }
          if (elapsed < 0 || elapsed >= 4) {
            sampleStart = lastTime;
            frames = 0;
          }
        }
      }
      pending = nativeFrames ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    } catch {
      useStandard(video);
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
  if (!video.hasAttribute("src")) {
    prepareHD(video);
    video.src = hdTurns.has(video) ? video.dataset.hd : video.dataset.motion;
  }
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
    hdTurns.get(video)?.dispose();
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
    video.addEventListener("error", () => { if (tracked.has(video) && video.error) useStandard(video); });
    observer.observe(video);
  }
  updateAll();
}

document.addEventListener("visibilitychange", updateAll);
stillMode.addEventListener?.("change", updateAll);
navigator.connection?.addEventListener?.("change", updateAll);
new MutationObserver(updateAll).observe(document.body, {attributes:true, attributeFilter:["class"]});
