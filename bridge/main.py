
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dvd import detect_drive
from player import DVDPlayer

app = FastAPI(title="My DVD Player Bridge")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:8765",
        "http://localhost:8765",
    ],
    allow_origin_regex=r"https://[a-zA-Z0-9-]+\.github\.io",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

player = DVDPlayer()


class Command(BaseModel):
    name: str
    value: float | None = None


@app.get("/status")
def status():
    drive = detect_drive()

    return {
        "service": "online",
        "drive": drive,
        "player": player.is_running()
    }


@app.post("/open")
def open_dvd():
    drive = detect_drive()

    if not drive["available"]:
        raise HTTPException(
            status_code=404,
            detail="Nenhum drive de DVD acessível."
        )

    try:
        player.open_dvd(drive["device"])
        return {"message": "Solicitação de abertura enviada ao MPV."}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/command")
def send_command(command: Command):
    allowed = [
        "pause", "resume", "stop", "next", "previous",
        "menu", "audio", "subtitle",
        "up", "down", "left", "right", "select",
        "volume"
    ]

    if command.name not in allowed:
        raise HTTPException(status_code=400, detail="Comando inválido.")

    try:
        player.command(command.name, command.value)
        return {"success": True}
    except Exception as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.on_event("shutdown")
def shutdown():
    player.close()
