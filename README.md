# PulseSell — FlowZint '26 AI Sales Autonomous Agent

Deploy an embeddable, intelligent, zero-cost AI sales assistant that autonomously qualifies visitors, defuses complex objections, recommends target subscription tiers, and tracks conversion metrics on a **$0/month free-tier stack**.

---

## 📖 Problem Statement

B2B and B2C software startups lose **over 70% of organic traffic** due to two compounding leaks in their conversion funnel:
1. **The Objection Wall**: Passive traffic is deterred by missing prices, complex specifications, or friction before talking to a human sales rep.
2. **Heavy Server Fees**: Standard serverless configurations and heavy background polling infrastructures lead to astronomical monthly maintenance costs ($100-$300/mo) just to run basic interactive bots.

**PulseSell** solves this by embedding a **fully autonomous sales agent** powered by the **Gemini 2.5 Flash** model. It performs high-intent objection handling, scores leads, routes qualified entries directly to a free Google Sheets CRM, and tracks funnel analytics dynamically, all while keeping operational costs at exactly **$0/month** through a optimized, serverless-ready architecture.

---

## 🏗️ Text-Based Architecture Diagram

```
                                  [ PUBLIC VISITOR VIEW ]
                                             │
                                   User Interaction / Chat
                                             │
                                             ▼
                             ┌──────────────────────────────┐
                             │    React 19 + Tailwind UI    │
                             │   (Responsive Widget/Shell)  │
                             └──────────────┬───────────────┘
                                            │
                                            ▼ API Requests (/api/chat, /api/leads, /api/analytics)
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                   EXPRESS ENDPOINTS                                    │
│                                                                                        │
│   ┌────────────────────────┐    ┌────────────────────────┐    ┌────────────────────┐   │
│   │   Gemini 2.5 Flash     │◄──►│    Lead Scoring &      │◄──►│ SQLite/JSON Local  │   │
│   │   Function Calls       │    │    Objection Routing   │    │ Persistence        │   │
│   └────────────────────────┘    └───────────┬────────────┘    └────────────────────┘   │
└─────────────────────────────────────────────┼──────────────────────────────────────────┘
                                              │
                     ┌────────────────────────┴────────────────────────┐
                     ▼                                                 ▼
        ┌─────────────────────────┐                       ┌─────────────────────────┐
        │  Google Sheets Webhook  │                       │   Resend/SMTP Email    │
        │  (CRM Sync - Optional)  │                       │   (Immediate alerts)    │
        └─────────────────────────┘                       └─────────────────────────┘
```

---

## 🚀 Free-Tier Deployment (Render / Fly.io / Railway)

PulseSell is pre-engineered for rapid, single-click deployment to **Render's Free Tier** (Web Service).

### 1. Build & Run Scripts (Pre-configured in `package.json`)
* **Single Build Command**: `npm run build`
  * This compiles the React Vite client into `dist/` and compiles the Express backend (`server.ts`) into a standalone ES-compliant CommonJS file at `dist/server.cjs` via `esbuild`.
* **Start Command**: `npm run start`
  * Directly launches the compiled fast Node.js server via `node dist/server.cjs`.

### 2. Required Environment Variables
Configure these secrets in your Render / Railway environment settings:

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Yes** | Powers the autonomous sales brain (obtain from Google AI Studio). |
| `RESEND_API_KEY` | Optional | Zero-cost transactional email dispatch of incoming qualified lead details. |
| `SMTP_HOST` / `SMTP_USER` | Optional | Standard SMTP fallback parameters if Resend is not configured. |
| `GOOGLE_SHEETS_WEBHOOK` | Optional | Webhook URL (e.g. from Make.com or Zapier) to sync captured leads directly into a live Google Sheet CRM. |

---

## 🎥 60-90 Second Submission Video Demo Script

Follow this precise, high-scoring script to showcase your submission video:

* **0:00 - 0:15 (The Hook & Landing Page)**:
  > *"This is PulseSell, the autonomous sales agent that turns passive landing page traffic into qualified leads with zero server costs. As a user navigates our forest-ink landing page, they can see our core value propositions, but the real magic is in our embedded assistant."*

* **0:15 - 0:40 (The Live Conversation & Objection Defusing)**:
  > *"Let's launch the assistant. I will act as a skeptical buyer objecting to pricing by asking: 'Why should I pay for this if I can build it myself?'*
  > *Watch as the Gemini 2.5 Flash agent intercepts the objection in real-time, qualifies my intent, and scores my engagement level. It automatically runs a function call under the hood to recommend our Premium subscription."*

* **0:40 - 1:00 (Lead Capture & Integrations)**:
  > *"Now I will supply my contact info in the chat widget: 'Sarah from Nexus, sarah@nexus.io'. Immediately, the agent processes the lead, saves it locally, attempts a webhook dispatch to our Google Sheets CRM, and schedules an automated email follow-up."*

* **1:00 - 1:30 (The Ops Analytics Dashboard)**:
  > *"Now, let's navigate to the internal operations center by typing `/dashboard` or `/analytics` in our URL. Here, we can visualize our exact conversion pipeline with our custom Pipeline Funnel, monitor active sessions, and review recent lead registries including Sarah's freshly scored hot lead. A clean, fully responsive, zero-cost CRM in under 90 seconds!"*

---

## 🛠️ Verification Checklist Before Submission

- [x] **Mobile Responsiveness**: UI tested and optimized down to **375px** with compact drawers and full touch-target support.
- [x] **Reduced Motion**: All transitions and layout animations respect `prefers-reduced-motion` settings.
- [x] **Keyboard Navigation**: Buttons, dialog interactive regions, and fields support `Tab`, `Space`, `Enter` and clear active outline cues.
- [x] **Database Stability**: Seeded with **12 high-fidelity leads** and **20 active session metrics** for beautiful presentation on first startup.
- [x] **Production Verified**: Standard single build and start commands configured with no development server dependencies.
