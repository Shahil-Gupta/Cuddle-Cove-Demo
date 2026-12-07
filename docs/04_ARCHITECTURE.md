# 04_ARCHITECTURE.md — System Architecture & Design

## 1. System Architecture & Tech Stack

```text
+-------------------------------------------------------------------+
|                        React Native App                           |
|  +-------------------------------------------------------------+  |
|  |             React Navigation 7 (Typed Navigation)           |  |
|  +-------------------------------------------------------------+  |
|  |  HomeScreen | NoteScreen | GameScreen | QuizScreen | Music  |  |
|  +-------------------------------------------------------------+  |
|  | Context: MusicPlayerContext | TypographyContext | ThemeCtx  |  |
|  +-------------------------------------------------------------+  |
|  | Engines: Minimax AI | Sudoku | Match-3 | WordSearch | RichTxt| |
|  +-------------------------------------------------------------+  |
|  | Native Kotlin: ApkInstaller | CoupleNotification | Widgets  |  |
+-------------------------------------------------------------------+
                                  |
                  +---------------+---------------+
                  v                               v
+-----------------------------------+   +---------------------------+
|         Firebase Services         |   |       music-server        |
|  Firestore (Offline Persistence)  |   |  Node.js + yt-dlp Docker  |
|  Firebase Storage                 |   |  HTTP Range Streaming     |
+-----------------------------------+   +---------------------------+
```

## 2. Public Demo Directory Structure

```text
Cuddle-Cove-Demo/
├── __tests__/                     # 9 Jest unit test suites (116 tests)
├── android/
│   ├── app/google-services.json.example
│   └── keystore.properties.example
├── docs/                          # Plan, features, architecture, and 4 PNG screenshots
├── music-server/                  # Zero-dependency Node.js + yt-dlp Docker server
├── src/
│   ├── config/                    # Sanitized environment config (env.ts)
│   ├── constants/                 # Typography tokens, text styles, and storage keys
│   ├── screens/GameScreen/
│   │   ├── games/TogetherCandy/   # Pure TypeScript Match-3 engine & levels
│   │   └── services/              # Minimax AI (aiLogic.ts) & Word Search generator
│   ├── services/                  # Quiz matching & Firestore transaction logic
│   ├── types/                     # Navigation & quiz TypeScript definitions
│   └── utils/                     # Sudoku solver, rich-text merger, date & OTA updater
├── .env.example                   # Placeholder environment variables
├── package.json
└── README.md
```

## 3. Strongly-Typed Navigation Model
- Defined in [`src/types/navigation.ts`](../src/types/navigation.ts).
- `RootStackParamList` enforces strict compile-time safety for route parameters across screens (`TicTacToe`, `Sudoku`, `RockPaperScissors`, `TruthOrDare`, `WordSearch`, `TogetherCandy`, `OurLittleWorld`, `QuizLobby`, `note`, `Together`, `Music`, and `Dashboard`).

## 4. State Management & Data Sync
- **Global Contexts:** `MusicPlayerContext` manages active playback state, queues, and the persistent floating mini-player; `ThemeContext` and `TypographyContext` manage dynamic wallpapers and custom font preferences.
- **Real-Time Database Sync:** Services use Firebase Firestore `onSnapshot` listeners and transactions to synchronize partner profiles, quiz sessions, game moves, and chat messages.
- **Offline Persistence:** Firestore offline cache is configured with unlimited cache size for seamless offline reads and automatic sync upon reconnect.
