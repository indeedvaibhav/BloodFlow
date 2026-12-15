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

- Account registration and login with BCrypt password hashing
- 15-minute HS256 JWT access tokens
- Donor profiles with blood type, location, availability, and last donation date
- Paginated donor search by recipient blood type and location, returning available compatible donors
- Blood request creation, personal request history, and paginated open-request search
- Request cancellation and fulfillment by the request owner
- Donor offers on open requests with ABO/Rh compatibility and availability checks
- Request owners can view donors who offered, including their contact details
- Consistent JSON error responses for validation, authentication, conflicts, and other HTTP errors

## Run locally

1. Start PostgreSQL and create the `bloodflow` database and `bloodflow_app` user.
2. Configure the database password and `BLOODFLOW_JWT_SECRET` in the local STS run configuration. The JWT secret must be Base64 and decode to at least 32 bytes. Keep both values out of Git.
3. From the project root, run:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

   STS can also run `BloodflowScaffoldApplication` as a Spring Boot App. Flyway applies pending migrations during startup. The API listens on port `8081`.

## API overview

Registration and login are public. Other endpoints require `Authorization: Bearer <accessToken>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/v1/identity/register` | Create an account |
| POST | `/api/v1/identity/login` | Log in and receive an access token |
| GET | `/api/v1/identity/me` | Get the authenticated account |
| POST | `/api/v1/donors/profile` | Create the caller's donor profile |
| GET | `/api/v1/donors/profile` | Read the caller's donor profile |
| PUT | `/api/v1/donors/profile` | Update the caller's donor profile |
| PUT | `/api/v1/donors/profile/last-donation` | Update the last donation date |
| GET | `/api/v1/donors/offers/mine` | List requests the caller has offered to |
| GET | `/api/v1/donors/search` | Search available donors by blood type and location; supports page and size |
| POST | `/api/v1/requests` | Create a blood request |
| GET | `/api/v1/requests/mine` | List the caller's requests |
| GET | `/api/v1/requests/search` | Search open requests by blood type and location; supports page and size |
| PATCH | `/api/v1/requests/{requestId}/cancel` | Cancel the caller's open request |
| PATCH | `/api/v1/requests/{requestId}/fulfill` | Mark the caller's open request fulfilled |
| POST | `/api/v1/requests/{requestId}/offers` | Offer to donate to a compatible open request |
| GET | `/api/v1/requests/{requestId}/offers` | Let the request owner view donor offers |

Database migrations are in `src/main/resources/db/migration`. Current migrations create users, donor profiles, blood requests, and donor offers (V1 through V4).
