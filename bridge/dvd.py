
import os

DEVICES = [
    "/dev/sr0",
    "/dev/cdrom",
    "/dev/dvd"
]


def detect_drive():
    for device in DEVICES:
        if os.path.exists(device) and os.access(device, os.R_OK):
            return {
                "available": True,
                "device": device
            }

    return {
        "available": False,
        "device": None
    }
