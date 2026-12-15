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
