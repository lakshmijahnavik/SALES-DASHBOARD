# Fixes applied (dashboard showed zeros / "No rows found")

| # | Root cause | File | Fix |
|---|------------|------|-----|
| 1 | API sends `{ rows: [...] }` but the page read `data.data` | `public/js/app.js` | Read `.rows` everywhere |
| 2 | Summary cards were rebuilt from other reports using a field that does not exist (`order_count`; API sends `completed_orders`), and "Customers" counted only repeat customers | `public/js/app.js`, `server/routes/reports.js` | New `GET /api/reports/summary` calculated in SQL; page just displays it |
| 3 | API errors are `{ error: "..." }` but the page read `data.message`, so real messages were lost | `public/js/app.js` | Read `data.error` |
| 4 | Category names typed into `index.html` (Furniture, Clothing, Groceries) did not match the database (Office, Home, Fitness, Accessories) | `public/index.html`, `public/js/app.js`, new `server/routes/lookups.js`, `server/server.js` | Dropdowns are filled from `GET /api/regions` and `GET /api/categories` |
| 5 | Impossible dates like 2025-02-30 were accepted; `?region=` (empty) caused a 400 | `server/routes/reports.js` | Real-date check; empty value = "not chosen" |
| 6 | CSV had no header when there were 0 rows, no Excel UTF-8 marker, no formula-injection guard, and an API error replaced the whole page | `server/routes/reports.js`, `public/js/app.js` | Header from query columns, BOM, guard, download via `fetch` so errors show in the page |
| 7 | Money came back as text (`"275290.00"`) | `server/db.js` | `decimalNumbers: true` |
| 8 | Raw MySQL error messages were sent to the browser | `server/server.js` | Generic 500 message; details only in the server log |
| 9 | `.env` was only found if node was started from the project folder | `server/server.js`, `server/db.js` | Load `.env` from the project root |
| 10 | `running_total` was not formatted as money | `public/js/app.js` | Added to money columns |

Database schema and data are NOT changed.
