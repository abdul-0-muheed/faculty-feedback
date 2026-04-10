# 🎓 Faculty Feedback  
> Anonymous, privacy-first student evaluations for colleges—real-time analytics with zero student exposure.

---

## 🚀 Demo  
Live site: *(coming soon)*  
Repository: [https://github.com/abdul-0-muheed/faculty-feedback](https://github.com/abdul-0-muheed/faculty-feedback)

---

## 📖 Overview  
Paper feedback forms are slow, error-prone, and rarely anonymous.  
Faculty Feedback replaces them with a **responsive Next.js web app** that lets:

*   **Students** submit 100 % anonymous ratings & comments  
*   **Faculty** view aggregated, time-boxed results  
*   **Admins** open/close evaluation windows and monitor participation

All data is **server-side rendered**, **static-export friendly**, and **GDPR-conscious**—no student identity ever touches disk.

---

## ✨ Features  
*   🔐 Zero-knowledge anonymity—submissions are dissociated from users  
*   📊 Real-time dashboards for faculty & admins  
*   🗓️ Configurable evaluation periods  
*   🎯 Role-based access (student, faculty, admin)  
*   🌐 Static export ready—host on any CDN  
*   🎨 Tailwind-styled, mobile-first UI  
*   🧪 Type-safe end-to-end (TypeScript + ESLint)

---

## 🏗️ Architecture  
Next.js **Pages Router** delivers three isolated surfaces:

1.  `/student` – anonymous feedback forms  
2.  `/faculty-form` – aggregated analytics  
3.  `/admin` – evaluation lifecycle & reports  

Each page file doubles as an **API handler**; no separate REST service.  
Build pipeline exports to static HTML/JS and pushes to S3 + Cloudflare.

---

## 🧩 Key Components  
| Component | Purpose |
|-----------|---------|
| `pages/student/[[...slug]].tsx` | SSR feedback form & POST handler |
| `pages/faculty-form/index.tsx` | Faculty dashboard (charts + CSV export) |
| `pages/admin/index.tsx` | CRUD for courses, faculty, windows |
| `lib/db.ts` | Thin SQL connector (no ORM) |
| `lib/auth.ts` | JWT verification for faculty & admin |
| `database.sql` | InnoDB schema with FK constraints |

---

## 🔄 Data Flow  
1.  Admin creates **evaluation window** → DB  
2.  Student visits `/student` → server returns token-less form  
3.  On submit → POST to same page → row inserted with **hashed+salted** student fingerprint (no PII)  
4.  Faculty/admins poll **materialized aggregate view** → charts update

---

## 🧪 Tech Stack  
*   **Framework:** Next.js 14 (Pages Router)  
*   **Language:** TypeScript 5  
*   **Styling:** Tailwind CSS + PostCSS  
*   **Database:** MySQL 8 / MariaDB (InnoDB)  
*   **Auth:** JWT (short-lived)  
*   **CI/CD:** GitHub Actions → static export → S3 → Cloudflare  
*   **Linting:** ESLint + Prettier

---

## 📁 Project Structure  
├── database.sql          # Schema & seed data
├── pages
│   ├── admin.tsx
│   ├── faculty-form.tsx
│   └── student
│       └── [[...slug]].tsx
├── lib
│   ├── db.ts
│   ├── auth.ts
│   └── aggregate.ts
├── public              # Static assets
├── styles
│   └── globals.css     # Tailwind entry
├── .env.local.example
├── postcss.config.mjs
├── next.config.js
└── tsconfig.json
---

## ⚙️ Installation & Usage  

### 1. Clone & install
bash
git clone https://github.com/abdul-0-muheed/faculty-feedback.git
cd faculty-feedback
npm install
### 2. Setup DB
bash
mysql -u root -p < database.sql
### 3. Configure env
bash
cp .env.local.example .env.local
# edit DB credentials & JWT secret
### 4. Run dev
bash
npm run dev
# http://localhost:3000
### 5. Build for production
bash
npm run build
npm run export    # out/ folder ready for CDN
---

## 🔌 API / Integrations  
All endpoints are **page-level**; no REST versioning.  
Examples:

| Method | Route | Body | Response |
|--------|-------|------|----------|
| POST | `/student` | `{ courseId, ratings, comment }` | 302 → thank-you |
| GET | `/faculty-form?wid=123` | — | SSR dashboard |
| PUT | `/admin/api/window` | `{ start, end }` | 200 { id } |

---

## 🔑 Environment Variables  
| Var | Purpose |
|-----|---------|
| `DATABASE_URL` | mysql://user:pass@host:port/db |
| `JWT_SECRET` | 256-bit secret for faculty/admin tokens |
| `NEXTAUTH_URL` | Public domain (for cookie scope) |

---

## 🧪 Testing & Build  
*   Unit tests: `npm test` (Jest + React Testing Library)  
*   Lint: `npm run lint`  
*   Type-check: `npm run type-check`  
*   Static export: `npm run export` (outputs to `out/`)

---

## 📝 Notes  
*   Static export means **no server-side runtime**—schedule cron jobs elsewhere if you need periodic aggregation.  
*   Student fingerprinting uses **SHA-256(courseId+rollNo+salt)**; roll numbers are discarded after hashing.  
*   All tables use `ON DELETE CASCADE` for clean removals.

---

## 🤝 Contributing  
1.  Fork & branch (`feature/xyz`)  
2.  Add tests  
3.  Run `npm run all-checks`  
4.  Open PR with clear description

---

## 📄 License  
MIT © [abdul-0-muheed](https://github.com/abdul-0-muheed)

---

## 📬 Contact  
For bugs or feature requests please open an issue on GitHub.