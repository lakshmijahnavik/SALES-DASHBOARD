# Sales Reporting Dashboard

A beginner-friendly full-stack sales reporting dashboard built with plain HTML/CSS/JavaScript, Node.js, Express and MySQL.

## Features

- Date range filtering
- Region filtering
- Category filtering
- Revenue summary
- Completed-order count
- Average Order Value
- Customer summary
- Monthly revenue Chart.js line chart
- Top products Chart.js bar chart
- Detailed report table
- CSV export
- API health check
- Empty-state handling
- API error handling
- QA test plan and defect log
- Excel analysis guide

## Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript
- Chart.js

### Backend
- Node.js
- Express
- cors
- dotenv
- nodemon

### Database
- MySQL
- mysql2
- Connection pool
- Parameterized SQL queries

## Project Structure

```text
sales-dashboard/
├── db/
│   ├── schema.sql
│   ├── seed.sql
│   └── reports.sql
├── server/
│   ├── server.js
│   ├── db.js
│   └── routes/
│       ├── health.js
│       └── reports.js
├── public/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
├── docs/
│   ├── test-plan.md
│   ├── defect-log.md
│   └── excel-guide.md
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Database Design

The database is normalized into separate tables for regions, customers, categories, products, orders and order items.

```text
regions
   |
   └── customers
          |
          └── orders
                 |
                 └── order_items
                        |
                        └── products
                               |
                               └── categories
```

Important relationships:

- One region can have many customers.
- One customer can have many orders.
- One order can have many order items.
- One product can appear in many order items.
- One category can contain many products.

## Setup

### 1. Install Node.js

Install a current LTS version of Node.js.

Verify:

```bash
node -v
npm -v
```

### 2. Install MySQL

Make sure the MySQL server is running.

Verify that you can connect using MySQL Workbench or the MySQL command line.

### 3. Create the project

Extract this ZIP.

Open a terminal in the project folder.

Run:

```bash
npm install
```

### 4. Create `.env`

Copy `.env.example` to `.env`.

Example:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=sales_dashboard
```

Never commit the real `.env` file to Git.

### 5. Create the database schema

Run `db/schema.sql` in MySQL.

This creates the `sales_dashboard` database and its tables.

### 6. Insert sample data

Run:

```text
db/seed.sql
```

This inserts sample regions, categories, products, customers, orders and order items.

### 7. Start the application

For normal mode:

```bash
npm start
```

For development mode with nodemon:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## API Endpoints

### Health

```text
GET /api/health
```

### Reports

```text
GET /api/regions
GET /api/categories
GET /api/reports/summary
GET /api/reports/monthly-revenue
GET /api/reports/top-products
GET /api/reports/top-products-region
GET /api/reports/customers-no-orders
GET /api/reports/mom-growth
GET /api/reports/running-total
GET /api/reports/category-rank
GET /api/reports/average-order-value
GET /api/reports/repeat-customers
```

Filters can be passed as query parameters:

```text
?from=2025-01-01&to=2025-12-31&region=1&category=2
```

CSV export:

```text
GET /api/export/csv?report=monthly-revenue&from=2025-01-01&to=2025-12-31
```

## Reports

1. Monthly revenue - completed orders grouped by month.
2. Top products - top products by revenue.
3. Top products by region - product performance grouped by region.
4. Customers with no orders - customers who have never placed an order.
5. Month-over-month growth - compares current month revenue with the previous month.
6. Running total - cumulative monthly revenue.
7. Product rank within category - ranks products within each category.
8. Average order value by region - order count and AOV for each region.
9. Repeat customers - customers with more than one order.

## Interview Explanation

### 1. What happens when I click Apply Filters?

The JavaScript reads the selected date, region and category.

It builds a query string such as:

```text
?from=2025-01-01&to=2025-06-30&region=2
```

The browser calls the Express API using `fetch()`.

### 2. What happens in the backend?

Express receives the request.

The route validates the input and passes values as SQL parameters.

The MySQL connection pool executes the query.

The backend sends JSON back to the browser.

### 3. How does the chart update?

JavaScript reads the JSON response.

It extracts labels and revenue values.

Chart.js uses those arrays to draw the chart.

### 4. Why use a connection pool?

A pool keeps a group of reusable database connections.

The application does not need to create a completely new database connection for every request.

### 5. Why use parameterized queries?

Parameterized queries keep user-provided values separate from SQL code and help prevent SQL injection.

## QA

See:

- `docs/test-plan.md`
- `docs/defect-log.md`

The test plan contains 20 test cases covering filters, invalid dates, empty results, report calculations, CSV export and month-boundary dates.

## Excel

See `docs/excel-guide.md` for:

- Opening CSV exports
- PivotTables
- Revenue analysis by region/month
- VLOOKUP
- XLOOKUP

## Known Beginner-Friendly Design Choices

- Plain JavaScript instead of a frontend framework.
- Simple Express routes.
- SQL is kept readable and commented.
- No authentication layer is added because this project focuses on reporting and QA.
- Chart.js is loaded from a CDN to keep frontend setup simple.

## Future Improvements

- Add login and role-based access.
- Add server-side pagination.
- Add downloadable Excel/XLSX reports.
- Add automated API tests.
- Add Jest/Supertest or another automated test framework.
- Add a production deployment configuration.
- Add database migrations.
- Add a dedicated metadata endpoint for regions/categories instead of fixed dropdown options.
