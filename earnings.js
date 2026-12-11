"use strict";

// ==========================================
// EV AGGREGATOR - HOST EARNINGS MODULE
// ==========================================

const PAYMENT_KEY = "evAggregatorPayments";

const HISTORY_KEY = "evAggregatorSessionHistory";

const $ = id => document.getElementById(id);

// ==========================================
// LOCAL STORAGE
// ==========================================

function readStorage(key) {

    try {

        const data = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(data) ? data : [];

    } catch {

        return [];
    }
}

function money(amount) {

    return Number(amount).toLocaleString("en-IN", {

        style: "currency",

        currency: "INR"
    });
}

function validNumber(value) {

    return value !== null &&

        value !== undefined &&

        String(value).trim() !== "" &&

        Number.isFinite(Number(value)) &&

        Number(value) >= 0;
}

function selectedHost() {

    return $("hostSelect").value;
}

function dateKey(value) {

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {

        return "";
    }

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function monthKey(value) {

    return dateKey(value).slice(0, 7);
}

// ==========================================
// RETRIEVE HOST PAYMENTS
// ==========================================

function getHostPayments() {

    const seen = new Set();

    return readStorage(PAYMENT_KEY).filter(payment => {

        if (!payment) {

            return false;
        }

        const valid =

            String(payment.hostId) === selectedHost() &&

            String(payment.status).toLowerCase() === "paid" &&

            validNumber(payment.amount) &&

            validNumber(payment.energy) &&

            payment.bookingId;

        if (!valid) {

            return false;
        }

        const key = String(payment.bookingId);

        if (seen.has(key)) {

            return false;
        }

        seen.add(key);

        return true;
    });
}

// ==========================================
// COMPLETED CHARGING SESSIONS
// ==========================================

function getHostSessions() {

    const seen = new Set();

    return readStorage(HISTORY_KEY).filter(session => {

        if (!session) {

            return false;
        }

        const valid =

            String(session.hostId) === selectedHost() &&

            String(session.status).toLowerCase() ===
                "completed" &&

            session.bookingId;

        if (!valid) {

            return false;
        }

        const key = String(session.bookingId);

        if (seen.has(key)) {

            return false;
        }

        seen.add(key);

        return true;
    });
}

function getPendingSessions() {

    const paidBookings = new Set(

        getHostPayments().map(payment =>
            String(payment.bookingId)
        )
    );

    return getHostSessions().filter(session =>

        !paidBookings.has(String(session.bookingId)) &&

        validNumber(session.energyDelivered) &&

        validNumber(session.pricePerKwh)
    );
}

function sessionAmount(session) {

    return Math.round(

        Number(session.energyDelivered) *

        Number(session.pricePerKwh) * 100

    ) / 100;
}

// ==========================================
// CALCULATE EARNINGS
// ==========================================

function renderStatistics() {

    const payments = getHostPayments();

    const sessions = getHostSessions();

    const pending = getPendingSessions();

    const today = dateKey(new Date());

    const currentMonth = monthKey(new Date());

    const total = payments.reduce(

        (sum, payment) =>
            sum + Number(payment.amount),

        0
    );

    const todayTotal = payments

        .filter(payment =>
            dateKey(payment.paidAt) === today
        )

        .reduce(

            (sum, payment) =>
                sum + Number(payment.amount),

            0
        );

    const monthlyTotal = payments

        .filter(payment =>
            monthKey(payment.paidAt) === currentMonth
        )

        .reduce(

            (sum, payment) =>
                sum + Number(payment.amount),

            0
        );

    // Combine paid records and completed sessions
    // without counting the same booking twice.

    const energyRecords = new Map();

    payments.forEach(payment => {

        energyRecords.set(

            String(payment.bookingId),

            Number(payment.energy)
        );
    });

    sessions.forEach(session => {

        if (validNumber(session.energyDelivered)) {

            energyRecords.set(

                String(session.bookingId),

                Number(session.energyDelivered)
            );
        }
    });

    const totalEnergy = [...energyRecords.values()]

        .reduce((sum, energy) => sum + energy, 0);

    const completedBookings = new Set([

        ...payments.map(payment =>
            String(payment.bookingId)
        ),

        ...sessions.map(session =>
            String(session.bookingId)
        )
    ]);

    const pendingTotal = pending.reduce(

        (sum, session) =>
            sum + sessionAmount(session),

        0
    );

    $("totalEarnings").textContent = money(total);

    $("todayEarnings").textContent = money(todayTotal);

    $("monthlyEarnings").textContent = money(monthlyTotal);

    $("completedSessions").textContent =
        completedBookings.size;

    $("totalEnergy").textContent =
        totalEnergy.toFixed(2) + " kWh";

    $("pendingPayments").textContent =
        money(pendingTotal);
}

// ==========================================
// REVENUE GRAPH
// ==========================================

function renderChart() {

    const payments = getHostPayments();

    const chart = $("revenueChart");

    const period = $("chartPeriod").value;

    const chartData = [];

    chart.replaceChildren();

    if (period === "weekly") {

        for (let i = 6; i >= 0; i--) {

            const date = new Date();

            date.setDate(date.getDate() - i);

            const key = dateKey(date);

            const total = payments

                .filter(payment =>
                    dateKey(payment.paidAt) === key
                )

                .reduce(

                    (sum, payment) =>
                        sum + Number(payment.amount),

                    0
                );

            chartData.push({

                label: date.toLocaleDateString(

                    "en-IN",

                    { weekday: "short" }
                ),

                amount: total
            });
        }

    } else {

        for (let i = 5; i >= 0; i--) {

            const date = new Date();

            date.setDate(1);

            date.setMonth(date.getMonth() - i);

            const key = monthKey(date);

            const total = payments

                .filter(payment =>
                    monthKey(payment.paidAt) === key
                )

                .reduce(

                    (sum, payment) =>
                        sum + Number(payment.amount),

                    0
                );

            chartData.push({

                label: date.toLocaleDateString(

                    "en-IN",

                    { month: "short" }
                ),

                amount: total
            });
        }
    }

    const maximum = Math.max(

        1,

        ...chartData.map(item => item.amount)
    );

    chartData.forEach(item => {

        const column = document.createElement("div");

        column.className = "chart-column";

        const value = document.createElement("div");

        value.className = "chart-value";

        value.textContent = money(item.amount);

        const barArea = document.createElement("div");

        barArea.className = "bar-area";

        const bar = document.createElement("div");

        bar.className = "chart-bar";

        bar.style.height =

            (item.amount / maximum * 100) + "%";

        bar.title = item.label + ": " + money(item.amount);

        const label = document.createElement("div");

        label.className = "chart-label";

        label.textContent = item.label;

        barArea.appendChild(bar);

        column.append(value, barArea, label);

        chart.appendChild(column);
    });
}

// ==========================================
// COMBINE PAID AND PENDING TRANSACTIONS
// ==========================================

function getTransactions() {

    const paid = getHostPayments().map(payment => ({

        bookingId: payment.bookingId,

        chargerName: payment.chargerName,

        energy: Number(payment.energy),

        amount: Number(payment.amount),

        method: payment.method || "Demo",

        date: payment.paidAt,

        status: "Paid"
    }));

    const pending = getPendingSessions().map(session => ({

        bookingId: session.bookingId,

        chargerName: session.chargerName,

        energy: Number(session.energyDelivered),

        amount: sessionAmount(session),

        method: "Not paid",

        date: session.endedAt,

        status: "Pending"
    }));

    return [...paid, ...pending].sort(

        (a, b) => new Date(b.date) - new Date(a.date)
    );
}

// ==========================================
// FILTER TRANSACTIONS
// ==========================================

function getFilteredTransactions() {

    const search = $("searchTransaction")

        .value.trim().toLowerCase();

    const date = $("dateFilter").value;

    const status = $("paymentFilter").value;

    return getTransactions().filter(transaction => {

        const text = (

            String(transaction.bookingId) + " " +

            String(transaction.chargerName)

        ).toLowerCase();

        const matchesSearch = text.includes(search);

        const matchesDate =

            !date || dateKey(transaction.date) === date;

        const matchesStatus =

            status === "all" ||

            transaction.status.toLowerCase() === status;

        return matchesSearch &&

            matchesDate &&

            matchesStatus;
    });
}

// ==========================================
// DISPLAY TRANSACTIONS
// ==========================================

function renderTransactions() {

    const list = $("transactionList");

    const transactions = getFilteredTransactions();

    list.replaceChildren();

    $("emptyMessage").hidden = transactions.length !== 0;

    transactions.forEach(transaction => {

        const row = document.createElement("tr");

        const values = [

            transaction.bookingId,

            transaction.chargerName || "Charging Point",

            transaction.energy.toFixed(2) + " kWh",

            money(transaction.amount),

            transaction.method,

            dateKey(transaction.date)

                ? new Date(transaction.date)
                    .toLocaleDateString("en-IN")

                : "Unavailable"
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");

        const status = document.createElement("span");

        status.className =

            transaction.status === "Paid"

                ? "paid-status"

                : "pending-status";

        status.textContent = transaction.status;

        statusCell.appendChild(status);

        row.appendChild(statusCell);

        list.appendChild(row);
    });
}

// ==========================================
// DOWNLOAD EARNINGS REPORT
// ==========================================

function csvValue(value) {

    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.

    if (/^[\s]*[=+\-@]/.test(text)) {

        text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
}

function downloadReport() {

    const transactions = getFilteredTransactions();

    if (transactions.length === 0) {

        alert("No transactions available to download.");

        return;
    }

    const rows = [

        ["EV Aggregator - Simulated Earnings Report"],

        ["Host", selectedHost()],

        ["Academic prototype - no real payments"],

        [],

        [

            "Booking ID",

            "Charging Point",

            "Energy (kWh)",

            "Amount (INR)",

            "Payment Method",

            "Date",

            "Status"
        ]
    ];

    transactions.forEach(transaction => {

        rows.push([

            transaction.bookingId,

            transaction.chargerName,

            transaction.energy.toFixed(2),

            transaction.amount.toFixed(2),

            transaction.method,

            dateKey(transaction.date),

            transaction.status
        ]);
    });

    const csv = rows.map(

        row => row.map(csvValue).join(",")

    ).join("\r\n");

    const blob = new Blob(

        ["\uFEFF" + csv],

        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =

        "EV-Earnings-" +

        selectedHost() +

        "-" +

        dateKey(new Date()) +

        ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==========================================
// REFRESH DASHBOARD
// ==========================================

function refreshDashboard() {

    renderStatistics();

    renderChart();

    renderTransactions();
}

// ==========================================
// EVENT LISTENERS
// ==========================================

$("hostSelect").addEventListener(

    "change",

    refreshDashboard
);

$("chartPeriod").addEventListener(

    "change",

    renderChart
);

$("searchTransaction").addEventListener(

    "input",

    renderTransactions
);

$("dateFilter").addEventListener(

    "change",

    renderTransactions
);

$("paymentFilter").addEventListener(

    "change",

    renderTransactions
);

$("downloadReport").addEventListener(

    "click",

    downloadReport
);

// ==========================================
// AUTOMATIC UPDATES BETWEEN TABS
// ==========================================

window.addEventListener("storage", event => {

    if (

        event.key === PAYMENT_KEY ||

        event.key === HISTORY_KEY ||

        event.key === null

    ) {

        refreshDashboard();
    }
});

window.addEventListener(

    "focus",

    refreshDashboard
);

// ==========================================
// INITIALIZE
// ==========================================

refreshDashboard();