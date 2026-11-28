# GLOBAL IALSD — University Academic & Examination Portal

A local-first, encrypted admin/teacher/student university portal with dark mode, color flow, and full mobile responsiveness.

## Quick Start (Windows)

### Option 1: Double-Click Launcher
Double-click **`start.bat`** in the project folder — it automatically installs dependencies, starts the server, and prints your LAN URL for mobile access on the same Wi-Fi.

### Option 2: Manual CMD
1. Open **File Explorer** → navigate to this project folder.
2. Click the **Address Bar**, type `cmd`, press **Enter**.
3. Run:
   ```cmd
   npm install
   npm run dev -- --host
   ```

## Features
- 🔐 AES-256-GCM encrypted vault storage (zero plaintext)
- 🌙 Dark/Light theme with persistence
- 🎨 Ambient color flow backgrounds
- 📱 Fully responsive — mobile, tablet, desktop
- 👨‍💼 Admin / 👩‍🏫 Teacher / 🎓 Student portals with role-based switching
- 📊 Attendance, courses, schedules, governance & analytics
- 🔒 Session-based auth with GOD ID multi-role support

## Access on Mobile
After starting with `start.bat`, the terminal prints a LAN URL like `http://192.168.x.x:5173` — open it on any device connected to the same Wi-Fi.
