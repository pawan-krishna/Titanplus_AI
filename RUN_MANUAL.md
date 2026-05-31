# TitanPulse AI Startup & Remote Access Guide

Follow these steps every time you want to use the app on your phone.

## 1. Start the Backend (API)
Open your terminal in `D:\GYMAPP\backend` and run:
```powershell
npm run dev
```

## 2. Remote Access (Pick ONE Method)

### Method A: Cloudflare (Easiest)
1. Download `cloudflared.exe`.
2. Run: `.\cloudflared.exe tunnel --url http://localhost:5000`
3. Copy the `https://...trycloudflare.com` link.
4. Put it in `mobile/.env`.

### Method B: Tailscale (Most Secure)
1. Install Tailscale on PC and iPhone.
2. Get your PC's Tailscale IP (e.g., `100.20.30.40`).
3. Put `http://100.20.30.40:5000/api` in `mobile/.env`.

## 3. Start the Frontend (App)
Open terminal in `D:\GYMAPP\mobile` and run:
```powershell
npm run start
```

## 4. Local AI Check
Ensure **Ollama** is running.
- Pull the best local vision model: `ollama pull moondream`
- Pull the best local text model: `ollama pull mistral`
