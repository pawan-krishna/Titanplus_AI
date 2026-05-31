# TitanPulse AI

TitanPulse AI is an AI fitness, nutrition, and physique coaching app for iPhone.

- MongoDB + Express backend API
- JWT authentication
- AI food photo scanning for macro estimates
- AI physique coach for cut, lean bulk, recomp, or maintain recommendations
- Food, custom workout, water, and weight logs
- Daily dashboard with calories, macros, hydration, workouts, and weight progress
- Expo React Native frontend that can run on iOS with Expo Go

This project uses Expo SDK 54 so it works with the iOS App Store version of Expo Go during Expo's 2026 SDK 55 transition period.

## Project Structure

```text
backend/   Express + MongoDB + OpenAI API
mobile/    Expo React Native iPhone app
```

## Backend Setup

```powershell
cd backend
npm install
npm run dev
```

For local development, the backend defaults to `mongodb://127.0.0.1:27017/fitpulse` and a local-only JWT secret. For MongoDB Atlas or production, copy `backend/.env.example` to `backend/.env` and set `MONGO_URI` plus `JWT_SECRET`.

The API will run at:

```text
http://localhost:5000/api
```

## Free AI Setup

The AI features run on the backend so your API key is never stored in the iPhone app.

VitaForge defaults to **Groq**, which provides high-speed inference and a generous free tier for Llama models. Create a free Groq API key here:

```text
https://console.groq.com/keys
```

Edit `backend/.env`:

```text
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_key_here
GROQ_MODEL=llama-3.3-70b-versatile
```

Restart the backend after changing `.env`:

```powershell
npm run dev
```

AI features:

- **Food > Camera/Gallery** estimates calories, protein, carbs, and fat from a meal photo.
- **Coach** estimates a body-fat range from physique photos and recommends cut, lean bulk, recomp, or maintain.
- **Coach > Apply macros** saves recommended calorie, protein, carb, and fat targets to your profile.

Photo body-fat estimation is approximate. Use scale trend, measurements, training performance, and progress photos to refine decisions.

Optional paid fallback:

```text
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-5.4-mini
```

## Mobile Setup

```powershell
cd mobile
npm install
npm run mobile:start -- --clear
```

Install Expo Go from the iOS App Store, then scan the QR code from your iPhone camera or Expo Go.

For a physical iPhone, `localhost` points to the phone, not your computer. This workspace currently has `mobile/.env` set to:

```text
EXPO_PUBLIC_API_URL=http://192.168.29.201:5000/api
```

If your Wi-Fi IP changes, update `mobile/.env`:

```text
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_LAN_IP:5000/api
```

Keep your iPhone and computer on the same Wi-Fi network.

## Demo Account

Create the demo account:

```powershell
cd backend
npm run seed
```

Login:

```text
Email: commander@titanpulse.ai
Password: password123
```

## Main API Routes

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
PUT  /api/auth/me

GET  /api/dashboard

POST /api/ai/food-scan
POST /api/ai/body-coach

GET    /api/logs/food
POST   /api/logs/food
DELETE /api/logs/food/:id

GET    /api/logs/workouts
POST   /api/logs/workouts
DELETE /api/logs/workouts/:id

GET  /api/logs/water
POST /api/logs/water

GET  /api/logs/weight
POST /api/logs/weight
```

Protected routes require:

```text
Authorization: Bearer YOUR_TOKEN
```

## Free iOS Workflow

You can develop and test for free with:

- Expo Go on iPhone for local testing
- MongoDB Atlas free tier or local MongoDB
- Your local backend during development

Publishing to the App Store is separate from local Expo Go testing and requires an Apple Developer account.
"# Titanplus_AI" 
