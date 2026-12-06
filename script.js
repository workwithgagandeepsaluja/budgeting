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
    { key: "mutual_funds", label: "Mutual Funds", icon: "🏦", color: "#f59e0b", defaultAmount: 2000, maxAmount: 50000 }
];

// State Management
let state = {
    month: getCurrentMonth(),
    salary: 32000,
    categories: [...DEFAULT_CATEGORIES],
    investmentTypes: [...DEFAULT_INVESTMENTS],
    values: {}, // Store values as { "month": { "itemKey": value } }
    isEditing: false
};

// Initialization
function init() {
    loadFromStorage();
    setupEventListeners();
    generateMonthOptions();
    render();
}

function loadFromStorage() {
    const saved = localStorage.getItem("budget_app_data");
    if (saved) {
        const parsed = JSON.parse(saved);
        state.categories = parsed.categories || state.categories;
        state.investmentTypes = parsed.investmentTypes || state.investmentTypes;
        state.values = parsed.values || {};
        state.salary = parsed.salary || 32000;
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
    renderSummary();
    renderExpenseBar();
    renderCategories();
    renderInvestments();
    updateFooter();
}

// Helpers
function getCurrentMonth() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(num) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(num);
}

function getVal(key, defaultVal = 0) {
    const monthData = state.values[state.month] || {};
    return monthData[key] !== undefined ? monthData[key] : defaultVal;
}

function setVal(key, value) {
    if (!state.values[state.month]) state.values[state.month] = {};
    state.values[state.month][key] = value;
    saveToStorage();
    render();
}

// Rendering Logic
function renderSummary() {
    let totalPlanned = 0;
    state.categories.forEach(cat => {
        cat.items.forEach(item => {
            let val = getVal(item.key, item.defaultAmount);
            if (item.frequency === "yearly") val /= 12;
            if (item.frequency === "quarterly") val /= 3;
            totalPlanned += val;
        });
    });

    let totalInv = 0;
    state.investmentTypes.forEach(inv => {
        totalInv += getVal(inv.key, inv.defaultAmount);
    });

    const surplus = state.salary - totalPlanned;
    const rate = state.salary > 0 ? (totalInv / state.salary) * 100 : 0;

    document.getElementById("totalPlanned").innerText = formatCurrency(totalPlanned);
    document.getElementById("monthlySurplus").innerText = formatCurrency(surplus);
    document.getElementById("monthlySurplus").style.color = surplus >= 0 ? "white" : "var(--accent-red)";
    document.getElementById("savingsRate").innerText = `${rate.toFixed(0)}%`;
    document.getElementById("savingsRate").style.color = rate >= 20 ? "var(--accent-green)" : (rate >= 10 ? "var(--accent-yellow)" : "var(--accent-red)");
    document.getElementById("totalInvestedSub").innerText = `${formatCurrency(totalInv)} invested`;
    
    // Investment Section UI
    document.getElementById("totalInvestedText").innerText = formatCurrency(totalInv);
    const unallocated = surplus - totalInv;
    document.getElementById("unallocatedText").innerText = formatCurrency(unallocated);
    document.getElementById("unallocatedText").style.color = unallocated >= 0 ? "var(--accent-green)" : "var(--accent-red)";
}

function renderExpenseBar() {
    const bar = document.getElementById("expenseBar");
    bar.innerHTML = "";
    
    let total = 0;
    const catTotals = state.categories.map(cat => {
        let catSum = 0;
        cat.items.forEach(item => {
            let val = getVal(item.key, item.defaultAmount);
            if (item.frequency === "yearly") val /= 12;
            if (item.frequency === "quarterly") val /= 3;
            catSum += val;
        });
        total += catSum;
        return { color: cat.color, sum: catSum };
    });

    catTotals.forEach(ct => {
        if (total === 0) return;
        const pct = (ct.sum / total) * 100;
        if (pct === 0) return;
        const segment = document.createElement("div");
        segment.className = "bar-segment";
        segment.style.width = `${pct}%`;
        segment.style.backgroundColor = ct.color;
        bar.appendChild(segment);
    });
}

function renderCategories() {
    const container = document.getElementById("categoriesContainer");
    container.innerHTML = "";
    const template = document.getElementById("categoryTemplate");

    let totalAll = 0;
    const processedCats = state.categories.map(cat => {
        let sum = 0;
        cat.items.forEach(i => {
            let v = getVal(i.key, i.defaultAmount);
            if (i.frequency === "yearly") v /= 12;
            if (i.frequency === "quarterly") v /= 3;
            sum += v;
        });
        totalAll += sum;
        return { ...cat, sum };
    });

    processedCats.forEach(cat => {
        const clone = template.content.cloneNode(true);
        const group = clone.querySelector(".category-group");
        const dot = clone.querySelector(".dot");
        const name = clone.querySelector(".cat-name");
        const pct = clone.querySelector(".cat-pct");
        const totalText = clone.querySelector(".cat-total");
        const itemsGrid = clone.querySelector(".items-grid");

        dot.style.backgroundColor = cat.color;
        name.innerText = cat.label;
        totalText.innerText = formatCurrency(cat.sum);
        pct.innerText = totalAll > 0 ? `${((cat.sum / totalAll) * 100).toFixed(0)}%` : "0%";

        cat.items.forEach(item => {
            const val = getVal(item.key, item.defaultAmount);
            const itemRow = document.createElement("div");
            itemRow.className = "item-row";
            
            let freqBadge = item.frequency !== "monthly" ? `<span class="freq-tag">${item.frequency}</span>` : "";
            let moEquiv = "";
            if (item.frequency === "yearly") moEquiv = `<span class="card-sub">~${formatCurrency(val/12)}/mo</span>`;
            if (item.frequency === "quarterly") moEquiv = `<span class="card-sub">~${formatCurrency(val/3)}/mo</span>`;

            itemRow.innerHTML = `
                <div class="item-label-row">
                    <span class="item-label">${item.label} ${freqBadge}</span>
                    ${moEquiv}
                </div>
                <div class="item-input-row">
                    <input type="range" min="0" max="${item.maxAmount}" value="${val}" step="50" style="background: linear-gradient(to right, ${cat.color} 0%, ${cat.color} ${(val/item.maxAmount)*100}%, #2a2a2a ${(val/item.maxAmount)*100}%)">
                    <div class="num-input-box">
                        <span>₹</span>
                        <input type="number" value="${val}">
                    </div>
                </div>
            `;

            const slider = itemRow.querySelector('input[type="range"]');
            const numInput = itemRow.querySelector('input[type="number"]');

            slider.addEventListener("input", (e) => setVal(item.key, parseInt(e.target.value)));
            numInput.addEventListener("change", (e) => setVal(item.key, parseInt(e.target.value)));

            itemsGrid.appendChild(itemRow);
        });

        // Toggle functionality
        clone.querySelector(".category-header").addEventListener("click", () => {
            clone.querySelector(".category-items").classList.toggle("hidden");
            clone.querySelector(".toggle-cat").style.transform = clone.querySelector(".category-items").classList.contains("hidden") ? "" : "rotate(180deg)";
        });

        container.appendChild(clone);
    });
}

function renderInvestments() {
    const list = document.getElementById("investmentList");
    const bar = document.getElementById("investmentBar");
    const legend = document.getElementById("invLegend");
    list.innerHTML = "";
    bar.innerHTML = "";
    legend.innerHTML = "";

    let total = 0;
    state.investmentTypes.forEach(inv => total += getVal(inv.key, inv.defaultAmount));

    state.investmentTypes.forEach(inv => {
        const val = getVal(inv.key, inv.defaultAmount);
        const item = document.createElement("div");
        item.className = "inv-item";
        item.innerHTML = `
            <div class="flex-between" style="margin-bottom: 0.5rem">
                <div style="font-size: 0.875rem"><span>${inv.icon}</span> ${inv.label}</div>
                <div class="num-input-box">
                    <span>₹</span>
                    <input type="number" value="${val}">
                </div>
            </div>
            <input type="range" min="0" max="${inv.maxAmount}" value="${val}" step="100" style="background: linear-gradient(to right, ${inv.color} 0%, ${inv.color} ${(val/inv.maxAmount)*100}%, #2a2a2a ${(val/inv.maxAmount)*100}%)">
        `;
        
        item.querySelector('input[type="range"]').addEventListener("input", (e) => setVal(inv.key, parseInt(e.target.value)));
        item.querySelector('input[type="number"]').addEventListener("change", (e) => setVal(inv.key, parseInt(e.target.value)));
        list.appendChild(item);

        if (total > 0 && val > 0) {
            const pct = (val / total) * 100;
            const segment = document.createElement("div");
            segment.className = "bar-segment";
            segment.style.width = `${pct}%`;
            segment.style.backgroundColor = inv.color;
            bar.appendChild(segment);
        }
    });
}

// Event Listeners
function setupEventListeners() {
    document.getElementById("salaryInput").addEventListener("change", (e) => {
        state.salary = parseInt(e.target.value) || 0;
        saveToStorage();
        render();
    });

    document.getElementById("monthSelect").addEventListener("change", (e) => {
        state.month = e.target.value;
        render();
    });

    document.getElementById("toggleInvsBtn").addEventListener("click", () => {
        const content = document.getElementById("investmentsContent");
        content.classList.toggle("hidden");
        document.getElementById("toggleInvsBtn").style.transform = content.classList.contains("hidden") ? "" : "rotate(180deg)";
    });

    document.getElementById("editLayoutBtn").addEventListener("click", () => {
        state.isEditing = !state.isEditing;
        document.getElementById("editLayoutBtn").classList.toggle("active");
        document.getElementById("editLayoutBtn").innerText = state.isEditing ? "Done Editing" : "Edit Categories";
        // In a real app, I'd show/hide delete buttons here
        alert("Edit mode toggled! In this simple HTML version, you can modify names in the code. For a full dynamic editor, more JS is needed.");
    });
}

function generateMonthOptions() {
    const select = document.getElementById("monthSelect");
    const now = new Date();
    for (let i = -6; i <= 6; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() + i);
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
    status.innerText = "Saving...";
    status.style.opacity = "1";
    setTimeout(() => {
        status.innerText = "Saved";
        setTimeout(() => status.style.opacity = "0.5", 1000);
    }, 500);
}

function updateFooter() {
    const d = new Date(state.month + "-01");
    document.getElementById("footerDate").innerText = d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

// Start App
init();
