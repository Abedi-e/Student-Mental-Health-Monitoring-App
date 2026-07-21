# Student-Mental-Health-Monitoring-App

A full-stack mobile application designed specifically for university students to access mental health support, track daily well-being, complete self-assessments, and connect with campus support resources. Built on a decoupled monorepo architecture, Serene pairs a responsive **React Native / Expo** mobile client with a robust **Django REST Framework** backend.

---

## 🏗️ Repository Architecture

This repository is structured as a full-stack monorepo containing both mobile frontend and API backend projects:

```text
Student-Mental-Health-Monitoring-App/
├── Mobile/                    # React Native (Expo) Mobile Client
│   ├── assets/                # Application icons, splash screens, & images
│   ├── src/                   # Source code
│   │   ├── components/        # Reusable UI components
│   │   ├── navigation/        # Stack & tab navigation configs
│   │   ├── screens/           # Core feature views & pages
│   │   ├── theme/             # Dark/Light mode theme configurations
│   │   └── services/          # API integration layer
│   ├── .gitignore             # Frontend git exclusion rules
│   ├── app.json               # Expo configuration
│   ├── eas.json               # Expo Application Services build config
│   ├── package.json           # React Native dependencies & scripts
│   └── tsconfig.json          # TypeScript compiler options
│
└── Backend/                   # Django REST Framework API Service
    ├── serene_api/            # Core project settings & WSGI/ASGI configurations
    ├── api/                   # Models, Serializers, Views, & API Routes
    ├── .gitignore             # Backend git exclusion rules
    ├── manage.py              # Django CLI utility
    └── requirements.txt       # Python package dependencies
