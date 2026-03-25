# Hourglass Clock - Pomodoro Timer

A beautiful desktop Pomodoro timer with a realistic sand hourglass animation, built with Electron + React + TypeScript.

一个精美的桌面番茄钟应用，带有逼真的沙漏动画效果，基于 Electron + React + TypeScript 构建。

---

## Features / 功能特性

- **Realistic Sand Hourglass** — Cellular automaton physics simulation with natural sand flow, quadratic-curved glass shape, and grain-by-grain dropping synchronized to timer
- **Compact Mode** — A small always-on-top hourglass widget you can drag anywhere on screen. Click to expand, hold and drag to move
- **Focus Goals** — Set a goal before each focus session; goals are saved with your Pomodoro history
- **Pomodoro Workflow** — Work sessions with short (5min) and long (15min) breaks, auto-rotating every 4 Pomodoros
- **History View** — Daily-grouped list of all your Pomodoro records with goals, durations, and completion status
- **Bilingual UI** — English and Chinese (中文) with one-click language switching
- **System Tray** — Minimize to tray, quick show/hide toggle

---

- **逼真沙漏** — 元胞自动机物理模拟，沙粒自然下落，二次曲线玻璃外形，沙量与计时精确同步
- **紧凑模式** — 小型置顶沙漏挂件，可拖动到屏幕任意位置。点击展开主面板，按住拖动移动窗口
- **专注目标** — 每次专注前设定目标，目标随番茄记录一起保存
- **番茄工作法** — 工作时段 + 短休息(5分钟) / 长休息(15分钟)，每4个番茄自动轮换
- **历史记录** — 按日分组的番茄记录列表，显示目标、时长和完成状态
- **双语界面** — 支持英文和中文一键切换
- **系统托盘** — 最小化到托盘，快速显示/隐藏

## Screenshots / 截图

> Screenshots coming soon. Run the app to see it in action!
>
> 截图即将添加。运行应用即可体验！

<!-- Replace the line above with actual screenshots:
![Settings](screenshots/settings.png)
![Hourglass](screenshots/hourglass.png)
![Panel](screenshots/panel.png)
-->

## Install / 安装

### Download Release / 下载安装包

Go to [Releases](https://github.com/yubinzhao21/hourglassclock/releases) and download the latest `.exe` installer for Windows.

前往 [Releases](https://github.com/yubinzhao21/hourglassclock/releases) 页面下载最新的 `.exe` 安装包（Windows）。

### Build from Source / 从源码构建

```bash
# Clone the repository
git clone https://github.com/yubinzhao21/hourglassclock.git
cd hourglassclock

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for Windows (.exe)
npm run build:win

# Build for macOS (.dmg) — requires macOS
npm run build:mac
```

## Tech Stack / 技术栈

| Layer | Technology |
|---|---|
| Framework | Electron 41 |
| UI | React 19 + TypeScript |
| Build | electron-vite + electron-builder |
| Animation | Canvas 2D + Cellular Automaton Sand Physics |
| State | React Hooks + Zustand |
| Motion | Framer Motion |
| Data | Local JSON files (no server needed) |

## How It Works / 工作原理

The hourglass uses a **cellular automaton** sand simulation:

1. An hourglass shape is built with quadratic easing curves
2. Sand grains fill the upper chamber at start
3. Grains are dropped through the neck proportional to timer progress (`progress = 1 - remaining / duration`)
4. Each tick applies gravity physics — grains fall down, slide diagonally, and settle naturally
5. The visual state persists across view switches (compact ↔ panel)

## Project Structure / 项目结构

```
src/
├── main/           # Electron main process (window management, IPC, data storage)
├── preload/        # Context bridge API
└── renderer/       # React UI
    ├── components/ # UI components (hourglass, settings, history, titlebar)
    ├── engine/     # Sand simulation engine (grid, physics, rendering)
    ├── hooks/      # Timer logic (useTimer)
    ├── i18n/       # Internationalization (en, zh)
    └── store/      # Zustand stores
```

## License / 许可证

MIT
