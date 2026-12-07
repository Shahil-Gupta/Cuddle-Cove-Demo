# Cuddle Cove — Public Architecture & Logic Demo

> **Sanitized public showcase** of **Cuddle Cove**, an offline-first React Native, TypeScript, and Kotlin Android companion application featuring real-time Firebase sync, interactive mini-games, home-screen Android widgets, and a Dockerized Node.js audio streaming backend.
>
> *The full production mobile repository (`Cuddle-Cove`) is kept private to protect personal assets and deployment history. This public demo repository publishes the sanitized architecture docs, core game/AI/puzzle/rich-text/OTA-updater engines, 9 Jest test suites, configuration templates, real emulator screenshots, and the standalone `music-server` microservice with a clean Git history and zero credentials.*

---

## Screenshots

| Home Dashboard | Our Story Diary | Mini-Games Hub | Music Player |
| :---: | :---: | :---: | :---: |
| <img src="./docs/screenshots/home.png" width="210" alt="Home Dashboard" /> | <img src="./docs/screenshots/together.png" width="210" alt="Our Story Diary" /> | <img src="./docs/screenshots/games.png" width="210" alt="Mini-Games Hub" /> | <img src="./docs/screenshots/music.png" width="210" alt="Music Player" /> |

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Mobile & UI** | React Native `0.84.1`, React `19.2`, TypeScript `5.8`, React Navigation `7`, `react-native-svg` |
| **Native Android** | Kotlin native modules (`ApkInstallerModule`, `CoupleNotificationModule`, `SoundEffectModule`), Android AppWidgets (`react-native-android-widget`), Gradle |
| **Backend & Sync** | Firebase Firestore (unlimited offline cache), Firebase Storage, Node.js `http` server + `yt-dlp` in Docker |
| **3D & Media** | Three.js + Vite WebView scene, `react-native-track-player`, `react-native-audio-recorder-player` |
| **Testing & Quality** | Jest (`9` public test suites / `116` tests), ESLint, TypeScript strict config |

---

## Architecture Overview

See [`docs/04_ARCHITECTURE.md`](./docs/04_ARCHITECTURE.md) for the full architectural breakdown.

```text
+-------------------------------------------------------------------+
|                   React Native App (Private Core)                 |
|  Home | "Just Us" Chat | Our Story | 7 Mini-Games | Quizzes | Music |
+-------------------------------------------------------------------+
|  Shared Core & Engines (Included in this Demo Repository)         |
|  - Minimax Tic-Tac-Toe AI (4 difficulty tiers)                    |
|  - Procedural Sudoku & Word Search Generators                     |
|  - Match-3 Cascade Engine (TogetherCandy)                         |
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

### Repository Layout

| Path | Purpose |
| --- | --- |
| [`docs/`](./docs) | Project plan, feature specification, architecture docs, and app screenshots |
| [`src/screens/GameScreen/services/`](./src/screens/GameScreen/services) | 4-tier Minimax Tic-Tac-Toe AI (`aiLogic.ts`) & Word Search generator (`wordSearchLogic.ts`) |
| [`src/screens/GameScreen/games/TogetherCandy/`](./src/screens/GameScreen/games/TogetherCandy) | Pure TypeScript Match-3 engine (`engine.ts`), tile specials, and level configs (`levels.ts`) |
| [`src/utils/`](./src/utils) | Sudoku generator/solver, rich-text span merger, date utilities, responsive scaling, and OTA APK updater |
| [`src/services/quizService.ts`](./src/services/quizService.ts) | Partner quiz lifecycle, scoring, and Firestore transaction helpers |
| [`src/types/`](./src/types) & [`src/constants/`](./src/constants) | Navigation parameter contracts, quiz types, typography tokens, and storage keys |
| [`src/config/env.ts`](./src/config/env.ts) | Sanitized environment configuration loader (no embedded secrets) |
| [`music-server/`](./music-server) | Standalone zero-dependency Node.js + `yt-dlp` Docker audio streaming server |
| [`__tests__/`](./__tests__) | 9 Jest unit test suites validating game engines, algorithms, typography, and OTA matching |
| [`.env.example`](./.env.example), [`android/keystore.properties.example`](./android/keystore.properties.example), [`android/app/google-services.json.example`](./android/app/google-services.json.example) | Sanitized configuration & Android release-signing templates |

---

## Feature Demonstrations

Each core system below is runnable and test-verified directly inside this repository:

### 1. 4-Tier Minimax Tic-Tac-Toe AI ([`aiLogic.ts`](./src/screens/GameScreen/services/aiLogic.ts))
- Supports `easy`, `medium`, `hard`, and `impossible` difficulty tiers.
- Evaluates board states using depth-weighted Minimax (`+10 - depth` / `depth - 10`) so the AI prefers faster wins and delays losses.
- Verified by [`__tests__/aiLogic.test.ts`](./__tests__/aiLogic.test.ts).

### 2. Match-3 Cascade & Special-Tile Engine ([`TogetherCandy/engine.ts`](./src/screens/GameScreen/games/TogetherCandy/engine.ts))
- Pure functional TypeScript board engine powering the *Together Candy* game.
- Detects 3/4/5-tile matches, L/T intersections, striped/wrapped/color-bomb specials, gravity drops, cascades, and dead-board shuffles across curated levels ([`levels.ts`](./src/screens/GameScreen/games/TogetherCandy/levels.ts)).
- Verified by [`__tests__/togetherCandyEngine.test.ts`](./__tests__/togetherCandyEngine.test.ts).

### 3. Procedural Sudoku & Word Search Generators ([`sudokuLogic.ts`](./src/utils/sudokuLogic.ts), [`wordSearchLogic.ts`](./src/screens/GameScreen/services/wordSearchLogic.ts))
- **Sudoku:** Generates valid solved grids via randomized backtracking, carves cells by difficulty, and validates row/column/3x3 box conflicts.
- **Word Search:** Places multi-directional words across themed categories with overlap validation and deterministic coordinate selection.
- Verified by [`__tests__/sudokuLogic.test.ts`](./__tests__/sudokuLogic.test.ts) and [`__tests__/wordSearchLogic.test.ts`](./__tests__/wordSearchLogic.test.ts).

### 4. Rich-Text Span Merger & Typography Engine ([`richText.tsx`](./src/utils/richText.tsx), [`fonts.ts`](./src/constants/fonts.ts))
- Splits, merges, and normalizes overlapping text-highlight and style spans inside multi-page journal entries without corrupting cursor offsets.
- Verified by [`__tests__/richText.test.ts`](./__tests__/richText.test.ts) and [`__tests__/typography.test.ts`](./__tests__/typography.test.ts).

### 5. GitHub Releases OTA APK Updater ([`appUpdater.ts`](./src/utils/appUpdater.ts))
- Compares semantic version tags (`v1.3.2m` vs `v1.3.2s`) and selects the matching ABI release asset (`arm64-v8a` / `x86_64`) for in-app Android updates.
- Verified by [`__tests__/appUpdater.test.ts`](./__tests__/appUpdater.test.ts).

### 6. Self-Hosted Audio Streaming Microservice ([`music-server/`](./music-server/README.md))
- Zero-dependency Node.js HTTP server wrapping `yt-dlp` to resolve Spotify/YouTube tracks into direct audio streams.
- Includes HTTP `Range` byte streaming, in-flight request deduplication, TTL metadata caching, and a production `Dockerfile`.

---

## Safe Installation & Verification Instructions

> **Security Guarantee:** No API keys, `google-services.json`, `.env`, or release keystores are committed in this repository. All unit tests and the local `music-server` run safely with **zero credentials**.

### Prerequisites
- **Node.js** `>= 22.11.0` and **npm**
- **Docker** *(optional, only if running `music-server` in a container)*

### 1. Clone & Run the Unit Tests (No Credentials Required)

```bash
git clone https://github.com/Shahil-Gupta/Cuddle-Cove-Demo.git
cd Cuddle-Cove-Demo
npm install
npm test
```

Expected result: **9 / 9 Jest test suites pass (116 tests)**.

### 2. Optional: Run the Music Streaming Server Locally

```bash
cd music-server
node setup-ytdlp.mjs
node server.mjs
```

Or run in Docker:

```bash
cd music-server
docker build -t cuddle-cove-music-server .
docker run -p 8787:8787 -e PORT=8787 cuddle-cove-music-server
```

Verify health check:

```bash
curl http://127.0.0.1:8787/health
```

### 3. Safe Configuration Templates (For Full App Integration)

If integrating these modules into a full React Native + Android build, copy the sanitized templates and supply your own local credentials (never commit the copied files):

```bash
cp .env.example .env
cp android/app/google-services.json.example android/app/google-services.json
cp android/keystore.properties.example android/keystore.properties
```

`.gitignore` explicitly blocks `.env*`, `google-services.json`, `GoogleService-Info.plist`, `keystore.properties`, `*.jks`, and `*.p12`.
