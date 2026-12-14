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
