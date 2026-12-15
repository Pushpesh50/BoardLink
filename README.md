# BoardLink

BoardLink is a full-stack web application initialized with React 18 (Vite), Tailwind CSS, Express.js, MongoDB (Mongoose), security linting, unit testing, and a Docker development environment.

## Project Structure

```text
boardlink/
├── client/                  # React 18 + Vite + Tailwind CSS frontend
├── server/                  # Express API skeleton + MongoDB connection
├── .env.example             # Root environment template
├── docker-compose.yml       # Multi-container development setup (client, server, mongo)
└── package.json             # Root orchestration scripts
```

## Prerequisites

- Node.js `>=20` and npm
- MongoDB (local service or Docker)
- Docker Desktop / Docker Compose (for containerized dev workflow)

## Environment Setup

Copy the example environment templates before running locally:

```bash
cp .env.example .env
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Never commit `.env` files to version control.

## Running Locally

Install dependencies for root, server, and client:

```bash
npm run install:all
```

Start both the Express API (`http://localhost:5000`) and Vite client (`http://localhost:5173`):

```bash
npm run dev
```

## Running with Docker (Dev)

Start MongoDB, Express API, and React client containers with hot reload:

```bash
docker compose up --build
```

Stop containers:

```bash
docker compose down
```

## Security, Linting & Tests

Run ESLint (including `eslint-plugin-security`) across `server` and `client`:

```bash
npm run lint
npm run lint:security
```

Run unit tests for configuration validation and core utilities:

```bash
npm test
```

## API Endpoints

- `GET /api/health` — Returns service health status, uptime, environment, and MongoDB connection state.
