# GLOBAL IALSD — University Academic & Examination Portal

A local-first, fully encrypted admin/teacher/student university portal with dark mode, ambient color flow, and full mobile responsiveness.

---

## 🚀 Quick Start

### Windows (One-Click)
1. Double-click **`start.bat`** in the project folder.
2. The server starts and prints a **LAN URL** (e.g. `http://192.168.x.x:5173`).
3. Open that URL on your laptop or any mobile on the same Wi-Fi.

### Manual Setup (Any OS)
1. Open a terminal in the project folder.
2. Install dependencies (first time only):
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev -- --host
   ```
4. Open `http://localhost:5173` in your browser.

---

## 🔐 Security
- **AES-256-GCM** encrypted vault — all user data, sessions, and portal config stored in `encrypted-vault/` with zero plaintext.
- **Session-based authentication** — fresh login required on every page refresh.
- **CAPTCHA** engine for login protection.
- No data is ever sent to external servers — everything stays local.

## ✨ Features
| Feature | Description |
|---------|-------------|
| 🌙 Dark / Light Mode | Persistent theme — remembers your choice across sessions |
| 🎨 Ambient Color Flow | Smooth, animated gradient backgrounds |
| 📱 Fully Responsive | Mobile, tablet, desktop — touch-optimized with pinch-zoom |
| 👨‍💼 Admin Portal | Full control — governance, logs, limits, branding, save defaults |
| 👩‍🏫 Teacher Portal | Class management, attendance, schedules, student details |
| 🎓 Student Portal | Hub, results, assignments, attendance tracking |
| 🔄 Portal Switching | Admin → all 3 portals · Teacher → Teacher + Student · Student → locked |
| 📊 Analytics | Attendance stats, cohort scores, course metrics, enrollment trends |
| 🏛️ Governance | Account limits (30 Admin / 160 Teacher / 1600 Student), activity logs |
| 💾 Save as Default | Admin-only encrypted vault persistence |
| 🔍 Search | Global search across courses, students, teachers |
| 📅 Schedule Management | Timetables, term planning, academic year configuration |

## 👤 Test Account (GOD ID)
| Field | Value |
|-------|-------|
| Registration No. | `8740291350` |
| Password | `Global@2026` |
| Special Code | `GOD-2026` |
| Access | Admin + Teacher + Student (all 3 portals) |

## 📁 Project Structure
```
├── encrypted-vault/     # AES-256-GCM encrypted data files
├── public/              # Static assets (logos, icons)
├── server/              # Auth API, vault crypto, CAPTCHA engine
├── src/
│   ├── components/      # All React UI components
│   ├── data/            # Portal data & saved defaults
│   ├── styles/          # Motion & color flow CSS
│   └── utils/           # Auth client, crypto, color engine
├── start.bat            # One-click Windows launcher
├── vite.config.js       # Vite dev server config
└── index.html           # Entry point
```

## 📱 Mobile Access
After starting the server, the terminal prints your LAN IP (e.g. `http://192.168.0.128:5173`). Open it on any device connected to the same Wi-Fi network.

## ⚙️ Customization
Everything is dynamically adjustable:
- **Branding** — institute name, tagline, logo
- **Theme** — dark/light with color customization
- **Account limits** — max admins, teachers, students
- **Academic terms** — year groups, semesters
- **Navigation** — default landing page, sidebar items

---

**Built with** React + Vite + Node.js — strictly local, never deployed publicly.
