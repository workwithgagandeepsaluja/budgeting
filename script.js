// Track 1: Stable In-Hand Pay Categories (Needs + Wants)
const DEFAULT_CATEGORIES = [
    {
        key: "commute",
        label: "Commute & Connectivity",
        type: "needs",
        color: "#3b82f6",
        items: [
            { key: "metro", label: "Public Transport + Scooty Fuel", defaultAmount: 5000, maxAmount: 15000, frequency: "monthly" },
            { key: "scooty_maint", label: "Scooty Service & Insurance", defaultAmount: 500, maxAmount: 3000, frequency: "monthly" },
            { key: "wifi", label: "Internet (Broadband / Mobile)", defaultAmount: 400, maxAmount: 3000, frequency: "monthly" }
        ]
    },
    {
        key: "personal_needs",
        label: "Household, Wardrobe & Nutrition",
        type: "needs",
        color: "#22c55e",
        items: [
            { key: "wardrobe", label: "Wardrobe, Grooming & Care", defaultAmount: 1250, maxAmount: 6000, frequency: "monthly" },
            { key: "utilities", label: "Household Utilities", defaultAmount: 1200, maxAmount: 8000, frequency: "monthly" },
            { key: "protein_ins", label: "Insurance & Protein Powder", defaultAmount: 1000, maxAmount: 5000, frequency: "monthly" }
        ]
    },
    {
        key: "lifestyle",
        label: "Wants & Lifestyle",
        type: "wants",
        color: "#eab308",
        items: [
            { key: "food", label: "Street Food", defaultAmount: 6000, maxAmount: 15000, frequency: "monthly" },
            { key: "occasional", label: "Occasional & Weekend", defaultAmount: 1700, maxAmount: 10000, frequency: "monthly" },
            { key: "gym", label: "Gym / Sports Club", defaultAmount: 1000, maxAmount: 5000, frequency: "monthly" }
        ]
    }
];

// Track 1: Core Investments (Funded by Stable Pay)
const DEFAULT_INVESTMENTS = [
    { key: "sip", label: "SIP", icon: "📈", color: "#8b5cf6", defaultAmount: 2000, maxAmount: 30000 },
    { key: "emergency", label: "Emergency Liquid Savings", icon: "🛡️", color: "#06b6d4", defaultAmount: 2000, maxAmount: 30000 }
];

// Track 2: Milestone & Future Goals (Funded by Sales Incentives)
const DEFAULT_INCENTIVE_GOALS = [
    { key: "iphone", label: "iPhone Upgrade", icon: "📱", color: "#3b82f6", defaultAmount: 4000, maxAmount: 30000, targetAmount: 65000 },
    { key: "smile_pro", label: "SMILE Pro Eye Surgery", icon: "👁️", color: "#10b981", defaultAmount: 9300, maxAmount: 40000, targetAmount: 150000 },
    { key: "mba_business", label: "Master's / MBA & Business", icon: "🎓", color: "#f59e0b", defaultAmount: 5200, maxAmount: 50000, targetAmount: 400000 }
];

const GROUP_COLORS = ["#3b82f6", "#22c55e", "#eab308", "#ec4899", "#8b5cf6", "#14b8a6"];
const STORAGE_KEY = "budget_app_dual_v1";

function cloneDefaults(data) {
    return JSON.parse(JSON.stringify(data));
}

// State Management
let state = {
    month: getCurrentMonth(),
    defaultSalary: 25000,
    defaultIncentive: 18500,
    salaries: {},
    incentives: {},
    categories: cloneDefaults(DEFAULT_CATEGORIES),
    investmentTypes: cloneDefaults(DEFAULT_INVESTMENTS),
    incentiveGoals: cloneDefaults(DEFAULT_INCENTIVE_GOALS),
    values: {},
    collapsedGroups: {},
    isEditing: false
};

let saveTimer = null;

// Initialization
function init() {
    loadFromStorage();
    syncIncomeInputs();
    setupEventListeners();
    generateMonthOptions();
    render();
}

function loadFromStorage() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categories)) state.categories = parsed.categories;
        if (Array.isArray(parsed.investmentTypes)) state.investmentTypes = parsed.investmentTypes;
        if (Array.isArray(parsed.incentiveGoals)) state.incentiveGoals = parsed.incentiveGoals;
        if (parsed.values && typeof parsed.values === "object") state.values = parsed.values;
        if (parsed.salaries && typeof parsed.salaries === "object") state.salaries = parsed.salaries;
        if (parsed.incentives && typeof parsed.incentives === "object") state.incentives = parsed.incentives;
        if (typeof parsed.defaultSalary === "number") state.defaultSalary = parsed.defaultSalary;
        if (typeof parsed.defaultIncentive === "number") state.defaultIncentive = parsed.defaultIncentive;
    } catch (err) {
        console.warn("Could not read saved budget data:", err);
    }
}

function saveToStorage() {
    const data = {
        defaultSalary: state.defaultSalary,
        defaultIncentive: state.defaultIncentive,
        salaries: state.salaries,
        incentives: state.incentives,
        categories: state.categories,
        investmentTypes: state.investmentTypes,
        incentiveGoals: state.incentiveGoals,
        values: state.values
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    showSaveStatus();
}

function getMonthSalary() {
    return state.salaries[state.month] !== undefined ? state.salaries[state.month] : state.defaultSalary;
}

function getMonthIncentive() {
    return state.incentives[state.month] !== undefined ? state.incentives[state.month] : state.defaultIncentive;
}

function syncIncomeInputs() {
    document.getElementById("salaryInput").value = getMonthSalary();
    document.getElementById("incentiveInput").value = getMonthIncentive();
}

function render() {
    renderCategories();
    renderPoolList("investmentList", state.investmentTypes, false);
    renderPoolList("goalsList", state.incentiveGoals, true);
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

function getGoalEtaText(goal, monthlyVal) {
    if (!goal.targetAmount || goal.targetAmount <= 0) return "";
    if (monthlyVal <= 0) return `Target ${formatCurrency(goal.targetAmount)}`;
    const months = Math.ceil(goal.targetAmount / monthlyVal);
    return `Target ${formatCurrency(goal.targetAmount)} · ~${months} mo`;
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

// Live Calculations
function updateCalculations() {
    const salary = getMonthSalary();
    const incentive = getMonthIncentive();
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

    // Update Track 1 Expense Breakdown Bar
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

    const baseUtilPct = salary > 0 ? (totalPlanned / salary) * 100 : 0;
    document.getElementById("baseUtilizationText").innerText = `${baseUtilPct.toFixed(0)}% of base salary`;

    // Track 1: Core Investments
    let totalInv = 0;
    const invItems = state.investmentTypes.map(inv => {
        const val = getVal(inv.key, inv.defaultAmount);
        totalInv += val;
        return { ...inv, val };
    });
    renderMiniBarAndLegend("investmentBar", "invLegend", invItems, totalInv);

    // Track 2: Incentive Goals
    let totalGoals = 0;
    const goalItems = state.incentiveGoals.map(goal => {
        const val = getVal(goal.key, goal.defaultAmount);
        totalGoals += val;
        return { ...goal, val };
    });
    renderMiniBarAndLegend("goalsBar", "goalsLegend", goalItems, totalGoals);

    // Summary Card 1: Base Expenses & Surplus
    const baseSurplus = salary - totalPlanned;
    document.getElementById("totalPlanned").innerText = formatCurrency(totalPlanned);
    const baseSurplusSub = document.getElementById("baseSurplusSub");
    baseSurplusSub.innerText = `${formatCurrency(baseSurplus)} before SIPs`;
    baseSurplusSub.style.color = baseSurplus >= 0 ? "#6b7280" : "var(--accent-red)";

    // Summary Card 2: Core Savings Rate (from Base Pay)
    const coreRate = salary > 0 ? (totalInv / salary) * 100 : 0;
    const rateEl = document.getElementById("savingsRate");
    rateEl.innerText = `${coreRate.toFixed(0)}%`;
    rateEl.style.color = coreRate >= 16 ? "var(--accent-green)" : (coreRate >= 10 ? "var(--accent-yellow)" : "var(--accent-red)");
    document.getElementById("totalInvestedSub").innerText = `${formatCurrency(totalInv)} invested`;

    const unallocatedBase = baseSurplus - totalInv;
    document.getElementById("totalInvestedText").innerText = formatCurrency(totalInv);
    const unallocatedEl = document.getElementById("unallocatedText");
    unallocatedEl.innerText = formatCurrency(unallocatedBase);
    unallocatedEl.style.color = unallocatedBase >= 0 ? "var(--accent-green)" : "var(--accent-red)";

    // Summary Card 3: Incentive Pool
    const unallocatedIncentive = incentive - totalGoals;
    document.getElementById("incentiveAllocated").innerText = formatCurrency(totalGoals);
    const incSub = document.getElementById("incentiveSurplusSub");
    incSub.innerText = `${formatCurrency(unallocatedIncentive)} unallocated`;
    incSub.style.color = unallocatedIncentive >= 0 ? "#6b7280" : "var(--accent-red)";

    document.getElementById("totalGoalsText").innerText = formatCurrency(totalGoals);
    const unallocGoalsEl = document.getElementById("unallocatedGoalsText");
    unallocGoalsEl.innerText = formatCurrency(unallocatedIncentive);
    unallocGoalsEl.style.color = unallocatedIncentive >= 0 ? "var(--accent-green)" : "var(--accent-red)";
}

function renderMiniBarAndLegend(barId, legendId, items, total) {
    const bar = document.getElementById(barId);
    const legend = document.getElementById(legendId);
    bar.innerHTML = "";
    legend.innerHTML = "";

    items.forEach(item => {
        const pct = total > 0 ? (item.val / total) * 100 : 0;
        if (pct > 0) {
            const segment = document.createElement("div");
            segment.className = "bar-segment";
            segment.style.width = `${pct}%`;
            segment.style.backgroundColor = item.color;
            bar.appendChild(segment);
        }

        const legendItem = document.createElement("span");
        legendItem.className = "legend-item";
        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.backgroundColor = item.color;
        legendItem.appendChild(dot);
        legendItem.appendChild(document.createTextNode(`${item.label} (${pct.toFixed(0)}%)`));
        legend.appendChild(legendItem);
    });
}

// Structural Rendering
function renderCategories() {
    const container = document.getElementById("categoriesContainer");
    container.innerHTML = "";
    const template = document.getElementById("categoryTemplate");

    state.categories.forEach((cat, idx) => {
        const clone = template.content.cloneNode(true);
        const group = clone.querySelector(".category-group");
        group.style.animationDelay = `${Math.min(idx * 50, 250)}ms`;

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
        name.textContent = cat.label;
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
                    <span class="item-label"><span class="safe-label"></span> ${freqBadge}</span>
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

            itemRow.querySelector(".safe-label").textContent = item.label;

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

            slider.addEventListener("input", (e) => syncItemUI(parseInt(e.target.value, 10) || 0));
            numInput.addEventListener("input", (e) => syncItemUI(Math.max(0, parseInt(e.target.value, 10) || 0)));

            itemRow.querySelector(".btn-delete-item").addEventListener("click", () => {
                cat.items = cat.items.filter(i => i.key !== item.key);
                saveToStorage();
                render();
            });

            itemsGrid.appendChild(itemRow);
        });

        clone.querySelector(".category-header").addEventListener("click", (e) => {
            if (e.target.closest(".btn-delete-group")) return;
            const nowCollapsed = accordion.classList.toggle("collapsed");
            toggleIcon.classList.toggle("rotated", !nowCollapsed);
            state.collapsedGroups[cat.key] = nowCollapsed;
        });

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

function renderPoolList(listId, poolArray, hasTargetEta) {
    const list = document.getElementById(listId);
    list.innerHTML = "";

    poolArray.forEach(entry => {
        const val = getVal(entry.key, entry.defaultAmount);
        const effectiveMax = Math.max(entry.maxAmount, val);
        const item = document.createElement("div");
        item.className = "inv-item";

        const etaHtml = hasTargetEta && entry.targetAmount
            ? `<span class="goal-eta">${getGoalEtaText(entry, val)}</span>`
            : "";

        item.innerHTML = `
            <div class="flex-between" style="margin-bottom: 0.45rem">
                <div style="font-size: 0.86rem; display: flex; align-items: center; flex-wrap: wrap; gap: 0.4rem;">
                    <span>${entry.icon}</span>
                    <span class="safe-entry-label"></span>
                    ${etaHtml}
                </div>
                <div style="display: flex; align-items: center; gap: 0.4rem;">
                    <div class="num-input-box">
                        <span>₹</span>
                        <input type="number" min="0" step="100" value="${val}">
                    </div>
                    <button class="btn-delete-item edit-only ${state.isEditing ? "" : "hidden"}" type="button" title="Delete entry">×</button>
                </div>
            </div>
            <input type="range" min="0" max="${effectiveMax}" value="${val}" step="100" style="background: ${getSliderGradient(val, effectiveMax, entry.color)}">
        `;

        item.querySelector(".safe-entry-label").textContent = entry.label;

        const slider = item.querySelector('input[type="range"]');
        const numInput = item.querySelector('input[type="number"]');
        const etaEl = item.querySelector(".goal-eta");

        const syncEntryUI = (newVal) => {
            const maxNow = Math.max(entry.maxAmount, newVal);
            slider.max = maxNow;
            slider.value = newVal;
            slider.style.background = getSliderGradient(newVal, maxNow, entry.color);
            numInput.value = newVal;
            if (etaEl) etaEl.textContent = getGoalEtaText(entry, newVal);
            setValLive(entry.key, newVal);
        };

        slider.addEventListener("input", (e) => syncEntryUI(parseInt(e.target.value, 10) || 0));
        numInput.addEventListener("input", (e) => syncEntryUI(Math.max(0, parseInt(e.target.value, 10) || 0)));

        item.querySelector(".btn-delete-item").addEventListener("click", () => {
            const idx = poolArray.findIndex(i => i.key === entry.key);
            if (idx !== -1) poolArray.splice(idx, 1);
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
        const val = Math.max(0, parseInt(e.target.value, 10) || 0);
        state.salaries[state.month] = val;
        state.defaultSalary = val;
        updateCalculations();
        saveToStorage();
    });

    document.getElementById("incentiveInput").addEventListener("input", (e) => {
        const val = Math.max(0, parseInt(e.target.value, 10) || 0);
        state.incentives[state.month] = val;
        state.defaultIncentive = val;
        updateCalculations();
        saveToStorage();
    });

    document.getElementById("monthSelect").addEventListener("change", (e) => {
        state.month = e.target.value;
        syncIncomeInputs();
        render();
    });

    bindAccordionToggle("investmentsHeader", "investmentsWrapper", "toggleInvsBtn");
    bindAccordionToggle("incentiveGoalsHeader", "incentiveGoalsWrapper", "toggleGoalsBtn");

    document.getElementById("editLayoutBtn").addEventListener("click", () => {
        state.isEditing = !state.isEditing;
        syncEditModeUI();
    });

    document.getElementById("addCategoryBtn").addEventListener("click", () => {
        const label = prompt("New base-pay category group (e.g., Personal Care):");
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
        const label = prompt("New core saving/investment (e.g., Gold ETF, FD):");
        if (!label || !label.trim()) return;
        const color = GROUP_COLORS[(state.investmentTypes.length + 2) % GROUP_COLORS.length];
        state.investmentTypes.push({
            key: `inv_${Date.now()}`,
            label: label.trim(),
            icon: "💎",
            color,
            defaultAmount: 0,
            maxAmount: 30000
        });
        saveToStorage();
        render();
    });

    document.getElementById("addGoalBtn").addEventListener("click", () => {
        const label = prompt("New incentive goal (e.g., Laptop, Emergency Buffer):");
        if (!label || !label.trim()) return;
        const targetInput = parseInt(prompt("Total target amount in ₹ (leave 0 for open-ended):", "50000"), 10);
        const targetAmount = Number.isFinite(targetInput) && targetInput > 0 ? targetInput : 0;
        const color = GROUP_COLORS[(state.incentiveGoals.length + 1) % GROUP_COLORS.length];
        state.incentiveGoals.push({
            key: `goal_${Date.now()}`,
            label: label.trim(),
            icon: "🎯",
            color,
            defaultAmount: 0,
            maxAmount: 50000,
            targetAmount
        });
        saveToStorage();
        render();
    });
}

function bindAccordionToggle(headerId, wrapperId, btnId) {
    const wrapper = document.getElementById(wrapperId);
    const btn = document.getElementById(btnId);
    btn.classList.add("rotated");

    document.getElementById(headerId).addEventListener("click", () => {
        const collapsed = wrapper.classList.toggle("collapsed");
        btn.classList.toggle("rotated", !collapsed);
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
