# Smart Library Management System

**Project 11, MERN stack checkpoint**
Built by Godfred Appiah Baah · [baahappiahgodfred@gmail.com](mailto:baahappiahgodfred@gmail.com)

A full-stack library system: a public catalogue anyone can search, a member area for
borrowing and returning, and a librarian desk for member records, check-ins and reporting.

**Stack:** MongoDB · Express · React · Node (MERN), with JWT authentication.

---

## Quick start

You need Node 18+. You do **not** need to install MongoDB.

```bash
# terminal 1: API
cd backend
cp .env.example .env          # Windows: copy .env.example .env
npm install
npm run dev                   # http://localhost:5000

# terminal 2: React app
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Open <http://localhost:5173> and sign in with one of the demo accounts below.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `librarian@smartlibrary.gh` | `Library2026!` |
| Librarian | `akosua@smartlibrary.gh` | `Library2026!` |
| Member | `kwame@example.com` | `Member2026!` |

The login screen has buttons that fill these in for you.

### About the database

`MONGO_URI` in `.env` is blank by default. On that setting the API boots an **in-memory
MongoDB** and seeds it automatically, twenty titles, five users and a spread of loans
including two that are already overdue, so the dashboard has real numbers the moment you
log in. Nothing is installed and nothing persists between restarts.

To keep your data, point `MONGO_URI` at a real database and seed it once:

```bash
# in backend/.env
MONGO_URI=mongodb://127.0.0.1:27017/smart-library
# or mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smart-library

npm run seed
```

`npm run seed` deliberately refuses to run when `MONGO_URI` is blank, a separate process
would spin up its own throwaway database and the data would never reach the server.

---

## What it does

**Catalogue (public)**
- Search by title, author or ISBN, debounced so it does not fire per keystroke
- Filter by genre and by "on the shelf only"; sort by title, author, newest or most borrowed
- Paginated, with live availability counts per title

**Members**
- Register, sign in, stay signed in across refreshes (JWT in `localStorage`)
- Borrow a book, see due dates, renew (twice), return
- Personal dashboard: books out, overdue count, lifetime borrowing, fines owed

**Librarian desk (staff only)**
- Collection stats: titles, copies, on loan, overdue, shelf utilisation, busiest genre
- Most-borrowed ranking and a recent-activity feed
- Member directory with search and live loan counts
- Member detail: full borrowing history, check a book in, suspend/reinstate a membership
- Admins can promote members to librarian or admin

**Library rules enforced by the API**
- 14-day loan period, maximum 3 active loans per member, 2 renewals per loan
- Overdue loans cannot be renewed
- A member cannot hold two active loans of the same title
- Fines accrue at 50 pesewas per day late, calculated on return
- A member holding books cannot be suspended
- A title with copies on loan cannot be deleted

---

## Design notes

A few decisions worth explaining, since they are the difference between this working and
this only appearing to work:

**Availability is decremented atomically.** Borrowing uses a single
`findOneAndUpdate({ _id, availableCopies: { $gt: 0 } }, { $inc: { availableCopies: -1 } })`
rather than read-then-save. Two people clicking "Borrow" on the last copy at the same
moment would both pass a read-then-check, and the library would lend a book it does not
have. If the `Loan` document then fails to write, the copy is put back.

**"Overdue" is derived, not stored.** A loan is `active` or `returned`. Overdue is computed
from `dueAt` against the current time, as a mongoose virtual. Storing it as a third status
would mean every row silently rots until a nightly job corrects it.

**Money is integers.** Fines are stored in pesewas (`finePesewas`) and only divided by 100
at the point of display. Storing `1.15` as a float and adding it up is how totals end up
reading `GH₵ 4.699999999999999`.

**Roles come from the server.** `POST /api/auth/register` ignores any `role` in the request
body and always creates a `member`. Otherwise anyone could register as a librarian.

**Covers are generated, not fetched.** Twenty seeded titles have no reusable cover art, and
hotlinking breaks the first time the host changes a URL. `BookCover` hashes the title into a
stable gradient, so every book gets a distinct tile that works offline.

**One aggregate, not N queries.** The member directory gets everyone's active loan count
from a single `$group` aggregation instead of a `countDocuments` per member.

---

## API reference

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create a membership |
| POST | `/api/auth/login` | public | Sign in, returns a JWT |
| GET | `/api/auth/me` | auth | Restore the current session |
| GET | `/api/books` | public | Search / filter / sort / paginate |
| GET | `/api/books/genres` | public | Genre list for the filter |
| GET | `/api/books/:id` | public | One title |
| POST | `/api/books` | staff | Add a title |
| PUT | `/api/books/:id` | staff | Edit a title |
| DELETE | `/api/books/:id` | staff | Remove a title |
| GET | `/api/loans` | auth | Own loans; staff see all |
| POST | `/api/loans` | auth | Borrow |
| PATCH | `/api/loans/:id/return` | auth | Return and settle the fine |
| PATCH | `/api/loans/:id/renew` | auth | Extend by 14 days |
| GET | `/api/loans/overdue` | staff | Chase list with estimated fines |
| GET | `/api/members` | staff | Directory |
| GET | `/api/members/:id` | staff | Member + history + summary |
| PATCH | `/api/members/:id` | staff | Suspend / reinstate / change role |
| GET | `/api/stats/dashboard` | auth | Staff or member figures |
| GET | `/api/health` | public | Liveness check |

---

## Project structure

```
smart-library-management-system/
├── backend/
│   ├── config/db.js            Mongo connection + in-memory fallback
│   ├── models/                 User, Book, Loan
│   ├── middleware/             JWT protect, role gate, error handler
│   ├── routes/                 auth, books, members, loans, stats
│   ├── seed.js                 Sample catalogue, users and loans
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/         Navbar, BookCover, Alert, Spinner
    │   ├── context/            AuthContext
    │   ├── pages/              Catalogue, BookDetail, Dashboard,
    │   │                       MyLoans, Members, MemberDetail,
    │   │                       Login, Register
    │   ├── utils/format.js     Dates, cedis, due-date labels
    │   ├── api.js              Axios instance + interceptors
    │   ├── App.jsx             Routes and the route guard
    │   └── index.css
    └── vite.config.js          Proxies /api to :5000
```

---

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | *(blank)* | Blank uses in-memory Mongo; set it to persist |
| `JWT_SECRET` | none | **Required.** Signing secret |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_ORIGIN` | `http://localhost:5173` | CORS origin |
| `LOAN_PERIOD_DAYS` | `14` | Loan length |
| `MAX_ACTIVE_LOANS` | `3` | Borrowing limit |
| `FINE_PER_DAY_PESEWAS` | `50` | Late fee per day |

---

## Licence

MIT
