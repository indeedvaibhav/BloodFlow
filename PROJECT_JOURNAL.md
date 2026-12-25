# BloodFlow Project Journal

A step-by-step record of how BloodFlow is being built, the decisions made, and why.

## Project direction

- Learning-first build: the project owner writes and understands the code; Codex explains choices, gives focused tasks, and reviews/debugs the work.
- Backend first: Java, Spring Boot, PostgreSQL, Maven, and Spring Data JPA.
- Architecture: modular monolith, with domain code grouped by business capability inside one application.
- Frontend and advanced infrastructure are deferred until the backend foundation is solid.

## Completed steps

### 1. Initialized the Git repository

**What happened:** Initialized Git in `D:\Projects\bloodflow`.

**Why:** Version control keeps a history of meaningful changes and makes each milestone reviewable.

### 2. Added the project README

**What happened:** Created `README.md` with a short project description, planned backend stack, and current status.

**Why:** The README is the project's front page and records the current direction without claiming unfinished features exist.

### 3. Made the first commit

**What happened:** Committed the README as `Add project README` (`b5d8e8e`). Confirmed the working tree was clean on `master`.

**Why:** This provides a clean starting point before adding the application scaffold.

### 4. Generated and copied the Spring Boot scaffold

**What happened:** Generated the Maven Spring Boot project in `D:\Projects\bloodflow-scaffold`, then copied its files into `D:\Projects\bloodflow`, preserving the repo's `.git` and existing `README.md`. The scaffold uses Java 21 and includes Spring Data JPA, Validation, Spring MVC, the PostgreSQL driver, optional DevTools, and test starters. `.gitignore` excludes generated build output and STS metadata.

**What we inspected:** `pom.xml`, `.gitignore`, the application entry point, and `application.properties`. The generated entry point is `BloodflowScaffoldApplication` in `com.bloodflow`.

**Why:** The generated scaffold establishes the build and application bootstrap while keeping the implementation incremental and understandable.

### 5. Created the local PostgreSQL database and app login

**What happened:** Confirmed PostgreSQL Server 17 was running and located `psql` 17.11 at `D:\postgres\bin\psql.exe`. Created login role `bloodflow_app`, set its password interactively, and created database `bloodflow` owned by that role.

**Why:** The application uses a dedicated database login rather than the database administrator account. The password was not recorded in this journal.

### 6. Configured and ran the staging copy

**What happened:** In the staging copy, set the Spring application name to `bloodflow`; added the PostgreSQL JDBC URL and username; supplied the password through an STS environment variable; disabled Open EntityManager in View; and selected port 8081 because `AgentService` was using port 8080. The staging copy connected to PostgreSQL 17.11 and started successfully on port 8081.

**Why:** This validated the scaffold's local database connection and web server startup. Its log revealed STS was still running the staging path rather than the repo copy.

### 7. Imported the Git repository copy into STS

**What happened:** Imported the Maven project from `D:\Projects\bloodflow`; STS Properties → Resource confirmed that location. The project was then launched from `D:\Projects\bloodflow\target\classes`.

**Why:** STS must build and run the same files Git tracks so changes are not split between the repository and staging directory.

### 8. Configured and started the repository copy

**What happened:** Updated the repo's `application.properties` with application name `bloodflow`, PostgreSQL URL and username, the `BLOODFLOW_DB_PASSWORD` environment placeholder, `spring.jpa.open-in-view=false`, and port 8081. The app connected to PostgreSQL 17.11, initialized JPA, and started Tomcat on port 8081.

**Why:** This confirms the actual Git repository project, not just the staging copy, can start with its local database.

### 9. Added and verified the first API endpoint

**What happened:** Created a status controller under `com.bloodflow.status` with `GET /api/v1/status`. Opening `http://localhost:8081/api/v1/status` returned `{"status":"UP","service":"bloodflow"}`.

**Why:** This is the first vertical slice through Spring MVC: a route maps an HTTP request to a controller method, and Spring serializes its return value as JSON. It validates the API layer without involving domain or database operations.

### 10. Committed the backend foundation

**What happened:** Committed the scaffold, configuration, status endpoint, and journal as `Add Spring Boot backend foundation` (`a2946cc`). Confirmed `git status --short --branch` showed a clean working tree on `master`.

**Why:** This gives us a reviewed recovery point before domain features are added.

### 11. Decided the account-to-donor-profile relationship

**Decision:** An account may exist without a donor profile. If its owner becomes a donor, that account has one donor profile, and each donor profile belongs to one account.

**Why:** Account identity is shared by requesters and donors; donor-specific data only belongs to accounts that opt into donating. The unique relationship prevents duplicate donor profiles for one account.

### 12. Chose the initial donor profile fields

**Decision:** The first version will include blood group, availability, and full address. `lastDonationDate` is deferred.

**Why:** Each field adds collection, validation, privacy, and maintenance work. The date is excluded until an agreed product behavior requires it; it will not be used to make a medical eligibility decision.

## Completed steps

### 13. Decided account capabilities

**Decision:** The same account can have a donor profile and create blood requests. Donor status is represented by the optional donor profile; the account does not need mutually exclusive donor/requester roles for the MVP.

**Why:** A person may need blood for someone and also be willing to donate. The model should allow both without inventing account roles that duplicate the profile relationship.

### 14. Created the first persistence entity

**What happened:** Added `User` in `com.bloodflow.identity` as a JPA entity mapped to `users`. It includes an identity-generated `id`, required `name`, unique required `email`, `passwordHash`, optional `phone`, and `Instant` timestamps. The timestamps are initialized on insert and `updatedAt` is refreshed on update.

**Why:** This gives identity data a persistent representation while keeping donor-specific attributes in the future donor profile. The JPA entity describes how Java should map to the database; it does not itself manage schema history.

### 15. Added and applied the first database migration

**What happened:** Added Spring Boot Flyway and PostgreSQL Flyway dependencies, and created `src/main/resources/db/migration/V1__create_users_table.sql` for the `users` table. A full application restart ran Flyway: it validated one migration and successfully applied version 1. A PostgreSQL query confirmed both `users` and `flyway_schema_history` exist in the `public` schema.

**Why:** Flyway makes database structure changes explicit and versioned. The database schema is created by a migration, rather than relying on Hibernate to silently change tables at startup.

**Related configuration:** Temporarily enabled `logging.level.org.flywaydb=DEBUG` to diagnose startup, confirmed Flyway's behavior, and then removed the setting. It is not part of the normal application configuration.

### 16. Committed the first persistence feature

**What happened:** Removed temporary Flyway DEBUG logging, reviewed the six changed files, confirmed `git diff --cached --check` was clean, and committed the `User` entity, V1 migration, Flyway setup, related configuration, status route cleanup, and journal as `Add user persistence and initial migration` (`4b66019`). Confirmed the working tree was clean on `master`.

**Why:** This establishes a recoverable milestone with the Java entity and database schema versioned together.

### 17. Created the identity repository

**What happened:** Added `UserRepository` in `com.bloodflow.identity`, extending `JpaRepository<User, Long>`. Ran `mvnw.cmd compile`; Maven compiled all four main Java source files and reported `BUILD SUCCESS`.

**Why:** Spring Data JPA supplies common persistence operations from the repository interface, keeping database access out of the entity and web controller.

### 18. Added an email lookup method

**What happened:** Added `Optional<User> findByEmail(String email)` to `UserRepository`. The Maven `compile` goal completed successfully and reported that source files were up to date.

**Why:** Spring Data derives a query from `findByEmail` and the `email` property on `User`. `Optional` represents that the query may find no matching account.

### 19. Verified repository startup

**What happened:** Restarted BloodFlow in STS. Spring Data reported `Found 1 JPA repository interface`; Flyway validated the existing migration and reported the schema was up to date; the application started successfully on port 8081.

**Why:** This confirms the application recognizes the repository and can initialize it alongside the existing database setup.

### 20. Committed the identity repository

**What happened:** Formatted the repository, ran the Maven compile goal successfully, reviewed the staged repository and journal, and committed them as `Add user repository` (`e75409f`). Confirmed the working tree was clean on `master`.

**Why:** The account persistence interface is now a reviewable checkpoint, ready to be used from an application service.

### 21. Published the project to GitHub

**What happened:** Renamed the local branch from `master` to `main`, added `https://github.com/indeedvaibhav/BloodFlow` as `origin`, fetched its existing README/scaffold history, and merged the two independent histories. Kept the local BloodFlow `pom.xml` and concise README, resolved `application.properties` with the local database settings, and verified the app still compiled. Pushed the merge commit `c4812ef` to GitHub; `main` now tracks `origin/main` and the working tree is clean.

**Why:** The GitHub repository had its own initial commits, so the histories needed an explicit merge before a normal push could publish the locally built application.

### 22. Added the first identity service operation

**What happened:** Created `UserService` in `com.bloodflow.identity`, injected `UserRepository` through its constructor, and added `findByEmail(String email)` returning `Optional<User>`. Maven completed the compile goal successfully.

**Why:** The service represents an identity use case and keeps callers from accessing persistence directly. Returning `Optional` keeps the not-found case explicit for a future API layer.

### 23. Verified identity service startup

**What happened:** Restarted BloodFlow after adding `UserService`. Spring Data found one JPA repository, Flyway reported the schema was up to date, and the application started successfully on port 8081.

**Why:** This verifies the service is component-scanned and Spring can provide its repository dependency during application startup.

### 24. Committed and published the identity service

**What happened:** Reviewed the service and repository, confirmed the staged whitespace check was clean, and committed the service, repository formatting, and journal as `Add identity service` (`c19e1cf`). Pushed it to `origin/main` and confirmed the working tree was clean.

**Why:** The email lookup use case now has a service boundary and a published checkpoint.

### 25. Selected password hashing and added its library

**Decision:** Use Spring Security's `PasswordEncoder` API for adaptive password hashing. Add only `spring-security-crypto`; defer the full web-security stack until authentication and authorization are in scope.

**What happened:** Added the crypto dependency to `pom.xml` and confirmed Maven resolves `org.springframework.security:spring-security-crypto:7.1.2`.

**Why:** Password storage must use a deliberately slow one-way password hash; the API layer must never store or return a raw password.

### 26. Configured a password encoder

**What happened:** Added `IdentityConfiguration` with a Spring `PasswordEncoder` bean backed by `BCryptPasswordEncoder`. Corrected the factory method declaration and BCrypt import, then ran Maven compile successfully.

**Why:** The service can depend on the `PasswordEncoder` abstraction; Spring supplies the BCrypt implementation, keeping hashing policy out of business logic.

### 27. Injected and verified the password encoder

**What happened:** Added `PasswordEncoder` as a constructor-injected dependency in `UserService`. Restarted BloodFlow; Spring found the repository, connected to PostgreSQL, and started successfully on port 8081.

**Why:** Dependency injection supplies the hashing tool without the service constructing a cryptography implementation itself.

### 28. Added password-hashed account creation

**What happened:** Added `UserService.register(...)`. It checks whether the email is already in use, encodes the submitted password through `PasswordEncoder`, constructs a `User` with the encoded hash, and saves it through the repository. Ran `mvnw.cmd clean compile`; Maven rebuilt all six main Java files and reported `BUILD SUCCESS`.

**Why:** The service owns the account-creation use case and ensures the raw password is not passed to persistence. The unique database constraint remains the final guard against concurrent duplicate-email registrations.

## Current step

### 29. Completed account registration, login, and JWT authentication

**What happened:** Added validated registration and login endpoints, BCrypt password hashing, consistent JSON error responses, 15-minute HS256 access tokens, and the protected `/api/v1/identity/me` endpoint. Registration, successful login, invalid credentials, and authenticated profile access were exercised locally.

**Why:** Users need secure accounts and bearer-token authentication before using protected donor and request features.

### 30. Added donor profiles and donor search

**What happened:** Added the donor profile entity and V2 migration, profile creation and updates, last-donation-date updates, availability, and paginated search by blood type and location. The profile and search endpoints were exercised against PostgreSQL.

**Why:** Donor information is separate from account credentials and can be searched by a person coordinating a donation.

### 31. Added blood requests and their lifecycle

**What happened:** Added the V3 blood request migration, request creation and personal history, paginated search for open requests, and owner-only cancellation and fulfillment. The create, list, search, cancel, and fulfill flows were exercised locally. Recent commits include `3f12a14`, `959f338`, `c86737c`, and `b4e9052`.

**Why:** Requesters need to publish a need, find potential donors, and close the request when it is no longer open.

### 32. Added donor offers on blood requests

**What happened:** Added the V4 offers migration and offer API. Available donors with compatible ABO/Rh blood types can offer to an open request; only the request owner can view the responding donors and their contact details. The implementation passed `.\mvnw.cmd clean compile` and was committed locally as `fee3579` (`Add donor offers for blood requests`).

**Why:** Offers connect donor search and blood requests into a direct coordination flow.

### 33. Added donor offer history

**What happened:** Added `GET /api/v1/donors/offers/mine` so an authenticated donor can see requests they offered to and each request's current status. Added the route to the API overview and ran `mvnw.cmd clean compile`; Maven compiled all 41 main Java sources successfully.

**Why:** Donors need to track their offers and know whether a request is still open, cancelled, or fulfilled.

### 34. Unified blood compatibility for search and offers

**What happened:** Added a shared ABO/Rh compatibility helper and used it for both donor search and offer validation. Donor search now returns available donor blood types compatible with the requested recipient type. Clamped negative page values and invalid sizes in donor search, and ran `mvnw.cmd clean compile`; Maven compiled all 42 main Java sources successfully. A live A-positive search returned the available O-positive Pune donor; page=-3 and size=0 safely returned page 0 and size 1.

**Why:** Search results should include donors who can safely donate to the recipient, and one shared rule prevents search and offer checks from disagreeing.

### 35. Standardized HTTP error responses

**What happened:** Added a JSON exception handler for `ResponseStatusException`, preserving its HTTP status and message in the API's timestamp/status/error/message response format. A live request for a nonexistent request's offers returned the expected JSON 404.

**Why:** Authorization, not-found, and state-conflict errors from the donor and request services should be as clear and consistent as validation errors.

### 36. Added requester offer selection

**What happened:** Added V5 to persist offer states and the request `MATCHED` state. The request owner can accept one pending donor offer; the request is locked during state transitions, the chosen offer becomes accepted, other pending offers are declined, and later request cancellation or fulfillment updates remaining offers consistently. Existing cancel and fulfill operations now support matched requests. Maven compiled all 43 main Java sources successfully.

**Why:** The requester can select one donor and prevent new offers from competing with an active match.

### 37. Shared requester contact details only with the selected donor

**What happened:** Donor offer history now includes the requester's name and phone only for an accepted offer. Pending, declined, and cancelled offers do not expose requester contact information. Maven compiled all 43 main Java sources successfully.

**Why:** The selected donor needs a direct way to coordinate, while unselected donors should not receive the requester's personal contact details.

### 38. Let donors withdraw pending offers

**What happened:** Added `PATCH /api/v1/donors/offers/{offerId}/cancel`. A donor can withdraw their own pending offer while the request is still open, and may offer again later if it remains open. Accepted offers cannot be withdrawn through this endpoint. Maven compiled all 43 main Java sources successfully.

**Why:** Donors need to update their availability without leaving stale pending responses on an open request.

### 39. Added blood compatibility regression coverage

**What happened:** Added a JUnit test that checks the complete eight-type ABO/Rh donor compatibility matrix. Ran `mvnw.cmd -Dtest=BloodTypeCompatibilityTest test`; the test passed with zero failures or errors. Documented the focused test command in the README.

**Why:** The same compatibility rules govern donor search and offer submission, so a matrix regression test protects both flows from future mistakes.

### 40. Normalized malformed-input errors

**What happened:** Added structured 400 JSON responses for malformed request bodies and invalid query/path parameter types. Error messages identify the invalid parameter without echoing the submitted value. A live invalid blood-type search returned the expected JSON 400.

**Why:** Clients need one predictable response format for both bean validation failures and values Spring cannot convert.

### 41. Normalized account email addresses

**What happened:** Registration now trims and lowercases email addresses before storage. Login and token-subject lookups use case-insensitive repository matching, so casing differences no longer block account access. A live login using `TEST-USER@EXAMPLE.COM` successfully authenticated the existing lowercase account.

**Why:** Email addresses should identify one account consistently regardless of capitalization or accidental surrounding spaces.

### 42. Added a reusable offer-flow smoke check

**What happened:** Added `scripts/smoke-test-offer-flow.ps1` to authenticate separate requester and donor accounts, submit an offer, accept it, and verify the matched/accepted statuses and requester contact visibility in the accepted donor's history. Documented how to run it with disposable test data. The script was syntax-checked; it is not run automatically because it changes request state.

**Why:** The two-account workflow needs an end-to-end check that can be run safely against a disposable request without embedding credentials or creating sample data in the application.

### 43. Made the full test suite work without local database credentials

**What happened:** The generated Spring context test failed in a clean environment because it tried to migrate a local PostgreSQL database and the Maven process did not have that database password. The test now runs only when `BLOODFLOW_DB_PASSWORD` is available. `mvnw.cmd test` now succeeds: the database context test is skipped and the compatibility unit test passes. README documents both test commands and the condition.

**Why:** A developer's local database credentials should not be required just to run the default unit test suite.

### 44. Standardized bearer authentication errors

**What happened:** Added a Spring Security entry point and access-denied handler that return the API's JSON error shape for unauthorized and forbidden requests. Added unit coverage for both responses and confirmed sensitive exception text is not returned. The full suite passes with one DB-dependent test skipped, and all 44 main Java sources compile.

**Why:** Security rejects requests before MVC exception advice runs, so those failures also need explicit JSON handling for a consistent API response.

### 45. Indexed case-insensitive donor and request searches

**What happened:** Added V6 expression indexes on uppercase state and city values, alongside blood type and the existing availability/open-request filters. The request-search index also supports newest-first ordering. The indexes match Spring Data's case-insensitive equality queries without editing previously applied migrations. Maven tests and compile passed; the local database migration was not run because the Maven environment does not have valid local PostgreSQL credentials.

**Why:** Existing raw-column indexes could only partially help the case-insensitive location filters. These indexes let PostgreSQL use all search predicates as the data grows.

### 46. Validated JWT issuer claims

**What happened:** Configured the JWT decoder to require issuer `bloodflow`, matching tokens generated by the API. Added unit tests proving that a valid BloodFlow token is accepted and a correctly signed token with a different issuer is rejected. All six tests passed (the PostgreSQL-dependent context test was skipped).

**Why:** A correctly signed token should also belong to this service, rather than being accepted solely because it shares the signing key.

## Current project state

- Project location: `D:\Projects\bloodflow`.
- Stack: Java 21, Spring Boot 4.1.2, PostgreSQL, Spring Data JPA, Flyway, and JWT bearer authentication.
- Local API port: `8081`; database: `bloodflow`.
- Migrations V1 through V6 are in `src/main/resources/db/migration`. The local authenticated donor-offer history endpoint successfully queried the offers/status schema after V5 was added; V6 adds search indexes.
- Database credentials and `BLOODFLOW_JWT_SECRET` belong in local run configuration and must not be committed.
- The donor offer flow, compatible donor search, pagination hardening, error mapping, matching lifecycle, contact visibility, offer withdrawal, and documentation are committed and pushed to `origin/main`.
- Git branch `main` has the smoke-test, test-suite portability, JSON security errors, and V6 search-index changes committed and pushed; JWT issuer validation is the current pending change.
- The focused compatibility regression test passed, and malformed-input JSON handling and email normalization were verified against the local API.
- V4/V5 offer queries work against the local app, confirming the offer table and status column are available.
- The complete two-account offer flow can be verified with the new script using a disposable open request, separate accounts, and an available compatible donor profile.

## Frontend development and redesign

The following entries bring the journal forward from the backend milestones. They summarize work across the Codex and Antigravity sessions. Historical checks are identified as reported when they were not rerun for this journal update.

### 47. Built the initial React frontend

**What happened:** Added the React, TypeScript and Vite frontend under `frontend/`. Connected login and donor registration, donor search, blood request creation, open request browsing, donation offers, request management and donor profile editing to the Spring Boot API. The frontend runs on port 5173 and proxies `/api` to port 8081.

**Why:** The API needs a usable interface for both requesters and donors. The same account can request blood and optionally create a donor profile.

### 48. Investigated navigation and dialog problems

**What happened:** Investigated unresponsive login and donor signup controls in the desktop account dropdown and responsive navigation. Updated menu styling and dialog stacking, tried native buttons, and reviewed the full-screen intro overlay. Browser verification of the original dialog fix was inconclusive. The old dialog flow was subsequently removed from the page in preparation for the redesign.

**Why:** The interface needed reliable navigation and visible account forms. The earlier build passing did not establish that the clicks worked.

### 49. Added the cinematic intro and blood cell motion

**What happened:** Added `frontend/public/bloodflow-intro.mp4` and the landing intro component with skip, sound and transition controls. Explored a Three.js / React Three Fiber blood cell animation with two flowing strands. A negative remainder in the reverse lane caused recurring `CatmullRomCurve3` errors; the animation's curve position was changed to wrap into the valid range. The intro was adjusted so its visual layer would not intercept navigation clicks.

**Why:** The intro and animated blood cells establish BloodFlow's visual identity. The animation must remain decorative and keep controls usable.

### 50. Designed the replacement frontend in Stitch

**What happened:** Created and reviewed two Stitch exports, `stitch_bloodflow_donor_network.zip` and `stitch_bloodflow_donor_remaining.zip`. References cover the landing page, authentication, requester workspace, donor overview, request creation, donor search, request browsing, offer management and profile settings. The new design uses a dark oxblood landing page, a burgundy sidebar and warm light dashboard surfaces.

**Why:** The existing frontend needed a consistent design and clearer navigation. The exports are visual references; preview controls and fictional data should not become production features.

### 51. Rebuilt the frontend around the Stitch designs

**What happened:** Antigravity implemented a routed application with public landing and authentication pages, requester and donor workspaces, request review and publishing, donor search, offer acceptance and withdrawal, and profile settings. Added shared layouts, status badges, confirmation dialogs, API modules and design styles. The intro remains part of the landing experience.

**Why:** Shared navigation and feature modules make the full workflow easier to maintain and reduce dependence on overlapping dialogs. The redesigned frontend is present in the working tree alongside some legacy components.

### 52. Refined the new RBC background and intro behavior

**What happened:** Requested a new realistic biconcave red blood cell scene with two intertwined strands, cinematic lighting, motion controls, reduced-motion support and a static fallback. The current frontend includes `rbc-helix-canvas.tsx` and `rbc-helix-scene.tsx`. The intro is intended to replay on each landing-page refresh and remain skipped during internal navigation. External model links were considered as visual references; license and download access must be checked before using any third-party mesh.

**Why:** Preserve the animated brand identity while keeping the redesigned UI readable and clickable.

### 53. Completed additional account and offer features

**What happened:** The latest Antigravity report describes authenticated name and phone updates through `PUT /api/v1/identity/me`, read-only email, password reset request and submission endpoints, and a new V7 migration for hashed, expiring, single-use reset tokens. The accepted donor offer response now includes requester email when authorized. The profile, password reset and accepted-offer screens were updated. Added `PasswordResetServiceTest` and `UserProfileUpdateTest`.

**Why:** Account editing and recovery need real API behavior. Contact details must be released only to the appropriate participants after acceptance.

### 54. Recorded verification and remaining blockers

**Reported results:** Antigravity reported `npm run build` passed with 2,273 modules transformed in 15.60 seconds. It reported `mvnw.cmd test` succeeded with 12 tests, 0 failures, 0 errors and 1 database-dependent test skipped. Public pages and authentication UI were checked at 1440, 1280, 768 and 390 pixel widths. The report verified intro replay on refresh, skip, motion controls and no recurring WebGL errors.

**Still pending:** The report could not start Spring Boot in that shell because `BLOODFLOW_DB_PASSWORD` and `BLOODFLOW_JWT_SECRET` were missing. V7 has not been confirmed applied to the local database. Live requester and donor signup, request publishing, offer acceptance and contact disclosure, profile persistence, donor search pagination, session expiry, password reset delivery and authenticated mobile navigation still need verification against PostgreSQL. Outbound reset email is not configured. Firebase is not active and `firebase.ts` is a placeholder. Spring Boot HS256 JWT remains the active authentication approach.

**Next:** Start the backend with the existing local database credentials and a valid signing key, confirm Flyway migrations, then exercise both accounts through the complete live flow. Configure a mail provider or local mail catcher to verify reset delivery. Review unused legacy components before removal. Preserve uncommitted work and do not commit without the owner's request.

## Journal maintenance

### 55. Live full-stack API verification reported successful

**Reported results:** Antigravity found Spring Boot running on port 8081 and confirmed the Vite proxy returned `{"status":"UP","service":"bloodflow"}`. The live API suite reportedly passed against PostgreSQL, including the V7 reset-token table, account updates, donor profile retrieval, pagination, contact privacy before and after acceptance, requester email disclosure to the accepted donor, and HTTP 401, 403 and 409 responses.

**Verification in progress:** Browser testing was running through requester signup, request creation, profile editing, donor signup, offering and acceptance. The planned browser checks include contact disclosure and navigation drawers at 390px and 768px. No final browser result was provided in this update.

**Next:** Record the actual browser results when available. Confirm email delivery separately, since the earlier report said no SMTP provider was configured. Firebase remains unconfigured unless a later change establishes otherwise. No credentials are recorded here.

Append a dated or numbered entry after each meaningful change. Record what changed, why, commands and outcomes, what was verified, and any remaining blockers. Keep credentials, tokens and personal contact details out of the journal.


### 47. Frontend redesign, 3D RBC hero, intro replay, and full-stack verification

**What changed:**
- Rebuilt the frontend in React, TypeScript, and Vite using the Stitch design exports (`landing`, `auth`, `requester-overview`, `donor-overview`, `create-request`, `my-requests`, `browse-requests`, `find-donors`, `my-offers`, `profile-settings`) with `react-router-dom`, shared burgundy sidebar shell, mobile slide-over drawer, and centralized typed API client (`frontend/src/lib/api/`).
- Added a lazy-loaded procedural 3D red blood cell double-helix hero background (`rbc-helix-canvas.tsx`, `rbc-helix-scene.tsx`) using the Evans & Fung (1972) biconcave erythrocyte profile, `InstancedMesh`, safe curve wrapping, `Pause motion / Play motion` toggle, `prefers-reduced-motion`, and static SVG fallback.
- Updated `landing-intro.tsx` to preserve `bloodflow-intro.mp4` and replay muted from `0s` on every full page refresh without `sessionStorage`, while avoiding auto-replay during SPA navigation.
- Backend additions:
  - `GET /api/v1/donors/profile` in `DonorProfileController`.
  - `PUT /api/v1/identity/me` in `IdentityController` (`UpdateProfileRequest`, `UserService.updateProfile`) for editing `name` and `phone` from the JWT subject (`email` kept read-only).
  - Password reset backend (`V7__create_password_reset_tokens.sql`, `PasswordResetToken`, `PasswordResetTokenRepository`, `PasswordResetService`, `POST /api/v1/identity/forgot-password`, `POST /api/v1/identity/reset-password`) with SHA-256-hashed, single-use, 30-minute tokens and generic responses. No SMTP delivery is configured yet.
  - Extended `MyDonationOfferResponse` with `requesterEmail`, populated only when `offerStatus == ACCEPTED`.
- Added unit tests `PasswordResetServiceTest` and `UserProfileUpdateTest`.

**Why:** To deliver the redesigned, responsive BloodFlow frontend connected to the real Spring Boot + PostgreSQL backend with complete privacy enforcement and safe identity/offer flows.

**Verification performed:**
- Frontend build: `npm run build` in `frontend/` passed (`tsc -b && vite build`, 0 errors, built in 15.60s).
- Backend tests: `.\mvnw.cmd test` passed (`Tests run: 12, Failures: 0, Errors: 0, Skipped: 1`; DB context test skipped when `BLOODFLOW_DB_PASSWORD` was unset in that shell).
- Live full-stack API verification through Vite proxy (`http://localhost:5173/api/v1` -> `http://localhost:8081` -> PostgreSQL): passed status, register/login, `PUT /identity/me`, `GET /donors/profile` (404/200), request create/mine/fulfill, donor profile update/last-donation, donor search pagination & privacy, duplicate offer 409, forbidden offer list 403, privacy before acceptance, offer accept & contact/email unlock, declined offer privacy, Flyway V7 `forgot-password` / invalid token 400, and invalid JWT 401.
- Browser checks at `1440x900`, `1280x800`, `768x1024`, and `390x844`: verified landing page, 3x refresh intro replay, 3D RBC canvas, Pause/Play toggle, `/auth` tabs, Forgot/Reset password forms, and zero console errors / zero horizontal overflow.

**Remaining work / limitations:**
- Outbound email (SMTP) is not configured for password reset delivery.
- Email address changes remain read-only until email verification is implemented.
- Firebase Authentication is not configured (`frontend/src/lib/firebase.ts` is a documented placeholder; HS256 JWT is active).
- Legacy unused dialog files remain untouched to preserve prior uncommitted changes.
- No Git commit was made.


### 48. Legacy frontend cleanup, README update, and Vercel SPA prep

**What changed:**
- Removed 10 unused legacy frontend files (`App.css`, `login-dialog.tsx`, `donor-signup-dialog.tsx`, `requester-signup-dialog.tsx`, `hero-pulse.tsx`, `blood-request-dialog.tsx`, `my-offers-dialog.tsx`, `my-requests-dialog.tsx`, `open-requests-dialog.tsx`, `profile-dialog.tsx`).
- Added `frontend/vercel.json` with SPA rewrite rule (`/(.*)` -> `/index.html`).
- Updated `frontend/src/lib/api/client.ts` to read `VITE_API_BASE_URL` (defaulting to `/api/v1` for local Vite dev proxy).
- Updated `README.md` with new identity endpoints, V7 migration note, frontend run/build instructions, and Vercel deployment instructions.

**Why:** To finish the remaining cleanup and make the frontend immediately deployable to Vercel.

**Remaining work / blockers:**
- Vercel CLI `50.1.3` is installed, but not authenticated (`vercel whoami` returned `No existing credentials found`). The user needs to run `vercel login` (and `vercel --prod` from `frontend/`).
- Vercel hosts only the frontend SPA; the Spring Boot backend and PostgreSQL database need a separate host and `VITE_API_BASE_URL` set in Vercel.


### 49. Reorganized repository into backend/ and frontend/ directories

**What changed:**
- Moved the Spring Boot backend into `backend/` using `git mv` (`src/`, `pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/`, `Dockerfile`).
- Kept the React/Vite app in `frontend/`, and kept `scripts/`, `render.yaml`, `README.md`, `PROJECT_JOURNAL.md`, `AGENTS.md`, and `.gitignore` at the repository root.
- Updated `render.yaml` to set `rootDir: backend` and `dockerfilePath: ./Dockerfile`.
- Updated `.gitignore` to ignore `**/.mvn/wrapper/maven-wrapper.jar`.
- Updated `README.md` with the new folder structure, `backend/` commands, migration path (`backend/src/main/resources/db/migration`), and Render/Vercel settings.

**Why:** To cleanly separate the Spring Boot backend and React frontend in one monorepo so Render uses `backend/` and Vercel uses `frontend/` as their root directories.

**Verification performed:**
- `.\mvnw.cmd test` from `backend/`: `BUILD SUCCESS` (`Tests run: 12, Failures: 0, Errors: 0, Skipped: 1`; 51 main sources and 6 test sources compiled; DB-dependent context test skipped because `BLOODFLOW_DB_PASSWORD` is unset in this shell).
- `npm run build` from `frontend/`: passed with 0 errors (`2273` modules transformed, built in `8.81s`).


### 50. Connected Vercel to Render backend and generated LinkedIn showcase videos

**What changed / performed:**
- Verified Render backend `https://bloodflow-9w4n.onrender.com/api/v1/status` returned `{"status":"UP","service":"bloodflow"}` and CORS preflight allowed `https://bloodflow-livid.vercel.app`.
- Added `VITE_API_BASE_URL=https://bloodflow-9w4n.onrender.com/api/v1` to Vercel production env vars and redeployed `https://bloodflow-livid.vercel.app`. Caught and removed a trailing `\r\n` introduced by PowerShell piping, re-added the clean value, redeployed, and verified the live JS bundle (`index-BslGuaf1.js`) contains the exact clean URL.
- Recorded live full-stack flows on `https://bloodflow-livid.vercel.app` using Playwright + Chromium + `ffmpeg-static` in an isolated scratch directory (`scratch/recorder`) with dedicated fictional demo accounts (`Maya Patel (Demo)`, `Rohan Verma (Demo)`, `Ananya Rao (Demo)` in `DemoCity, DemoState`).
- Generated output files (not committed):
  - `showcase/bloodflow-linkedin-demo.mp4` (`1920x1080`, `30 fps`, H.264 `yuv420p`, `+faststart`, muted, `4.04 MB`, `00:01:50.27`)
  - `showcase/bloodflow-landing-short.mp4` (`1920x1080`, `30 fps`, H.264 `yuv420p`, `+faststart`, muted, `1.24 MB`, `00:00:26.00`)
  - `showcase/bloodflow-thumbnail.png` (`1920x1080` PNG, `0.41 MB`)

**Verification performed:**
- Verified video metadata and streams with FFmpeg and visually inspected `bloodflow-thumbnail.png` and 3 extracted frames (`12s`, `45s`, `75s`) confirming readable typography, 3D RBC rendering, caption overlays, live Render data on authenticated dashboards, and zero real credentials/personal data.

**Limitations noted:**
- The full demo recording stopped at the final logout redirect (`waitForFunction` timed out waiting for `/`), so the end of `bloodflow-linkedin-demo.mp4` finishes at Profile & settings / logout rather than holding a final landing hero shot.
- Audio track is intentionally stripped (`-an`) for clean muted LinkedIn autoplay.
- No Git commit was made and no generated video files were staged.


### 51. Fixed cinematic intro video early cutoff and bottom cropping

**Root causes found:**
- `frontend/public/bloodflow-intro.mp4` is `4.04s` long (`1888x1072`, `24 fps`).
- `LandingIntro` was calling `beginFade()` when `video.currentTime >= video.duration - 1.3`, cutting off the last ~1.3s (~32%) of the intro.
- `LandingIntro` hid the native `<video>` and rendered through a canvas that cropped the bottom 6% (`WATERMARK_CROP = 0.06`) and stretched the remaining image vertically.

**What changed:**
- Rewrote `frontend/src/components/landing-intro.tsx` to render the native `<video>` directly without canvas cropping or early duration offsets.
- Triggered the fade-out exclusively from the native `onEnded` event after a brief `180ms` final-frame hold (`950ms` smooth opacity transition), plus a stall/error safety timer (`12000ms` reset on `onPlaying`/`onTimeUpdate`/`onWaiting`/`onStalled`) so users cannot get trapped.
- Updated `frontend/src/components/landing-intro.css` to style `.landing-intro__video` with `object-fit: contain; object-position: center;` on the `#39070d` backdrop so the entire original frame is shown with zero cropping.
- Preserved muted autoplay, per-refresh replay (no `sessionStorage`), SPA non-replay flag, branding, sound toggle, Skip intro, Escape key, reduced motion, and `pointer-events: none` click-through behavior.

**Verification performed:**
- `npm run build` in `frontend/` passed (`tsc -b && vite build`, 0 errors, built in `9.55s`).
- Live 3-refresh verification on deployed Vercel URL follows deployment.


### 52. Zoomed intro video slightly to hide bottom-right KlingAI tag

**What changed:**
- Updated `.landing-intro__video` in `frontend/src/components/landing-intro.css` to `object-fit: cover; object-position: center top; transform: scale(1.18); transform-origin: center top;`.
- Verified against the extracted frame at `t=2.5s` (`KlingAI 4.5 Preview` sits in the bottom ~8%; `scale(1.18)` from `center top` hides the bottom ~15.25% cleanly while keeping the full `4.04s` playback intact).

**Verification performed:**
- `npm run build` in `frontend/` passed (`0` errors, `12.07s`).
