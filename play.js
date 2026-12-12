const canvas = document.querySelector("canvas");
const pad = document.querySelector("#pad");
const loading = document.querySelector("#loading");
const full = document.querySelector("#full");
const touches = new Map();
let held = new Set();

// Godot listens for physical keys on its canvas. Combine fingers before releasing a key.
function syncKeys() {
  const next = new Set([...touches.values()].flat());
  if (next.size === held.size && [...next].every(code => held.has(code))) return;
  for (const code of new Set([...held, ...next])) {
    const down = next.has(code);
    if (held.has(code) === down) continue;
    const key = code.startsWith("Key") ? code.slice(3).toLowerCase() : code;
    canvas.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", {
      code, key, bubbles: true, cancelable: true
    }));
    document.querySelector('[data-code="' + code + '"], [data-dir="' + code + '"]').classList.toggle("active", down);
  }
  held = next;
}
function directions(event) {
  const rect = pad.getBoundingClientRect();
  let x = (event.clientX - rect.left) / rect.width - 0.5;
  let y = (event.clientY - rect.top) / rect.height - 0.5;
  if (matchMedia("(orientation: portrait)").matches) [x,y] = [y,-x];
  const keys = [];
  if (Math.hypot(x,y) > .11) {
    if (Math.abs(x) > Math.abs(y) * .42) keys.push(x < 0 ? "KeyA" : "KeyD");
    if (Math.abs(y) > Math.abs(x) * .42) keys.push(y < 0 ? "KeyW" : "KeyS");
  }
  return keys;
}
for (const control of document.querySelectorAll("[data-code], #pad")) {
  function press(event) {
    touches.set(event.pointerId, control === pad ? directions(event) : [control.dataset.code]);
    syncKeys();
  }
  control.onpointerdown = event => {
    event.preventDefault();
    canvas.focus();
    control.setPointerCapture(event.pointerId);
    press(event);
  };
  control.onpointermove = event => {
    if (control === pad && touches.has(event.pointerId)) press(event);
  };
  control.onlostpointercapture = control.onpointerup = control.onpointercancel = event => {
    touches.delete(event.pointerId);
    syncKeys();
  };
}
function releaseAll() {
  touches.clear();
  syncKeys();
}
window.addEventListener("blur", releaseAll);
document.addEventListener("visibilitychange", releaseAll);
const start = document.querySelector("#start");
const installed = matchMedia("(display-mode: fullscreen)").matches || navigator.standalone;
full.hidden = installed || !document.fullscreenEnabled;
async function enterFullscreen() {
  if (full.hidden || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation?.lock?.("landscape");
  } catch (error) {
    console.info("Fullscreen or rotation unavailable", error.message);
    // Keep the viewport-sized landscape layout if either API is unavailable.
  }
}
full.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await enterFullscreen();
  canvas.focus();
};
start.onclick = () => {
  enterFullscreen();
  loading.hidden = true;
  canvas.focus();
};
document.addEventListener("fullscreenchange", () => {
  releaseAll();
  full.setAttribute("aria-label", document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen");
});
function status(message) {
  start.hidden = true;
  releaseAll();
  loading.hidden = false;
  loading.querySelector("strong").textContent = message;
  loading.querySelector("progress").hidden = true;
}
async function launch() {
  if (location.protocol === "file:") return status("Open the website over HTTP or HTTPS to play Ashvale.");
  try {
    const engine = new Engine({
      canvas, canvasResizePolicy: 0, executable: "game/index",
      fileSizes: { "game/index.wasm": 38156010, "game/index.pck": 13509900 },
      onExit: () => status("Thanks for playing Ashvale.")
    });
    await engine.startGame({
      onProgress(current, total) {
        if (total) loading.querySelector("progress").value = current / total;
      }
    });
    loading.querySelector("progress").hidden = true;
    loading.querySelector("strong").textContent = "Ashvale · The Thirteenth Bell";
    start.hidden = false;
    if (full.hidden) start.textContent = "Start game";
  } catch (error) {
    console.error(error);
    status("Ashvale couldn’t start. Check your connection and try a browser with WebGL 2 enabled.");
  }
}
launch();



