# Nexora AI – Cross-System Business Intelligence & Decision Intelligence Platform

Nexora AI is an enterprise SaaS platform unifying **HRMS**, **Project Management**, **Finance**, and **CRM** inside a single role-governed application shell, backed by a **Node.js/Express + MongoDB** core API and a **Python FastAPI + Scikit-learn** Decision Intelligence engine.

---

## Architecture Overview

- **Frontend (`/frontend`)**: React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui components, Framer Motion, Recharts, TanStack Query, TanStack Table, React Hook Form + Zod, Zustand, Sonner.
- **Backend (`/backend`)**: Node.js, Express, TypeScript, Mongoose (MongoDB), JWT Auth + RBAC middleware, Zod validation, Helmet, CORS, Rate Limiting, Nodemailer, Pino logging, Swagger OpenAPI (`/api-docs`).
- **AI Engine (`/ai-service`)**: Python 3.12, FastAPI, Pandas, NumPy, Scikit-learn (`RandomForestClassifier` for project delay risk, `LogisticRegression` for customer churn risk, `IsolationForest` for financial anomalies, `Ridge` regression for 3-month revenue/expense forecasting), Joblib, Uvicorn.

---

## Default Seed Credentials

Running the backend automatically seeds **Nexora Global Enterprise** with sample cross-system data and 5 role accounts (password for all: `Nexora@2026!`):

| Role | Email | Access Scope |
|---|---|---|
| Super Admin | `admin@nexora.ai` | Full platform + Users/Invitations/Audit Logs/Settings |
| HR Manager | `hr@nexora.ai` | Executive Overview + HRMS + HR-scoped AI Insights |
| Project Manager | `pm@nexora.ai` | Executive Overview + Projects + Project-scoped AI Insights |
| Finance Manager | `finance@nexora.ai` | Executive Overview + Finance + Finance-scoped AI Insights |
| CRM Manager | `crm@nexora.ai` | Executive Overview + CRM + CRM-scoped AI Insights |

Organization Registration Setup Code (for creating new Super Admin tenants):
- `NEXORA-ADMIN-2026` (configurable via `ADMIN_SETUP_CODE` in `backend/.env`)

---

## Local Development Run Instructions

### 1. Prerequisites
- Node.js 20+
- Python 3.11+
- MongoDB running locally on `mongodb://127.0.0.1:27017`

### 2. Start Python AI Service (Port 8000)
```bash
cd ai-service
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Start Node.js Backend (Port 5000)
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Swagger API documentation is available at: `http://localhost:5000/api-docs`

### 4. Start React Frontend (Port 5173)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Docker Compose Run Instructions

```bash
docker-compose up --build
```
- Frontend: `http://localhost:8080`
- Backend API & Swagger: `http://localhost:5000/api-docs`
- AI Service Docs: `http://localhost:8000/docs`

---

## Automated Testing

- **AI Service (`pytest`)**:
  ```bash
  cd ai-service
  pytest -v
  ```
- **Backend (`Jest + Supertest + mongodb-memory-server`)**:
  ```bash
  cd backend
  npm test
  ```
- **Frontend (`Vitest + React Testing Library`)**:
  ```bash
  cd frontend
  npm test
  ```
- **Frontend E2E (`Playwright`)**:
  ```bash
  cd frontend
  npm run test:e2e
  ```
