<div align="right">🌐 <a href="README.tr.md">Türkçe</a></div>

<div align="center">

# Forma Studio

### Design interfaces visually. Shape flows. Generate desktop-ready code.

Forma Studio is an open-source visual studio for designing application interfaces, node-based behavior, and backend data models in one workspace.

[![GitHub stars](https://img.shields.io/github/stars/mehmetSoftwarea12/FormaStudio?style=for-the-badge&logo=github)](https://github.com/mehmetSoftwarea12/FormaStudio/stargazers)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![React](https://img.shields.io/badge/React-19-149eca?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Desktop-Electron-47848f?style=for-the-badge&logo=electron)](https://www.electronjs.org/)

</div>

## See Forma Studio

### Welcome screen

Start from a ready-made template or a blank canvas.

![Forma Studio welcome screen with starter templates](docs/images/welcome-screen.png)

### Visual canvas and node-based flow editor

Compose an interface on the canvas, then connect flow nodes to describe interactive behavior.

![Visual UI canvas and node-based flow editor](docs/images/visual-canvas-flow-editor.png)

### Backend and database designer

Model tables, fields, relations, and backend settings in the visual designer.

![Forma Studio backend and database designer](docs/images/backend-database-designer.png)

## What you can build

- **Visual UI canvas** — Arrange components, inspect and customize layouts, and work with responsive breakpoints.
- **Node-based flow engine** — Connect triggers, data, and actions to model application behavior visually.
- **Multi-language code generation** — Generate project files for **TypeScript + React, Python + PySide6, C# + Avalonia, Rust + Slint, and C++ + Qt**.
- **Visual backend and database designer** — Configure data models for **PostgreSQL, SQLite, MySQL, MongoDB, and Redis**; export SQL schemas for relational targets and MongoDB validation schemas.
- **ZIP export** — Download generated project files together as a ZIP bundle.
- **Windows desktop packaging** — Package Forma Studio as an installable Electron app.

## Get started

### Requirements

- Node.js 20 or newer
- npm

### Run locally

```powershell
git clone https://github.com/mehmetSoftwarea12/FormaStudio.git
cd FormaStudio
npm install
npm run dev
```

Open the local URL printed by Vite (by default, `http://localhost:3000`).

### Build and check

```powershell
npm run lint
npm run build
```

### Build the Windows installer

```powershell
npm run package:win
```

The installer is generated in `release/`.

## Contributing

Issues and pull requests are welcome. For substantial changes, open an issue first to discuss the proposed approach.

## License

Forma Studio is released under the [MIT License](LICENSE).
