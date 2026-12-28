# SOC Lock-In

A personal cybersecurity learning and active-recall revision web app designed to help Computing Systems undergraduates and career-switchers become job-ready for **entry-level SOC Analyst (Level 1)** roles.

Aligned with the **Google Cybersecurity Certificate**, **CompTIA Security+ SY0-701**, and core SOC Level 1 fundamentals, SOC Lock-In replaces passive note-rereading with realistic analyst mini-scenarios, spaced repetition, strict topic prioritization, guided learning paths, and sustainable daily habits.

---

## Core Principles

- **Strict Data Integrity:** Zero mock data, fake progress, placeholder streaks, or invented timestamps. Every metric starts at `0` / unassessed until real reviews or study blocks are logged.
- **Prioritize What Matters First:** 19 real syllabus topics organized into 3 Priority Tiers so foundational skills stay front and center before advanced deep dives.
- **Active Recall Over Passive Reading:** Every card puts you in the analyst seat with a short alert scenario on the front and practical triage guidance on the back.
- **Consistency Without Burnout:** Switchable Holiday and Final Year schedules plus a Low-Energy fallback rule so busy days do not break momentum.

---

## Features

### Four Focused Views
- **Today (`Lock-In Screen`):** Displays the real system date, active schedule mode, weekly Deep Days / Saved Days / Active Streak / Due Cards summary, an interactive **Study Block Timer**, your active priority topic with an inline Learning Guide, today's logged blocks, and the **Low-Energy Mode** shortcut.
- **Review (`Scenario Card Player`):** Pulls cards genuinely due based on real spaced-repetition timestamps, with filters for Due, All, Tier 1–3, and Topic. Supports keyboard shortcuts (`Space` to reveal, `1` / `3` / `5` to rate) and includes a collapsible learning guide inside revealed cards.
- **Roadmap (`Tiers & Clarity Ranking`):** Switch between:
  - **By priority tier:** Tracks Tier 1 Foundations (8 topics), Tier 2 Core SOC Skills (8 topics, with an advisory gate and optional override), and Tier 3 Park for Later (3 topics).
  - **Clear vs. unclear ranking:** Ranks reviewed topics automatically into **Needs work — Unclear** (`< 4.0/5`, weakest first), **Clear — Strong confidence** (`>= 4.0/5`, strongest first), and **Not assessed yet** (0 reviewed cards kept cleanly separate).
- **Add Card (`Create, Edit & Manage`):** Build Scenario Cards from daily mistakes with live preview, strict client/server field validation, search and tier filtering, editing, inline delete confirmation, and optional **Check with Gemini** technical accuracy review.

### Built-In Topic Learning Guides
Every one of the 19 syllabus topics includes a collapsible learning guide showing:
- **What to learn step by step** (concrete SOC Level 1 sub-skills)
- **Where to learn it** (curated links to Google Cybersecurity Certificate, Professor Messer Security+ SY0-701, TryHackMe, Cloudflare Learning Center, Linux Journey, Microsoft Learn, Wireshark/Nmap docs, Splunk Docs, NIST SP 800-61, MITRE ATT&CK, OWASP, and PortSwigger)
- **One hands-on practice task** to build practical reflexes

### Spaced Repetition Schedule
Ratings drive real next-review timestamps saved atomically alongside review history:

| Rating | First Interval | Scheduling Behavior |
| :--- | :--- | :--- |
| **1 — Lost** | 1 day | Brings the card back tomorrow and lowers ease slightly. |
| **3 — Shaky** | 3 days | Repeats in a few days and scales gently (`x1.35`) on retries. |
| **5 — Locked In** | 7 days | Expands intervals progressively as real reviews stay strong. |

### Schedule Modes & Consistency Rules
- **Holiday Mode (Now – May):** 5 anti-boredom blocks including a **Mandatory Break** (Active Recall, Deep Concept Revision, Break, Hands-on Lab, Mistake Conversion & Wrap-Up). Deep Day threshold: **180+ min/day**.
- **Final Year Mode (June Onward):** Scales cleanly to 4 compact blocks to fit around coursework. Deep Day threshold: **30+ min/day**.
- **Low-Energy Mode (Saved Day Rule):** Complete 2 quick alert scenarios (~5–10 min) on busy or low-energy days to log a **Saved Day** and protect your active streak.

### Downloadable PDF User Guide
Export a formatted, multi-page **`SOC-Lock-In-User-Guide.pdf`** directly in the browser (generated client-side with `jspdf`) from either the Roadmap header (**PDF guide**) or the app footer (**Download User Guide (PDF)**).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, `lucide-react`, `jspdf`
- **Backend:** Express 4 (`server.ts`) serving the `/api/cards/check` endpoint and Vite middleware / static build
- **Auth & Persistence:** Firebase Authentication (Google Sign-In) & Cloud Firestore with strict owner-isolated security rules (`firestore.rules`)
- **AI Card Review:** `@google/genai` (server-side proxy route only — API key never exposed to the client)
- **Testing:** Node built-in test runner (`node:test`) with `tsx`

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your values:
```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```
> **Note:** Make sure `firebase-applet-config.json` is configured for your Firebase project with Authentication (Google provider) and Firestore enabled, and deploy `firestore.rules`.

### 3. Run the development server
```bash
npm run dev
```
The app runs on `http://localhost:3000`.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Express + Vite dev server via `tsx server.ts` |
| `npm run build` | Build production frontend bundle to `dist/` |
| `npm run start` | Start production server (`node server.ts`) |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npx tsx --test src/utils/socLogic.test.ts` | Run unit tests covering spaced repetition, metrics, clarity ranking, and validation edge cases |

---

## Project Structure

```text
├── server.ts                       # Express server & /api/cards/check Gemini proxy
├── firestore.rules                 # Owner-scoped Firestore security rules & field bounds
├── firebase-blueprint.json         # Firestore schema reference
└── src/
    ├── App.tsx                     # Root state, Firebase auth/sync, view routing
    ├── firebase.ts                 # Firebase SDK initialization & error helpers
    ├── data/syllabus.ts            # 19 syllabus topics, learning guides & optional starter pack
    ├── services/socStore.ts        # Firestore subscriptions & atomic batch writes
    ├── components/
    │   ├── TopBar.tsx              # Header navigation & mobile bottom bar
    │   ├── TodayView.tsx           # Lock-in dashboard, weekly summary, active focus topic
    │   ├── SessionTimer.tsx        # Anti-boredom study block timer & session logger
    │   ├── ReviewView.tsx          # Scenario card player with keyboard shortcuts
    │   ├── RoadmapView.tsx         # Tier roadmap & Clear vs. Unclear ranking
    │   ├── CardEditorView.tsx      # Card form, live preview, Gemini review & deck manager
    │   ├── TopicGuidePanel.tsx     # Reusable step-by-step learning guide panel
    │   └── ErrorBoundary.tsx       # React error boundary fallback
    ├── utils/
    │   ├── spacedRepetition.ts     # Interval calculation, queue sorting & due-date guards
    │   ├── metrics.ts              # Weekly stats, streaks, Tier 2 gate & clarity ranking
    │   ├── validation.ts           # Input sanitization & blueprint-matched validation
    │   ├── cardCheck.ts            # Client wrapper for /api/cards/check
    │   ├── userGuidePdf.ts         # Client-side jsPDF handbook generator
    │   └── socLogic.test.ts        # Unit & edge-case regression tests
    └── types/soc.ts                # Shared TypeScript interfaces
```

---

## Security & Privacy

- All user collections (`settings`, `cards`, `reviewLogs`, `sessionLogs`) are isolated per authenticated Google UID in `firestore.rules`, with strict schema, type, timestamp, and length validation.
- `/api/cards/check` validates payloads server-side, rejects prototype keys and invisible zero-width characters, applies per-IP rate limiting, returns JSON errors for malformed/oversized bodies, and keeps `GEMINI_API_KEY` strictly on the server.
- Optional starter cards (6 real Tier 1 SOC scenarios) are imported **only** when explicitly clicked by the user and start unreviewed (`confidence: 0`, `reviewCount: 0`).

---

## License

Apache-2.0
