# Multi-Tenant Project Management & Workflow Automation Platform

A full-stack SaaS application designed to help organizations manage projects, assign tasks, collaborate with team members, automate workflows, and monitor project progress.

The platform uses a multi-tenant architecture to ensure that each organization can securely access and manage its own data.

## 🚀 Key Features

- **Multi-Tenant Architecture** – Organization-level data isolation.
- **Authentication & Authorization** – Secure JWT-based authentication.
- **Role-Based Access Control (RBAC)** – Different permissions for different user roles.
- **Organization Management** – Manage organization users and access.
- **Project Management** – Create and manage projects.
- **Task Management** – Create, update, and track tasks.
- **Task Assignment** – Assign and unassign team members.
- **Activity Tracking** – Track important project activities.
- **Audit Logs** – Maintain records of important organizational actions.
- **Analytics Dashboard** – Monitor project and task performance.
- **REST API** – Structured backend API endpoints.

## 🛠️ Technology Stack

### Frontend
- React
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- TanStack Query / Redux Toolkit

### Backend
- Node.js
- Express.js
- TypeScript
- REST APIs

### Database & Storage
- PostgreSQL
- Prisma ORM
- Redis

### Additional Services
- Python
- FastAPI
- BullMQ

### Authentication & Security
- JSON Web Tokens (JWT)
- bcrypt
- Zod validation
- Role-Based Access Control

### Testing & DevOps
- Vitest / Jest
- Playwright
- Docker
- GitHub Actions
- Git & GitHub

## 👥 User Roles

| Role | Permissions |
|---|---|
| Owner | Organization-wide management |
| Project Manager | Access to assigned projects |
| Team Member | Access to assigned tasks |
| Auditor | Organization-level read access |

## 📁 Project Structure

```text
multi-tenant-platform/
├── apps/
│   ├── api/                 # Express.js backend
│   └── web/                 # Next.js frontend
├── services/
│   └── analytics/           # Python FastAPI service
├── packages/                # Shared packages
├── database/
│   └── prisma/              # Prisma schema and migrations
├── docker-compose.yml
├── pnpm-workspace.yaml
└── README.md
```

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- pnpm
- PostgreSQL
- Redis
- Python

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd multi-tenant-platform
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Create the required `.env` files and configure:

- PostgreSQL database URL
- JWT secret
- Redis connection URL
- Other service-specific environment variables

Never upload real credentials or secret keys to GitHub.

### 4. Database Setup

```bash
pnpm exec prisma migrate dev
pnpm exec prisma generate
```

### 5. Start Backend

```bash
pnpm --filter api dev
```

Backend URL:

`http://localhost:5000`

### 6. Start Frontend

```bash
pnpm --filter web dev
```

Frontend URL:

`http://localhost:3000`

## 🔐 Security

- JWT-based authentication
- Password hashing using bcrypt
- Role-based access control
- Organization-level data isolation
- Input validation
- Protected API routes

## 🧪 Testing

Run the tests using the scripts configured in the respective workspace packages.

## 🎯 Project Objectives

- Build a scalable multi-tenant SaaS platform.
- Implement secure authentication and authorization.
- Maintain organization-level data isolation.
- Manage projects and tasks efficiently.
- Integrate analytics and background processing.
- Follow modular and maintainable software architecture.

## 👩‍💻 Author

**Pranali**

Full Stack Developer

## 📄 License

This project is developed for educational and software development purposes.