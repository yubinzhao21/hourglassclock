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

## App Views / 应用界面

### 1. Settings / 设置页

The start screen where you configure timer duration and set a focus goal.

启动页面，设定计时时长和专注目标。

```
┌──────────────────────────────────┐
│  MyClock                EN  - x │  <- Title bar with language toggle
├──────────────────────────────────┤
│                                  │
│       Set Focus Time             │
│                                  │
│   ┌──────┐ ┌──────┐ ┌──────┐   │
│   │ 15m  │ │ 25m  │ │ 30m  │   │  <- Preset time buttons
│   └──────┘ └──────┘ └──────┘   │
│   ┌──────┐ ┌──────┐ ┌──────┐   │
│   │ 45m  │ │ 60m  │ │ 90m  │   │
│   └──────┘ └──────┘ └──────┘   │
│                                  │
│   Custom: [____] minutes         │  <- Custom time input
│                                  │
│   Goal: [What's your goal?___]   │  <- Focus goal input
│                                  │
│      ┌──────────────────┐       │
│      │   Start Focus     │       │  <- Start button
│      └──────────────────┘       │
│                                  │
│   Today 3 · This Week 12 · Total │  <- Stats summary
│                                  │
│              [ History ]         │  <- History button
└──────────────────────────────────┘
```

### 2. Compact Mode / 紧凑沙漏模式

A small always-on-top window showing only the animated hourglass. Drag to move, click to expand.

小型置顶窗口，仅显示动态沙漏。拖动移动，点击展开。

```
        ┌────────────┐
        │  ___..___  │
        │ /::::::::\ │  <- Sand filling upper chamber
        │ \::::::::/  │
        │  \::::::/   │
        │   \::::/    │
        │    \::/     │     Sand falls grain by grain,
        │     ||      │     synchronized with timer
        │    /  \     │
        │   /    \    │
        │  /      \   │
        │ /........\ │  <- Sand accumulating in bottom
        │ \________/  │
        │             │
        │ Write code  │  <- Goal text (if set)
        └────────────┘
         160 x 220 px
```

**Interactions / 交互:**
- **Click** → Expand to panel view / 点击 → 展开面板
- **Hold + Drag** → Move window / 按住拖动 → 移动窗口

### 3. Panel View / 面板视图

Full control panel with timer display, controls, and a mini hourglass button.

完整控制面板，显示倒计时、控制按钮和迷你沙漏。

```
┌──────────────────────────────────┐
│  24:35 - Focus Mode     EN  - x │  <- Time in title bar
├──────────────────────────────────┤
│                                  │
│            24:35                 │  <- Large countdown display
│           FOCUSING               │  <- Mode label
│         Write code               │  <- Goal text
│                                  │
│      ⏸    ⌛    ⟲              │  <- Pause, Hourglass, Reset
│            ^^                    │
│      Mini hourglass button       │  <- Click to return to compact
│       (animated 32x40)           │
│                                  │
│         🍅🍅🍅                  │  <- Completed pomodoros
│                                  │
│              [ History ]         │
└──────────────────────────────────┘
```

**Controls / 控制:**
- **⏸ / ▶** — Pause / Resume timer / 暂停 / 恢复计时
- **⌛** — Click mini hourglass to return to compact view / 点击迷你沙漏回到紧凑模式
- **⟲** — Reset timer and return to settings / 重置计时器

### 4. Completed / 完成页

Celebration screen with confetti animation when a Pomodoro is completed.

番茄完成时的庆祝页面，带有彩色纸片动画。

```
┌──────────────────────────────────┐
│  MyClock                EN  - x │
├──────────────────────────────────┤
│  *  . *  .  * .  *  .  * .  *   │  <- Confetti animation
│    *   .  *  .    *   . *   .   │
│                                  │
│       Pomodoro Complete!         │  <- Heading
│                                  │
│          🍅🍅🍅🍅              │  <- Pomodoro count
│                                  │
│     Completed today: 4           │
│                                  │
│  ┌──────────┐ ┌──────────────┐  │
│  │Short Break│ │  Skip Break  │  │  <- Action buttons
│  │   5 min   │ │              │  │
│  └──────────┘ └──────────────┘  │
│                                  │
│  Today 4 · This Week 15 · Total │
│              [ History ]         │
└──────────────────────────────────┘
```

### 5. History View / 历史记录

Weekly view of all Pomodoro sessions, grouped by day.

按周展示的番茄记录，按日分组。

```
┌──────────────────────────────────┐
│  MyClock                EN  - x │
├──────────────────────────────────┤
│                                  │
│  ◀  2026-03-23 ~ 2026-03-29  ▶ │  <- Week navigator
│                                  │
│  Mon 3/23                        │
│  │ 🍅 09:30  25min ✓ Write code │  <- Work session record
│  │ 🌿 09:55   5min ✓            │  <- Break session record
│  │ 🍅 10:00  25min ✓ Fix bugs   │
│                                  │
│  Tue 3/24                        │
│  │ 🍅 14:00  45min ✓ Design API │
│  │ 🍅 15:00  25min ✗            │  <- Incomplete session
│                                  │
│  Wed 3/25  (today)               │  <- Today highlighted
│  │ 🍅 08:30  25min ✓ Review PR  │
│  │ -                             │
│                                  │
│  Thu 3/26                        │
│  │ -                             │  <- No records
│  ...                             │
│                                  │
│              [ Back ]            │
└──────────────────────────────────┘
```

### 6. Mini Hourglass Window / 迷你沙漏窗口

A separate tiny window with an animated hourglass for minimal distraction.

独立的迷你窗口，仅显示动画沙漏，最小化干扰。

```
  ┌──────┐
  │ ⌛   │  60x90px
  │      │  Always on top
  │      │  Click to focus main window
  └──────┘
  ↑ Hover shows "24:35" tooltip
```

## Workflow / 使用流程

```
  ┌─────────┐    Start     ┌─────────┐    Click     ┌─────────┐
  │ Settings │───────────>│ Compact  │───────────>│  Panel   │
  │  (Full)  │            │(Hourglass│<───────────│  (Full)  │
  └─────────┘            │  Widget) │  Hourglass  └────┬─────┘
       ^                  └────┬─────┘   button       │
       │                       │                       │
       │                       │ Timer ends            │ Timer ends
       │                       v                       v
       │               ┌──────────────┐               │
       │  Reset        │  Completed   │<──────────────┘
       └──────────────│  + Confetti  │
                       └──────┬───────┘
                              │ Start Break
                              v
                       ┌─────────────┐
                       │   Compact   │  (Break mode)
                       │  (Hourglass)│
                       └─────────────┘
```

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

沙漏使用**元胞自动机**沙子模拟：

1. 用二次缓动曲线构建沙漏形状
2. 启动时沙粒填满上半部
3. 沙粒按计时进度比例通过瓶颈下落（`progress = 1 - remaining / duration`）
4. 每帧执行重力物理——沙粒下落、侧滑、自然堆积
5. 视图切换（紧凑 ↔ 面板）时沙漏状态持久化保留

## Project Structure / 项目结构

```
src/
├── main/           # Electron main process (window management, IPC, data storage)
├── preload/        # Context bridge API
└── renderer/       # React UI
    ├── components/ # UI components (hourglass, settings, history, titlebar)
    │   ├── hourglass/    # HourglassCanvas — sand animation
    │   ├── settings/     # TimerSettings — duration & goal input
    │   ├── history/      # HistoryView — weekly record browser
    │   ├── celebration/  # CelebrationOverlay — confetti
    │   ├── mini-hourglass/ # MiniHourglass — floating widget
    │   └── shared/       # TitleBar — window chrome
    ├── engine/     # Sand simulation engine (grid, physics, rendering)
    ├── hooks/      # Timer logic (useTimer)
    ├── i18n/       # Internationalization (en, zh)
    └── store/      # Zustand stores
```

## License / 许可证

MIT
