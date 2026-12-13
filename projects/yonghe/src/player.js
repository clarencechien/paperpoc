import { bench, modelKeys } from "./bench";
import { mapPanel } from "./map";
import { chapters, duration } from "./route";
import { score, sampleRate } from "./music";
const $ = (id) => document.getElementById(id);
const icon = (path) => '<svg viewBox="0 0 24 24">' + path + "</svg>";
const number = (n) => String(n).padStart(2, "0");
const clock = (n) => Math.floor(n / 60) + ":" + number(Math.floor(n % 60));
export function player(paint, size, adapt, studio) {
  const canvas = document.querySelector("canvas"),
    slider = document.querySelector("#rail input"),
    menu = $("menu"),
    stop = $("stop");
  const position = mapPanel(menu);
  let slow = 0,
    rate = 1;
  $("rate").onclick = () => {
    rate = rate === 1 ? 0.5 : 1;
    $("rate").textContent = rate + "×";
    $("rate").title = rate === 1 ? "半速播放" : "恢復原速";
    $("rate").setAttribute("aria-pressed", rate !== 1);
    music();
  };
  let t = 0,
    playing = false,
    cover = true,
    last = 0,
    raf,
    hide,
    section = -1;
  let ctx,
    buffer,
    source,
    sound = true;
  const audio = $("audio");
  function music() {
    if (source) {
      source.stop();
      source = null;
    }
    if (!sound || !playing || !window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      buffer = ctx.createBuffer(1, duration * sampleRate, sampleRate);
      buffer.copyToChannel(score(), 0);
    }
    ctx.resume().catch(() => {});
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(ctx.destination);
    source.start(0, t);
  }
  function speaker() {
    audio.title = sound ? "靜音" : "開啟音效";
    audio.setAttribute("aria-label", audio.title);
    audio.innerHTML = icon(
      '<path d="M3 9h4l5-4v14l-5-4H3Z"/>' +
        (sound
          ? '<path d="M16 9q3 3 0 6M19 6q6 6 0 12"/>'
          : '<path d="m16 10 5 5m-5-5 5 5m0-5-5 5"/>'),
    );
  }
  speaker();
  audio.onclick = () => {
    sound = !sound;
    speaker();
    music();
  };
  function show() {
    document.body.classList.remove("quiet");
    clearTimeout(hide);
    if (playing && menu.hidden)
      hide = setTimeout(() => document.body.classList.add("quiet"), 3200);
  }
  function render() {
    paint(t);
    if (!menu.hidden) position(t);
    slider.value = t;
    slider.style.setProperty("--p", (100 * t) / duration + "%");
    document.querySelector("time").textContent = clock(t);
    const index = chapters.findLastIndex(([time]) => time <= t);
    if (index !== section) {
      section = index;
      const [, place, street] = chapters[index];
      stop.querySelector("small").textContent = number(index + 1);
      stop.querySelector("strong").textContent = place;
      stop.querySelector("span").textContent = street;
      stop.setAttribute("aria-label", place + "，選擇地標");
      [...$("stations").children].forEach((b, i) =>
        b.setAttribute("aria-current", i === index),
      );
    }
  }
  function tick(now) {
    if (!playing) return;
    slow = now - last > 60 ? slow + 1 : 0;
    if (slow === 7) adapt();
    t = Math.min(duration, t + (rate * Math.max(0, now - last)) / 1000);
    last = now;
    render();
    if (t === duration) run(false);
    else raf = requestAnimationFrame(tick);
  }
  function run(state) {
    if (cover) {
      cover = false;
      document.body.classList.remove("cover");
      $("postcard").hidden = true;
      $("film").hidden = false;
      size();
    }
    cancelAnimationFrame(raf);
    if (state && t >= duration) t = 0;
    playing = state;
    $("play").title = playing ? "暫停" : t >= duration ? "重播" : "播放";
    $("play").setAttribute("aria-label", $("play").title);
    $("play").innerHTML = icon(
      playing
        ? '<path stroke-width="4" d="M8 5v14M16 5v14"/>'
        : '<path fill="currentColor" d="M6 4 20 12 6 20Z"/>',
    );
    render();
    music();
    show();
    last = performance.now();
    if (playing) raf = requestAnimationFrame(tick);
  }
  function choose(open) {
    menu.hidden = !open;
    if (open) position(t);
    stop.setAttribute("aria-expanded", open);
    show();
  }
  for (const [i, [at, label]] of chapters.entries()) {
    const b = document.createElement("button");
    b.innerHTML = "<b>" + number(i + 1) + "</b>" + label;
    b.onclick = () => {
      t = at;
      choose(false);
      run(true);
    };
    $("stations").append(b);
    let mark = document.createElement("i");
    mark.style.left = (100 * at) / duration + "%";
    $("marks").append(mark);
  }
  slider.max = duration;
  $("total").textContent = clock(duration);
  let resume = false;
  slider.onpointerdown = () => {
    resume = playing;
    run(false);
  };
  slider.oninput = () => {
    t = Number(slider.value);
    run(playing);
  };
  slider.onchange = () => {
    if (resume) run(true);
    resume = false;
  };
  slider.onpointerup = () => {
    if (resume) run(true);
    resume = false;
  };
  stop.onclick = () => choose(menu.hidden);
  $("postcard").onclick = () => run(true);
  $("play").onclick = () => run(!playing);
  $("restart").onclick = () => {
    t = 0;
    run(true);
  };
  let table,
    returnToFilm = false;
  const inspecting = () => !$("bench").hidden;
  function openBench(fromLink = false) {
    returnToFilm = playing || fromLink;
    choose(false);
    run(false);
    table ??= bench(studio);
    // Match the current shot when coming from the film.
    const current = { 2: 2, 3: 3, 5: 4, 7: 5 }[section] ?? 0;
    table.visible(
      true,
      fromLink ? modelKeys.indexOf(location.hash.slice(1)) : current,
    );
  }
  $("inspect").onclick = () => openBench();
  $("back").onclick = () => {
    table.visible(false);
    run(returnToFilm);
  };
  canvas.onclick = () => {
    if (inspecting()) return;
    if (menu.hidden) run(!playing);
    else choose(false);
  };
  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
  document.addEventListener("fullscreenchange", () => {
    $("full").title = document.fullscreenElement ? "退出全螢幕" : "全螢幕";
    $("full").setAttribute("aria-label", $("full").title);
  });
  document.addEventListener("keydown", (e) => {
    show();
    if (inspecting()) {
      if (e.key === "Escape") $("back").click();
      if (
        !e.target.closest("input") &&
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
      ) {
        e.preventDefault();
        table.rotate(
          (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")) * 12,
          (Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown")) * 7,
        );
      }
      return;
    }
    if (e.key === "Escape") choose(false);
    if (
      e.target.closest("input") ||
      (e.target.closest("button:focus-visible") && e.code === "Space")
    )
      return;
    if (e.code === "Space") {
      e.preventDefault();
      run(!playing);
    }
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      t = Math.min(
        duration,
        Math.max(0, t + (e.key === "ArrowRight" ? 3 : -3)),
      );
      run(playing);
    }
  });
  document.addEventListener("pointermove", show);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) run(false);
  });
  window.onresize = () => {
    size();
    if (inspecting()) table.render();
    else paint(cover ? 12 : t);
  };
  if (modelKeys.includes(location.hash.slice(1))) openBench(true);
  else paint(12);
}
