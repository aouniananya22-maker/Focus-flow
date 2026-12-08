# FocusFlow — Pomodoro Focus Timer & Daily Session Analytics

FocusFlow is a clean, responsive productivity web app built with **Next.js**, **TypeScript**, and **Tailwind CSS** that helps students structure deep-work intervals and track daily focus progress.

## Key Features
- **Configurable Timer Modes:** Switch between **Focus Session (25m)**, **Short Break (5m)**, and **Long Break (15m)** with a live visual progress bar.
- **Task Tagging & Early Logging:** Label each focus block with a specific goal and either let the timer complete automatically or finish and log elapsed minutes early.
- **Client-Side Persistence:** Automatically saves session history to browser `localStorage` so logged blocks and daily stats persist across page refreshes.
- **Daily Productivity Metrics:** Tracks **Focus Sessions Today**, **Minutes Focused Today**, and **Total Logged Blocks** in real time.
- **Synthesized Audio Chime:** Uses the browser Web Audio API to play a completion chime with a one-click mute toggle (zero external audio files required).

## Tech Stack
- **Framework:** Next.js (App Router), React, TypeScript
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Storage & Audio:** Browser `localStorage`, Web Audio API

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   