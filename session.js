// ==========================================
// EV AGGREGATOR - CHARGING & BILLING MODULE
// Frontend simulation only
// ==========================================

"use strict";

const SESSION_KEY = "evAggregatorActiveSession";
const HISTORY_KEY = "evAggregatorSessionHistory";
const BOOKINGS_KEY = "ev_live_demo_bookings";
const BILL_KEY = "evAggregatorPendingBill";
const PAYMENTS_KEY = "evAggregatorPayments";

const SIMULATION_SPEED = 300;

const $ = (id) => document.getElementById(id);

// ==========================================
// LOCAL STORAGE
// ==========================================

function readStorage(key, fallback) {

    try {

        const value = localStorage.getItem(key);

        return value ? JSON.parse(value) : fallback;

    } catch (error) {

        console.error(error);

        return fallback;
    }
}

function saveStorage(key, value) {

    localStorage.setItem(
        key,
        JSON.stringify(value)
    );
}

function getSession() {

    return readStorage(SESSION_KEY, null);
}

function saveSession(session) {

    saveStorage(SESSION_KEY, session);
}

function getHistory() {

    const history = readStorage(HISTORY_KEY, []);

    return Array.isArray(history) ? history : [];
}

function getBookings() {

    const bookings = readStorage(BOOKINGS_KEY, []);

    return Array.isArray(bookings) ? bookings : [];
}

function getPayments() {

    const payments = readStorage(PAYMENTS_KEY, []);

    return Array.isArray(payments) ? payments : [];
}

function validNumber(value) {

    return value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value));
}

function money(amount) {

    return "₹" + Number(amount).toFixed(2);
}

// ==========================================
// DEMO ACCOUNT ROLE
// ==========================================

const params = new URLSearchParams(
    window.location.search
);

$("sessionRole").value =
    params.get("role") === "host"
        ? "host"
        : "user";

function isHost() {

    return $("sessionRole").value === "host";
}

$("sessionRole").addEventListener(
    "change",
    renderSession
);

// ==========================================
// ACCEPTED BOOKING RETRIEVAL
// ==========================================

function findAcceptedBooking(bookingId) {

    return getBookings().find(function (booking) {

        return String(
            booking.id ?? booking.bookingId
        ) === String(bookingId) &&

        String(booking.status).toLowerCase()
            === "accepted";
    });
}

function getBookingRate(booking) {

    const rate = booking.pricePerKwh;

    if (!validNumber(rate) || Number(rate) < 0) {

        return null;
    }

    return Number(rate);
}

function loadBookingDetails() {

    const bookingId = $("bookingId").value.trim();

    const booking = findAcceptedBooking(bookingId);

    $("pricePerKwh").value = "";

    if (!booking) {

        return;
    }

    const rate = getBookingRate(booking);

    if (rate !== null) {

        $("pricePerKwh").value = rate;
    }

    const name =
        booking.chargerName ??
        booking.charger?.name;

    if (typeof name === "string") {

        $("chargerName").value = name;
    }

    const vehicle =
        booking.vehicle ?? booking.vehicleType;

    if (vehicle === "bike" || vehicle === "car") {

        $("vehicleType").value = vehicle;

        $("batteryCapacity").value =
            vehicle === "bike" ? 3 : 40;
    }

    if (
        validNumber(booking.chargingPower) &&
        Number(booking.chargingPower) > 0
    ) {

        $("chargingPower").value =
            booking.chargingPower;
    }
}

$("bookingId").addEventListener(
    "change",
    loadBookingDetails
);

$("bookingId").addEventListener(
    "input",
    function () {

        $("pricePerKwh").value = "";
    }
);

function loadInitialBooking() {

    const requestedId = params.get("bookingId");

    if (requestedId) {

        $("bookingId").value = requestedId;

    } else {

        const completedIds = new Set(
            getHistory().map(
                session => String(session.bookingId)
            )
        );

        const accepted = getBookings().find(
            function (booking) {

                return String(
                    booking.status
                ).toLowerCase() === "accepted" &&

                !completedIds.has(
                    String(
                        booking.id ?? booking.bookingId
                    )
                );
            }
        );

        if (accepted) {

            $("bookingId").value =
                accepted.id ?? accepted.bookingId;
        }
    }

    loadBookingDetails();
}

// ==========================================
// VEHICLE DEFAULT VALUES
// ==========================================

$("vehicleType").addEventListener(
    "change",
    function () {

        if (this.value === "bike") {

            $("batteryCapacity").value = 3;

            $("chargingPower").value = 1;

        } else {

            $("batteryCapacity").value = 40;

            $("chargingPower").value = 3.3;
        }
    }
);

// ==========================================
// PREPARE CHARGING SESSION
// ==========================================

$("sessionForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();

        if (!isHost()) {

            alert(
                "Select the Charging Host demo view."
            );

            return;
        }

        const existing = getSession();

        if (existing) {

            alert(
                "A charging session already exists. " +
                "Complete it before preparing another."
            );

            return;
        }

        const bookingId =
            $("bookingId").value.trim();

        const booking =
            findAcceptedBooking(bookingId);

        if (!booking) {

            alert(
                "Enter a valid accepted booking ID. " +
                "The host must accept the booking first."
            );

            return;
        }

        const alreadyCompleted = getHistory().some(
            session =>
                String(session.bookingId) === bookingId
        );

        if (alreadyCompleted) {

            alert(
                "A charging session has already been " +
                "completed for this booking."
            );

            return;
        }

        const pricePerKwh = getBookingRate(booking);

        if (pricePerKwh === null) {

            alert(
                "The booking does not contain a valid tariff. " +
                "Create a new booking using the updated booking module."
            );

            return;
        }

        const hostId = booking.hostId;

        const userId =
            booking.userId ?? booking.driverId;

        if (!hostId || !userId) {

            alert(
                "The booking is missing host or user details. " +
                "Please create a valid booking."
            );

            return;
        }

        const chargerName = String(
            booking.chargerName ??
            booking.charger?.name ??
            $("chargerName").value
        ).trim();

        const vehicle =
            booking.vehicle ??
            booking.vehicleType ??
            $("vehicleType").value;

        const capacity =
            Number($("batteryCapacity").value);

        const initial =
            Number($("initialBattery").value);

        const target =
            Number($("targetBattery").value);

        const power =
            Number(
                booking.chargingPower ??
                $("chargingPower").value
            );

        if (

            !bookingId ||
            !chargerName ||

            !["bike", "car"].includes(vehicle) ||

            ![capacity, initial, target, power]
                .every(Number.isFinite) ||

            capacity <= 0 ||
            capacity > 200 ||
            power <= 0 ||
            power > 350 ||
            initial < 0 ||
            initial >= 100 ||
            target <= initial ||
            target > 100

        ) {

            alert(
                "Enter valid charging details. " +
                "Target battery must be higher " +
                "than current battery."
            );

            return;
        }

        const requiredEnergy =
            capacity * (target - initial) / 100;

        const session = {

            id: crypto.randomUUID(),

            bookingId: bookingId,

            chargerId: booking.chargerId ?? null,

            hostId: hostId,

            userId: userId,

            chargerName: chargerName,

            vehicle: vehicle,

            capacity: capacity,

            initialBattery: initial,

            targetBattery: target,

            power: power,

            pricePerKwh: pricePerKwh,

            requiredEnergy: requiredEnergy,

            status: "ready",

            paymentStatus: "pending",

            createdAt: Date.now(),

            startedAt: null,

            endedAt: null,

            energyDelivered: 0,

            elapsedSeconds: 0,

            finalAmount: 0,

            simulated: true
        };

        saveSession(session);

        renderSession();
    }
);

// ==========================================
// START CHARGING
// ==========================================

$("startCharging").addEventListener(
    "click",
    function () {

        const session = getSession();

        if (

            !isHost() ||
            !session ||
            session.status !== "ready"

        ) {

            return;
        }

        session.status = "charging";

        session.startedAt = Date.now();

        saveSession(session);

        renderSession();
    }
);

// ==========================================
// CALCULATE CHARGING PROGRESS
// ==========================================

function calculateProgress(session) {

    const totalSeconds =
        session.requiredEnergy /
        session.power * 3600;

    let elapsed = session.elapsedSeconds || 0;

    if (session.status === "charging") {

        elapsed = Math.min(

            totalSeconds,

            Math.max(

                0,

                (Date.now() - session.startedAt) / 1000

            ) * SIMULATION_SPEED
        );
    }

    const energy = Math.min(

        session.requiredEnergy,

        session.power * elapsed / 3600
    );

    const battery = Math.min(

        session.targetBattery,

        session.initialBattery +
        energy / session.capacity * 100
    );

    const rateAvailable =
        validNumber(session.pricePerKwh) &&
        Number(session.pricePerKwh) >= 0;

    const cost = rateAvailable

        ? energy * Number(session.pricePerKwh)

        : null;

    return {

        elapsed: elapsed,

        energy: energy,

        battery: battery,

        cost: cost,

        remaining: Math.max(
            0,
            totalSeconds - elapsed
        )
    };
}

// ==========================================
// CHECK PAYMENT STATUS
// ==========================================

function isPaid(session) {

    return getPayments().some(function (payment) {

        const sameSession = payment.sessionId

            ? String(payment.sessionId) ===
                String(session.id)

            : String(payment.bookingId) ===
                String(session.bookingId);

        return sameSession &&

            String(payment.status).toLowerCase()
                === "paid" &&

            String(payment.hostId) ===
                String(session.hostId) &&

            String(payment.userId) ===
                String(session.userId) &&

            payment.simulated === true;
    });
}

// ==========================================
// GENERATE AUTOMATIC BILL
// ==========================================

function generateBill(session) {

    if (

        session.status !== "completed" ||

        !validNumber(session.pricePerKwh) ||

        Number(session.pricePerKwh) < 0 ||

        !validNumber(session.energyDelivered) ||

        Number(session.energyDelivered) < 0 ||

        !session.hostId ||

        !session.userId

    ) {

        return null;
    }

    const energy =
        Number(session.energyDelivered);

    const rate =
        Number(session.pricePerKwh);

    const amount = Math.round(

        energy * rate * 100

    ) / 100;

    return {

        invoiceId: "INV-" + session.id,

        sessionId: session.id,

        bookingId: session.bookingId,

        chargerId: session.chargerId,

        chargerName: session.chargerName,

        hostId: session.hostId,

        userId: session.userId,

        vehicle: session.vehicle,

        energy: energy,

        energyDelivered: energy,

        pricePerKwh: rate,

        amount: amount,

        totalAmount: amount,

        status: "Completed",

        paymentStatus: isPaid(session)

            ? "paid"

            : "pending",

        createdAt: session.endedAt,

        simulated: true
    };
}

// ==========================================
// COMPLETE CHARGING SESSION
// ==========================================

function completeSession(session, reason) {

    const latest = getSession();

    if (

        !latest ||

        latest.id !== session.id ||

        latest.status !== "charging"

    ) {

        return;
    }

    session = latest;

    const progress = calculateProgress(session);

    session.status = "completed";

    session.endedAt = Date.now();

    session.energyDelivered = progress.energy;

    session.elapsedSeconds = progress.elapsed;

    session.finalBattery = progress.battery;

    session.completionReason = reason;

    session.paymentStatus = "pending";

    session.finalAmount = progress.cost === null

        ? null

        : Math.round(progress.cost * 100) / 100;

    saveSession(session);

    const history = getHistory();

    const alreadySaved = history.some(

        item => item.id === session.id
    );

    if (!alreadySaved) {

        history.unshift(session);

        saveStorage(HISTORY_KEY, history);
    }

    const bill = generateBill(session);

    if (bill && bill.paymentStatus !== "paid") {

        saveStorage(BILL_KEY, bill);
    }
}

// ==========================================
// STOP CHARGING
// ==========================================

$("stopCharging").addEventListener(
    "click",
    function () {

        const session = getSession();

        if (

            !isHost() ||

            !session ||

            session.status !== "charging"

        ) {

            return;
        }

        const confirmed = confirm(

            "Do you want to end this charging session?"
        );

        if (!confirmed) {

            return;
        }

        completeSession(

            session,

            "Stopped by charging host"
        );

        renderSession();
    }
);

// ==========================================
// FORMAT TIME
// ==========================================

function formatTime(seconds) {

    const total = Math.max(

        0,

        Math.floor(seconds)
    );

    const hours = Math.floor(total / 3600);

    const minutes = Math.floor(

        (total % 3600) / 60
    );

    const remainingSeconds = total % 60;

    return [

        hours,

        minutes,

        remainingSeconds

    ].map(

        value => String(value).padStart(2, "0")

    ).join(":");
}

// ==========================================
// DISPLAY AUTOMATIC BILL
// ==========================================

function renderBill(session) {

    const bill = generateBill(session);

    $("billingSection").hidden = !bill;

    $("proceedPayment").hidden = true;

    $("proceedPayment").disabled = true;

    if (!bill) {

        return;
    }

    $("billBookingId").textContent =
        bill.bookingId;

    $("billChargerName").textContent =
        bill.chargerName;

    $("billEnergy").textContent =
        bill.energy.toFixed(2) + " kWh";

    $("billRate").textContent =
        money(bill.pricePerKwh) + "/kWh";

    $("finalAmount").textContent =
        money(bill.amount);

    const paid = isPaid(session);

    $("paymentStatus").textContent = paid

        ? "✓ Payment Successful"

        : "Payment Pending";

    $("paymentStatus").style.color = paid

        ? "#42e695"

        : "#facc15";

    if (!paid && !isHost()) {

        $("proceedPayment").hidden = false;

        $("proceedPayment").disabled = false;
    }
}

// ==========================================
// PROCEED TO PAYMENT
// ==========================================

$("proceedPayment").addEventListener(
    "click",
    function () {

        const session = getSession();

        if (

            isHost() ||

            !session ||

            session.status !== "completed"

        ) {

            return;
        }

        if (isPaid(session)) {

            alert(
                "This session has already been paid."
            );

            renderSession();

            return;
        }

        const bill = generateBill(session);

        if (!bill) {

            alert(
                "A valid charging invoice is unavailable."
            );

            return;
        }

        saveStorage(BILL_KEY, bill);

        window.location.href =

            "payment.html?sessionId=" +

            encodeURIComponent(session.id);
    }
);

// ==========================================
// SYNCHRONIZE PAYMENT STATUS
// ==========================================

function synchronizePaymentStatus() {

    const session = getSession();

    if (

        session &&

        session.status === "completed" &&

        isPaid(session) &&

        session.paymentStatus !== "paid"

    ) {

        session.paymentStatus = "paid";

        saveSession(session);
    }

    const history = getHistory();

    let changed = false;

    history.forEach(function (item) {

        if (

            isPaid(item) &&

            item.paymentStatus !== "paid"

        ) {

            item.paymentStatus = "paid";

            changed = true;
        }
    });

    if (changed) {

        saveStorage(HISTORY_KEY, history);
    }
}

// ==========================================
// DISPLAY LIVE CHARGING SESSION
// ==========================================

function renderSession() {

    synchronizePaymentStatus();

    let session = getSession();

    const host = isHost();

    $("setupSection").hidden =
        !host || Boolean(session);

    $("liveSession").hidden = !session;

    $("hostControls").hidden = !host;

    $("userInformation").hidden = host;

    $("sessionMessage").hidden = true;

    $("billingSection").hidden = true;

    if (!session) {

        if (!host) {

            $("sessionMessage").hidden = false;

            $("sessionMessage").textContent =

                "Waiting for the charging host " +

                "to prepare a charging session.";
        }

        renderHistory();

        return;
    }

    let progress = calculateProgress(session);

    // Automatically finish charging at target level

    if (

        session.status === "charging" &&

        progress.remaining <= 0

    ) {

        completeSession(

            session,

            "Target battery percentage reached"
        );

        session = getSession();

        progress = calculateProgress(session);
    }

    $("stationName").textContent =
        session.chargerName;

    $("bookingReference").textContent =
        "Booking: " + session.bookingId;

    $("vehicleName").textContent =

        session.vehicle === "bike"

            ? "🛵 Electric Two-Wheeler"

            : "🚘 Electric Car";

    $("batteryPercentage").textContent =

        progress.battery.toFixed(1) + "%";

    $("batteryFill").style.height =

        progress.battery + "%";

    $("progressBar").style.width =

        progress.battery + "%";

    $("energyDelivered").textContent =

        progress.energy.toFixed(2) + " kWh";

    $("powerDisplay").textContent =

        (

            session.status === "charging"

                ? session.power

                : 0

        ).toFixed(2) + " kW";

    $("elapsedTime").textContent =

        formatTime(progress.elapsed);

    $("remainingTime").textContent =

        session.status === "completed"

            ? "00:00:00"

            : formatTime(progress.remaining);

    // LIVE TARIFF AND CHARGING COST

    $("tariffDisplay").textContent =

        progress.cost === null

            ? "Unavailable"

            : money(session.pricePerKwh) + "/kWh";

    $("liveCost").textContent =

        progress.cost === null

            ? "Unavailable"

            : money(progress.cost);

    $("sessionStatus").classList.toggle(

        "running",

        session.status === "charging"
    );

    $("startCharging").disabled =

        session.status !== "ready";

    $("stopCharging").disabled =

        session.status !== "charging";

    $("newSession").hidden =

        !host ||

        session.status !== "completed" ||

        !isPaid(session);

    // ======================================
    // READY STATE
    // ======================================

    if (session.status === "ready") {

        $("sessionStatus").textContent = "Ready";

        $("chargingText").textContent =

            "Waiting for host to start charging";
    }

    // ======================================
    // CHARGING STATE
    // ======================================

    else if (session.status === "charging") {

        $("sessionStatus").textContent =

            "⚡ Charging";

        $("chargingText").textContent =

            "Your vehicle is charging (simulation)";
    }

    // ======================================
    // COMPLETED STATE
    // ======================================

    else if (session.status === "completed") {

        $("sessionStatus").textContent =

            "✓ Completed";

        $("chargingText").textContent =

            "Charging session completed";

        $("sessionMessage").hidden = false;

        $("sessionMessage").textContent =

            "✓ Charging completed. " +

            "Final battery: " +

            progress.battery.toFixed(1) + "% | " +

            "Energy delivered: " +

            progress.energy.toFixed(2) + " kWh.";

        if (progress.cost === null) {

            $("sessionMessage").textContent +=

                " Billing unavailable: missing tariff.";

        } else {

            $("sessionMessage").textContent +=

                " Total amount: " +

                money(progress.cost) + ".";
        }

        if (isPaid(session)) {

            $("sessionMessage").textContent +=

                " ✓ Payment completed successfully.";
        }

        renderBill(session);
    }

    renderHistory();
}

// ==========================================
// CHARGING HISTORY
// ==========================================

function renderHistory() {

    const history = getHistory();

    const list = $("historyList");

    list.replaceChildren();

    if (history.length === 0) {

        const message = document.createElement("p");

        message.className = "muted";

        message.textContent =

            "No completed charging sessions yet.";

        list.appendChild(message);

        return;
    }

    history.forEach(function (session) {

        const card = document.createElement("div");

        card.className = "history-card";

        const heading = document.createElement("h3");

        heading.textContent = session.chargerName;

        card.appendChild(heading);

        const bill = generateBill(session);

        const paid = isPaid(session);

        const details = [

            "Booking: " + session.bookingId,

            "Vehicle: " +

            (

                session.vehicle === "bike"

                    ? "Electric Two-Wheeler"

                    : "Electric Car"
            ),

            "Date: " +

            new Date(
                session.endedAt
            ).toLocaleString(),

            "Energy delivered: " +

            Number(
                session.energyDelivered
            ).toFixed(2) + " kWh",

            "Duration: " +

            formatTime(session.elapsedSeconds),

            "Final battery: " +

            Number(
                session.finalBattery
            ).toFixed(1) + "%",

            "Reason: " + session.completionReason,

            "Charging tariff: " +

            (

                bill

                    ? money(bill.pricePerKwh) + "/kWh"

                    : "Unavailable"
            ),

            "Total amount: " +

            (

                bill

                    ? money(bill.amount)

                    : "Unavailable"
            ),

            "Payment: " +

            (

                paid

                    ? "Successful"

                    : bill

                        ? "Pending"

                        : "Unavailable"
            )
        ];

        details.forEach(function (detail) {

            const paragraph =
                document.createElement("p");

            paragraph.textContent = detail;

            card.appendChild(paragraph);
        });

        const status = document.createElement("span");

        status.className = "completed";

        status.textContent = paid

            ? "✓ Paid"

            : "✓ Charging Completed";

        status.style.color = paid

            ? "#42e695"

            : "#facc15";

        card.appendChild(status);

        // PAYMENT BUTTON FOR EV USER

        if (bill && !paid && !isHost()) {

            const button =
                document.createElement("button");

            button.className = "btn";

            button.type = "button";

            button.style.marginTop = "15px";

            button.textContent =

                "Pay Now - " + money(bill.amount);

            button.addEventListener(
                "click",
                function () {

                    if (isPaid(session)) {

                        renderSession();

                        return;
                    }

                    const latestBill =
                        generateBill(session);

                    if (!latestBill) {

                        alert(
                            "Unable to generate invoice."
                        );

                        return;
                    }

                    saveStorage(

                        BILL_KEY,

                        latestBill
                    );

                    window.location.href =

                        "payment.html?sessionId=" +

                        encodeURIComponent(session.id);
                }
            );

            card.appendChild(button);
        }

        list.appendChild(card);
    });
}

// ==========================================
// PREPARE ANOTHER SESSION
// ==========================================

$("newSession").addEventListener(
    "click",
    function () {

        const session = getSession();

        if (

            !isHost() ||

            !session ||

            session.status !== "completed"

        ) {

            return;
        }

        if (!isPaid(session)) {

            alert(

                "Complete the pending payment first."
            );

            return;
        }

        localStorage.removeItem(SESSION_KEY);

        const pendingBill = readStorage(
            BILL_KEY,
            null
        );

        if (

            pendingBill &&

            String(pendingBill.sessionId) ===
                String(session.id)

        ) {

            localStorage.removeItem(BILL_KEY);
        }

        $("sessionForm").reset();

        // Remove the previous booking ID from the URL

        const url = new URL(window.location.href);

        url.searchParams.delete("bookingId");

        window.history.replaceState(
            null,
            "",
            url
        );

        params.delete("bookingId");

        loadInitialBooking();

        renderSession();
    }
);

// ==========================================
// SYNCHRONIZE BETWEEN BROWSER TABS
// ==========================================

window.addEventListener(
    "storage",
    function (event) {

        if (

            event.key === SESSION_KEY ||

            event.key === HISTORY_KEY ||

            event.key === PAYMENTS_KEY ||

            event.key === BILL_KEY ||

            event.key === BOOKINGS_KEY

        ) {

            if (

                event.key === BOOKINGS_KEY &&

                !getSession()

            ) {

                loadInitialBooking();
            }

            renderSession();
        }
    }
);

// ==========================================
// UPDATE WHEN RETURNING FROM PAYMENT PAGE
// ==========================================

window.addEventListener(
    "focus",
    renderSession
);

window.addEventListener(
    "pageshow",
    renderSession
);

// ==========================================
// AUTOMATIC LIVE UPDATES
// ==========================================

loadInitialBooking();

setInterval(renderSession, 1000);

renderSession();