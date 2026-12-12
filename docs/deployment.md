# Deployment Architecture — Smart Expense Tracker

## 1. Topology Overview

```mermaid
flowchart LR
  Browser["Browser (HTTPS)"] -->|SPA Static Assets| Vercel["Vercel CDN (client/)"]
  Browser -->|API + Cookies (SameSite=None; Secure)| Render["Render Web Service (server/)"]
  Render -->|TLS + SCRAM-SHA-256| Atlas["MongoDB Atlas (M0+)"]
  Render -.->|Optional Upload| Cloud["Cloudinary"]
  Render -.->|Optional AI| LLM["Gemini / OpenAI API"]
  Render -.->|Optional Email| SMTP["SMTP Provider"]
```

## 2. MongoDB Atlas Configuration
1. Create an M0 (or higher) cluster in MongoDB Atlas.
2. Create a dedicated database user with least-privilege `readWrite` permissions on the `expense_tracker` database.
3. Configure **Network Access** to allow Render's outbound IPs (or `0.0.0.0/0` when using dynamic container hosting, protected by strong credentials and TLS).
4. Copy the `mongodb+srv://...` connection URI for Render's `MONGODB_URI` variable.

## 3. Backend Deployment (Render — `server/render.yaml`)
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start` (`node src/server.js`)
- **Health Check Path**: `/api/health`
- **Cookie & CORS Behavior**:
  - `trust proxy` is enabled (`app.set("trust proxy", 1)`) so `express-rate-limit` and secure cookies work behind Render's TLS reverse proxy.
  - `refreshToken` cookies automatically switch to `{ httpOnly: true, secure: true, sameSite: "none", path: "/api/auth" }` when `NODE_ENV=production`.
  - `CLIENT_URL` accepts comma-separated allowed origins (trailing slashes normalized automatically) and validates both CORS preflights and cookie-route CSRF `Origin`/`Referer` headers.

## 4. Frontend Deployment (Vercel — `client/vercel.json`)
- **Root Directory**: `client`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: `client/vercel.json` rewrites all non-file paths `/(.*)` to `/index.html`.
- **Environment Variable**: Set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.

## 5. Known Limitations & Operational Notes
- **Cold Starts (Render Free Tier)**: Free Render web services spin down after inactivity; the initial `/api/health` or `/api/auth/refresh` call after idle may take ~30–50 seconds.
- **Receipt Storage Without Cloudinary**: If `CLOUDINARY_*` keys are omitted, image receipts up to 512 KB fall back to base64 data URIs while larger uploads/PDFs persist only SHA-256 duplicate hashes (`receiptHash`).
- **AI / OCR Fallbacks**: Without `GEMINI_API_KEY` or `OPENAI_API_KEY`, the AI Assistant runs on the deterministic real-data analytical engine and the Receipt Scanner uses `tesseract.js` + text/regex parsing.
- **No Unverified Live Hosting Claims**: Local builds and `mongodb-memory-server` tests are verified in this repository; live MongoDB Atlas, Render, and Vercel deployments require your own credentials and post-deploy smoke verification.
