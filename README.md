# ⚡ TaskFlow — Scalable REST API with Auth & RBAC

A production-ready full-stack task management system built with **Node.js + Express**, **PostgreSQL + Prisma**, **React + Vite**, and **Docker**.

## 🏗️ Architecture Overview

```
┌──────────────────┐     ┌──────────────────────────────────────────┐
│  React Frontend  │────▶│           Express.js Backend              │
│   (Vite + SPA)   │     │                                          │
└──────────────────┘     │  ┌─────────┐  ┌──────────┐  ┌────────┐ │
                         │  │  Auth   │  │  Tasks   │  │ Admin  │ │
                         │  │ Routes  │  │  Routes  │  │ Routes │ │
                         │  └────┬────┘  └────┬─────┘  └───┬────┘ │
                         │       │             │             │      │
                         │  ┌────▼─────────────▼─────────────▼───┐ │
                         │  │     Middleware Layer                 │ │
                         │  │  Auth · RBAC · Validate · RateLimit │ │
                         │  └────────────────┬────────────────────┘ │
                         │                   │                      │
                         │  ┌────────────────▼────────────────────┐ │
                         │  │         Prisma ORM                  │ │
                         │  └────────────────┬────────────────────┘ │
                         └───────────────────┼──────────────────────┘
                                             │
                                    ┌────────▼────────┐
                                    │   PostgreSQL     │
                                    └─────────────────┘
```

## ✨ Features

| Feature | Details |
|---|---|
| **JWT Auth** | Access token (15m) + Refresh token (7d) with rotation |
| **Role-Based Access** | `USER` and `ADMIN` roles with route-level enforcement |
| **Task CRUD** | Create, read, update, soft-delete with pagination & filters |
| **Input Validation** | Zod schemas with field-level error messages |
| **API Versioning** | All routes under `/api/v1/` |
| **Rate Limiting** | Global limiter + stricter auth limiter (10 req/15min) |
| **Security** | Helmet, CORS, bcrypt (rounds: 12), password hashing |
| **Swagger Docs** | Auto-generated OpenAPI 3.0 at `/api-docs` |
| **Logging** | Winston (console + file), Morgan HTTP logs |
| **Docker** | Multi-stage builds, docker-compose for full stack |
| **Error Handling** | Centralized handler, Prisma error mapping |

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone the repo
git clone https://github.com/your-username/taskflow.git
cd taskflow

# Copy env and edit secrets
cp backend/.env.example backend/.env

# Start everything
docker-compose up --build

# In a separate terminal, run migrations & seed
docker exec taskflow_backend npx prisma migrate deploy
docker exec taskflow_backend node prisma/seed.js
```

- **Frontend**: http://localhost
- **Backend API**: http://localhost:5000
- **Swagger Docs**: http://localhost:5000/api-docs

### Option 2: Local Development

**Prerequisites:** Node.js 20+, PostgreSQL 14+

```bash
# ─── Backend ───────────────────────────────
cd backend
npm install
cp .env.example .env          # Edit DATABASE_URL and JWT secrets

npx prisma migrate dev --name init
node prisma/seed.js            # Seed demo users

npm run dev                    # Starts on http://localhost:5000

# ─── Frontend ──────────────────────────────
cd ../frontend
npm install
npm run dev                    # Starts on http://localhost:3000
```

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@123 |
| User | user@example.com | User@123 |

## 📚 API Reference

Full interactive documentation available at **`/api-docs`** (Swagger UI).

### Auth Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | ❌ | Register new user |
| POST | `/api/v1/auth/login` | ❌ | Login, get tokens |
| POST | `/api/v1/auth/refresh` | ❌ | Refresh access token |
| POST | `/api/v1/auth/logout` | ✅ | Invalidate refresh token |
| GET | `/api/v1/auth/me` | ✅ | Get own profile |

### Task Endpoints

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/api/v1/tasks` | ✅ | ANY | List tasks (paginated) |
| GET | `/api/v1/tasks/:id` | ✅ | ANY | Get task by ID |
| POST | `/api/v1/tasks` | ✅ | ANY | Create task |
| PATCH | `/api/v1/tasks/:id` | ✅ | OWNER/ADMIN | Update task |
| DELETE | `/api/v1/tasks/:id` | ✅ | OWNER/ADMIN | Soft-delete task |

### Admin Endpoints

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/api/v1/admin/users` | ✅ | ADMIN | List all users |
| PATCH | `/api/v1/admin/users/:id/toggle` | ✅ | ADMIN | Toggle user active status |

### Response Format

All responses follow a consistent envelope:

```json
{
  "success": true,
  "message": "Tasks fetched",
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5
  }
}
```

### Query Parameters for `GET /tasks`

| Param | Type | Example | Description |
|---|---|---|---|
| page | number | `1` | Page number |
| limit | number | `10` | Items per page |
| status | string | `TODO` | Filter by status |
| priority | string | `HIGH` | Filter by priority |
| search | string | `meeting` | Full-text search |
| sortBy | string | `createdAt` | Sort field |
| order | string | `desc` | asc or desc |

## 🗄️ Database Schema

```
users
  id           CUID (PK)
  name         String
  email        String (unique)
  password     String (bcrypt, 12 rounds)
  role         Enum: USER | ADMIN
  refreshToken String? (nullable — cleared on logout)
  isActive     Boolean (default: true)
  createdAt    DateTime
  updatedAt    DateTime

tasks
  id           CUID (PK)
  title        String
  description  String?
  status       Enum: TODO | IN_PROGRESS | DONE
  priority     Enum: LOW | MEDIUM | HIGH
  dueDate      DateTime?
  isDeleted    Boolean (soft delete flag)
  userId       FK → users.id (cascade delete)
  createdAt    DateTime
  updatedAt    DateTime
```

## 📁 Project Structure

```
taskflow/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # DB schema
│   │   └── seed.js              # Demo data seeder
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js            # Prisma singleton
│   │   │   ├── jwt.js           # Token helpers
│   │   │   └── swagger.js       # OpenAPI spec config
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── taskController.js
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT verification
│   │   │   ├── role.js          # RBAC enforce
│   │   │   ├── validate.js      # Zod middleware
│   │   │   └── errorHandler.js  # Global error handler
│   │   ├── routes/v1/
│   │   │   ├── authRoutes.js    # + Swagger JSDoc
│   │   │   ├── taskRoutes.js
│   │   │   └── index.js
│   │   ├── utils/
│   │   │   ├── apiResponse.js   # Consistent responses
│   │   │   ├── logger.js        # Winston logger
│   │   │   └── schemas.js       # Zod schemas
│   │   ├── app.js               # Express app setup
│   │   └── server.js            # Entry point + graceful shutdown
│   ├── Dockerfile               # Multi-stage build
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/axios.js         # Axios + refresh interceptor
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx    # Task CRUD UI
│   │   │   └── AdminPanel.jsx   # User management
│   │   ├── App.jsx              # Routes + guards
│   │   └── styles.css
│   ├── Dockerfile
│   └── nginx.conf
└── docker-compose.yml
```

## 🔒 Security Practices

- Passwords hashed with **bcrypt** (cost factor 12)
- JWT secrets are environment variables — never hardcoded
- **Refresh token rotation** — old token invalidated on each refresh
- **Refresh tokens stored in DB** — can be invalidated server-side on logout
- `helmet` sets secure HTTP headers (XSS, clickjacking, etc.)
- **Rate limiting** on all API routes; stricter on auth routes
- Input sanitized via **Zod** schemas before any DB operation
- Prisma parameterized queries prevent SQL injection
- CORS restricted to known frontend origin

## 🧪 Testing the API

Import the OpenAPI spec into Postman:
1. Open Postman → Import → Link
2. Paste: `http://localhost:5000/api-docs.json`

Or use Swagger UI directly at `http://localhost:5000/api-docs`.
