# GLOBAL IALSD — University Academic & Examination Portal

A local-first admin/teacher/student university portal with dark mode, ambient color flow, and full mobile responsiveness.

---

## 🚀 Quick Start

### Windows (One-Click)
1. Double-click **`start.bat`** in the project folder.
2. The server starts and prints a **LAN URL** (e.g. `http://192.168.x.x:5173`).
3. Open that URL on your laptop or any mobile on the same Wi-Fi.

### Manual Setup (Any OS)
1. Open **File Explorer** → navigate to this project folder.
2. Click the **Address Bar**, type `cmd`, press **Enter**.
3. Install dependencies (first time only) & start:
   ```cmd
   npm install
   npm run dev -- --host
   ```
4. Open `http://localhost:5173` in your browser.

---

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
| 🏛️ Governance | Account limits, activity logs |
| 💾 Save as Default | Admin-only default persistence |
| 🔍 Search | Global search across courses, students, teachers |
| 📅 Schedule Management | Timetables, term planning, academic year configuration |

## 📱 Mobile Access
After starting the server, the terminal prints your LAN IP — open it on any device connected to the same Wi-Fi network.

## ⚙️ Customization
Everything is dynamically adjustable:
- **Branding** — institute name, tagline, logo
- **Theme** — dark/light with color customization
- **Account limits** — max admins, teachers, students
- **Academic terms** — year groups, semesters
- **Navigation** — default landing page, sidebar items
