# Glyph

A Windows desktop utility that lets you launch apps, open websites, and trigger system actions using hand-drawn gestures — no clicking required.

## How It Works

1. Open the draw overlay from the tray menu
2. Draw a character or symbol on screen
3. The app recognizes your gesture and executes the mapped action instantly

## Features

### Gesture Recognition
Gestures are drawn on a fullscreen overlay and recognized by a custom-trained neural network (EMNIST Balanced Dataset, 91% accuracy, 47 classes). The recognized character is matched to a configured action and executed immediately.

### Grid System
The overlay is divided into a configurable grid of rows and columns. Each cell can be mapped to a different action, so the same gesture triggers different things depending on where on screen you draw it.

### Workspaces
Workspaces let you launch multiple apps or websites simultaneously with a single gesture. Configure a custom grid layout for each workspace — for example, a 1×2 grid that opens VS Code on the left and Chrome on the right at the same time.

### Supported Action Types
- **Applications** — Launch any installed app by file path
- **Websites** — Open any URL in your default browser
- **System Functions** — Trigger actions like opening Task Manager or switching desktops
- **Workspaces** — Launch a full multi-app layout with one gesture

### Settings Panel
Fully configurable via a dedicated settings panel:
- Brush and cursor appearance
- Color themes
- Keyboard shortcuts
- Grid dimensions
- Gesture-to-action mappings
- Execution settings

### Multi-Monitor Support
The overlay and grid system work across multiple monitors.

## Tech Stack

- **Electron + React + TypeScript** (via Electron React Boilerplate)
- **Python** — Neural network training
- **ONNX Runtime (Node)** — In-app gesture inference
- **C++** — App launching and system action execution
- **Electron Store** — Persistent configuration

## Platform Support

| Platform | Status |
|----------|--------|
| Windows  | ✅ Supported |
| macOS    | 🔜 Planned |
| Linux    | 🔜 Planned |

## Installation

Installer coming soon. Currently in beta.

## Development
```bash
npm install
npm start
```

## Building for Production
```bash
npm run build
```

## License

MIT