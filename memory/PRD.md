# PRD — Little Sprouts Preschool & Daycare Website

## Original Problem Statement

"Please make a website for my Preschool Daycare and activity centre, just like a normal school's website in which when i open the website i will get every information about the school, about the prospectus about the school details the images of school classrooms and much more, calling details emails and help center. Please make it such that I can edit it later on and I can make this website in google."

## User Choices (confirmed)

- Sample school name "Little Sprouts Preschool" (owner will rename later)
- Simple admin panel with login so the owner edits everything themselves
- All sections: About, classrooms & photo gallery, prospectus/fees, admission enquiry form, contact + help center
- Theme: Light blue (sky #0284C7/#0369A1/#38BDF8) + pale yellow (#FDE047/#FEF9C3/#CA8A04) on #F4F9FF; thin black outline (1.5px) on all cards/bars via global CSS rule; new cloud logo with black background removed (transparent PNG at /logo.png), centered at top of a two-row navbar; Home link in amber; Help Center added to nav
- Play Area section ("Star of Our Preschool") with 3 real photos (/play-1..3.jpg) + benefits; same photos also in gallery under "Play Area" category
- Stat changed to "Daily / Fun Activities"; FAQs: meals question removed, sibling discount removed from fees answer

## Email confirmed + alerts + cloud logo + PDF-mirror prospectus (2026-07-05)

- Email corrected site-wide to minimillennials2026@gmail.com (DB content, FAQ, JSON-LD, admission success screen, backend seed)
- Admission email alerts: POST /api/admissions now emails the owner (OWNER_EMAIL) via Emergent-managed Resend proxy (EMERGENT_EMAIL_KEY + EMAIL_FROM_NAME in backend/.env, guardrail gate in server.py, fire-and-forget asyncio task); verified 202 Accepted with real email id
- Logo renders as pure cloud (transparent PNG, outline kept) with NO card/border — hero + navbar + footer
- Prospectus page rebuilt to mirror the PDF: cover poster ("A play-based approach to learning", call buttons, print/apply), 3 quote posters (Brooke Hampton, mirror quote, Suzanne Tucker), About Us, Vision, Mission, Core Values, Habits of Mind chip cloud, Programs, Timings, Day schedule, Key Learning Areas, Methodology, Learning Environment, Educators, Parent Partnership, Activities, Admission steps, Documents, Facilities, Fee note
- Owner's official Prospectus.pdf extracted and applied: real About Us text (now about_intro), official Vision, play-based pedagogy as Curriculum/Study Style chapters, class nicknames (Playgroup=Tiny Seeds, Nursery=Developing Sprouts, LKG=Ready To Bloom, UKG=Flowers) shown on homepage + prospectus
- Prospectus page: logo header removed; added Our Facilities (AC classrooms, secure outdoor play area, 24×7 CCTV, smart board), Key Learning Areas (6), Teaching Methodology (6), Activities & Celebrations (5); NO fees in PDF so fee note kept ("shared at school office")
- NOTE: PDF shows email minimillennials2026@gmail.com — CONFIRMED correct by owner; applied site-wide
- SEO crawlability: added /robots.txt (allow all, disallow /admin) and /sitemap.xml (home, prospectus, admission); verified both serve 200

## Polish round (2026-07-05, owner request)

- Map embed fixed to pin 25A Shamsul Huda Road, Park Circus (was resolving to Quest Mall)
- Hero photo now shows on mobile too, with sloped "Established in 2026" pale-yellow bar
- ALL email links everywhere (incl. admin lists) open Gmail compose (mail.google.com/mail/?view=cm)
- Background warmed to amber-50 tint (#FFFBEB); Play Area section is now green (#15803D) with "THE PLAY AREA" caps and alternating light-green/green benefit cards
- Logo reprocessed to pure white cloud (black outline removed, no card/border anywhere)
- Mobile 3-line menu is now pale yellow (#FEF9C3) with dark green links
- Meta WhatsApp Cloud API sender: backend code live (notify_owner_admission_meta, template "new_admission_alert", 4 body params, recipients 919062513155 + 919051525896) — INACTIVE until owner provides WHATSAPP_ACCESS_TOKEN (permanent system-user token) + WHATSAPP_PHONE_NUMBER_ID in backend/.env, creates+approves the Utility template, and verifies both numbers in Meta API Setup recipient list. Twilio remains configured but sandbox-limited (21654 template requirement on trial)
- Timings changed to Monday–Friday 9AM–12PM site-wide (Classes note, FAQ answers, contact hours, prospectus, admission page, email/WhatsApp templates); hero photo lifted and centered with readable "Established in 2026" bar at photo top; Instagram mini.\_millennials set (mobile menu link verified)

## Refinement round 2 (2026-07-05, owner request)

- Hero photo natural aspect (h-auto, no stretch); background warmer #FFF6DA; global base font 15px (slightly smaller UI); prospectus Print/PDF button removed; Key Learning Areas now have icon chips; eyebrow badges (About Us / Age Groups / Help Center) now warm yellow with black border; mobile menu has "Follow us on Instagram" (opens instagram.com/<username>, set username in Admin → Edit Website → Contact Details → Instagram Username)
- DEPLOY BLOCKED: first deploy costs 50 ECU/month, balance 45 ECU — owner must add credits/upgrade; custom domain minimillennials.in pending after deploy (DNS instructions come from deployer post-deploy)
- Hero: photo changed to play-area photo (/play-2.jpg), "Trusted by 500+ families" bar removed, frame now border-4 black; body text font-weight 500 globally; card borders 3px; chapter/class numbers now amber-500/400 (darker yellow)
- Goal: show on Google Search (SEO)

## Social links + backend refactor (2026-09-05, owner request)

- Instagram (@mini.\_millennials) + Facebook (mini.millennials1) links now shown everywhere contact info appears: desktop "Contact Us" dropdown, mobile menu, Contact/Help Center "Follow Us" card, footer (icon buttons + Reach Us rows), Admission success screen, Prospectus fee note; JSON-LD sameAs added. Editable in Admin → Edit Website → Contact Details (Instagram Username / Facebook Username). Shared component: `components/site/SocialLinks.jsx`
- Backend refactor per code review: email + Twilio + Meta WhatsApp logic moved from server.py to `backend/notifications.py` with small helpers and type hints; behaviour verified identical (email 202, Twilio sandbox 400 as before). `is None` / `is not None` comparisons were flagged by the review but are correct Python idiom and were intentionally kept
- WhatsApp alerts: still INACTIVE — owner confirmed they'll add Meta credentials later (can be enabled post-launch without site changes)

## Architecture

- Frontend: React (CRA + craco), Tailwind, framer-motion (scroll reveals, masked hero lines), Lenis smooth scrolling, Sonner toasts, react-router (`/` public site, `/admin` CMS)
- Backend: FastAPI, Motor (async MongoDB), JWT Bearer auth, bcrypt password hashing
- DB: MongoDB via MONGO_URL/DB_NAME. Collections: `users` (admin), `site_content` (single doc key="main"), `gallery`, `enquiries`

## User Personas

- Parent visitor: browses school info, gallery, fees, submits admission enquiry, calls/emails
- School owner (admin): logs in at /admin, edits all site content, manages gallery photos, tracks enquiries

## Implemented (2026-07-05)

- Public site: kinetic navy hero with masked line-by-line reveal + parallax image frame, drifting lime marquee, About with numbered manifesto chapters + founder note + stats band, Our Classes section (Playgroup/Nursery/LKG/UKG with age bands + 100-word benefit essays), filterable classroom gallery with lightbox, fee cards + timings + printable prospectus modal, admission enquiry form (saves to DB, toast), FAQ help center + contact cards (dual phone + WhatsApp links, Gmail compose link) + Google Maps embed + Google-search preview card, footer with Owner Login link
- Admin CMS (/admin): JWT login, Overview stats, Edit Website (identity, hero, about, founder, contact, SEO, stats, chapters, fees, timings, FAQs — add/remove/edit), Photo Gallery manager (add by URL, delete), Enquiries tracker (status: New/Contacted/Tour Scheduled, delete)
- SEO: meta tags, Open Graph, JSON-LD Preschool schema (Kolkata address, 9AM–12PM hours), keyword chips
- Auth: admin seeded from env; brute-force-safe bcrypt hashing; protected admin APIs (401 without token)
- Verified: full curl API suite + Playwright screenshot flows (enquiry submit → appears in admin; content edit → live on site)

## Real School Details Applied (2026-07-05)

- Name: MINI MILLENNIALS — Preschool & Daycare Activity Centre — "Where growing minds bloom"
- Address: 25A, Shamsul Huda Road, Ground Floor, Kolkata 700017, West Bengal, India (live map embed)
- Email: minimillennails2026@gmail.com (tapping opens Gmail compose)
- Phone = WhatsApp: 9062513155, 9051525896 (phone + WhatsApp icon buttons on both numbers site-wide)
- Timings: 9:00 AM – 12:00 PM Mon–Sat (school & office)
- Classes: Playgroup 1.5–2.5, Nursery 2.5–3.5, Lower KG 3.5–4.5, Upper KG 4.5–5.5 with essays
- PENDING from owner: real prospectus fee details (fees section intentionally removed from site; prospectus page notes fees shared at office), more school photos
- DONE: official school logo (colorful MINI MILLENNIALS flower logo) integrated at /logo.webp — navbar (enlarged, readable), hero (large logo card replaces slogan text), footer, admin login, CMS header, loading screen, browser favicon

## Major Restructure (2026-07-05, owner request)

- Nav: Home (amber/darker-yellow highlight) · About Us (#about = vision/curriculum/study style) · Prospectus (/prospectus dedicated page) · Why Us (#why-us playful essay + 6 benefit cards) · Admission (/admission dedicated page) · Contact Us arrow → white dropdown bar with Gmail-compose email + call/WhatsApp phone rows
- Homepage order: Hero (big logo + real classroom photo) → marquee → Vision/Curriculum/Study Style → Age Groups (4 classes w/ essays) → Why Us → real classroom gallery (5 owner photos at /classroom-1..5.jpg, stock removed) → Contact/FAQ/location → footer
- Fee structure section REMOVED from site; replaced by full admission registration form (ward + parent details) → POST /api/admissions → admin "Admissions" tab (statuses: New/Contacted/Visit Scheduled/Admitted)
- /prospectus page: classes, timings, sample day schedule, 4-step admission process, documents required, inclusions, fee note, print/PDF
- Verified: home/hero/nav dropdown/why-us/gallery screenshots, /prospectus render, /admission submit → success screen → visible in admin Admissions tab; test data cleaned

## Credentials

- Administrator credentials are managed through `backend/.env` and are intentionally not documented here.

## Backlog

- P0: Owner provides real school name, photos, address, phone, fees → replace sample content via admin panel
- P1: Custom domain + submit to Google Search Console for real Google indexing
- P1: Image upload from device (object storage) instead of URL paste
- P2: Email/SMS notification to owner on new enquiry (Resend/Twilio)
- P2: Testimonials section, events/blog, multi-language support
