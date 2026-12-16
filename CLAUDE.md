# CLAUDE.md — MINI MILLENNIALS Preschool Website

Last analysed: 2026-12-14. Items tagged **[UNVERIFIED]** were not confirmed from code. Secret values are never recorded here (variable names only).

## 1. Project Overview
Marketing website + admin CMS for **MINI MILLENNIALS — Preschool & Daycare Activity Centre** (25A Shamsul Huda Road, Kolkata 700017). Parents browse info, submit an **enquiry** (short form on home page) or a full **admission application** (`/admission`). The owner logs in at `/admin` to edit all site text, manage gallery photos and track enquiries/admissions. New submissions trigger owner notifications (email + WhatsApp, both optional).
Originally generated on the Emergent platform; `memory/PRD.md` is the product history (partly stale, see §17).

## 2. Technology Stack
- **Frontend**: React 19 (CRA 5 via **craco**), react-router-dom 7, Tailwind 3 + shadcn/Radix (`src/components/ui/*`), framer-motion, Lenis smooth scroll, sonner toasts, axios, lucide-react. Plain JS/JSX (no TypeScript).
- **Backend**: Python FastAPI 0.110 + Uvicorn, Motor (async MongoDB), Pydantic v2, bcrypt, PyJWT, httpx.
- **DB**: MongoDB (`MONGO_URL`, `DB_NAME`).
- **External**: Resend (email), Meta WhatsApp Cloud API, Google Maps embed, Gmail compose links, Instagram/Facebook links.

## 3. Architecture Overview
SPA (CRA) ⇄ REST JSON at `${REACT_APP_BACKEND_URL}/api` ⇄ single-file FastAPI app ⇄ MongoDB.
- All site copy lives in ONE Mongo document (`site_content`, `key="main"`), served by `GET /api/content`, edited via `PUT /api/content`. Frontend components read it through `useSite()`.
- Public form POSTs save to Mongo, then fire-and-forget `asyncio.create_task(notify_owner_*)`.
- Admin auth = JWT Bearer stored in `localStorage["ls_token"]`.

## 4. Directory Structure
```
backend/server.py          all routes, models, validators, auth, seed data, startup
backend/notifications.py   Resend email + Meta WhatsApp + email safety scan
backend/env.example        env var names only (copy to .env)
backend/requirements.txt   runtime deps only, pinned + pip-audit clean (2026-12-15); requirements-dev.txt adds pytest   backend/pytest.ini  (-n 2 --dist loadscope; do not edit addopts)
backend/.env               secrets (gitignored)
frontend/src/App.js        routes + SiteProvider + Toaster
frontend/src/index.js      QueryClientProvider (react-query, effectively unused)
frontend/src/context/SiteContext.jsx   content+gallery state (useSite)
frontend/src/lib/api.js    axios instance + auth header interceptor
frontend/src/lib/{scroll,utils}.js
frontend/src/pages/        Home, Prospectus, Admission, Admin
frontend/src/components/site/    public sections (About, Classes, Contact, Footer, Gallery, Hero, Marquee, Navbar, PlayArea, Reveal, SocialLinks, WhyUs)
frontend/src/components/admin/   ContentEditor, GalleryManager, EnquiriesList, AdmissionsList
frontend/src/components/ui/      shadcn primitives (generated; rarely edit)
frontend/src/constants/testIds/  data-testid registry (auth.js, home.js)
frontend/public/           index.html (SEO/JSON-LD), logo.png/.webp, classroom-1..5.jpg, play-1..3.jpg, robots.txt, sitemap.xml
frontend/plugins/health-check/   optional webpack health endpoints (ENABLE_HEALTH_CHECK=true)
memory/PRD.md              product history/requirements log
backend/tests/            pytest suite (171 tests; fake in-memory Mongo, no network) — see §12–13. Root tests/ is an unused empty package
auth_testing.md, test_result.md, design_guidelines.json, .emergent/   Emergent tooling/docs
```

## 5. Frontend Architecture
- **Routes** (`App.js`): `/` Home, `/prospectus` Prospectus, `/admission` Admission, `/admin` Admin, `*` NotFound (404 page). The static host must serve `index.html` for these paths (SPA fallback).
- **Home** (`pages/Home.jsx`): starts Lenis, shows loader/error state from `useSite()`, then composes Navbar → Hero → Marquee → About → Classes → WhyUs → PlayArea → Gallery → Contact (enquiry form + FAQ + map) → Footer.
- **State**: `SiteContext` holds `content`, `gallery`, `loading`, `error`, `refresh`, `setContent`, `setGallery`. Fetches `/content` and `/gallery` in parallel on mount. No Redux; react-query provider exists but data fetching uses axios directly.
- **Admin** (`pages/Admin.jsx`): login form → `/auth/login`, session check via `/auth/me`; tabs `overview | content | gallery | enquiries | admissions`.
  - `ContentEditor` uses `LIST_SCHEMAS` (stats, chapters, fees, …) to edit list fields generically; saves whole payload with `PUT /content`.
  - `EnquiriesList` statuses: New / Contacted / Tour Scheduled. `AdmissionsList` statuses: New / Contacted / Visit Scheduled / Admitted. Both support status patch + delete.
- **Styling**: Tailwind theme colours `navy` (sky blue), `sprout` (yellow), `cream`; fonts Fredoka (display) + Plus Jakarta Sans. Thin black borders on cards via global CSS (`index.css`/`App.css`). Import alias `@/` → `src/`.
- **Testing hooks**: interactive elements carry `data-testid` (kebab-case, e.g. `nav-contact-email`); shared ids in `constants/testIds`.
- Email links open Gmail compose (`mail.google.com/mail/?view=cm&fs=1&to=`).

## 6. Backend Architecture
`backend/server.py` (single module, no packages): env + Mongo client at import → `FastAPI(title="Little Sprouts Preschool API")` → `APIRouter(prefix="/api")` → CORS middleware → `startup()`.
- Validators: `_required_text`, `_optional_text`, `_validated_email`, `_validated_phone`, `_validated_iso_date`; models `LoginInput`, `EnquiryInput`, `AdmissionInput`, `GalleryInput`, `StatusInput`.
- Security helpers: `hash_password`, `verify_password`, `create_token`, `get_admin` (Depends; HTTPBearer).
- Seed data: `DEFAULT_CONTENT` (full site copy), `SEED_GALLERY` (6 Unsplash images).
- `startup()`: unique index `users.email`, index `enquiries.created_at`; seeds admin from env (and **resets admin password to `ADMIN_PASSWORD` if it differs**), seeds content and gallery if empty.
- `notifications.py`: `notify_owner_enquiry(doc)` / `notify_owner_admission(doc)` run email (Resend `send_email`) and WhatsApp (`notify_owner_*_meta`, template messages) concurrently via `asyncio.gather`; return `{"status": "skipped"|"success"|"failed", ...}`, never raise. `_assert_safe_email` rejects HTML with forms, URL shorteners, mismatched link text, credential-ask phrases.

## 7. Database Structure (MongoDB, no ORM/migrations; `_id` excluded from responses)
| Collection | Shape |
|---|---|
| `users` | email (unique), password_hash (bcrypt), name, role="admin", created_at |
| `site_content` | single doc `key:"main"`: school_name, tagline, hero_line1-3, hero_subtitle, hero_image, established, admissions_note, about_intro, founder_*, stats[], chapters[], classes[], fees[], timings[], faqs[], contact{phone, phone2, email, address, hours, map_url, instagram, facebook}, seo{title, description, keywords} |
| `gallery` | id (uuid), url, caption, category |
| `gallery_files` | id (uuid, unique), content_type, data (binary, ≤5 MB), size, created_at — uploaded photos; the gallery entry's `url` is `/api/media/<id>` (frontend resolves it with `mediaUrl()` in `lib/api.js`) |
| `enquiries` | id, parent_name, child_name, child_age, phone, email, program, preferred_timing, visit_date, message, status, created_at |
| `admissions` | id, child_name, dob, gender, class_applying, parent_name, relation, phone, whatsapp, email, address, message, status, created_at |
No migrations: schema changes to content go through `DEFAULT_CONTENT` (only applied if doc is missing) — existing DBs need an admin edit or manual update.

## 8. API Documentation (all under `/api`)
| Method & path | Auth | Notes |
|---|---|---|
| GET `/` | – | health `{status, service}` |
| POST `/auth/login` | – (rate-limited 10/15 min/IP) | `{email,password}` → `{token,user}`; 401 on failure |
| GET `/auth/me` | admin | current user |
| GET `/content` | – | auto-seeds if missing |
| PUT `/content` | admin | only top-level keys present in `DEFAULT_CONTENT` with matching type are written (others ignored); size/depth/length caps |
| GET `/gallery` | – | up to 200 |
| POST `/gallery` | admin | `{url, caption, category}` |
| POST `/gallery/upload?caption=&category=` | admin | body = raw image bytes; JPG/PNG/WEBP/GIF by file signature, ≤5 MB (415/413); stores in `gallery_files` and creates the gallery entry |
| GET `/media/{id}` | – | serves an uploaded photo (long-cached, cross-origin) |
| DELETE `/gallery/{id}` | admin | 404 if missing; also removes the uploaded file if no other entry uses it |
| POST `/enquiries` | – | validated; rate-limited 5/10 min/IP; → notifications, outcome stored in `notifications` field |
| GET `/enquiries` | admin | newest first, max 500 |
| PATCH/DELETE `/enquiries/{id}` | admin | `{status}` |
| POST `/admissions` | – | validated; rate-limited 5/10 min/IP; → notifications, outcome stored in `notifications` field |
| GET `/admissions` | admin | newest first, max 500 |
| PATCH/DELETE `/admissions/{id}` | admin | `{status}` |
Validation errors are FastAPI 422s. Phone: 7–15 digits, limited punctuation. Dates: strict `YYYY-MM-DD`; admission `dob` cannot be in the future.

## 9. Authentication & Authorization
Single role (admin). Login → bcrypt check → HS256 JWT (12 h, claims `sub`, `role`, `exp`). `get_admin` decodes the token, requires `role=="admin"`, and re-loads the user from DB on every request. Frontend interceptor adds `Authorization: Bearer <ls_token>`; Admin page clears the token if `/auth/me` fails. No refresh tokens, no rate limiting, no logout endpoint (client-side only).

## 10. Core Business Logic
- Enquiry (quick contact) vs Admission (full application) are separate collections, forms and admin tabs.
- Class structure: Playgroup 1.5–2.5, Nursery 2.5–3.5, Lower KG 3.5–4.5, Upper KG 4.5–5.5 (nicknames in PRD). Timings Mon–Fri 9 AM–12 PM.
- Notification content is minimal: no DOB, gender or address in email or WhatsApp (full record stays in Mongo). Email `reply_to` is the parent's email. WhatsApp template params are positional (admission: child, class, parent(relation), contact; enquiry: parent, child, contact, message).
- Owner alerts on every submission: email to `OWNER_EMAIL`; WhatsApp template to `OWNER_WHATSAPP_NUMBERS` (skipped unless fully configured).
- SEO: meta + JSON-LD in `public/index.html`, `robots.txt` (disallows `/admin`), `sitemap.xml`, editable `seo` block.

## 11. Important Files
`backend/server.py` (everything API), `backend/notifications.py`, `frontend/src/context/SiteContext.jsx`, `frontend/src/lib/api.js`, `frontend/src/pages/Admin.jsx`, `frontend/src/components/admin/ContentEditor.jsx` (must mirror `DEFAULT_CONTENT` fields), `frontend/src/pages/Prospectus.jsx` (477 lines, large static page reading `content`), `frontend/src/components/site/Contact.jsx` (enquiry form + FAQ + map), `frontend/src/pages/Admission.jsx`, `frontend/tailwind.config.js`, `frontend/craco.config.js`.

## 12–13. Development Workflow & Commands
```
# backend (run from backend/; uvicorn command is inferred, not scripted) 
python -m venv .venv && .venv\Scripts\activate && pip install -r requirements-dev.txt
uvicorn server:app --reload --port 8001      # port is an assumption; match REACT_APP_BACKEND_URL
pytest -W ignore                              # from backend/; addopts forces -n 2 --dist loadscope; serial: pytest -n 0 (needs requirements-dev.txt)
# frontend (from frontend/; packageManager declared yarn)
yarn install ; yarn start ; yarn build ; yarn test     # craco-wrapped react-scripts
```
Needs a reachable MongoDB. Deployment process **[UNVERIFIED]** (PRD says Emergent deploy; domain minimillennials.in pending).

## 14. Coding Standards
- Python: type-hinted helpers, `_private` helper naming, validators via `field_validator(mode="before")`, `is None` idiom intentionally kept, logging via `logger` (never log PII/secrets — notifications log only exception type names).
- JS: function components, `@/` imports, Tailwind classes inline, `data-testid` on interactive elements, toasts via sonner, errors caught around axios calls.
- CRLF/LF warnings from git are normal on this Windows checkout.

## 15. Important Dependencies
Backend actually used: fastapi, motor, pydantic, bcrypt, PyJWT, httpx, python-dotenv, uvicorn. Frontend actually used: react-router-dom, axios, framer-motion, lenis, sonner, lucide-react, Radix/shadcn, tailwind. Dev: `@craco/craco`, `@emergentbase/visual-edits` (dev-server only, optional).

## 16. Environment Configuration (names only)
- Backend `.env`: `MONGO_URL, DB_NAME, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD` (required, read with `os.environ[...]`); `CORS_ORIGINS` (comma list, default `http://localhost:3000`; credentials disabled), `TRUST_PROXY`, `ENABLE_API_DOCS` (docs/openapi are off by default), `APP_ENV=production` (startup refuses JWT_SECRET <32 chars or weak/short ADMIN_PASSWORD).
- Email: `RESEND_API_KEY, EMAIL_FROM_ADDRESS` (both required to send), `EMAIL_FROM_NAME, EMAIL_REPLY_TO, OWNER_EMAIL`.
- WhatsApp: `WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME, WHATSAPP_ENQUIRY_TEMPLATE_NAME, WHATSAPP_API_VERSION` (default v23.0), `OWNER_WHATSAPP_NUMBERS` (comma list).
- Frontend `.env`: `REACT_APP_BACKEND_URL`; optional `ENABLE_HEALTH_CHECK`.

## 17. Known Issues and Limitations
1. **Env mismatch**: `backend/.env` defines `EMERGENT_EMAIL_KEY`, but code reads `RESEND_API_KEY`/`EMAIL_FROM_ADDRESS` → email notifications are skipped until fixed. No WhatsApp vars set (inactive).
2. Stale naming: API title/root say "Little Sprouts Preschool"; `ls_token` localStorage key; PRD still mentions Twilio/Emergent email proxy (removed from code) and some old facts (e.g. Mon–Sat timings, misspelled email) later superseded.
3. `DEFAULT_CONTENT` still seeds `fees` and a "meals" FAQ although the PRD says these were removed from the site.
4. Rate limiting is in-memory per process (not shared across workers); JWT in localStorage; no change-password flow; deprecated `@app.on_event`.
5. Backend tests cover auth, content/gallery, forms, notifications (Resend/Meta mocked) and security config; no frontend or real-Mongo/real-provider tests. `test_result.md` is an Emergent protocol file. Admin password is reset from env on every startup if different.
   - Test rules: env is set in `tests/conftest.py` before importing `server` (blank notification vars so `.env` keys never load); `server.db` is faked; real outbound HTTP is blocked (use the `mock_http` fixture). A notification email is blocked (reported `failed`) if user text contains a credential-ask phrase (e.g. "reply with your password"); the submission is still saved.
6. react-query unused. Frontend `npm audit` reports many advisories, nearly all in CRA build/dev-server tooling (react-scripts) that is not shipped; direct deps flagged: axios, postcss, zod (upgrade axios/zod; test the build).
7. Working tree: uncommitted edits in AdmissionsList, EnquiriesList, SiteContext, Home; untracked stray files (`-mainbackend.venvScriptsactivate.bat`, `.gitconfig`, root `package-lock.json`); both `yarn` and npm lockfiles in `frontend/`.
8. **[UNVERIFIED]**: exact backend port/start command, deployment target, Prospectus/Contact/Hero internals (skimmed only), whether `.env` values are valid.

## 18. Important Development Rules
- Never write secret values (env contents, passwords, tokens) into code, docs or logs.
- Don't edit `backend/pytest.ini` addopts; don't hand-edit `components/ui/*` unless needed.
- Adding a site-content field: update `DEFAULT_CONTENT` in `server.py` AND `ContentEditor.jsx` AND the consuming component; remember existing DBs won't pick up new defaults automatically.
- Responses carry security headers; private routes are `Cache-Control: no-store`. Run `pip-audit -r backend/requirements.txt` before each deploy.
- Keep notification emails free of forms, shortened URLs and mismatched links (`_assert_safe_email` will block them).
- New backend input → Pydantic model with `field_validator`; new admin route → `Depends(get_admin)`.
- Add `data-testid` to new interactive UI; use `@/` imports.
- Update this file when architecture, env vars or endpoints change.
