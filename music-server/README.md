---
title: myLove Music Server
emoji: 🎵
colorFrom: pink
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

# myLove Music Server (`yt-dlp`)

Lightweight zero-dependency Node.js + `yt-dlp` server that converts **Spotify** and **YouTube** playlist/song links into **audio-only** streams for `react-native-track-player`.

## 1. Run Locally on Windows (for quick testing)

```powershell
cd music-server
node setup-ytdlp.mjs   # Downloads yt-dlp.exe into music-server/bin/
node server.mjs        # Starts server on http://0.0.0.0:8787
```

- **USB connected Android phone:** run `adb reverse tcp:8787 tcp:8787` and set Server URL in the app to `http://127.0.0.1:8787`.
- **Android Emulator:** use `http://10.0.2.2:8787`.
- **Same Wi-Fi phone:** use `http://<YOUR_PC_LOCAL_IP>:8787`.

## 2. Deploy Free ($0, No Card) on Hugging Face Spaces

1. Create a free **Docker** Space (Public) on `huggingface.co/spaces`.
2. Upload `Dockerfile`, `package.json`, `server.mjs`, and `README.md` from `music-server/`.
3. Copy your direct Space URL (`https://<username>-<space-name>.hf.space`) and paste it into **Music → ⚙️ Server URL** in `myLove`.

### Optional: Fix YouTube Bot Check on Cloud IPs
If YouTube asks for sign-in on cloud IPs, add a **Secret** in your Space / Render environment variables:
- `YTDLP_COOKIES`: raw Netscape `cookies.txt` content (or `YTDLP_COOKIES_B64` as base64).

## 3. Deploy Free on Render (Alternative)

- **Root Directory:** `music-server`
- **Runtime:** Docker
- **Port:** `8787` (or uses `$PORT` automatically)
