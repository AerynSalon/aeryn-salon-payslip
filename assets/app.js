// Slip Gaji Generator - aplikasi offline
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const LOCAL_KEY = "slip_gaji_generator_v1";
const FIELDS = [
  "companyName",
  "companyContact",
  "companyAddress",
  "employeeName",
  "employeeId",
  "employeeRole",
  "department",
  "bankName",
  "accountNumber",
  "period",
  "paymentDate",
  "baseSalary",
  "notes"
];

const state = {
  incomes: [],
  deductions: []
};

const listMap = {
  incomes: "incomeList",
  deductions: "deductionList"
};

const placeholders = {
  incomes: "Contoh: Tunjangan makan",
  deductions: "Contoh: BPJS Kesehatan"
};

const bindingCache = new Map();

const randomId = () => (crypto?.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(16).slice(2)}${Date.now()}`);

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};

const formatCurrency = (value) => {
  const amount = toNumber(value);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
};

const formatPeriod = (value) => {
  if (!value) return "—";
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return "—";
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(date);
};

const getBindNodes = (name) => {
  if (!bindingCache.has(name)) {
    bindingCache.set(name, $$(`[data-bind="${name}"]`));
  }
  return bindingCache.get(name);
};

const updateBinding = (name, value, fallback = "—") => {
  const nodes = getBindNodes(name);
  const text = value === undefined || value === null || value === "" ? fallback : value;
  nodes.forEach((node) => {
    node.textContent = text;
  });
};

const createComponentData = (payload = {}) => ({
  id: payload.id || randomId(),
  label: typeof payload.label === "string" ? payload.label : (payload.label ?? "").toString(),
  amount: toNumber(payload.amount)
});

const renderComponentList = (type) => {
  const listEl = $("#" + listMap[type]);
  if (!listEl) return;
  listEl.innerHTML = "";

  const items = state[type];
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Belum ada data";
    listEl.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "component-row";

    const hasLabel = (item.label || "").trim().length > 0;

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = placeholders[type];
    nameInput.value = item.label;
    nameInput.addEventListener("input", (event) => {
      item.label = event.target.value;
      persistState();
      renderPreview();
    });

    const amountInput = document.createElement("input");
    amountInput.type = "number";
    amountInput.inputMode = "decimal";
    amountInput.min = "0";
    amountInput.step = "1000";
    amountInput.placeholder = "0";
    amountInput.value = item.amount !== 0 ? item.amount : (hasLabel ? 0 : "");
    amountInput.addEventListener("input", (event) => {
      const { value } = event.target;
      item.amount = value === "" ? 0 : toNumber(value);
      persistState();
      renderPreview();
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-icon";
    removeBtn.setAttribute("aria-label", "Hapus baris");
    removeBtn.innerHTML = "<span aria-hidden=\"true\">&times;</span>";
    removeBtn.addEventListener("click", () => {
      if (state[type].length === 1) {
        item.label = "";
        item.amount = 0;
        renderComponentList(type);
      } else {
        state[type] = state[type].filter((entry) => entry.id !== item.id);
        renderComponentList(type);
      }
      persistState();
      renderPreview();
    });

    row.appendChild(nameInput);
    row.appendChild(amountInput);
    row.appendChild(removeBtn);
    listEl.appendChild(row);
  });
};

const getRawFormValues = () => {
  const values = {};
  FIELDS.forEach((field) => {
    const input = $("#" + field);
    if (input) {
      values[field] = input.value ?? "";
    }
  });
  return values;
};

const getFormData = () => {
  const raw = getRawFormValues();
  return {
    companyName: raw.companyName.trim(),
    companyContact: raw.companyContact.trim(),
    companyAddress: raw.companyAddress.trim(),
    employeeName: raw.employeeName.trim(),
    employeeId: raw.employeeId.trim(),
    employeeRole: raw.employeeRole.trim(),
    department: raw.department.trim(),
    bankName: raw.bankName.trim(),
    accountNumber: raw.accountNumber.trim(),
    period: raw.period,
    paymentDate: raw.paymentDate,
    baseSalary: raw.baseSalary === "" ? 0 : toNumber(raw.baseSalary),
    baseSalaryEntered: raw.baseSalary !== "",
    notes: raw.notes.trim()
  };
};

const renderPreviewTable = (targetId, rows, emptyMessage) => {
  const tbody = $("#" + targetId);
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 2;
    td.textContent = emptyMessage;
    td.className = "muted";
    td.style.textAlign = "center";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    const tdLabel = document.createElement("td");
    tdLabel.textContent = row.label;
    const tdAmount = document.createElement("td");
    tdAmount.className = "align-right";
    tdAmount.textContent = formatCurrency(row.amount);
    tr.appendChild(tdLabel);
    tr.appendChild(tdAmount);
    tbody.appendChild(tr);
  });
};

const renderPreview = () => {
  const data = getFormData();

  updateBinding("companyName", data.companyName, "Nama Perusahaan");
  updateBinding("companyContact", data.companyContact, "Kontak perusahaan");
  updateBinding("companyAddress", data.companyAddress, "Alamat perusahaan");
  updateBinding("employeeName", data.employeeName, "—");
  updateBinding("employeeId", data.employeeId, "—");
  updateBinding("employeeRole", data.employeeRole, "—");
  updateBinding("department", data.department, "—");
  updateBinding("bankName", data.bankName, "—");
  updateBinding("accountNumber", data.accountNumber, "—");
  updateBinding("periodLabel", formatPeriod(data.period), "—");
  updateBinding("paymentDate", formatDate(data.paymentDate), "—");
  updateBinding(
    "generatedAt",
    new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date()),
    "—"
  );

  const incomeRows = [];
  if (data.baseSalaryEntered) {
    incomeRows.push({ label: "Gaji Pokok", amount: data.baseSalary });
  }

  state.incomes.forEach((item) => {
    const label = (item.label || "").trim();
    const amount = toNumber(item.amount);
    if (!label && amount === 0) return;
    incomeRows.push({ label: label || "Komponen", amount });
  });

  const deductionRows = [];
  state.deductions.forEach((item) => {
    const label = (item.label || "").trim();
    const amount = toNumber(item.amount);
    if (!label && amount === 0) return;
    deductionRows.push({ label: label || "Potongan", amount });
  });

  renderPreviewTable("previewIncome", incomeRows, "Tidak ada pemasukan");
  renderPreviewTable("previewDeduction", deductionRows, "Tidak ada potongan");

  const totalIncome = incomeRows.reduce((sum, row) => sum + toNumber(row.amount), 0);
  const totalDeduction = deductionRows.reduce((sum, row) => sum + toNumber(row.amount), 0);
  const netPay = totalIncome - totalDeduction;

  updateBinding("incomeTotal", formatCurrency(totalIncome), "Rp0");
  updateBinding("deductionTotal", formatCurrency(totalDeduction), "Rp0");
  updateBinding("netPay", formatCurrency(netPay), "Rp0");
  updateBinding("notes", data.notes ? `Catatan: ${data.notes}` : "", "Catatan: —");
};

const persistState = () => {
  const payload = {
    form: getRawFormValues(),
    incomes: state.incomes,
    deductions: state.deductions
  };
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn("Gagal menyimpan ke localStorage", error);
  }
};

const restoreState = () => {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) {
    state.incomes = [createComponentData()];
    state.deductions = [createComponentData()];
    renderComponentList("incomes");
    renderComponentList("deductions");
    renderPreview();
    return;
  }

  try {
    const payload = JSON.parse(raw);
    if (payload.form && typeof payload.form === "object") {
      Object.entries(payload.form).forEach(([key, value]) => {
        const field = $("#" + key);
        if (field) {
          field.value = value ?? "";
        }
      });
    }

    state.incomes = Array.isArray(payload.incomes) && payload.incomes.length
      ? payload.incomes.map(createComponentData)
      : [createComponentData()];

    state.deductions = Array.isArray(payload.deductions) && payload.deductions.length
      ? payload.deductions.map(createComponentData)
      : [createComponentData()];
  } catch (error) {
    state.incomes = [createComponentData()];
    state.deductions = [createComponentData()];
  }

  renderComponentList("incomes");
  renderComponentList("deductions");
  renderPreview();
};

const addComponent = (type, payload = {}) => {
  state[type].push(createComponentData(payload));
  renderComponentList(type);
  renderPreview();
  persistState();
};

const resetAll = () => {
  $$("[data-sync]").forEach((input) => {
    input.value = "";
  });

  state.incomes = [createComponentData()];
  state.deductions = [createComponentData()];

  renderComponentList("incomes");
  renderComponentList("deductions");
  renderPreview();
  localStorage.removeItem(LOCAL_KEY);
};

const exportJSON = () => {
  const payload = {
    exportedAt: new Date().toISOString(),
    form: getRawFormValues(),
    incomes: state.incomes,
    deductions: state.deductions
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const rawName = payload.form.employeeName || "karyawan";
  const safeName = rawName.trim().replace(/\s+/g, "-").toLowerCase() || "karyawan";
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `slip-gaji-${safeName}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
};

const applyImportedData = (payload) => {
  if (!payload || typeof payload !== "object") {
    throw new Error("Payload tidak valid");
  }

  if (payload.form && typeof payload.form === "object") {
    Object.entries(payload.form).forEach(([key, value]) => {
      const field = $("#" + key);
      if (field) {
        field.value = value ?? "";
      }
    });
  }

  state.incomes = Array.isArray(payload.incomes) && payload.incomes.length
    ? payload.incomes.map(createComponentData)
    : [createComponentData()];

  state.deductions = Array.isArray(payload.deductions) && payload.deductions.length
    ? payload.deductions.map(createComponentData)
    : [createComponentData()];

  renderComponentList("incomes");
  renderComponentList("deductions");
  renderPreview();
  persistState();
};

const handleImportFile = (file) => {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const payload = JSON.parse(reader.result);
      applyImportedData(payload);
    } catch (error) {
      alert("File JSON tidak valid.");
      console.error("Gagal memuat file", error);
    }
  };
  reader.readAsText(file);
};

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = $("#year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  restoreState();

  const syncInputs = $$("[data-sync]");
  const syncHandler = () => {
    renderPreview();
    persistState();
  };

  syncInputs.forEach((input) => {
    input.addEventListener("input", syncHandler);
    input.addEventListener("change", syncHandler);
  });

  const btnAddIncome = $("#btnAddIncome");
  if (btnAddIncome) {
    btnAddIncome.addEventListener("click", () => addComponent("incomes"));
  }

  const btnAddDeduction = $("#btnAddDeduction");
  if (btnAddDeduction) {
    btnAddDeduction.addEventListener("click", () => addComponent("deductions"));
  }

  const btnPreview = $("#btnPreview");
  if (btnPreview) {
    btnPreview.addEventListener("click", () => {
      renderPreview();
      persistState();
    });
  }

  const btnPrint = $("#btnPrint");
  if (btnPrint) {
    btnPrint.addEventListener("click", () => window.print());
  }

  const btnReset = $("#btnReset");
  if (btnReset) {
    btnReset.addEventListener("click", () => resetAll());
  }

  const btnExport = $("#btnExport");
  if (btnExport) {
    btnExport.addEventListener("click", () => exportJSON());
  }

  const inputImport = $("#inputImport");
  if (inputImport) {
    inputImport.addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      handleImportFile(file);
      event.target.value = "";
    });
  }

  renderPreview();
});
