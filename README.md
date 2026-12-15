# Seerah Journey (سفرِ سیرت ﷺ)

A full-stack, bilingual (**English & Urdu**), gamified Seerah educational web and Android application for youth aged **10–18**, built with the **MERN Stack** + **Gemini AI** + **Capacitor**.

## Project Structure

```
seerah-journey/
├── backend/     # Express + MongoDB + JWT + Multer + pdf-parse + xlsx/csv-parser + @google/genai
└── frontend/    # React (Vite) + Tailwind CSS + Framer Motion + Recharts + React-PDF + i18next + Capacitor
```

## Setup & Local Run Commands

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, and GEMINI_API_KEY
npm install
npm run seed
npm run dev
```

Default seeded accounts:
- **Admin:** `username`: `admin` | `password`: `Admin@1234`
- **Sample Students:** `zayd_ahmad`, `ayesha_s`, `hamza_t` | `password`: `Student@123`

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### 3. Android Studio APK/AAB Build (Capacitor)
```bash
cd frontend
# Ensure VITE_API_URL in .env points to your reachable backend server URL (e.g. https://api.yourdomain.com or LAN IP)
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
Then build the signed APK/AAB directly inside Android Studio (**Build > Generate Signed Bundle / APK**).
