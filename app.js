
const API = "http://127.0.0.1:8765";

let connected = false;

const connection = document.getElementById("connection");
const driveStatus = document.getElementById("drive-status");
const openButton = document.getElementById("open-dvd");

async function request(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Erro de comunicação");
  }

  return data;
}

async function connect() {
  try {
    const data = await request("/status");

    connected = true;
    connection.textContent = "Conectado";
    connection.classList.add("online");

    openButton.disabled = !data.drive.available;

    driveStatus.textContent = data.drive.available
      ? "Drive encontrado: " + data.drive.device
      : "Serviço conectado, mas o drive não foi detectado.";

    document.getElementById("screen-message").textContent =
      "Computador conectado. Verifique o drive.";

  } catch (error) {
    connected = false;
    connection.textContent = "Desconectado";
    connection.classList.remove("online");
    driveStatus.textContent =
      "Não foi possível conectar: " + error.message;
    openButton.disabled = true;
  }
}

async function command(name, value) {
  if (!connected) {
    alert("Conecte primeiro ao computador.");
    return;
  }

  try {
    await request("/command", {
      method: "POST",
      body: JSON.stringify({ name, value })
    });
  } catch (error) {
    driveStatus.textContent = error.message;
  }
}

document.getElementById("connect")
  .addEventListener("click", connect);

openButton.addEventListener("click", async () => {
  try {
    const data = await request("/open", {
      method: "POST"
    });

    driveStatus.textContent = data.message;
    document.getElementById("screen-message").textContent =
      "DVD enviado ao mecanismo de reprodução.";

  } catch (error) {
    driveStatus.textContent = error.message;
  }
});

document.querySelectorAll("[data-command]")
  .forEach(button => {
    button.addEventListener("click", () => {
      command(button.dataset.command);
    });
  });

document.getElementById("volume")
  .addEventListener("input", event => {
    const value = Number(event.target.value);

    document.getElementById("volume-value").textContent =
      value + "%";

    command("volume", value);
  });

document.getElementById("fullscreen")
  .addEventListener("click", () => {
    const screen = document.getElementById("screen");

    if (!document.fullscreenElement) {
      screen.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

connect();
