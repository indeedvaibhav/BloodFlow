# BloodFlow

BloodFlow is a Spring Boot backend for coordinating blood donors and people who need blood.

## Stack

- Java 21
- Spring Boot 4.1.2
- Spring Data JPA and Hibernate
- PostgreSQL
- Flyway database migrations
- JWT bearer authentication

## Current features

- Account registration and login with normalized case-insensitive emails and BCrypt password hashing
- 15-minute HS256 JWT access tokens validated for the `bloodflow` issuer
- Donor profiles with blood type, location, availability, and last donation date
- Paginated donor search by recipient blood type and location, returning available compatible donors
- Blood request creation, personal request history, and paginated open-request search
- Request cancellation and fulfillment by the request owner
- Donor offers on open requests with ABO/Rh compatibility and availability checks
- Request owners can accept one offer, matching the request and closing other pending offers
- Request owners can view responding donors' contact details; only the selected donor sees the requester's contact details
- Consistent JSON error responses for validation, malformed input, authentication, conflicts, and other HTTP errors
- JSON 401 and 403 responses for bearer authentication and authorization failures

## Repository structure

```text
bloodflow/
├── backend/    # Spring Boot API (Java 21, Maven, Flyway, PostgreSQL)
├── frontend/   # React, TypeScript, Vite SPA (deployed on Vercel)
├── scripts/    # Local smoke-test scripts
├── render.yaml # Render Blueprint (uses backend/ as root directory)
├── README.md
├── PROJECT_JOURNAL.md
└── AGENTS.md
```

## Run locally

### Backend (`backend/`)

1. Start PostgreSQL and create the `bloodflow` database and `bloodflow_app` user.
2. Configure `BLOODFLOW_DB_PASSWORD` and `BLOODFLOW_JWT_SECRET` in your local environment or STS run configuration. The JWT secret must be Base64 and decode to at least 32 bytes. Keep both values out of Git.
3. From `backend/`, run:

   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

   STS can also import `backend/` and run `BloodflowScaffoldApplication` as a Spring Boot App. Flyway applies pending migrations during startup. The API listens on port `8081`.

## API overview

Registration and login are public. Other endpoints require `Authorization: Bearer <accessToken>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/v1/identity/register` | Create an account |
| POST | `/api/v1/identity/login` | Log in and receive an access token |
| GET | `/api/v1/identity/me` | Get the authenticated account |
| PUT | `/api/v1/identity/me` | Update the authenticated account's name and phone |
| POST | `/api/v1/identity/forgot-password` | Request a password reset token (generic response) |
| POST | `/api/v1/identity/reset-password` | Reset password with a single-use token |
| POST | `/api/v1/donors/profile` | Create the caller's donor profile |
| GET | `/api/v1/donors/profile` | Read the caller's donor profile |
| PUT | `/api/v1/donors/profile` | Update the caller's donor profile |
| PUT | `/api/v1/donors/profile/last-donation` | Update the last donation date |
| GET | `/api/v1/donors/offers/mine` | List requests the caller has offered to |
| PATCH | `/api/v1/donors/offers/{offerId}/cancel` | Withdraw the caller's pending offer while its request remains open |
| GET | `/api/v1/donors/search` | Search available donors by blood type and location; supports page and size |
| POST | `/api/v1/requests` | Create a blood request |
| GET | `/api/v1/requests/mine` | List the caller's requests |
| GET | `/api/v1/requests/search` | Search open requests by blood type and location; supports page and size |
| PATCH | `/api/v1/requests/{requestId}/cancel` | Cancel the caller's open or matched request |
| PATCH | `/api/v1/requests/{requestId}/fulfill` | Mark the caller's open or matched request fulfilled |
| POST | `/api/v1/requests/{requestId}/offers` | Offer to donate to a compatible open request |
| GET | `/api/v1/requests/{requestId}/offers` | Let the request owner view donor offers |
| PATCH | `/api/v1/requests/{requestId}/offers/{offerId}/accept` | Accept one donor offer and match the request |

Database migrations are in `backend/src/main/resources/db/migration`. Migrations V1 through V7 create users, donor profiles, blood requests, donor offers, matching statuses, case-insensitive search indexes, and password reset tokens.

## Frontend

The React, TypeScript, and Vite frontend lives in `frontend/`:

```powershell
cd frontend
npm install
npm run dev -- --port 5173
```

In development, Vite proxies `/api` requests to `http://localhost:8081`.

Build for production:

```powershell
cd frontend
npm run build
```

### Deploy frontend on Vercel

- Set the Vercel **Root Directory** to `frontend`.
- `frontend/vercel.json` handles SPA rewrites for React Router routes (`/auth`, `/app/*`, etc.).
- Set `VITE_API_BASE_URL` in Vercel environment variables to your deployed Spring Boot API root (e.g. `https://your-backend.example.com/api/v1`). Note that Vercel hosts only the frontend SPA; the Spring Boot backend and PostgreSQL database must be hosted separately.

### Deploy backend on Render

- Root Directory: `backend`
- Runtime: `Docker`
- Dockerfile Path: `./Dockerfile`
- Health Check Path: `/api/v1/status`
- Environment Variables: `BLOODFLOW_DB_URL`, `BLOODFLOW_DB_USERNAME`, `BLOODFLOW_DB_PASSWORD`, `BLOODFLOW_JWT_SECRET`, `BLOODFLOW_CORS_ORIGINS`

## Verification

Run the focused blood compatibility regression test from `backend/`:

```powershell
cd backend
.\mvnw.cmd -Dtest=BloodTypeCompatibilityTest test
```

Run the full backend test suite from `backend/`:

```powershell
cd backend
.\mvnw.cmd test
```

The Spring application context test runs when `BLOODFLOW_DB_PASSWORD` is set;
otherwise Maven skips that database-dependent check and runs the unit tests.

To exercise the complete donor-offer and requester-acceptance flow against a
running local API, use two separate test accounts and an open test request:

```powershell
.\scripts\smoke-test-offer-flow.ps1 `
  -RequesterEmail "requester@example.com" `
  -DonorEmail "donor@example.com" `
  -RequestId 123
```

The script prompts for both passwords without saving them. It creates or reopens
the donor's offer and accepts it, which changes the request to `MATCHED`; use a
disposable request and test accounts.
