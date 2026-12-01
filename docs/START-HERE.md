# Getting started

## What's included

This repository currently contains **starter repair/configuration files only**:

- `backend/.env.example.local`: example local backend configuration; copy to `backend/.env` only after the backend project has been created
- `backend/src/server.ts`: a proposed Express startup/shutdown entry point, **not runnable until its imported modules exist**
- `docker/local/compose.yaml`: local MongoDB and Redis containers
- `README.md`: scope and project status

There is currently no complete backend, frontend, ML service, or React Native app committed here. This is not yet a working e-commerce platform. The starter is designed for a standalone implementation; no fork relationship is required.

## Prerequisites

- Git, Docker Desktop with Compose
- Node.js 22 LTS or another compatible supported LTS
- Python 3.11 for the planned ML work
- VS Code recommended

## Run the existing infrastructure (Windows PowerShell)

Clone **your** repository:

```powershell
git clone https://github.com/devk70204-droid/ai-powered-ecommerce.git
cd ai-powered-ecommerce
docker compose -f docker/local/compose.yaml up -d
docker compose -f docker/local/compose.yaml ps
```

The MongoDB container uses `127.0.0.1:27017`; the Redis container uses `127.0.0.1:6379`. Ports are limited to the local computer. Docker volumes preserve development data.

## Next implementation milestones

1. Initialize the `backend` Node.js/TypeScript package and create its Express app, configuration, database clients, logging and authentication modules. Then connect `backend/src/server.ts` and test a `GET /health` endpoint.
2. Implement MongoDB schemas and APIs for users, products, categories, cart, orders and reviews; add validation and tests.
3. Scaffold the `frontend` Next.js storefront with listing, product detail, search and cart.
4. Create a `ml-service` FastAPI application with recommendation endpoints, tracking and model evaluation.
5. Integrate test-mode payments with server-side verified, idempotent webhooks. Add inventory checks, checkout and admin workflows.
6. Add mobile client, integration tests, observability, deployment configuration and security hardening.

## Environment

Once the backend has been initialized:

```powershell
Copy-Item backend/.env.example.local backend/.env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Generate **two independent secrets** for `JWT_SECRET` and `JWT_REFRESH_SECRET`. Never commit `backend/.env`. Ensure it is covered by `.gitignore` before creating or staging it.

## Important limitations

- There is no working backend to start yet; the server entry point imports files that still need to be implemented.
- The full application has not been installed, built or tested.
- Development database ports and Docker volumes are for local use, not hardened production deployment.
- Configure cloud credentials and real payment integrations only when the application is ready for deployment and security review.

If integrating licensed third-party code later, preserve its license and any required copyright notices or attribution.
