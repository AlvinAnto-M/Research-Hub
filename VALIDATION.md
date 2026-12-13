# Migration verification

Checked on December 13, 2026 with Node.js 22.14.0.

## Automated checks

- Production Vite build compiles the React application successfully.
- 29 Node tests cover all five API routes, authentication rejection, payload validation, response contracts, malformed JSON, PDF content and size checks, rate limiting, server errors, legacy-project import parsing and IDs, and temporary-provider retry behavior.
- 14 React UI tests cover per-user project access, restricted accounts, Google sign-in success, cancellation and popup blocking, email/password login success and failure, guest login, successful and failed project creation, paper search and summarization, saving and deleting bookmarks, failed-search feedback, PDF reports, and mentor chat context.
- Google tests use the Firebase Google provider with a simulated popup. Live Google authorization and the project's Google provider settings remain unverified.
- UI tests mock Firebase and upstream services; API contract tests inject test authentication and action handlers. They do not prove live production account permissions or database writes.

## Browser and server checks

- Express starts and `/api/health` returns `{"status":"ok"}`.
- The production login screen renders with the migrated styling.
- Required-field validation blocks empty sign-in submissions.
- Opening a nested protected URL directly serves the React app and redirects an unauthenticated visitor to login.

## Live external-service checks

Using the existing configuration from the supplied archive:

- Firebase Auth project configuration: HTTP 200.
- Semantic Scholar search: HTTP 200 and live paper results.
- Gemini model listing: HTTP 200; the configured model is available.
- Actual paper summarization: passed.
- Actual research mentor response: passed.
- Actual bookmark report generation: passed.
- Actual PDF report generation using a small synthetic PDF fixture: passed on a subsequent run after an initial provider HTTP 503 response.

Gemini briefly returned a high-demand error during verification. Bounded retries were added and tested, but third-party availability cannot be guaranteed.

The signed-in My Projects page loaded successfully with the per-user Firestore path. Write operations were tested with mocks.

## Remaining deployment checks

No existing account credentials were supplied, and live Firebase records or settings were not modified. Before deploying, verify sign-in with the intended account, create/edit/delete a disposable project, and save/delete a disposable bookmark in your intended Firebase environment. Confirm the authentication providers, deployment domain, and Firestore rules are configured for that environment. Legacy browser-local projects require the explicit import described in the README.

The source ZIP does not include API secrets, node_modules, or dist. Copy the original environment files into the extracted folder, install dependencies, and build as documented.
