# Bet Tracker

Professional betting analytics platform with real-time statistics and performance tracking.

## Tech Stack

### Frontend
- **React 19** - Modern UI library
- **Tailwind CSS** - Utility-first styling
- **Shadcn/UI** - Beautiful component library
- **Recharts** - Data visualization
- **React Router** - Navigation

### Backend
- **FastAPI** - High-performance Python web framework
- **Motor** - Async MongoDB driver
- **MongoDB** - NoSQL database
- **Firebase Auth** - Google sign-in

## Features

✅ **Authentication** - Google sign-in via Firebase
✅ **Dashboard** - Real-time stats (Total Bets, ROI, P/L, Win Rate)
✅ **Bets Management** - Full CRUD with filters
✅ **Calendar View** - Monthly/weekly P/L visualization
✅ **Analytics** - 90-day cumulative charts
✅ **Tipsters & Bookmakers** - Manage sources
✅ **Multi-Currency** - USD, NOK, Units
✅ **Import/Export** - CSV functionality
✅ **Professional Design** - Dark theme with emerald accents

## Setup

### Backend

```bash
git submodule update --init --recursive
cd backend

# Install Python dependencies (includes the SofaScore scraper submodule)
pip install -r requirements.txt
python -m patchright install chromium

# Configure environment
# Create backend/.env using the variables below
# Edit .env with your MongoDB URL

# Run server
uvicorn server:app --reload --port 8000
```

Favoritter bruker SofaScore-scraperen i `backend/vendor/sofascore_scraper` inne i denne prosessen. Nettleserprofil og cache ligger i `backend/sofascore-data` og skal ikke committes.

### Frontend

```bash
cd frontend

# Install dependencies
npm ci

# Configure environment
# Edit .env with your backend URL

# Run development server
npm start
```

### MongoDB

Make sure MongoDB is running locally or update `MONGO_URL` in backend/.env

```bash
# macOS (via Homebrew)
brew services start mongodb-community

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo
```

## Environment Variables

### Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=bet_tracker
CORS_ORIGINS=http://localhost:3000,http://localhost:8000
FIREBASE_PROJECT_ID=bettracker-f5d99
API_SPORTS_KEY=your_api_sports_key_here
TENNIS_API_KEY=your_rapidapi_key_here
# Chrome-utvidelsen bruker Bearer-token (ikke cookies). Backend tillater også
# chrome-extension://<32 tegn> via allow_origin_regex — du trenger ikke liste ID-en.
```

### Frontend (.env)
```
REACT_APP_BACKEND_URL=http://localhost:8000
# Valgfritt. Appen bruker bettracker-f5d99 når disse ikke er satt.
REACT_APP_FIREBASE_API_KEY=
REACT_APP_FIREBASE_AUTH_DOMAIN=bettracker-f5d99.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=bettracker-f5d99
REACT_APP_FIREBASE_APP_ID=
```

### Google sign-in

1. In the Firebase console, enable Authentication → Google for project `bettracker-f5d99`. Add the site domain to Authorized domains. `localhost` is already allowed.
2. The web config is in the frontend. Set the variables above only to point at another Firebase project. The API uses `bettracker-f5d99` unless `FIREBASE_PROJECT_ID` is set.
3. An existing account with the same email is linked, and its bets stay on that user.
4. For the Chrome extension, create a Chrome extension OAuth client in the same Google Cloud project. Authorize the redirect `https://<extension-id>.chromiumapp.org/` and paste the client id, Firebase API key and auth domain into the extension options.

## Deploy (Vercel + Render)

Vercel er bare nettstedet. Favoritter kaller API-et på Render, så `REACT_APP_BACKEND_URL` skal fortsatt peke dit. Etter at denne branchen er den Vercel bygger, redeployer frontend av seg selv.

Render-tjenesten kan ikke bli stående som vanlig Python. SofaScore krever Chromium, og det image-et finnes ikke der. Bytt backend til Docker med `backend/Dockerfile`:

1. Opprett en ny Web Service fra samme repo. Et Python-service lar seg ikke bygge om til Docker.
2. Language: **Docker**. Root Directory: `backend`.
3. Instance med minst **2 GB RAM**. 512 MB blir drept når nettleseren starter.
4. Kopier miljøvariablene fra den gamle tjenesten: `MONGO_URL`, `DB_NAME`, `FIREBASE_PROJECT_ID` og `CORS_ORIGINS` (Vercel-adressen må ligge i `CORS_ORIGINS`).
5. Valgfritt: en disk montert på `/app/sofascore-data`, så første søk etter en omstart ikke må løse SofaScore-utfordringen på nytt.
6. Hvis adressen til API-et endres, oppdater `REACT_APP_BACKEND_URL` på Vercel og redeploy.

Health check: `/api/health`.

## Development

- Frontend runs on http://localhost:3000
- Backend runs on http://localhost:8000
- API docs available at http://localhost:8000/docs

## Checks

Run these from the repository root after setup. The frontend command runs both Node and React component tests.

```bash
(cd frontend && npm run lint && CI=true npm test -- --watchAll=false --runInBand && npm run build)
(cd backend && PYTHON_DOTENV_DISABLED=1 MONGO_URL=mongodb://127.0.0.1:1 DB_NAME=bet_tracker_test python -m pytest tests -q)
node --test extension/lib/*.test.js
```

## License

Private Project
