
const video = document.getElementById("video");
const placeholder = document.getElementById("placeholder");
const playlist = document.getElementById("playlist");
const status = document.getElementById("library-status");

let files = [];
let currentIndex = -1;
let objectUrl = null;
let subtitleUrl = null;

const supportedExtensions = [
  "mp4", "webm", "ogg", "ogv",
  "m4v", "mov", "mpg", "mpeg",
  "vob", "mkv", "m2v"
];

function extension(name) {
  return name.split(".").pop().toLowerCase();
}

function isVideo(file) {
  return supportedExtensions.includes(extension(file.name));
}

function naturalSort(a, b) {
  return a.name.localeCompare(
    b.name,
    undefined,
    { numeric: true, sensitivity: "base" }
  );
}

function addFiles(selected) {
  const incoming = Array.from(selected)
    .filter(isVideo)
    .sort(naturalSort);

  if (!incoming.length) {
    status.textContent =
      "Nenhum arquivo de vídeo reconhecido.";
    return;
  }

  files = incoming;
  currentIndex = -1;

  renderPlaylist();

  status.textContent =
    files.length + " arquivo(s) adicionado(s).";

  playFile(0);
}

function renderPlaylist() {
  playlist.replaceChildren();

  if (!files.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Sua lista está vazia.";
    playlist.append(empty);
    return;
  }

  files.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "playlist-item";

    if (index === currentIndex) {
      item.classList.add("selected");
    }

    const name = document.createElement("span");
    name.textContent = file.webkitRelativePath || file.name;

    const size = document.createElement("small");
    size.textContent = (file.size / 1024 / 1024).toFixed(1) + " MB";

    item.append(name, size);

    item.addEventListener("click", () => {
      playFile(index);
    });

    playlist.append(item);
  });
}

function playFile(index) {
  if (index < 0 || index >= files.length) return;

  const file = files[index];

  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
  }

  objectUrl = URL.createObjectURL(file);

  currentIndex = index;
  video.src = objectUrl;
  video.load();

  video.classList.add("active");
  placeholder.classList.add("hidden");

  renderPlaylist();

  status.textContent =
    "Selecionado: " + file.name;

  video.play().catch(() => {
    status.textContent =
      "Arquivo carregado. Pressione reproduzir se o formato for compatível.";
  });
}

document.getElementById("folder")
  .addEventListener("change", event => {
    addFiles(event.target.files);
  });

document.getElementById("files")
  .addEventListener("change", event => {
    addFiles(event.target.files);
  });

document.getElementById("play")
  .addEventListener("click", () => {
    if (currentIndex === -1 && files.length) {
      playFile(0);
    } else if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  });

document.getElementById("next")
  .addEventListener("click", () => {
    playFile(currentIndex + 1);
  });

document.getElementById("previous")
  .addEventListener("click", () => {
    playFile(currentIndex - 1);
  });

video.addEventListener("ended", () => {
  if (currentIndex + 1 < files.length) {
    playFile(currentIndex + 1);
  }
});

document.getElementById("volume")
  .addEventListener("input", event => {
    video.volume = Number(event.target.value) / 100;

    document.getElementById("volume-label")
      .textContent = event.target.value + "%";
  });

document.getElementById("fullscreen")
  .addEventListener("click", () => {
    if (!document.fullscreenElement) {
      video.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

document.getElementById("subtitle-file")
  .addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    const text = await file.text();

    let vtt = text;

    if (file.name.toLowerCase().endsWith(".srt")) {
      vtt = "WEBVTT\n\n" + text
        .replace(/\r/g, "")
        .replace(
          /(\d{2}:\d{2}:\d{2}),(\d{3})/g,
          "$1.$2"
        );
    }

    if (subtitleUrl) {
      URL.revokeObjectURL(subtitleUrl);
    }

    subtitleUrl = URL.createObjectURL(
      new Blob([vtt], { type: "text/vtt" })
    );

    video.querySelectorAll("track").forEach(track => {
      track.remove();
    });

    const track = document.createElement("track");
    track.kind = "subtitles";
    track.label = "Legenda selecionada";
    track.srclang = "pt";
    track.src = subtitleUrl;
    track.default = true;

    video.append(track);

    status.textContent = "Legenda adicionada.";
  });

video.volume = 0.8;

window.addEventListener("beforeunload", () => {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
});
