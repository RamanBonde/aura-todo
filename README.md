# Aura — your voice companion todo app

A little desktop companion that greets you out loud when you open your laptop, asks what you want to add, and checks in when a task's time arrives.

## Setup (one time, ~5 minutes)

1. Install Node.js from https://nodejs.org (LTS version) if you don't have it.
2. Unzip this folder anywhere, e.g. `C:\Apps\aura-todo`.
3. Open a terminal in that folder (in File Explorer: type `cmd` in the address bar).
4. Run:
   ```
   npm install
   npm start
   ```

That's it. Aura will:
- Register itself to **launch automatically when you log in to Windows**
- Greet you with voice and ask if you want to add anything
- Sit in the **system tray** when you close the window (right-click the tray icon to quit)
- Pop up and **speak when a task's time arrives**, asking Done / Snooze

## Daily use

- Type naturally and press Enter — Aura understands phrases like **"gym tomorrow 6pm"**, **"dinner tonight"**, **"meeting at 14:15"** and schedules them (the date/time pickers still work and always win if set).
- Press **Ctrl+Shift+A** from anywhere in Windows to summon Aura ready to type.
- If yesterday left unfinished tasks, Aura offers to **move them to today** with one click when you open it.
- Click the circle to complete a task — Aura congratulates you.
- Complete at least one task per day to build your 🔥 streak.
- The 🔊 button in the footer mutes/unmutes the voice.

## Themes & floating orb

- Open **⚙ Settings** (top-right) for themes (Midnight Aurora, Sakura, Glacier, Deep Ocean), voice options, and whether Aura **starts with Windows**.
- Press **×** to hide the app — a small floating orb appears on screen (Jarvis style). **Tap it** to reopen Aura, or **hold & drag** to move it anywhere. The badge shows pending tasks.
- Click **✎** on any task to edit its text or time.

## Calendar 📅

- Tick **📅 only** when adding a task to place it on the calendar *without* it appearing in the task list — good for birthdays, appointments, or reference dates you don't want cluttering your to-dos. These don't send reminders. Double-click any calendar event to toggle it between calendar-only and a normal task.


- The **Calendar** tab shows all your dated tasks automatically — no separate entry. Add a task with a date/time in the Tasks tab and it appears here.
- Switch between **Month** and **Week** views. Week view has hourly slots.
- Tasks are **color-coded by category** (choose one when adding a task): General, Work, Personal, Health, Study, Social, Urgent.
- **Drag any task** to a new day (month view) or a new day + hour (week view) — its date and time update everywhere automatically, including the Tasks tab.
- Due tasks pop a **Windows notification** (plus voice) even when you are in another app — click it to open Aura.

## Pomodoro ⏱️

- The **Pomodoro** tab is an independent timer: set your focus / short-break / long-break lengths, press Start.
- After each focus block Aura announces the break and starts it automatically; a long break follows every 4 sessions.
- The timer keeps running even if you switch to Tasks or Notes, or restart the app.

## Settings ⚙️

- **Completed tasks** — choose how long finished tasks stick around before auto-clearing: 1 day, 1 week, 15 days, 1 month, or never.

## Sticky notes 🗒️

- Switch to the **Notes** tab for classic sticky notes — quick thoughts, ideas, anything that isn't a task.
- Notes auto-save as you type. Four rotating colors, delete with ✕.

## Voice input 🎤

- Click the **🎤 button** and speak your task: *"call mom tomorrow at 6:30 pm"* — Aura understands the date and time and schedules it.
- Uses Windows' built-in offline speech recognition (no internet, no accounts). First time, Windows may ask for microphone permission — allow it.
- Tip: for long or tricky task names, click into the text box and press **Win+H** — Windows' modern dictation is far more accurate, then just hit Add.
- Speak clearly and include the time with "at": *"gym at seven pm"*, *"meeting at 14:15"*, *"call mom tomorrow at 6 pm"*.

## Nice next steps (ask Claude!)

- Package it into a real `.exe` installer with `electron-builder`
- Custom app + tray icon (replace the generated dot in `main.js`)
- Choose a specific Windows voice, or different voice personalities
- Recurring daily tasks, end-of-day spoken recap

## New in this version

- **Recurring to-dos** — set a repeat (daily/weekly/monthly) on any task in the quick-add row; completing it spawns the next occurrence.
- **Subtasks / checklists** — click the ☰ icon on a task to add a checklist of steps, with a progress bar.
- **Auto theme** — pick "Auto · time of day" in Settings and the app shifts through Sakura (morning) → Glacier (day) → Ocean (evening) → Midnight (night).

## Smarter input & minimal UI (this version)

- **Natural language** — type "gym tomorrow 6pm", "submit report friday 5pm !important", or "pay rent every month" and Aura fills in the date, time, priority, recurrence, and category automatically.
- **Auto-category** — tasks are quietly tagged (gym→Health, email→Work, etc.); you can always override.
- **Cleaner view** — task action icons appear on hover; the date/time/category row is hidden until you start typing a task.
- **Keyboard shortcuts** — N new task, F focus top task, T tasks, C calendar, Esc close/cancel, ? hear the list.

## Daily companion & habits (this version)

- **Daily companion view** — when you have no tasks, Aura shows a calm home screen with the date, a gentle daily line, your streak, habits progress, and focus minutes — a reason to open it even on a free day.
- **Daily habits** — add recurring check-ins (Drink water, Read 10 min, Stretch…) in the Tasks tab. Each tracks its own 🔥 streak and resets daily, so there is always something light to tick off.

## Tiimo-inspired visual features (this version)

- **Today timeline** — a List/Today toggle in the Tasks tab; Today shows your scheduled items as a vertical day flow with a live now-line and draining progress on the current event, so you can see time passing.
- **Circular focus timer** — the focus session now shows a draining ring, making the remaining time visible at a glance.
- **Per-task emojis** — tasks are auto-tagged with a fitting emoji (gym→💪, email→📧, etc.) for quick visual scanning.
- **Completion celebration** — finishing a task triggers a small, tasteful burst (ring + particles + emoji pop).

## Gentle transitions & routines (this version)

- **Gentle transitions** — instead of a sudden alarm at the start, Aura gives a calm heads-up a few minutes before a timed task begins, so you can find a stopping point. Toggle in Settings.
- **Reusable routines** — save a set of steps once (e.g. a morning routine) and add them all to today with one tap. Steps understand natural language, so 'Coffee 7am' captures the time and an emoji automatically.

## Redesign — Tiimo-style day view (this version)

- **Today timeline is now the default** — your day flows top to bottom with times, connected dots, and full-width cards; a now-line shows where you are. Toggle to All tasks anytime.
- **Habits removed** — the app is focused on tasks, the day timeline, focus, and routines.
- **Routines** stay as a compact chip strip; tap ▶ to add a routine's steps to today.
- **Floating focus widget** simplified — a draining ring with the time inside, and no End button (pause/open only).
