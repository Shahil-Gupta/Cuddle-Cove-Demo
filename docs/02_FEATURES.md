# 02_FEATURES.md — Feature Specification

## 1. Home Dashboard & Custom Theme Engine
- **Glossy 3-Dot Theme Button:** Top-left header button that opens the Theme Picker modal.
- **8 Dynamic Wallpaper Themes:**
  1. Soft Pink 🌸
  2. Purple Night 🌌
  3. Blush Rose 🌹
  4. Calm Green 🌿
  5. Sky Blue ☁️
  6. Lavender 🪻
  7. Warm Orange 🌅
  8. Pure White 🤍 (Solid `#ffffff` clean theme)
- **Top Quick Action Cards:**
  - **Love Notes Card:** Quick note editor modal with live preview and widget sync.
  - **Together Since Card:** Real-time live counter showing days, hours, minutes, and seconds.

## 2. "Just Us" Private Secret Chat & Diary (NoteScreen)
- **Share Diary Page Button (🎁 Gift Icon):** Positioned at the bottom message bar right next to the text input box. Tapping the pink 🎁 icon opens the "Share Diary Page" modal to write diary entries, attach images, and tap "Generate Code 🔑" to create temporary 24h share codes (`BOX-XXXX`).
- **Active Codes List (🔑 Codes Button):** Located at the top right header of the chat screen directly beside the top number/code input field. Tapping `🔑 Codes` opens your active, non-expired share codes list anytime.
- **Connection Code Identity System:** Connect with your partner using unique 4-character connection codes or usernames.
- **Security Recovery:** Password recovery via personal security questions.
- **Real-Time Messaging:** Instant chat sync backed by Firebase Firestore `onSnapshot` listeners.
- **Offline Message Caching:** Messages remain readable offline with Firestore persistent cache.

## 3. 5 Interactive Mini-Games
1. **TicTacToe:**
   - Single-Player mode against Minimax AI with 4 difficulty levels (`easy`, `medium`, `hard`, `impossible`).
   - Real-time online Co-Op mode with live scoreboards and rematch triggers.
2. **Sudoku:**
   - Dynamic Sudoku grid generator with difficulty selection.
   - Real-time validation, mistake counters, and note-taking mode.
3. **Rock-Paper-Scissors:**
   - Quick choices with AI pattern predictor and online partner challenge.
4. **Truth or Dare:**
   - Curated romantic and fun prompts for couples.
5. **Word Search:**
   - Procedural word search grid generator across romantic categories.

## 4. Music Player & Multi-Server Audio Engine
- **JioSaavn 320kbps Audio Stream Resolution:** Resolves song streams by title with 4-server fallback endpoints (`saavn.dev`, `jiosaavn-api-private-us`, `saavn.me`, `jiosavan-api-pink`).
- **Multi-Host Audio Upload:** Direct audio file upload with automated failover (Catbox -> Tmpfiles -> Cloudinary -> Firebase Storage -> local fallback).
- **Persistent Floating Mini-Player:** Floats above every screen (including games) with expandable full-screen player view.

## 5. Our Story & Live Countdowns
- **Together Since Live Counter:** Live countdown timer from your anniversary date.
- **Memory Gallery & Audio Notes:** Photo collection and voice recording capabilities.

## 6. Plans & To-Do List
- Shared checklist for date ideas and goals.
- Live completion percentage sync with Dashboard and Home badges.

## 7. Native Android Widgets
- **Time Together Widget:** Home screen widget displaying anniversary days and hours.
- **Love Note Widget:** Home screen widget showcasing your latest love note.
