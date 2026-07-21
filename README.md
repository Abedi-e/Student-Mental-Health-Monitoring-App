# Student-Mental-Health-Monitoring-App

A full-stack mobile application designed specifically for university students to access mental health support, track daily well-being, complete self-assessments, and connect with campus support resources. Built on a decoupled monorepo architecture, Serene pairs a responsive **React Native / Expo** mobile client with a robust **Django REST Framework** backend.

---

## 🏗️ Repository Architecture

This repository is structured as a full-stack monorepo containing both mobile frontend and API backend projects:

```text
Student mental health app/
├── Mobile/                    # React Native (Expo) Mobile Client
│   ├── .claude/               # AI Assistant Configurations
│   ├── .expo/                 # Expo local cache
│   ├── android/               # Native Android project configuration
│   ├── assets/                # Application media & static assets
│   ├── constants/             # App Constants & Theme tokens
│   ├── node_modules/          # Installed JavaScript packages
│   ├── src/                   # Main Application Source Code
│   ├── .gitignore             # Mobile-specific Git ignore
│   ├── .npmrc                 # NPM configuration file
│   ├── AGENTS.md / CLAUDE.md  # Project guidelines & documentation
│   ├── android_crash_log.txt  # Android debug logs
│   ├── app.json               # Expo configuration
│   ├── App.tsx                # Root Application Component
│   ├── eas.json               # Expo Application Services build config
│   ├── LICENSE                # Project License
│   ├── nativewind-env.d.ts    # NativeWind TypeScript definitions
│   ├── package.json           # Node dependencies & execution scripts
│   ├── package-lock.json      # Locked dependencies version tree
│   └── tsconfig.json          # TypeScript compiler configuration
│
└── Backend/                   # Django REST API Service
    ├── config/                # Main Django project settings & configurations
    ├── core/                  # Core API logic, models, and endpoints
    ├── media/                 # User-uploaded content and dynamic media
    ├── venv/                  # Python Virtual Environment
    ├── .env                   # Environment variable secrets
    ├── .gitignore             # Backend-specific Git ignore
    ├── [background music]*.webm # Ambient background audio tracks
    ├── manage.py              # Django management utility CLI
    ├── README.md              # Backend-specific documentation
    └── requirements.txt       # Python dependencies list

## 🛠️ Tech Stack & Key Libraries

### **Frontend Mobile Client (`/Mobile`)**

* **Core Framework:** React Native (Expo Managed Workflow)
* **Language:** TypeScript
* **UI & Styling:** NativeWind (Tailwind CSS for React Native)
* **Build & Deployment:** EAS (Expo Application Services)
* **Key Libraries & Tools:**
  * `react-navigation` (Native stack and bottom tab navigation)
  * `expo-av` / `expo-constants` / `expo-status-bar` (Media playback & system UI integration)
  * `axios` / `fetch` (HTTP client for asynchronous API requests)

### **Backend REST API (`/Backend`)**

* **Core Framework:** Django 4.x & Django REST Framework (DRF)
* **Language:** Python 3.10+
* **Database:** PostgreSQL (Production) / SQLite3 (Development)
* **Media & Audio Engine:** Django Media Engine (configured for serving ambient `.webm` audio resources)
* **Core Modules:**
  * `config/` — Root project configurations, WSGI/ASGI settings, global routing
  * `core/` — Domain models, serializers, API views, scoring algorithms, and permissions

---

## 🚀 Local Setup Instructions

Follow these step-by-step instructions to run both the Django API service and the React Native Expo client locally.

### Prerequisites

Ensure the following tools are installed on your machine:
* **Node.js** (`v18.0.0` or higher) & `npm`
* **Python** (`v3.10` or higher)
* **Git**
* **Expo Go** app installed on your physical mobile device or an **Android Studio Emulator**

---

### Step 1: Backend Setup (`/Backend`)

1. **Open PowerShell and navigate to the Backend directory:**
   ```powershell
   cd "C:\Student mental health app\Backend"
   ```

2. **Activate the Virtual Environment:**
   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

3. **Install Dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

4. **Run Database Migrations:**
   ```powershell
   python manage.py migrate
   ```

5. **Start the Development Server:**
   ```powershell
   # Binding to 0.0.0.0 allows physical mobile devices on the same Wi-Fi network to connect
   python manage.py runserver 0.0.0.0:8000
   ```
   * **API Root Endpoint:** `http://localhost:8000/api/` (or `http://<YOUR_LOCAL_IP>:8000/api/`)

---

### Step 2: Mobile Setup (`/Mobile`)

1. **Open a new PowerShell terminal and navigate to the Mobile directory:**
   ```powershell
   cd "C:\Student mental health app\Mobile"
   ```

2. **Install JavaScript Dependencies:**
   ```powershell
   npm install
   ```

3. **Configure Environment Variables (`.env`):**
   Create a `.env` file inside the `Mobile/` directory:
   ```env
   EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:8000/api
   ```
   *(Note: Do not use `localhost` when testing on physical devices. Use your computer's local Wi-Fi IP address or `10.0.2.2` for Android Studio emulator).*

4. **Start the Expo Development Server:**
   ```powershell
   npx expo start
   ```

5. **Run the Application:**
   * **Physical Mobile Device:** Open the **Expo Go** app and scan the QR code displayed in your terminal window.
   * **Android Emulator:** Press `a` in your terminal to open in Android Studio.
