# 04_ARCHITECTURE.md — System Architecture & Design

## 1. System Architecture & Tech Stack

```
+-------------------------------------------------------------------+
|                        React Native App                           |
|  +-------------------------------------------------------------+  |
|  |             React Navigation 6 (Typed Navigation)           |  |
|  +-------------------------------------------------------------+  |
|  |  HomeScreen | NoteScreen | GameScreen | MusicScreen | ...  |  |
|  +-------------------------------------------------------------+  |
|  | Context: MusicPlayerContext | State: Hooks & Component State|  |
|  +-------------------------------------------------------------+  |
|  | Game AI Logic: Minimax (TicTacToe) | Sudoku Solver Engine   |  |
|  +-------------------------------------------------------------+  |
|  | Native Modules: AudioRecorderPlayer | Android Widget        |  |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                    Firebase Services & APIs                       |
|  +---------------------+  +-----------------+  +---------------+  |
|  | Firestore Database  |  | Firebase Storage|  | JioSaavn API  |  |
|  | (Offline Persistent)|  | (Audio & Media) |  | Stream Engine |  |
|  +---------------------+  +-----------------+  +---------------+  |
+-------------------------------------------------------------------+
```

## 2. Directory Structure

```
myLove/
├── __tests__/                     # Jest unit test suites (aiLogic, sudokuLogic)
├── android/                       # Native Android project & Gradle configuration
├── docs/                          # Project documentation files
├── src/
│   ├── app/                       # Navigation configuration (AppNavigator.tsx)
│   ├── assets/                    # Compressed images, icons, theme wallpapers
│   ├── components/                # Reusable UI components (PartnerProfileCard, TodoBadge, PlayerOverlay)
│   ├── context/                   # Global React Contexts (MusicPlayerContext)
│   ├── data/                      # Static assets & data models
│   ├── screens/                   # Screen components & sub-component modules
│   │   ├── DashboardScreen/       # Modularized Dashboard components
│   │   ├── GameScreen/            # Mini-games (TicTacToe, Sudoku, RPS, TruthOrDare, WordSearch)
│   │   ├── HomeScreen/            # Home screen & Theme Picker Modal
│   │   ├── TogetherScreen/        # Our Story, Anniversary countdown & Memory gallery
│   │   ├── MusicScreen.tsx        # Soundtrack manager
│   │   ├── NoteScreen.tsx         # "Just Us" secret chat
│   │   └── TodoListScreen.tsx     # Shared plans & tasks
│   ├── theme/                     # Theme color constants (gameTheme, togetherTheme)
│   ├── types/                     # TypeScript definitions (RootStackParamList, navigation.ts)
│   ├── utils/                     # Identity system, responsive scaling, Sudoku logic
│   └── widgets/                   # Native Android Widget templates
├── App.tsx                        # Application entry point & Provider wrapper
└── package.json                   # Dependencies & project scripts
```

## 3. Strongly-Typed Navigation Model
- Defined in [`src/types/navigation.ts`](file:///C:/myLove/myLove/src/types/navigation.ts).
- `RootStackParamList` enforces strict type safety for route navigation parameters:
  - `TicTacToe`: `{ playerId?: string; playerName?: string; isCpuMode?: boolean }`
  - `note`: `{ currentUserId?: string; otherUserId?: string; initialMessage?: string }`
  - `Sudoku`, `RockPaperScissors`, `TruthOrDare`, `WordSearch`: `{ playerId?: string; playerName?: string }`

## 4. State Management & Data Sync
- **Global Music Context:** `MusicPlayerContext` manages active track state, playback status, playback queue, and background player overlay.
- **Real-Time Database Sync:** `roomService.ts` and `identity.ts` use Firebase Firestore `onSnapshot` listeners to synchronize game moves, chat messages, and partner profiles in real time.
- **Offline Persistence:** Firestore offline cache enabled with `cacheSizeBytes: firestore.CACHE_SIZE_UNLIMITED`.
