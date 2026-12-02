# QA Test Plan - Sales Reporting Dashboard

## Test Environment
- Application: Sales Reporting Dashboard
- Frontend: HTML, CSS, JavaScript, Chart.js
- Backend: Node.js + Express
- Database: MySQL
- Default test data: `db/seed.sql`
- Base URL: `http://localhost:3000`

## Test Cases

| ID | Scenario | Input | Expected Result | Actual | Status |
|---|---|---|---|---|---|
| TC-001 | Load dashboard with default filters | From 2025-01-01, To 2025-12-31 | Dashboard loads; cards, charts and report table are displayed | | |
| TC-002 | Apply valid date range | From 2025-03-01, To 2025-06-30 | Results are limited to the selected date range | | |
| TC-003 | Apply region filter | Region = South | Revenue/chart/report data reflect the selected region | | |
| TC-004 | Apply category filter | Category = Electronics | Product/revenue results reflect the selected category | | |
| TC-005 | Apply multiple filters | Date + South + Electronics | Results match all selected filters together | | |
| TC-006 | Reset filters | Click Reset | Filters return to defaults and dashboard refreshes | | |
| TC-007 | Invalid missing date | Clear From date | Clear validation message is shown; request is not sent | | |
| TC-008 | Reversed date range | From 2025-12-31, To 2025-01-01 | Validation/error indicates From cannot be later than To | | |
| TC-009 | Month boundary date | From 2025-01-31, To 2025-02-01 | Only orders inside the inclusive date range are included | | |
| TC-010 | Empty-result filter | Choose a valid range/filter combination with no matching rows | Empty-state message is shown instead of a broken chart/table | | |
| TC-011 | Monthly revenue report | Select Monthly Revenue | Monthly completed revenue rows are shown | | |
| TC-012 | Top products report | Select Top Products | Up to five products are returned in descending sales order | | |
| TC-013 | Region product report | Select Top Products by Region | Product performance is grouped by region | | |
| TC-014 | No-order customers report | Select Customers with No Orders | Customers without orders are listed | | |
| TC-015 | MoM growth report | Select Month-over-Month Growth | Monthly revenue and growth values are displayed | | |
| TC-016 | Running total report | Select Running Total | Cumulative revenue increases by month based on report data | | |
| TC-017 | Category ranking report | Select Product Rank within Category | Products have ranks within their categories | | |
| TC-018 | AOV report | Select Average Order Value by Region | Region-level order count and AOV are displayed | | |
| TC-019 | Repeat customer report | Select Repeat Customers | Customers with more than one qualifying order are listed | | |
| TC-020 | CSV export | Select report + filters, click Export CSV | CSV download contains the selected report data and applied filters | | |

## Execution Notes

1. Start MySQL.
2. Create/load the database using `db/schema.sql`.
3. Load test data using `db/seed.sql`.
4. Start the application with `npm start`.
5. Execute each test case.
6. Fill the `Actual` and `Status` columns with the observed result.
7. Record failures in `docs/defect-log.md`.

## Acceptance Criteria

- No JavaScript console errors during normal use.
- Valid filters return matching report data.
- Invalid date ranges are rejected clearly.
- Empty results are handled without a broken UI.
- CSV export downloads successfully.
- API errors are shown to the user instead of silently failing.
