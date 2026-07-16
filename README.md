# Workflow Automation & Approval System

Full-stack workflow approval application with a TypeScript Express API, PostgreSQL persistence, JWT authentication, role-based access control, and an Angular frontend.

## Structure

- `src` - Express + TypeScript API
- `web` - Angular application
- `src/database/<table>/db-schema.ts` - table creation SQL per table
- `src/database/<table>/repository.ts` - setup calls per table
- `scripts/setup-db.ts` - VS Code launch entrypoint for database setup

## Quick Start

1. Create a PostgreSQL database.
2. Update environment values in `.vscode/launch.json` or export them in your shell.
3. In VS Code, run **Setup Database - Create Tables and Seed** from Run and Debug.
4. Install and run:

```bash
npm run install:all
npm run dev
npm run web:start
npm start
```

The install command disables frontend package lifecycle scripts because this workspace path contains `&`, which can break optional native dependency scripts on Windows.

Default seed users all use password `password123`.

- `admin@flowtrack.local`
- `manager@flowtrack.local`
- `hr@flowtrack.local`
- `employee@flowtrack.local`

## Docker

Start the API, PostgreSQL, and frontend together:

```bash
docker compose up --build
```

The API requires `DATABASE_URL` and `JWT_SECRET`. They are provided in `docker-compose.yaml`; if you run the API image directly with `docker run`, pass those variables with `-e`.

## Password Reset

The forgot-password flow opens the reset-password screen directly. It creates a short-lived reset token in the database and does not send email.

## API

- `POST /auth/login`
- `POST /workflows`
- `GET /workflows`
- `POST /requests`
- `GET /requests`
- `POST /requests/:id/approve`
- `POST /requests/:id/reject`
- `POST /requests/:id/send-back`


- npm run build
- npm run web:build
- Password --password123
