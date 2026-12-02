# Excel Guide

The dashboard exports report results as CSV. CSV files can be opened directly in Microsoft Excel.

## 1. Open the CSV

1. Open the dashboard at `http://localhost:3000`.
2. Select a report.
3. Apply any required filters.
4. Click **Export CSV**.
5. Open the downloaded `.csv` file in Excel.

## 2. Create a Pivot Table - Revenue by Region

For a report containing region and revenue columns:

1. Select the complete CSV data range.
2. Choose **Insert -> PivotTable**.
3. Put `region_name` in **Rows**.
4. Put `revenue` in **Values**.
5. Make sure the value calculation is **Sum**.
6. The pivot table now summarizes revenue by region.

## 3. Revenue by Month

If the exported report contains a month field:

1. Insert a PivotTable.
2. Put `month` in **Rows**.
3. Put `revenue` in **Values**.
4. Use **Sum of revenue**.
5. This gives monthly revenue.

## 4. VLOOKUP Example

Suppose `Sheet1` contains a `product_id` in cell `A2` and a separate product lookup table is in columns `H:I`.

Example:

```excel
=VLOOKUP(A2,$H$2:$I$31,2,FALSE)
```

Meaning:
- `A2` = product ID to find.
- `$H$2:$I$31` = lookup table.
- `2` = return the value from the second column.
- `FALSE` = exact match.

## 5. XLOOKUP Example

If the product ID is in `A2`, product IDs are in column `H`, and product names are in column `I`:

```excel
=XLOOKUP(A2,$H$2:$H$31,$I$2:$I$31,"Not Found")
```

XLOOKUP is generally easier to read because the lookup column and return column are specified separately.

## 6. Useful Excel Checks

- Sort revenue from largest to smallest.
- Filter by region.
- Filter by category.
- Use a PivotTable to compare monthly revenue.
- Check that exported totals match the dashboard totals for the same filters.
