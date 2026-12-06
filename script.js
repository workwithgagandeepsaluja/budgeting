// Configuration & Defaults
const DEFAULT_CATEGORIES = [
    {
        key: "commute",
        label: "Commute & Connectivity",
        type: "needs",
        color: "#3b82f6",
        items: [
            { key: "metro", label: "Delhi Metro & Scooty Fuel", defaultAmount: 5000, maxAmount: 15000, frequency: "monthly" },
            { key: "wifi", label: "Broadband & Mobile", defaultAmount: 400, maxAmount: 3000, frequency: "monthly" }
        ]
    },
    {
        key: "emis",
        label: "EMIs & Household",
        type: "needs",
        color: "#22c55e",
        items: [
            { key: "emi", label: "EMI Installments", defaultAmount: 5000, maxAmount: 30000, frequency: "monthly" },
            { key: "rent", label: "Household Utility", defaultAmount: 1500, maxAmount: 10000, frequency: "monthly" }
        ]
    },
    {
        key: "lifestyle",
        label: "Lifestyle",
        type: "wants",
        color: "#eab308",
        items: [
            { key: "gym", label: "Gym Membership", defaultAmount: 1000, maxAmount: 5000, frequency: "monthly" },
            { key: "food", label: "Outings & Food", defaultAmount: 5000, maxAmount: 15000, frequency: "monthly" }
        ]
    }
];

const DEFAULT_INVESTMENTS = [
    { key: "sip", label: "SIP", icon: "📈", color: "#8b5cf6", defaultAmount: 3000, maxAmount: 50000 },
    { key: "stocks", label: "Stocks", icon: "📊", color: "#06b6d4", defaultAmount: 2000, maxAmount: 50000 },
    { key: "mutual_funds", label: "Mutual Funds", icon: "💰", color: "#f59e0b", defaultAmount: 2000, maxAmount: 50000 }
];

const GROUP_COLORS = ["#3b82f6", "#22c55e", "#eab308", "#ec4899", "#8b5cf6", "#14b8a6"];

function cloneDefaults(data) {
    return JSON.parse(JSON.stringify(data));
}

// State Management
let state = {
    month: getCurrentMonth(),
    salary: 32000,
    categories: cloneDefaults(DEFAULT_CATEGORIES),
    investmentTypes: cloneDefaults(DEFAULT_INVESTMENTS),
    values: {},
    collapsedGroups: {},
    isEditing: false
};

let saveTimer = null;

// Initialization
function init() {
    loadFromStorage();
    document.getElementById("salaryInput").value = state.salary;
    setupEventListeners();
    generateMonthOptions();
    render();
}

function loadFromStorage() {
    try {
        const saved = localStorage.getItem("budget_app_data");
        if (!saved) return;
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categories)) state.categories = parsed.categories;
        if (Array.isArray(parsed.investmentTypes)) {
            const cleanIcons = { sip: "📈", stocks: "📊", mutual_funds: "💰" };
            state.investmentTypes = parsed.investmentTypes.map(inv => ({
                ...inv,
                icon: cleanIcons[inv.key] || inv.icon || "💎"
            }));
        }
        if (parsed.values && typeof parsed.values === "object") state.values = parsed.values;
        if (typeof parsed.salary === "number") state.salary = parsed.salary;
    } catch (err) {
        console.warn("Could not read saved budget data:", err);
    }
}

function saveToStorage() {
    const data = {
        categories: state.categories,
        investmentTypes: state.investmentTypes,
        values: state.values,
        salary: state.salary
    };
    localStorage.setItem("budget_app_data", JSON.stringify(data));
    showSaveStatus();
}

function render() {
    renderCategories();
    renderInvestments();
    updateCalculations();
    updateFooter();
    syncEditModeUI();
}

// Helpers
function getCurrentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(num) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Math.round(num));
}

function getMonthlyEquivalent(val, frequency) {
    if (frequency === "yearly") return val / 12;
    if (frequency === "quarterly") return val / 3;
    return val;
}

function getSliderGradient(val, max, color) {
    const pct = max > 0 ? Math.min(100, Math.max(0, (val / max) * 100)) : 0;
    return `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #2a2a2a ${pct}%, #2a2a2a 100%)`;
}

function getVal(key, defaultVal = 0) {
    const monthData = state.values[state.month] || {};
    return monthData[key] !== undefined ? Number(monthData[key]) : defaultVal;
}

function setValLive(key, value) {
    if (!state.values[state.month]) state.values[state.month] = {};
    state.values[state.month][key] = Math.max(0, Number(value) || 0);
    updateCalculations();
    saveToStorage();
}

// Live Calculations (Updates numbers & bars smoothly without rebuilding sliders)
function updateCalculations() {
    let totalPlanned = 0;

    const catTotals = state.categories.map(cat => {
        let catSum = 0;
        cat.items.forEach(item => {
            const rawVal = getVal(item.key, item.defaultAmount);
            catSum += getMonthlyEquivalent(rawVal, item.frequency);
        });
        totalPlanned += catSum;
        return { key: cat.key, color: cat.color, sum: catSum };
    });

    // Update category header totals & percentages
    catTotals.forEach(ct => {
        const totalEl = document.querySelector(`[data-cat-total="${ct.key}"]`);
        const pctEl = document.querySelector(`[data-cat-pct="${ct.key}"]`);
        if (totalEl) totalEl.innerText = formatCurrency(ct.sum);
        if (pctEl) pctEl.innerText = totalPlanned > 0 ? `${((ct.sum / totalPlanned) * 100).toFixed(0)}%` : "0%";
    });

    // Update Expense Breakdown Bar
    const expenseBar = document.getElementById("expenseBar");
    expenseBar.innerHTML = "";
    catTotals.forEach(ct => {
        if (totalPlanned <= 0 || ct.sum <= 0) return;
        const pct = (ct.sum / totalPlanned) * 100;
        const segment = document.createElement("div");
        segment.className = "bar-segment";
        segment.style.width = `${pct}%`;
        segment.style.backgroundColor = ct.color;
        expenseBar.appendChild(segment);
    });

    // Update Investments Totals, Bar & Legend
    let totalInv = 0;
    const invTotals = state.investmentTypes.map(inv => {
        const val = getVal(inv.key, inv.defaultAmount);
        totalInv += val;
        return { ...inv, val };
    });

    const invBar = document.getElementById("investmentBar");
    const invLegend = document.getElementById("invLegend");
    invBar.innerHTML = "";
    invLegend.innerHTML = "";

    invTotals.forEach(inv => {
        const pct = totalInv > 0 ? (inv.val / totalInv) * 100 : 0;
        if (pct > 0) {
            const segment = document.createElement("div");
            segment.className = "bar-segment";
            segment.style.width = `${pct}%`;
            segment.style.backgroundColor = inv.color;
            invBar.appendChild(segment);
        }

        const legendItem = document.createElement("span");
        legendItem.className = "legend-item";
        legendItem.innerHTML = `<span class="legend-dot" style="background:${inv.color}"></span>${inv.label} (${pct.toFixed(0)}%)`;
        invLegend.appendChild(legendItem);
    });

    // Update Summary Cards
    const surplus = state.salary - totalPlanned;
    const rate = state.salary > 0 ? (totalInv / state.salary) * 100 : 0;
    const unallocated = surplus - totalInv;

    document.getElementById("totalPlanned").innerText = formatCurrency(totalPlanned);
    const surplusEl = document.getElementById("monthlySurplus");
    surplusEl.innerText = formatCurrency(surplus);
    surplusEl.style.color = surplus >= 0 ? "var(--text-primary)" : "var(--accent-red)";

    const rateEl = document.getElementById("savingsRate");
    rateEl.innerText = `${rate.toFixed(0)}%`;
    rateEl.style.color = rate >= 20 ? "var(--accent-green)" : (rate >= 10 ? "var(--accent-yellow)" : "var(--accent-red)");

    document.getElementById("totalInvestedSub").innerText = `${formatCurrency(totalInv)} invested`;
    document.getElementById("totalInvestedText").innerText = formatCurrency(totalInv);

    const unallocatedEl = document.getElementById("unallocatedText");
    unallocatedEl.innerText = formatCurrency(unallocated);
    unallocatedEl.style.color = unallocated >= 0 ? "var(--accent-green)" : "var(--accent-red)";
}

// Structural Rendering
function renderCategories() {
    const container = document.getElementById("categoriesContainer");
    container.innerHTML = "";
    const template = document.getElementById("categoryTemplate");

    state.categories.forEach((cat, idx) => {
        const clone = template.content.cloneNode(true);
        const group = clone.querySelector(".category-group");
        group.style.animationDelay = `${Math.min(idx * 60, 300)}ms`;

        const dot = clone.querySelector(".dot");
        const name = clone.querySelector(".cat-name");
        const pct = clone.querySelector(".cat-pct");
        const totalText = clone.querySelector(".cat-total");
        const itemsGrid = clone.querySelector(".items-grid");
        const accordion = clone.querySelector(".category-accordion");
        const toggleIcon = clone.querySelector(".toggle-cat");
        const deleteGroupBtn = clone.querySelector(".btn-delete-group");
        const addItemBtn = clone.querySelector(".btn-add-item");

        dot.style.backgroundColor = cat.color;
        name.innerText = cat.label;
        pct.setAttribute("data-cat-pct", cat.key);
        totalText.setAttribute("data-cat-total", cat.key);

        const isCollapsed = Boolean(state.collapsedGroups[cat.key]);
        if (isCollapsed) {
            accordion.classList.add("collapsed");
        } else {
            toggleIcon.classList.add("rotated");
        }

        cat.items.forEach(item => {
            const val = getVal(item.key, item.defaultAmount);
            const effectiveMax = Math.max(item.maxAmount, val);
            const itemRow = document.createElement("div");
            itemRow.className = "item-row";

            const freqBadge = item.frequency !== "monthly" ? `<span class="freq-tag">${item.frequency}</span>` : "";
            const moEquivText = item.frequency === "yearly"
                ? `~${formatCurrency(val / 12)}/mo`
                : (item.frequency === "quarterly" ? `~${formatCurrency(val / 3)}/mo` : "");

            itemRow.innerHTML = `
                <div class="item-label-row">
                    <span class="item-label">${item.label} ${freqBadge}</span>
                    <div>
                        <span class="card-sub mo-equiv">${moEquivText}</span>
                        <button class="btn-delete-item edit-only ${state.isEditing ? "" : "hidden"}" type="button" title="Delete item">×</button>
                    </div>
                </div>
                <div class="item-input-row">
                    <input type="range" min="0" max="${effectiveMax}" value="${val}" step="50" style="background: ${getSliderGradient(val, effectiveMax, cat.color)}">
                    <div class="num-input-box">
                        <span>₹</span>
                        <input type="number" min="0" step="50" value="${val}">
                    </div>
                </div>
            `;

            const slider = itemRow.querySelector('input[type="range"]');
            const numInput = itemRow.querySelector('input[type="number"]');
            const moEquivEl = itemRow.querySelector(".mo-equiv");

            const syncItemUI = (newVal) => {
                const maxNow = Math.max(item.maxAmount, newVal);
                slider.max = maxNow;
                slider.value = newVal;
                slider.style.background = getSliderGradient(newVal, maxNow, cat.color);
                numInput.value = newVal;
                if (item.frequency === "yearly") moEquivEl.innerText = `~${formatCurrency(newVal / 12)}/mo`;
                if (item.frequency === "quarterly") moEquivEl.innerText = `~${formatCurrency(newVal / 3)}/mo`;
                setValLive(item.key, newVal);
            };

            slider.addEventListener("input", (e) => {
                syncItemUI(parseInt(e.target.value, 10) || 0);
            });

            numInput.addEventListener("input", (e) => {
                syncItemUI(Math.max(0, parseInt(e.target.value, 10) || 0));
            });

            itemRow.querySelector(".btn-delete-item").addEventListener("click", () => {
                cat.items = cat.items.filter(i => i.key !== item.key);
                saveToStorage();
                render();
            });

            itemsGrid.appendChild(itemRow);
        });

        // Accordion Toggle
        clone.querySelector(".category-header").addEventListener("click", (e) => {
            if (e.target.closest(".btn-delete-group")) return;
            const nowCollapsed = accordion.classList.toggle("collapsed");
            toggleIcon.classList.toggle("rotated", !nowCollapsed);
            state.collapsedGroups[cat.key] = nowCollapsed;
        });

        // Edit Mode Actions
        deleteGroupBtn.addEventListener("click", () => {
            state.categories = state.categories.filter(c => c.key !== cat.key);
            saveToStorage();
            render();
        });

        addItemBtn.addEventListener("click", () => {
            const label = prompt(`New item name in "${cat.label}":`);
            if (!label || !label.trim()) return;
            const maxInput = parseInt(prompt("Maximum slider amount (₹):", "10000"), 10);
            const maxAmount = Number.isFinite(maxInput) && maxInput > 0 ? maxInput : 10000;
            cat.items.push({
                key: `${cat.key}_${Date.now()}`,
                label: label.trim(),
                defaultAmount: 0,
                maxAmount,
                frequency: "monthly"
            });
            saveToStorage();
            render();
        });

        container.appendChild(clone);
    });
}

function renderInvestments() {
    const list = document.getElementById("investmentList");
    list.innerHTML = "";

    state.investmentTypes.forEach(inv => {
        const val = getVal(inv.key, inv.defaultAmount);
        const effectiveMax = Math.max(inv.maxAmount, val);
        const item = document.createElement("div");
        item.className = "inv-item";

        item.innerHTML = `
            <div class="flex-between" style="margin-bottom: 0.45rem">
                <div style="font-size: 0.875rem; display: flex; align-items: center; gap: 0.4rem;">
                    <span>${inv.icon}</span> ${inv.label}
                </div>
                <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <div class="num-input-box">
                        <span>₹</span>
                        <input type="number" min="0" step="100" value="${val}">
                    </div>
                    <button class="btn-delete-item edit-only ${state.isEditing ? "" : "hidden"}" type="button" title="Delete investment">×</button>
                </div>
            </div>
            <input type="range" min="0" max="${effectiveMax}" value="${val}" step="100" style="background: ${getSliderGradient(val, effectiveMax, inv.color)}">
        `;

        const slider = item.querySelector('input[type="range"]');
        const numInput = item.querySelector('input[type="number"]');

        const syncInvUI = (newVal) => {
            const maxNow = Math.max(inv.maxAmount, newVal);
            slider.max = maxNow;
            slider.value = newVal;
            slider.style.background = getSliderGradient(newVal, maxNow, inv.color);
            numInput.value = newVal;
            setValLive(inv.key, newVal);
        };

        slider.addEventListener("input", (e) => {
            syncInvUI(parseInt(e.target.value, 10) || 0);
        });

        numInput.addEventListener("input", (e) => {
            syncInvUI(Math.max(0, parseInt(e.target.value, 10) || 0));
        });

        item.querySelector(".btn-delete-item").addEventListener("click", () => {
            state.investmentTypes = state.investmentTypes.filter(i => i.key !== inv.key);
            saveToStorage();
            render();
        });

        list.appendChild(item);
    });
}

function syncEditModeUI() {
    const editBtn = document.getElementById("editLayoutBtn");
    editBtn.classList.toggle("active", state.isEditing);
    editBtn.innerText = state.isEditing ? "Done Editing" : "Edit Categories";

    document.querySelectorAll(".btn-delete-group, .btn-add-item, .edit-only").forEach(el => {
        el.classList.toggle("hidden", !state.isEditing);
    });
    document.getElementById("addCategoryBtn").classList.toggle("hidden", !state.isEditing);
}

// Event Listeners
function setupEventListeners() {
    document.getElementById("salaryInput").addEventListener("input", (e) => {
        state.salary = Math.max(0, parseInt(e.target.value, 10) || 0);
        updateCalculations();
        saveToStorage();
    });

    document.getElementById("monthSelect").addEventListener("change", (e) => {
        state.month = e.target.value;
        render();
    });

    const invWrapper = document.getElementById("investmentsWrapper");
    const invToggleBtn = document.getElementById("toggleInvsBtn");
    invToggleBtn.classList.add("rotated");

    document.getElementById("investmentsHeader").addEventListener("click", () => {
        const collapsed = invWrapper.classList.toggle("collapsed");
        invToggleBtn.classList.toggle("rotated", !collapsed);
    });

    document.getElementById("editLayoutBtn").addEventListener("click", () => {
        state.isEditing = !state.isEditing;
        syncEditModeUI();
    });

    document.getElementById("addCategoryBtn").addEventListener("click", () => {
        const label = prompt("New category group name (e.g., Personal Care):");
        if (!label || !label.trim()) return;
        const color = GROUP_COLORS[state.categories.length % GROUP_COLORS.length];
        state.categories.push({
            key: `cat_${Date.now()}`,
            label: label.trim(),
            type: "wants",
            color,
            items: []
        });
        saveToStorage();
        render();
    });

    document.getElementById("addInvBtn").addEventListener("click", () => {
        const label = prompt("New investment or saving type (e.g., FD, Liquid Fund):");
        if (!label || !label.trim()) return;
        const color = GROUP_COLORS[(state.investmentTypes.length + 2) % GROUP_COLORS.length];
        state.investmentTypes.push({
            key: `inv_${Date.now()}`,
            label: label.trim(),
            icon: "💎",
            color,
            defaultAmount: 0,
            maxAmount: 50000
        });
        saveToStorage();
        render();
    });
}

function generateMonthOptions() {
    const select = document.getElementById("monthSelect");
    const now = new Date();
    for (let i = -6; i <= 6; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const opt = document.createElement("option");
        opt.value = val;
        opt.innerText = d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
        if (val === state.month) opt.selected = true;
        select.appendChild(opt);
    }
}

function showSaveStatus() {
    const status = document.getElementById("saveStatus");
    status.innerText = "Saved";
    status.classList.add("visible");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        status.classList.remove("visible");
    }, 1400);
}

function updateFooter() {
    const [year, month] = state.month.split("-").map(Number);
    const d = new Date(year, month - 1, 1);
    document.getElementById("footerDate").innerText = d.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });
}

// Start App
init();
