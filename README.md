# Job Application Tracker

A Kanban board for job hunting, with AI help and a stats dashboard. It has no backend: data is stored in your browser.

## 🚀 Live Demo
**[Open Job Application Tracker](https://gayamkowshik-afk.github.io/Job-Tracker/)**

[![Deploy to GitHub Pages](https://github.com/gayamkowshik-afk/Job-Tracker/actions/workflows/deploy.yml/badge.svg)](https://github.com/gayamkowshik-afk/Job-Tracker/actions/workflows/deploy.yml)

## Features
- **Board:** Wishlist, Applied, Interview, Offer, Rejected, with drag and drop (mouse, touch, keyboard)
- **Cards:** company, role, salary, link, notes, follow-up date
- **Reminders:** overdue and due-today banner, plus optional browser notification
- **AI:** extracts company, role and salary from a job description, scores your resume match, drafts a cover letter or follow-up email
- **Stats:** applications per week, interview rate, funnel chart
- **Backup:** JSON export and import

**Stack:** React, Vite, dnd-kit, Recharts, localStorage, Google Gemini or Groq API

## Run locally
Needs Node.js 20 or newer.

```bash
git clone https://github.com/gayamkowshik-afk/Job-Tracker.git
cd Job-Tracker
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Deployment
This project is deployed with GitHub Actions to https://gayamkowshik-afk.github.io/Job-Tracker/

Each push to `main` runs the tests, builds the app and, if both succeed, publishes it.

To deploy your own copy:
1. Fork this repository.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, enable workflows and run **Deploy to GitHub Pages**.
4. Your site will be at `https://YOUR_USERNAME.github.io/Job-Tracker/`.

## AI setup
Open **Settings** in the app, choose a provider, paste your API key and your resume.
If a model is retired, type a current model name in the **Model** box. Check each provider's site for current limits and pricing.

## Privacy and security
- Never commit an API key. This app has no built-in key; each user enters their own.
- The key is stored unencrypted in localStorage. Use a restricted or free-tier key, and not on shared computers.
- On GitHub Pages, all your sites under `username.github.io` share one origin, so they can read each other's localStorage.
- AI actions send your resume and the job description to the chosen provider. Review its data terms. You can remove your phone number and address from the resume first.
- For a public product with a shared key, put the key behind a server-side proxy.

## Limitations
- Data does not sync across devices. Use export and import.
- Reminders work only while the app is open.
- The match score is an AI estimate, not an ATS score.

## How the stats work
Each card remembers the furthest stage it reached, so a rejection after an interview still counts as an interview.
- **Interview rate** = applications that reached Interview ÷ all applications.
- A rejected card counts as applied. Moving a card to Wishlist resets its history.
- Dragging a card into a later column counts that stage, even if you drag it back.

## Project structure
```
src/
  App.jsx            state, reminders, backup
  components/        Board, JobModal, Stats, Settings
  lib/               jobs (logic), llm (API calls), storage
tests/logic.test.js
.github/workflows/deploy.yml
```
