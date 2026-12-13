# Research Hub — React + Express

The application now uses **React 18 with JavaScript/JSX and Vite** for the frontend and **Express 5 with JavaScript** for the backend. Next.js and application TypeScript files have been removed. Express still runs on the Node.js runtime.

Firebase Authentication and Cloud Firestore remain in use, with the same Firebase project configuration and bookmark collection paths. The existing layout, Tailwind styles, dashboard, project screens, paper search, summaries, bookmarks, PDF reports, and research mentor chat are retained.

## Start locally

Use Node.js 22.12 or later and npm. Open a terminal in this folder:

```powershell
npm ci
npm run dev
```

Open **http://localhost:9002**. Vite proxies `/api` to Express at port 3001. The development command starts both processes and stops them together with Ctrl+C.

Create the private local environment file before starting the app.

```powershell
Copy-Item .env.example .env.local
```

Fill in `GEMINI_API_KEY` and `SEMANTIC_SCHOLAR_API_KEY`. `.env.local` takes precedence over `.env`. Keep these keys server-side; do not use a `VITE_` prefix for them. `GEMINI_MODEL` can override the default `googleai/gemini-2.5-flash` model.

## Production build

```powershell
npm run build
npm start
```

Open **http://localhost:3001**. Express serves both the production frontend and API, including refreshes on nested routes such as `/projects/:id/edit`. Set `PORT` if the deployment platform supplies a different listening port. Development uses port 3001 for the API proxy; keep that default during local development or update `vite.config.js` to match.

On Vercel, Vite builds the frontend in `dist` and `api/index.js` exports the Express handler. The production branch is `main`. Set the server keys in Vercel environment variables and authorize the production hostname in Firebase Authentication. The Vercel build accepts PDFs up to 3 MB to fit the encoded request within the function payload limit. The standalone Express server supports 10 MB.

## Firebase authentication and data

**Continue with Google** opens the Google account chooser through Firebase Authentication. For first-time setup, open [Firebase Authentication](https://console.firebase.google.com/project/studio-7588161127-b4211/authentication/providers), select **Sign-in method → Google**, enable it, pick a support email and save. Under **Settings → Authorized domains**, check that the hostname you use is listed, including `localhost` for local testing. Use the same browser origin as before for existing sessions.

To verify, choose **Continue with Google**, select your account, and confirm that Projects opens. The Express server verifies the same Firebase ID tokens used by the other sign-in options. Google sign-in does not transfer guest records to the new account.

- Firebase web configuration remains in `src/firebase/config.js`; the backend's `FIREBASE_PROJECT_ID` must refer to the same project.
- **Sign In** now calls Firebase email/password authentication. Use an existing Firebase account. Email/password authentication must be enabled for that option.
- **Continue as guest** retains the original Firebase anonymous authentication capability as an explicit option. Anonymous authentication must be enabled for it. Guest records remain tied to their anonymous UID; signing out does not provide a way to recover that UID later.
- Logout now calls Firebase `signOut`. Protected routes wait for authentication before rendering.
- The client sends a Firebase ID token with API calls. Express verifies it through Firebase Admin. The server initializes Admin with the project ID; environments requiring Google credentials can supply Application Default Credentials or `GOOGLE_APPLICATION_CREDENTIALS`. Never put service-account files in frontend source.
- Bookmarks remain at `userProfiles/{uid}/bookmarks`. Existing bookmark documents are not moved or rewritten.
- Projects persist in `userProfiles/{uid}/projects/{projectId}`. Projects and bookmark changes require a verified, non-anonymous Firebase account. Guests may read their own bookmarks. The original application saved projects only in browser local storage. Save failures now prevent a false success message or redirect.
- The local `firestore.rules` mirrors the rules supplied from the Firebase console. No cloud rules, authentication settings, existing accounts, or production database records were changed during migration. The running Firebase project must have compatible rules deployed.

### Importing old projects

Run the new app on the **same browser origin** as the old app, normally `http://localhost:9002`, using the browser/profile where projects were created. Sign into the intended account. The project list displays **Import previous projects** if valid records exist under the old local-storage `projects` key.

The import keeps the original local records, creates per-user Firestore documents, and skips previously imported IDs so retrying does not overwrite edited imports. `localhost` and `127.0.0.1`, different ports, and different browsers have separate local storage. Browser-local projects are not part of the source-code ZIP. Existing anonymous bookmarks are likewise accessible only when using their original Firebase user session.

## Project structure

```text
src/
  app/                 React route screens and dashboard layout
  components/          Existing UI, forms, charts, and dialogs in JSX
  context/             Firestore-backed project state
  firebase/            Firebase client initialization and hooks
  actions/             Browser-side HTTP wrappers
  lib/                 React Router adapters, API client, import validation
server/
  index.js             Environment loading and Express startup
  app.js               Authenticated API, validation, limits, static hosting
  actions/             Former server actions, now regular server functions
  ai/                  Existing Genkit/Gemini research flows in JavaScript
  services/            Server-side Semantic Scholar integration
  lib/                 Bounded retries for temporary AI provider failures
tests/                 Node API and utility tests
ui-tests/              React workflow tests
```

The retained `src/app` folder is just a folder of React components; routing is explicitly declared in `src/main.jsx`, with no Next.js file-based routing.

## API

All POST routes accept JSON and require `Authorization: Bearer <Firebase ID token>`.

| Method and route | Purpose |
| --- | --- |
| GET `/api/health` | Public server health check |
| POST `/api/search-papers` | Search Semantic Scholar |
| POST `/api/summarize-paper` | Summarize a selected paper |
| POST `/api/generate-bookmark-report` | Generate future research directions for a saved paper |
| POST `/api/generate-report-from-pdf` | Analyze an uploaded PDF |
| POST `/api/research-mentor-chat` | Follow up on a generated report |

The API validates payloads, checks PDF MIME prefix and file signature, limits PDFs to 10 MB, and rate-limits API requests to 30 per minute per IP. Temporary AI failures receive up to three attempts with bounded backoff. Provider outages, rate limits, unsupported PDFs, and depleted quotas can still prevent a request from completing; the UI shows an error and allows retrying.

## Verification

```powershell
npm test
npm run build
```

`npm test` runs the Node tests and then the React UI tests. See `VALIDATION.md` for the actual checks performed and their limitations.

Implementation references: [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5/), [Vite documentation](https://vite.dev/guide/), and [Firebase ID-token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
