const find = selector => document.querySelector(selector);
const availability = find("#availability");
function notifyPlayer(title, message) {
  find("#notice").textContent = title;
  find("#availability p").textContent = message;
  availability.showModal();
}
for (const [id, url] of Object.entries(releases)) {
  document.getElementById(id).href = url;
}

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
});

const music = find("audio");
const sound = find("#sound");
music.volume = 0.4;
const tracks = [music.getAttribute("src"), music.dataset.fallback];
let attempt = 0;
sound.onclick = async () => {
  const id = ++attempt;
  if (!music.paused) return music.pause();
  const current = music.getAttribute("src");
  const other = tracks.find(track => track !== current);
  for (const track of [current, other]) {
    if (music.error || music.getAttribute("src") !== track) music.src = track;
    try {
      await music.play();
      return;
    } catch (error) {
      // A second tap can cancel playback while the first request is buffering.
      if (id !== attempt || error.name === "AbortError") return;
      if (error.name === "NotAllowedError") {
        notifyPlayer("Sound blocked", "Allow this site to play audio in your browser settings, then try again.");
        return;
      }
    }
  }
  notifyPlayer("Sound unavailable", "Bellhaven’s theme couldn’t load. Check your connection and try again.");
};
find("#retry-sound").onclick = () => {
  availability.close();
  sound.click();
};
function updateSound() {
  sound.setAttribute("aria-pressed", String(!music.paused));
  find("#sound span").textContent = music.paused ? "Sound off" : "Sound on";
  find("#waves").setAttribute("d", music.paused ? "m16 9 6 6m0-6-6 6" : "M16 8q4 4 0 8M19 5q7 7 0 14");
}
music.onplaying = music.onpause = updateSound;

const scenes = [
  ["01_bellhaven_establishing", "Bellhaven Village"],
  ["06_briarwood_forest", "Briarwood Forest"],
  ["11_ironwatch_fortress", "Ironwatch Keep"],
  ["10_floodmill_village", "Floodmill"],
  ["09_mirror_grove_unsolved", "Mirror Grove"],
  ["12_dawnspire_mountain", "Dawnspire Mountain"]
];
const gallery = find("#gallery");
const viewer = find("#viewer");
const wrap = index => (index + scenes.length) % scenes.length;
let first = 0, selected = 0;
function showScene(index) {
  selected = wrap(index);
  const [file, name] = scenes[selected];
  const image = find("#viewer img");
  image.src = "media/" + file + ".png";
  image.alt = name;
  find("#viewer span").textContent = name + " · " + (selected + 1) + " / " + scenes.length;
  if (!viewer.open) viewer.showModal();
}
scenes.forEach(([,name], index) => {
  const dot = document.createElement("button");
  dot.setAttribute("aria-label", "Start gallery at " + name);
  dot.onclick = () => render(index);
  find("#dots").append(dot);
});
function render(index) {
  first = wrap(index);
  gallery.replaceChildren();
  for (let offset = 0; offset < 3; offset++) {
    const i = wrap(first + offset);
    const image = new Image();
    image.src = "media/" + scenes[i][0] + ".png";
    image.alt = scenes[i][1];
    const button = document.createElement("button");
    button.className = "shot";
    button.onclick = () => showScene(i);
    button.append(image);
    gallery.append(button);
  }
  document.querySelectorAll("#dots button").forEach((button, i) => {
    if (i === first) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
}
render(0);
document.querySelectorAll(".carousel .arrow").forEach((button,i) => {
  button.onclick = () => render(first + (i ? 1 : -1));
});
document.querySelectorAll("#viewer .arrow").forEach((button,i) => {
  button.onclick = () => showScene(selected + (i ? 1 : -1));
});
viewer.onkeydown = event => {
  if (event.key === "ArrowLeft") showScene(selected - 1);
  if (event.key === "ArrowRight") showScene(selected + 1);
};
for (const surface of [gallery, viewer]) {
  let start;
  surface.ontouchstart = event => { start = event.touches[0].clientX; };
  surface.ontouchend = event => {
    const distance = start - event.changedTouches[0].clientX;
    if (Math.abs(distance) < 50) return;
    const step = Math.sign(distance);
    if (viewer.open) showScene(selected + step);
    else render(first + step);
  };
}
function markSection() {
  document.querySelectorAll("nav a").forEach(link => {
    if (link.hash === (location.hash || "#home")) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("hashchange", markSection);
markSection();

