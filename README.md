# Aegis: Skyline Defender

A browser-based 3D flight-combat prototype set in a procedurally generated, Manhattan-inspired city. The game uses an original powered-armor hero and original enemy designs.

## Run

Serve the project directory over HTTP (ES modules do not run from `file://`):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser with an internet connection. Three.js is loaded from jsDelivr.

## Controls

- **W / A / S / D** — fly
- **Space** — ascend
- **Ctrl** — descend
- **Shift** — afterburner
- **Mouse** — look and aim (pointer lock)
- **Left mouse button** — fire the plasma cannon
- **Esc** — pause / release mouse
- **Touch** — use the flight stick, drag the right side to look, and tap the action buttons

Light hostile units are quick and fragile. Heavy units are slower, deal more damage, and have substantially more armor.
