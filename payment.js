const PAYMENT_KEY = "evAggregatorPayments";
const BILL_KEY = "evAggregatorPendingBill";

// ==========================================
// DEMO CHARGING BILL
// ==========================================

const demoBill = {
    bookingId: "EV-DEMO-001",
    hostId: "host1",
    userId: "user",
    chargerName: "Community EV Charger",
    vehicle: "bike",
    energy: 2.4,
    pricePerKwh: 12,
    status: "Completed"
};

// ==========================================
// LOCAL STORAGE
// ==========================================

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);

        return value ? JSON.parse(value) : fallback;

    } catch {
        return fallback;
    }
}

function getPayments() {

    const payments = readStorage(PAYMENT_KEY, []);

    return Array.isArray(payments) ? payments : [];
}

// ==========================================
// LOAD CHARGING BILL
// ==========================================

const params = new URLSearchParams(window.location.search);

const isDemo = params.get("demo") === "true";

let bill = isDemo
    ? demoBill
    : readStorage(BILL_KEY, null);

const payButton = document.getElementById("payButton");

const paymentMessage =
    document.getElementById("paymentMessage");

let totalAmount = 0;

let currentPayment = null;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function getVehicleName(vehicle) {

    if (vehicle === "bike") {
        return "🛵 Electric Two-Wheeler";
    }

    if (vehicle === "car") {
        return "🚘 Electric Car";
    }

    return "Electric Vehicle";
}

function formatMoney(amount) {

    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
    });
}

function generateTransactionId() {

    if (window.crypto &&
        typeof crypto.randomUUID === "function") {

        return "TXN-" + crypto.randomUUID();
    }

    return "TXN-" + Date.now() + "-" +
        Math.random().toString(36).slice(2, 10);
}

function validNumber(value) {

    return value !== null &&
        value !== undefined &&
        String(value).trim() !== "" &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0;
}

function validBill() {

    return bill &&
        bill.bookingId &&
        bill.hostId &&
        bill.userId &&
        bill.chargerName &&
        bill.status === "Completed" &&
        validNumber(bill.energy) &&
        validNumber(bill.pricePerKwh);
}

function findExistingPayment() {

    return getPayments().find(payment =>
        payment.bookingId === bill.bookingId &&
        payment.userId === bill.userId &&
        payment.hostId === bill.hostId &&
        payment.status === "Paid" &&
        Boolean(payment.demo) === isDemo
    );
}

// ==========================================
// DISPLAY INVOICE
// ==========================================

function loadBill() {

    currentPayment = null;

    const receipt = document.getElementById("receipt");

    if (receipt) {
        receipt.hidden = true;
    }

    if (!validBill()) {

        paymentMessage.textContent =
            "No valid completed charging session found. " +
            "Please complete a charging session first.";

        payButton.disabled = true;

        return;
    }

    totalAmount = Math.round(
        Number(bill.energy) *
        Number(bill.pricePerKwh) * 100
    ) / 100;

    if (!Number.isFinite(totalAmount)) {

        paymentMessage.textContent = "Invalid bill amount.";

        payButton.disabled = true;

        return;
    }

    setText("invoiceId", "INV-" + bill.bookingId);

    setText("bookingId", bill.bookingId);

    setText("chargerName", bill.chargerName);

    setText("vehicleName", getVehicleName(bill.vehicle));

    setText(
        "energyConsumed",
        Number(bill.energy).toFixed(2) + " kWh"
    );

    setText(
        "pricePerKwh",
        formatMoney(bill.pricePerKwh)
    );

    setText(
        "totalAmount",
        formatMoney(totalAmount)
    );

    const existingPayment = findExistingPayment();

    if (existingPayment) {

        showReceipt(existingPayment);

        return;
    }

    paymentMessage.textContent = "";

    payButton.disabled = false;

    payButton.textContent =
        "Pay " + formatMoney(totalAmount) + " (Demo)";
}

// ==========================================
// COMPLETE SIMULATED PAYMENT
// ==========================================

async function completePayment() {

    if (!validBill()) {

        paymentMessage.textContent =
            "Invalid charging invoice.";

        return;
    }

    const selectedMethod = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedMethod) {

        paymentMessage.textContent =
            "Please select a payment method.";

        return;
    }

    const method = selectedMethod.value;

    payButton.disabled = true;

    payButton.textContent = "Processing Payment...";

    paymentMessage.textContent =
        "Processing simulated payment. Please wait...";

    function savePayment() {

        const existingPayment = findExistingPayment();

        if (existingPayment) {

            showReceipt(existingPayment);

            return;
        }

        const payments = getPayments();

        const payment = {

            transactionId: generateTransactionId(),

            invoiceId: "INV-" + bill.bookingId,

            bookingId: bill.bookingId,

            hostId: bill.hostId,

            userId: bill.userId,

            chargerName: bill.chargerName,

            vehicle: bill.vehicle,

            energy: Number(bill.energy),

            pricePerKwh: Number(bill.pricePerKwh),

            amount: totalAmount,

            method: method,

            status: "Paid",

            simulated: true,

            demo: isDemo,

            paidAt: new Date().toISOString()
        };

        payments.push(payment);

        localStorage.setItem(
            PAYMENT_KEY,
            JSON.stringify(payments)
        );

        showReceipt(payment);
    }

    try {

        // Small delay to demonstrate payment processing.

        await new Promise(resolve =>
            setTimeout(resolve, 1200)
        );

        // Prevent simultaneous payments across tabs
        // when the browser supports Web Locks.

        if (navigator.locks) {

            await navigator.locks.request(
                PAYMENT_KEY,
                savePayment
            );

        } else {

            savePayment();
        }

    } catch (error) {

        console.error(error);

        paymentMessage.textContent =
            "Unable to save payment. Please try again.";

        payButton.disabled = false;

        payButton.textContent =
            "Pay " + formatMoney(totalAmount) + " (Demo)";
    }
}

// ==========================================
// PAYMENT RECEIPT
// ==========================================

function getReceiptItems(payment) {

    return [

        ["Invoice ID",
            payment.invoiceId || "INV-" + payment.bookingId],

        ["Transaction ID",
            payment.transactionId],

        ["Booking ID",
            payment.bookingId],

        ["Charging Point",
            payment.chargerName],

        ["Vehicle",
            getVehicleName(payment.vehicle)],

        ["Energy Consumed",
            Number(payment.energy).toFixed(2) + " kWh"],

        ["Charging Rate",
            formatMoney(payment.pricePerKwh) + "/kWh"],

        ["Payment Method",
            payment.method.toUpperCase() + " (Demo)"],

        ["Amount Paid",
            formatMoney(payment.amount)],

        ["Payment Status",
            "Simulated Payment Successful"],

        ["Payment Date",
            new Date(payment.paidAt).toLocaleString("en-IN")]
    ];
}

function showReceipt(payment) {

    currentPayment = payment;

    payButton.disabled = true;

    payButton.textContent = "✓ Payment Completed";

    paymentMessage.textContent =
        "Payment successful! Your digital receipt is ready.";

    const receipt = document.getElementById("receipt");

    const details = document.getElementById("receiptDetails");

    details.replaceChildren();

    const receiptItems = getReceiptItems(payment);

    receiptItems.forEach(([label, value]) => {

        const paragraph = document.createElement("p");

        const heading = document.createElement("strong");

        heading.textContent = label + ": ";

        paragraph.append(
            heading,
            document.createTextNode(String(value))
        );

        details.appendChild(paragraph);
    });

    const notice = document.createElement("p");

    notice.textContent =
        "Academic prototype — no real money was transferred.";

    details.appendChild(notice);

    receipt.hidden = false;

    addDownloadButton();

    receipt.scrollIntoView({
        behavior: "smooth"
    });
}

// ==========================================
// DOWNLOAD DIGITAL RECEIPT
// ==========================================

function addDownloadButton() {

    if (document.getElementById("downloadReceipt")) {
        return;
    }

    const button = document.createElement("button");

    button.id = "downloadReceipt";

    button.type = "button";

    button.className = "btn";

    button.textContent = "⬇ Download Receipt";

    button.style.marginTop = "15px";

    button.style.marginLeft = "10px";

    button.addEventListener("click", downloadReceipt);

    document.getElementById("receipt").appendChild(button);
}

function downloadReceipt() {

    if (!currentPayment) {
        return;
    }

    const receiptItems = getReceiptItems(currentPayment);

    const receiptText = [

        "======================================",
        "            EV AGGREGATOR",
        "        DIGITAL PAYMENT RECEIPT",
        "======================================",
        "",

        ...receiptItems.map(
            ([label, value]) => label + ": " + value
        ),

        "",
        "======================================",
        "Thank you for using EV Aggregator!",
        "Connect. Charge. Drive.",
        "",
        "Academic prototype only.",
        "No real money was transferred.",
        "======================================"

    ].join("\n");

    const blob = new Blob(
        [receiptText],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "EV-Receipt-" + currentPayment.bookingId + ".txt";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==========================================
// PRINT RECEIPT / SAVE AS PDF
// ==========================================

const printButton = document.getElementById("printReceipt");

if (printButton) {

    printButton.addEventListener("click", () => {

        if (currentPayment) {

            window.print();
        }
    });
}

// ==========================================
// PAYMENT BUTTON
// ==========================================

payButton.addEventListener("click", completePayment);

// ==========================================
// SYNCHRONIZATION BETWEEN BROWSER TABS
// ==========================================

window.addEventListener("storage", event => {

    if (event.key === PAYMENT_KEY) {

        loadBill();
    }
});

// ==========================================
// INITIALIZE PAYMENT PAGE
// ==========================================

loadBill();