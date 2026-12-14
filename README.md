# ⚡ AlgoRecall

**Autopilot LeetCode spaced repetition. Link your handle once, review on schedule.**

AlgoRecall is a full-stack LeetCode companion built to help you retain Data Structures & Algorithms (DSA) patterns long-term. Instead of letting solved problems fade after a few weeks, AlgoRecall automatically syncs your accepted LeetCode submissions, schedules reviews using a difficulty- and time-weighted **SM-2 spaced-repetition algorithm**, and highlights weak areas via an interactive **Topic Mastery Heatmap**.

---

## ✨ Key Features

- **Autopilot LeetCode Sync:** Automatically fetches accepted submissions and problem metadata for your linked LeetCode handle on a background schedule or on-demand (`Sync Now`).
- **Difficulty- & Time-Weighted SM-2 Scheduler:** Adapts review intervals based on problem difficulty, solve duration, and self-rated recall quality so shaky concepts resurface before you forget them.
- **Topic Mastery Heatmap:** Tracks 0–100 mastery scores across DSA topics (`<40 Weak`, `40–59 Fair`, `60–79 Good`, `80+ Mastered`) and filters your review queue by topic, prioritizing weaker areas first.
- **Focus Review Dashboard:** Displays daily due problems, solve timers, daily review caps, and progress metrics in a clean interface.
- **Multi-Provider Authentication:** Supports **Google OAuth**, **GitHub OAuth**, and **Email/Password** authentication with HTTP-only session/token cookies.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, JavaScript, CSS |
| **Backend** | Node.js, Express.js, Passport.js (`google-oauth20`, `github2`) |
| **Database** | MongoDB Atlas, Mongoose |
| **Deployment** | Netlify (Frontend + `/api` proxy), Railway (Backend + Cron) |

---

## 📁 Project Structure

```text
LeetCodeRecall/
├── client/                 # React + Vite frontend
│   ├── src/
│   └── package.json
├── server/                 # Node.js + Express API & sync engine
│   ├── src/
│   │   ├── config/         # Passport & DB configuration
│   │   ├── models/         # Mongoose schemas (User, Problem, Review, etc.)
│   │   ├── routes/         # Auth, sync, and review API routes
│   │   └── index.js        # Express server entry point
│   └── package.json
├── netlify.toml            # Production SPA & /api reverse proxy rules
├── package.json            # Root scripts (dev:server, dev:client)
└── .gitignore
```

---

## 🚀 Local Development Setup

### 1. Clone the Repository
```bash
git clone [https://github.com/HarshitShavaran/LeetCodeRecall.git](https://github.com/HarshitShavaran/LeetCodeRecall.git)
cd LeetCodeRecall
```

### 2. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Configure Environment Variables
Create a `server/.env` file:

```env
PORT=5001
NODE_ENV=development
MONGODB_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
SERVER_URL=http://localhost:5001
SESSION_SECRET=your_long_random_secret

# OAuth Credentials (Optional for local email/password login)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
```

> **OAuth Callback URLs (Local):**
> - Google: `http://localhost:5001/api/auth/google/callback`
> - GitHub: `http://localhost:5001/api/auth/github/callback`

### 4. Run the Development Servers
Start the backend and frontend in two separate terminals:

```bash
# Terminal 1 — Express API Server
npm run dev:server

# Terminal 2 — Vite React Client
npm run dev:client
```

Open `http://localhost:5173` in your browser.

---

## 🌐 Production Deployment (Railway + Netlify)

1. **Backend on Railway (`server/`):**
   - Set **Root Directory** to `server` and start command to `node src/index.js`.
   - Configure production environment variables (`NODE_ENV=production`, `MONGODB_URI`, `CLIENT_URL`, `SERVER_URL`, `SESSION_SECRET`, and OAuth credentials).
   - Register `https://<your-railway-domain>/api/auth/google/callback` (and GitHub callback) in your OAuth provider consoles.

2. **Frontend on Netlify (`client/`):**
   - **Base directory:** `client`
   - **Build command:** `npm run build`
   - **Publish directory:** `client/dist`
   - Use `netlify.toml` at the repo root to proxy `/api/*` requests to your Railway backend so cookies stay same-origin:

```toml
[[redirects]]
  from = "/api/*"
  to = "https://<your-railway-domain>/api/:splat"
  status = 200
  force = true

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

## 👤 Author

**Harshit Shavaran**  
- GitHub: [@HarshitShavaran](https://github.com/HarshitShavaran)
- LeetCode: [HarshitShavaran](https://leetcode.com/u/HarshitShavaran/)
- LinkedIn: [harshitshavaran09072007](https://www.linkedin.com/in/harshitshavaran09072007/)
