/**
 * Firebase Authentication integration boundary.
 *
 * The current BloodFlow backend uses Spring Boot HS256 JWT authentication
 * (`/api/v1/identity/register`, `/api/v1/identity/login`, `/api/v1/identity/me`).
 * No Firebase project credentials or server-side Firebase Admin verifier are
 * configured in this repository yet.
 *
 * To enable Firebase Auth later:
 * 1. Add `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, and
 *    `VITE_FIREBASE_PROJECT_ID` to `frontend/.env.local`.
 * 2. Install `firebase` in `frontend/` and initialize Auth only when configured.
 * 3. Add Firebase Admin SDK token verification on the Spring Boot backend and
 *    map verified Firebase UIDs/emails to rows in the `users` table.
 */
export const isFirebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
)
