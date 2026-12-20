# Forma Studio

Forma Studio is a visual application and backend design studio for building interfaces, workflows, and generated application structures in the browser.

## Features

- Visual canvas for composing application interfaces
- Component, layout, animation, and breakpoint controls
- Flow and backend blueprint editors
- TypeScript, JavaScript, Python, C#, and Rust code generation/export
- Desktop packaging with Electron for Windows

## Requirements

- Node.js 20 or newer
- npm

## Development

```powershell
npm install
npm run dev
```

The development server runs on `http://localhost:3000`.

## Quality checks

```powershell
npm run lint
npm run build
```

## Windows desktop build

```powershell
npm install
npm run package:win
```

The NSIS installer is written to `release/FormaStudio-Setup-1.0.0.exe`.

## License

Released under the MIT License. See [LICENSE](LICENSE).
