// Sales Reporting Dashboard
// This file contains the browser-side logic.
// Flow: user changes filters -> fetch API -> update cards/charts/table.

let revenueChart = null;
let productsChart = null;

const $ = (id) => document.getElementById(id);

function getFilters() {
  return {
    from: $("fromDate").value,
    to: $("toDate").value,
    region: $("region").value,
    category: $("category").value
  };
}

function buildQuery(filters) {
  const params = new URLSearchParams();

  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.region) params.set("region", filters.region);
  if (filters.category) params.set("category", filters.category);

  return params.toString();
}

function showMessage(elementId, message, type = "info") {
  const element = $(elementId);
  element.textContent = message;
  element.className = `message ${message ? type : ""}`;
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  });
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function formatCell(value, key) {
  if (value === null || value === undefined) return "";

  const lowerKey = String(key).toLowerCase();

  if (
    lowerKey.includes("revenue") ||
    lowerKey.includes("sales") ||
    lowerKey.includes("value") ||
    lowerKey.includes("amount") ||
    lowerKey.includes("total")
  ) {
    return formatMoney(value);
  }

  if (
    lowerKey.includes("growth") ||
    lowerKey.includes("percentage")
  ) {
    return `${Number(value).toFixed(2)}%`;
  }

  return String(value);
}

async function fetchJson(url) {
  const response = await fetch(url);
  let data = {};

  try {
    data = await response.json();
  } catch (error) {
    throw new Error(`Server returned HTTP ${response.status}.`);
  }

  if (!response.ok) {
    // FIX: the API sends errors as { error: "..." }, so read data.error (not data.message)
    throw new Error(data.error || data.message || `Request failed with HTTP ${response.status}.`);
  }

  return data;
}

async function checkApi() {
  try {
    await fetchJson("/api/health");
    $("apiStatus").textContent = "API Connected";
    $("apiStatus").className = "status-badge status-ok";
  } catch (error) {
    $("apiStatus").textContent = "API Offline";
    $("apiStatus").className = "status-badge status-error";
  }
}

function validateFilters(filters) {
  if (!filters.from || !filters.to) {
    return "Please select both a from date and a to date.";
  }

  if (filters.from > filters.to) {
    return "From date cannot be later than to date.";
  }

  return "";
}

async function loadMonthlyRevenue(filters) {
  const query = buildQuery(filters);
  const data = await fetchJson(`/api/reports/monthly-revenue?${query}`);
  const rows = data.rows || [];   // FIX: was data.data (the API sends "rows")

  $("revenueEmpty").classList.toggle("hidden", rows.length > 0);

  if (revenueChart) {
    revenueChart.destroy();
    revenueChart = null;
  }

  if (!rows.length) return;

  revenueChart = new Chart($("revenueChart"), {
    type: "line",
    data: {
      labels: rows.map(row => row.month),
      datasets: [{
        label: "Revenue",
        data: rows.map(row => Number(row.revenue)),
        tension: 0.25,
        borderWidth: 2,
        fill: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

async function loadTopProducts(filters) {
  const query = buildQuery(filters);
  const data = await fetchJson(`/api/reports/top-products?${query}`);
  const rows = data.rows || [];   // FIX: was data.data

  $("productsEmpty").classList.toggle("hidden", rows.length > 0);

  if (productsChart) {
    productsChart.destroy();
    productsChart = null;
  }

  if (!rows.length) return;

  productsChart = new Chart($("productsChart"), {
    type: "bar",
    data: {
      labels: rows.map(row => row.product_name),
      datasets: [{
        label: "Revenue",
        data: rows.map(row => Number(row.revenue)),
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      scales: {
        x: {
          beginAtZero: true
        }
      }
    }
  });
}

async function loadSummary(filters) {
  // FIX: one call to /api/reports/summary. The server adds up revenue, completed orders,
  // average order value and customers in SQL, so the numbers are exact.
  // (Before, the page rebuilt them from other reports, read a field called "order_count"
  //  that does not exist in that response, and counted only REPEAT customers.)
  const query = buildQuery(filters);
  const response = await fetchJson(`/api/reports/summary?${query}`);
  const summary = (response.rows && response.rows[0]) || {};

  $("revenueCard").textContent = formatMoney(summary.total_revenue);
  $("ordersCard").textContent = formatNumber(summary.completed_orders);
  $("aovCard").textContent = formatMoney(summary.average_order_value);
  $("customersCard").textContent = formatNumber(summary.customers);
}

async function applyFilters() {
  const filters = getFilters();
  const validationMessage = validateFilters(filters);

  if (validationMessage) {
    showMessage("filterMessage", validationMessage, "error");
    return;
  }

  showMessage("filterMessage", "Loading dashboard...", "info");

  try {
    await Promise.all([
      loadMonthlyRevenue(filters),
      loadTopProducts(filters),
      loadSummary(filters)
    ]);

    showMessage("filterMessage", "Dashboard updated successfully.", "success");

    // Also refresh the currently selected report.
    await loadSelectedReport();
  } catch (error) {
    showMessage("filterMessage", error.message, "error");
  }
}

function resetFilters() {
  $("fromDate").value = "2025-01-01";
  $("toDate").value = "2025-12-31";
  $("region").value = "";
  $("category").value = "";
  applyFilters();
}

function createTable(rows) {
  const table = $("reportTable");
  const thead = table.querySelector("thead");
  const tbody = table.querySelector("tbody");

  thead.innerHTML = "";
  tbody.innerHTML = "";

  if (!rows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 1;
    cell.textContent = "No rows found for the selected filters.";
    cell.className = "empty-state";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  const columns = Object.keys(rows[0]);
  const headerRow = document.createElement("tr");

  columns.forEach(column => {
    const th = document.createElement("th");
    th.textContent = column;
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);

  rows.forEach(rowData => {
    const row = document.createElement("tr");

    columns.forEach(column => {
      const cell = document.createElement("td");
      cell.textContent = formatCell(rowData[column], column);
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });
}

async function loadSelectedReport() {
  const report = $("reportSelect").value;
  const filters = getFilters();
  const validationMessage = validateFilters(filters);

  if (validationMessage) {
    showMessage("reportMessage", validationMessage, "error");
    return;
  }

  showMessage("reportMessage", "Loading report...", "info");

  try {
    const query = buildQuery(filters);
    const response = await fetchJson(`/api/reports/${report}?${query}`);

    createTable(response.rows || []);   // FIX: was response.data
    showMessage("reportMessage", `${response.count || 0} row(s) returned.`, "success");
  } catch (error) {
    showMessage("reportMessage", error.message, "error");
  }
}

async function exportCsv() {
  const report = $("reportSelect").value;
  const filters = getFilters();
  const validationMessage = validateFilters(filters);

  if (validationMessage) {
    showMessage("reportMessage", validationMessage, "error");
    return;
  }

  try {
    const query = buildQuery(filters);
    const response = await fetch(`/api/export/csv?report=${encodeURIComponent(report)}&${query}`);

    if (!response.ok) {
      let message = `Export failed with HTTP ${response.status}.`;
      try { message = (await response.json()).error || message; } catch (e) { /* keep default */ }
      throw new Error(message);
    }

    // Turn the response into a file and "click" a temporary download link
    const blob = await response.blob();
    const match = (response.headers.get("Content-Disposition") || "").match(/filename="([^"]+)"/);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = match ? match[1] : `${report}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);

    showMessage("reportMessage", "CSV downloaded.", "success");
  } catch (error) {
    showMessage("reportMessage", error.message, "error");
  }
}

// Fill a <select> from a list returned by the API
function fillSelect(selectId, rows, valueKey, textKey) {
  const select = $(selectId);
  rows.forEach(row => {
    const option = document.createElement("option");
    option.value = row[valueKey];
    option.textContent = row[textKey];
    select.appendChild(option);
  });
}

// FIX: region and category names now come from the database, so they can never
// be different from what is stored (the old hard-coded list said Furniture/Clothing/Groceries).
async function loadDropdowns() {
  try {
    const [regions, categories] = await Promise.all([
      fetchJson("/api/regions"),
      fetchJson("/api/categories")
    ]);
    fillSelect("region", regions.rows, "region_id", "region_name");
    fillSelect("category", categories.rows, "category_id", "category_name");
  } catch (error) {
    showMessage("filterMessage", error.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  $("applyFilters").addEventListener("click", applyFilters);
  $("resetFilters").addEventListener("click", resetFilters);
  $("loadReport").addEventListener("click", loadSelectedReport);
  $("exportCsv").addEventListener("click", exportCsv);

  await checkApi();
  await loadDropdowns();
  await applyFilters();
});
