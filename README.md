# Cuddle Cove — Public Architecture & Logic Demo

> **Sanitized public showcase** of **Cuddle Cove**, an offline-first React Native + TypeScript + Kotlin Android companion application with real-time Firebase sync, interactive mini-games, home-screen widgets, and a Dockerized Node.js audio streaming backend.
>
> *The full production mobile repository (`Cuddle-Cove`) is kept private. This repository publishes the sanitized architecture documentation, core game/AI/puzzle/rich-text/OTA-updater modules, unit tests, configuration templates, and the `music-server` backend with clean Git history and zero credentials.*

---

## Architecture Highlights

```text
+-------------------------------------------------------------------+
|                   React Native App (Private Core)                 |
|  Home | "Just Us" Chat | Our Story | 7 Mini-Games | Quizzes | Music |
+-------------------------------------------------------------------+
|  Shared Core & Engines (Included in this Demo Repository)         |
|  - Minimax Tic-Tac-Toe AI (4 difficulty tiers)                    |
|  - Procedural Sudoku & Word Search Generators                     |
|  - Match-3 Game Engine (TogetherCandy)                            |
|  - Rich-Text Span Merger & Renderer                               |
|  - GitHub Releases OTA APK Updater & ABI Selector                 |
|  - Strongly-Typed Navigation & Theme/Typography Contracts         |
+-------------------------------------------------------------------+
             |                                      |
             v                                      v
+-------------------------+          +------------------------------+
| Firebase (Offline Sync) |          | music-server (Included)      |
| Firestore + Storage     |          | Node.js + yt-dlp + Docker    |
+-------------------------+          +------------------------------+
```

---

## What's Included in This Demo Repo

| Path | Description |
| --- | --- |
| [`docs/`](./docs) | Project plan, feature specification, and system architecture diagrams |
| [`src/screens/GameScreen/services/`](./src/screens/GameScreen/services) | 4-tier Minimax Tic-Tac-Toe AI (`aiLogic.ts`) & procedural Word Search generator (`wordSearchLogic.ts`) |
| [`src/screens/GameScreen/games/TogetherCandy/`](./src/screens/GameScreen/games/TogetherCandy) | Pure TypeScript Match-3 engine (`engine.ts`), cascade/combo rules, and level definitions |
| [`src/utils/`](./src/utils) | Sudoku generator/solver, rich-text span merger, date utilities, and OTA APK version/ABI matcher |
| [`src/services/quizService.ts`](./src/services/quizService.ts) | Partner quiz matching & Firestore transaction logic |
| [`src/config/env.ts`](./src/config/env.ts) | Sanitized environment configuration loader (no embedded secrets) |
| [`music-server/`](./music-server) | Standalone Node.js + Docker `yt-dlp` audio streaming microservice |
| [`__tests__/`](./__tests__) | Jest unit test suites validating game engines, algorithms, typography, and updater logic |
| [`.env.example`](./.env.example), [`android/keystore.properties.example`](./android/keystore.properties.example), [`android/app/google-services.json.example`](./android/app/google-services.json.example) | Sanitized configuration & release-signing templates |

---

## Tech Stack

- **Mobile & UI:** React Native `0.84.1`, React `19.2`, TypeScript `5.8`, React Navigation `7`
- **Native Android:** Kotlin native modules (`ApkInstallerModule`, `CoupleNotificationModule`, `SoundEffectModule`), Android Home-Screen Widgets (`react-native-android-widget`), Gradle
- **Backend & Storage:** Firebase Firestore (unlimited offline cache), Firebase Storage, Node.js `http` server + `yt-dlp` in Docker
- **3D Scene:** Three.js + Vite WebView bundle
- **Testing:** Jest (`ts-jest` / React Native preset), ESLint

---

## Screenshots

| Home Dashboard | Our Story Diary | Mini-Games Hub | Music Player |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshots/home.png" width="210" alt="Home Dashboard" /> | <img src="./docs/screenshots/together.png" width="210" alt="Our Story Diary" /> | <img src="./docs/screenshots/games.png" width="210" alt="Mini-Games Hub" /> | <img src="./docs/screenshots/music.png" width="210" alt="Music Player" /> |

---

## Setup & Running Tests Locally

### 1. Run the TypeScript Unit Tests

```bash
git clone https://github.com/Shahil-Gupta/Cuddle-Cove-Demo.git
cd Cuddle-Cove-Demo
npm install
npm test
```

### 2. Run the Music Streaming Server

```bash
cd music-server
node setup-ytdlp.mjs
node server.mjs
```

Or run via Docker:

```bash
cd music-server
docker build -t cuddle-cove-music-server .
docker run -p 8787:8787 -e PORT=8787 cuddle-cove-music-server
```

### 3. Environment & Signing Templates

Never commit `.env`, `google-services.json`, `keystore.properties`, or `.jks` files. Use the provided templates:
- `.env.example` -> `.env`
- `android/app/google-services.json.example` -> `android/app/google-services.json`
- `android/keystore.properties.example` -> `android/keystore.properties`
