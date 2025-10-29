# TagVault

TagVault ingests WhatsApp content, tags and stores it in MongoDB, and exposes a secure web dashboard. Each dashboard visit requires a fresh OTP login. Files are stored locally or in MongoDB GridFS.

## Stack
- **API:** Express, TypeScript, Zod, MongoDB driver, Pino
- **Frontend:** React, Vite, Tailwind, shadcn-inspired components, TanStack Query
- **Messaging:** Twilio WhatsApp Sandbox + Verify OTP
- **Storage:** MongoDB (Atlas/local) with optional local filesystem or GridFS for PDFs

## Getting Started
1. Install dependencies and bootstrap the workspaces:
   ```sh
   pnpm install
   ```
2. Start MongoDB (via Docker for local use):
   ```sh
   docker-compose up -d mongo
   ```
3. Copy `.env.example` to `.env` and fill in values (see **Environment Variables**).
4. Run everything in development:
   ```sh
   pnpm dev
   ```
   - API: http://localhost:4000
   - Web: http://localhost:5173
5. Expose the API webhook when integrating with Twilio (e.g., `ngrok http 4000`) and configure the public URL in `API_URL` and Twilio console.

### Tests & Builds
- `pnpm test` – runs unit tests for all packages.
- `pnpm --filter api build` – compiles the Express API.
- `pnpm --filter web build` – builds the React frontend.

## Environment Variables
| Variable | Description |
| --- | --- |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token (used for webhook validation + media fetch) |
| `TWILIO_VERIFY_SERVICE_SID` | Twilio Verify Service SID for OTP |
| `MONGODB_URI` | Mongo connection string |
| `JWT_SECRET` | Symmetric key for 15-minute JWTs |
| `WEB_URL` | Allowed origin for the dashboard (e.g., `http://localhost:5173`) |
| `API_URL` | Public API base URL used for Twilio signature validation |
| `STORAGE_PROVIDER` | `LOCAL` (default) or `GRIDFS` |
| `UPLOAD_DIR` | Filesystem path for local PDF storage |
| `S3_* / FIREBASE_*` | Reserved for future optional providers |
| `OPENROUTER_API_KEY` | Optional OpenRouter key for AI summaries |
| `OPENROUTER_MODEL` | Optional model override (default `openai/gpt-4o-mini`) |

## Storage Providers
- **LOCAL:** Files stored on disk under `UPLOAD_DIR` and served via `/files/*`.
- **GRIDFS:** PDFs streamed from Mongo GridFS using `/files/:id`.

Switch providers by adjusting `STORAGE_PROVIDER` and (for GridFS) ensuring MongoDB is accessible.

## WhatsApp Ingestion Flow
1. Twilio WhatsApp Sandbox calls `POST /webhooks/whatsapp`.
2. Webhook verifies signature, rate limits, parses text + links + PDFs.
3. When a message contains tags, it is stored immediately. If no tag is provided, TagVault requests one and keeps a pending record for 10 minutes.
4. Text `show #tag`, `list #tag`, or `?#tag` to receive a quick recap of recent notes (optionally with AI highlights if OpenRouter is enabled).
4. User replies with `#tag`; the pending message is updated and confirmed.

## OTP Authentication Flow
1. User submits phone number + channel at `/login`.
2. API triggers Twilio Verify (`/auth/start`).
3. User enters OTP; API verifies and issues a short-lived JWT (`/auth/verify`).
4. Token is held in React state only; refresh or expiry requires re-authentication.

## API Overview
| Route | Description |
| --- | --- |
| `POST /webhooks/whatsapp` | Twilio ingestion webhook |
| `POST /auth/start` | Start OTP verification |
| `POST /auth/verify` | Verify OTP, return JWT |
| `GET /api/messages` | List tagged messages for the authenticated user |
| `GET /api/tags` | List tags + counts |
| `GET /api/search` | Full-text search across messages |
| `POST /api/upload` | Manual PDF upload |
| `POST /api/ask` | AI powered retrieval and summarisation of stored notes |

All `/api/*` routes require the Authorization bearer token and are scoped per user.

## Frontend UX
- `Login` → OTP login each visit
- `Home` → Debounced search, recent tags with counts
- `Home` → Debounced search, recent tags with counts, **Ask TagVault** AI panel
- `Tag` → Infinite scroll feed, copy link buttons, PDF badges that open in new tabs
- Dark mode enabled via Tailwind defaults

## Docker
Build and run the API image:
```sh
cd apps/api
docker build -t tagvault-api .
docker run --env-file ../../.env --network host tagvault-api
```
Ensure MongoDB and Twilio credentials are reachable from the container.

## Development Tips
- Use `ngrok` to expose `http://localhost:4000/webhooks/whatsapp` to Twilio.
- Update `.env` with the public webhook URL (`API_URL`) to satisfy signature validation.
- Adjust rate limits or storage thresholds via code if needed.
