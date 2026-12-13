
import json
import os
import shutil
import socket
import subprocess
import time


SOCKET_PATH = "/tmp/my-dvd-player.sock"


class DVDPlayer:

    def __init__(self):
        self.process = None

    def is_running(self):
        return (
            self.process is not None
            and self.process.poll() is None
        )

    def open_dvd(self, device):
        if not shutil.which("mpv"):
            raise RuntimeError("MPV não está instalado.")

        if not os.path.exists(device):
            raise RuntimeError("Drive não encontrado.")

        if self.is_running():
            self.close()

        if os.path.exists(SOCKET_PATH):
            os.remove(SOCKET_PATH)

        self.process = subprocess.Popen([
            "mpv",
            "dvd://",
            "--disc-menu=yes",
            f"--dvd-device={device}",
            f"--input-ipc-server={SOCKET_PATH}"
        ])

        for _ in range(30):
            if os.path.exists(SOCKET_PATH):
                return
            if not self.is_running():
                raise RuntimeError("MPV não conseguiu iniciar.")
            time.sleep(0.2)

        raise RuntimeError("Tempo esgotado ao iniciar MPV.")

    def send_ipc(self, command):
        if not self.is_running():
            raise RuntimeError("O player não está em execução.")

        payload = json.dumps({
            "command": command
        }) + "\n"

        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as sock:
            sock.settimeout(3)
            sock.connect(SOCKET_PATH)
            sock.sendall(payload.encode("utf-8"))

    def command(self, name, value=None):
        commands = {
            "pause": ["set_property", "pause", True],
            "resume": ["set_property", "pause", False],
            "stop": ["stop"],
            "next": ["add", "chapter", 1],
            "previous": ["add", "chapter", -1],
            "menu": ["keypress", "MENU"],
            "audio": ["cycle", "audio"],
            "subtitle": ["cycle", "sub"],
            "up": ["keypress", "UP"],
            "down": ["keypress", "DOWN"],
            "left": ["keypress", "LEFT"],
            "right": ["keypress", "RIGHT"],
            "select": ["keypress", "ENTER"]
        }

        if name == "volume":
            if value is None or not 0 <= value <= 100:
                raise ValueError("Volume inválido.")
            command = ["set_property", "volume", value]

        elif name in commands:
            command = commands[name]

        else:
            raise ValueError("Comando não permitido.")

        self.send_ipc(command)

    def close(self):
        if self.is_running():
            self.process.terminate()
            try:
                self.process.wait(timeout=3)
            except subprocess.TimeoutExpired:
                self.process.kill()

        self.process = None

        if os.path.exists(SOCKET_PATH):
            os.remove(SOCKET_PATH)
