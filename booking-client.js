
const $ = id => document.getElementById(id);

const BOOKING_KEY = "ev_live_demo_bookings";
const NOTIFICATION_KEY = "ev_live_demo_notifications";

// DEMO CHARGING STATIONS

const chargers = [
    {
        id: 1,
        hostId: "host1",
        name: "Green Community Charger",
        location: "Davanagere",
        vehicle: "bike",
        power: 1.5,
        price: 8
    },
    {
        id: 2,
        hostId: "host2",
        name: "Smart EV Charging Point",
        location: "Bengaluru",
        vehicle: "both",
        power: 7.2,
        price: 12
    },
    {
        id: 3,
        hostId: "host1",
        name: "City EV Charging Station",
        location: "Davanagere",
        vehicle: "car",
        power: 22,
        price: 18
    }
];

// ACCOUNT SELECTION

const params = new URLSearchParams(
    window.location.search
);

let currentAccount =
    params.get("role") === "host"
        ? "host1"
        : "user";

$("demoAccount").value = currentAccount;

let toastTimer;
let soundEnabled = false;
let soundStarting = false;

const ringtone = $("bookingRingtone");
const enableSoundButton = $("enableSound");

// CREATE OPTIONAL ALERT ELEMENTS IF MISSING

if (!$("soundStatus") && enableSoundButton) {
    const status = document.createElement("p");

    status.id = "soundStatus";
    status.className = "muted";

    enableSoundButton.after(status);
}

if (!$("incomingAlert")) {

    const alert = document.createElement("section");

    alert.id = "incomingAlert";
    alert.className = "incoming-alert";
    alert.hidden = true;

    alert.innerHTML = `
        <div class="ringing-icon">🔔</div>

        <h2>Incoming Booking Request!</h2>

        <p>An EV user has requested a charging slot.</p>

        <span id="incomingRequestCount"></span>

        <p>Please accept or reject the request.</p>

        <button id="viewRequests"
                class="btn"
                type="button">
            View Booking Requests
        </button>
    `;

    $("hostSection").after(alert);
}

// READ STORED DATA

function readData(key) {

    try {

        const data = JSON.parse(
            localStorage.getItem(key) || "[]"
        );

        return Array.isArray(data) ? data : [];

    } catch {

        return [];

    }
}

// SAVE DATA

function saveData(key, data) {

    localStorage.setItem(
        key,
        JSON.stringify(data)
    );
}

// GENERATE UNIQUE ID

function generateId() {

    if (typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

// NOTIFICATION POPUP

function showToast(message) {

    $("toast").textContent = message;
    $("toast").hidden = false;

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        $("toast").hidden = true;

    }, 5000);
}

// GET PENDING HOST REQUESTS

function getPendingRequests() {

    if (currentAccount === "user") {
        return [];
    }

    return readData(BOOKING_KEY).filter(
        booking =>
            booking.hostId === currentAccount &&
            booking.status === "Pending"
    );
}

// UPDATE SOUND STATUS

function setSoundStatus(message) {

    if ($("soundStatus")) {
        $("soundStatus").textContent = message;
    }
}

// ENABLE NOTIFICATION SOUND

if (enableSoundButton && ringtone) {

    enableSoundButton.addEventListener(
        "click",
        async () => {

            if (soundStarting) return;

            soundStarting = true;

            try {

                ringtone.loop = true;
                ringtone.volume = 0.7;

                // Browser requires a user interaction
                // before playing notification audio.

                await ringtone.play();

                soundEnabled = true;

                enableSoundButton.textContent =
                    "🔊 Notification Sound Enabled";

                enableSoundButton.classList.add(
                    "enabled"
                );

                enableSoundButton.disabled = true;

                setSoundStatus(
                    "Sound enabled. Waiting for booking requests."
                );

            } catch (error) {

                soundEnabled = false;

                setSoundStatus(
                    "Unable to play sound. Check ringtone.mp3."
                );

                showToast(
                    "Notification sound could not be enabled."
                );

                console.error(error);

            } finally {

                soundStarting = false;

                updateIncomingAlert();

            }

        }
    );

    ringtone.addEventListener("error", () => {

        soundEnabled = false;

        enableSoundButton.disabled = false;

        enableSoundButton.textContent =
            "🔔 Enable Notification Sound";

        enableSoundButton.classList.remove("enabled");

        setSoundStatus(
            "Ringtone file missing or unsupported."
        );

    });
}

// START CONTINUOUS RINGTONE

async function startRingtone() {

    if (
        !ringtone ||
        !soundEnabled ||
        soundStarting ||
        currentAccount === "user" ||
        getPendingRequests().length === 0
    ) {
        return;
    }

    if (!ringtone.paused) {
        return;
    }

    soundStarting = true;

    try {

        ringtone.loop = true;

        await ringtone.play();

        setSoundStatus(
            "🔔 Incoming booking request!"
        );

    } catch (error) {

        soundEnabled = false;

        if (enableSoundButton) {

            enableSoundButton.disabled = false;

            enableSoundButton.textContent =
                "🔔 Enable Notification Sound";

            enableSoundButton.classList.remove(
                "enabled"
            );
        }

        setSoundStatus(
            "Click Enable Notification Sound again."
        );

        console.error(error);

    } finally {

        soundStarting = false;

        if (getPendingRequests().length === 0) {
            stopRingtone();
        }

    }
}

// STOP RINGTONE

function stopRingtone() {

    if (!ringtone) {
        return;
    }

    ringtone.pause();

    try {
        ringtone.currentTime = 0;
    } catch {
        // Audio may not have loaded yet.
    }

    if (soundEnabled) {

        setSoundStatus(
            "Sound enabled. Waiting for booking requests."
        );

    }
}

// UPDATE INCOMING BOOKING ALERT

function updateIncomingAlert() {

    const pending = getPendingRequests();

    const alert = $("incomingAlert");

    const count = $("incomingRequestCount");

    const hasPending = pending.length > 0;

    if (enableSoundButton) {

        enableSoundButton.hidden =
            currentAccount === "user";

    }

    if ($("soundStatus")) {

        $("soundStatus").hidden =
            currentAccount === "user";

    }

    if (alert) {
        alert.hidden = !hasPending;
    }

    if (count) {

        count.textContent = hasPending
            ? `${pending.length} Pending Request(s)`
            : "";

    }

    $("notificationBell").classList.toggle(
        "ringing",
        hasPending
    );

    if (hasPending) {

        if (soundEnabled) {

            startRingtone();

        } else {

            setSoundStatus(
                "Enable notification sound to hear incoming requests."
            );

        }

    } else {

        stopRingtone();

    }
}

// VIEW BOOKING REQUESTS

if ($("viewRequests")) {

    $("viewRequests").addEventListener(
        "click",
        () => {

            $("bookingList").scrollIntoView({
                behavior: "smooth"
            });

        }
    );
}

// ACCOUNT CHANGE

$("demoAccount").addEventListener(
    "change",
    () => {

        stopRingtone();

        currentAccount = $("demoAccount").value;

        renderDashboard();

    }
);

// DISPLAY DASHBOARD

function renderDashboard() {

    const isUser = currentAccount === "user";

    $("userSection").hidden = !isUser;

    $("hostSection").hidden = isUser;

    $("bookingHeading").textContent = isUser
        ? "My Booking Requests"
        : "Incoming Booking Requests";

    $("hostTitle").textContent =
        currentAccount === "host1"
            ? "Charging Host 1 — Davanagere"
            : "Charging Host 2 — Bengaluru";

    $("notificationPanel").hidden = true;

    renderBookings();

    renderNotifications();

    updateIncomingAlert();
}

// LOAD COMPATIBLE CHARGERS

function loadChargers() {

    const vehicle = $("vehicleType").value;

    const select = $("chargerSelect");

    select.replaceChildren();

    select.add(
        new Option("Select a charging point", "")
    );

    chargers.filter(
        charger =>
            charger.vehicle === vehicle ||
            charger.vehicle === "both"
    ).forEach(charger => {

        select.add(
            new Option(
                `${charger.name} - ${charger.location} - ₹${charger.price}/kWh`,
                charger.id
            )
        );

    });

    calculateCost();
}

$("vehicleType").addEventListener(
    "change",
    loadChargers
);

$("chargerSelect").addEventListener(
    "change",
    calculateCost
);

$("energy").addEventListener(
    "input",
    calculateCost
);

// CALCULATE CHARGING COST

function calculateCost() {

    const charger = chargers.find(
        item =>
            item.id === Number(
                $("chargerSelect").value
            )
    );

    if (!charger) {

        $("estimatedCost").textContent = "";

        return;
    }

    const energy = Number($("energy").value);

    if (!Number.isFinite(energy) || energy <= 0) {

        $("estimatedCost").textContent =
            "Enter valid charging energy.";

        return;
    }

    const amount = energy * charger.price;

    $("estimatedCost").textContent =
        `Estimated cost: ₹${amount.toFixed(2)} | Charger power: ${charger.power} kW`;
}

// CREATE NOTIFICATION

function notify(recipient, message, bookingId) {

    const notifications = readData(
        NOTIFICATION_KEY
    );

    notifications.push({

        id: generateId(),

        recipient,

        message,

        bookingId,

        read: false,

        createdAt: new Date().toISOString()

    });

    saveData(
        NOTIFICATION_KEY,
        notifications
    );
}

// CHECK BOOKING CONFLICT

function hasConflict(bookings, chargerId, start, end, excludeId) {

    return bookings.some(item =>

        item.id !== excludeId &&

        item.chargerId === chargerId &&

        item.status === "Accepted" &&

        new Date(item.startTime) < end &&

        new Date(item.endTime) > start

    );
}

// SEND BOOKING REQUEST

$("bookingForm").addEventListener(
    "submit",
    event => {

        event.preventDefault();

        if (currentAccount !== "user") {
            return;
        }

        const charger = chargers.find(
            item =>
                item.id === Number(
                    $("chargerSelect").value
                )
        );

        if (!charger) {

            showToast("Please select a charger.");

            return;
        }

        const vehicle = $("vehicleType").value;

        if (
            charger.vehicle !== vehicle &&
            charger.vehicle !== "both"
        ) {

            showToast("Select a compatible charger.");

            return;
        }

        const date = $("bookingDate").value;

        const time = $("bookingTime").value;

        const start = new Date(`${date}T${time}`);

        const duration = Number(
            $("duration").value
        );

        const energy = Number(
            $("energy").value
        );

        // VALIDATE DATE AND TIME

        if (
            !Number.isFinite(start.getTime()) ||
            start.getTime() <= Date.now()
        ) {

            showToast(
                "Select a future booking time."
            );

            return;
        }

        // VALIDATE CHARGING DETAILS

        if (
            !Number.isFinite(duration) ||
            duration < 0.5 ||
            duration > 12 ||
            !Number.isFinite(energy) ||
            energy <= 0
        ) {

            showToast(
                "Enter valid charging details."
            );

            return;
        }

        if (energy > charger.power * duration) {

            showToast(
                "Increase the charging duration."
            );

            return;
        }

        const end = new Date(
            start.getTime() +
            duration * 3600000
        );

        const bookings = readData(BOOKING_KEY);

        if (
            hasConflict(
                bookings,
                charger.id,
                start,
                end
            )
        ) {

            showToast(
                "This slot is already booked."
            );

            return;
        }

        // PREVENT DUPLICATE PENDING REQUESTS

        const duplicate = bookings.some(item =>

            item.userId === currentAccount &&

            item.chargerId === charger.id &&

            item.status === "Pending" &&

            item.startTime === start.toISOString() &&

            item.endTime === end.toISOString()

        );

        if (duplicate) {

            showToast(
                "You already have a pending request for this slot."
            );

            return;
        }

        // CREATE BOOKING

        const booking = {

            id: generateId(),

            userId: currentAccount,

            hostId: charger.hostId,

            chargerId: charger.id,

            chargerName: charger.name,

            location: charger.location,

            vehicle,

            startTime: start.toISOString(),

            endTime: end.toISOString(),

            duration,

            energy,

            pricePerKwh: charger.price,
            chargingPower: charger.power,
            cost: energy * charger.price,

            status: "Pending",

            createdAt: new Date().toISOString()

        };

        bookings.push(booking);

        saveData(
            BOOKING_KEY,
            bookings
        );

        // NOTIFY ONLY THE RESPECTIVE HOST

        notify(

            charger.hostId,

            `New booking request for ${charger.name}`,

            booking.id

        );

        showToast(
            "Booking request sent. Waiting for host response."
        );

        renderBookings();

        renderNotifications();

    }
);

// CREATE HTML ELEMENT SAFELY

function addText(parent, tag, text, className) {

    const element = document.createElement(tag);

    element.textContent = text;

    if (className) {

        element.className = className;

    }

    parent.appendChild(element);

    return element;
}

// DISPLAY BOOKINGS

function renderBookings() {

    const list = $("bookingList");

    list.replaceChildren();

    const bookings = readData(BOOKING_KEY)
        .filter(item =>

            currentAccount === "user"

                ? item.userId === currentAccount

                : item.hostId === currentAccount

        )
        .reverse();

    if (!bookings.length) {

        addText(
            list,
            "p",
            "No booking requests yet.",
            "muted"
        );

        return;
    }

    bookings.forEach(booking => {

        const card = document.createElement(
            "article"
        );

        card.className = "booking-card";

        // HIGHLIGHT PENDING HOST REQUESTS

        if (
            currentAccount !== "user" &&
            booking.status === "Pending"
        ) {

            card.classList.add("ringing");

        }

        addText(
            card,
            "h3",
            booking.chargerName
        );

        addText(
            card,
            "span",
            booking.status,
            `status-${booking.status.toLowerCase()}`
        );

        addText(
            card,
            "p",
            `Booking ID: EV-${booking.id.slice(0, 8)}`
        );

        addText(
            card,
            "p",
            `📍 ${booking.location}`
        );

        addText(
            card,
            "p",
            booking.vehicle === "bike"
                ? "🛵 Electric Two-Wheeler"
                : "🚘 Electric Car"
        );

        addText(
            card,
            "p",
            `📅 ${new Date(booking.startTime).toLocaleString("en-IN")}`
        );

        addText(
            card,
            "p",
            `Duration: ${booking.duration} hours`
        );

        addText(
            card,
            "p",
            `Energy: ${booking.energy} kWh`
        );

        addText(
            card,
            "p",
            currentAccount === "user"
                ? `Estimated cost: ₹${booking.cost.toFixed(2)}`
                : `Estimated gross revenue: ₹${booking.cost.toFixed(2)}`
        );

        // HOST ACCEPT AND REJECT BUTTONS

        if (
            currentAccount !== "user" &&
            booking.status === "Pending"
        ) {

            const actions = document.createElement(
                "div"
            );

            actions.className = "booking-actions";

            const accept = addText(
                actions,
                "button",
                "✓ Accept Request",
                "accept-btn"
            );

            const reject = addText(
                actions,
                "button",
                "✕ Reject Request",
                "reject-btn"
            );

            accept.type = "button";
            reject.type = "button";

            accept.onclick = () => {

                updateBooking(
                    booking.id,
                    "Accepted"
                );

            };

            reject.onclick = () => {

                updateBooking(
                    booking.id,
                    "Rejected"
                );

            };

            card.appendChild(actions);
        }

        // USER BOOKING STATUS

        if (currentAccount === "user") {

            let message;

            if (booking.status === "Pending") {

                message =
                    "Waiting for host confirmation...";

            } else if (
                booking.status === "Accepted"
            ) {

                message =
                    "✓ Your demo booking is confirmed!";

            } else {

                message =
                    "Request rejected. Please select another charger.";

            }

            addText(
                card,
                "p",
                message,
                "result"
            );
        }

        list.appendChild(card);

    });
}

// ACCEPT OR REJECT BOOKING

function updateBooking(id, status) {

    const bookings = readData(
        BOOKING_KEY
    );

    const booking = bookings.find(
        item => item.id === id
    );

    if (
        !booking ||
        booking.hostId !== currentAccount ||
        booking.status !== "Pending" ||
        !["Accepted", "Rejected"].includes(status)
    ) {

        showToast(
            "Request cannot be updated."
        );

        renderBookings();

        updateIncomingAlert();

        return;
    }

    // VALIDATE BEFORE ACCEPTING

    if (status === "Accepted") {

        const start = new Date(
            booking.startTime
        );

        const end = new Date(
            booking.endTime
        );

        if (start.getTime() <= Date.now()) {

            showToast(
                "Booking time has passed. Reject this request."
            );

            return;
        }

        if (
            hasConflict(
                bookings,
                booking.chargerId,
                start,
                end,
                booking.id
            )
        ) {

            showToast(
                "Another booking occupies this slot. Reject this request."
            );

            return;
        }
    }

    booking.status = status;

    booking.respondedAt =
        new Date().toISOString();

    saveData(
        BOOKING_KEY,
        bookings
    );

    // MARK HOST NOTIFICATION AS READ

    const notifications = readData(
        NOTIFICATION_KEY
    );

    notifications.forEach(item => {

        if (
            item.recipient === currentAccount &&
            item.bookingId === booking.id
        ) {

            item.read = true;

        }
    });

    saveData(
        NOTIFICATION_KEY,
        notifications
    );

    // NOTIFY EV USER

    notify(

        booking.userId,

        `Your booking at ${booking.chargerName} has been ${status.toLowerCase()}.`,

        booking.id

    );

    showToast(
        `Request ${status.toLowerCase()}.`
    );

    renderBookings();

    renderNotifications();

    // STOP RINGTONE ONLY IF NO PENDING
    // REQUESTS REMAIN FOR THIS HOST

    updateIncomingAlert();
}

// DISPLAY NOTIFICATIONS

function renderNotifications() {

    const notifications = readData(
        NOTIFICATION_KEY
    ).filter(
        item =>
            item.recipient === currentAccount
    );

    const unread = notifications.filter(
        item => !item.read
    );

    $("notificationCount").textContent =
        unread.length;

    const list = $("notificationList");

    list.replaceChildren();

    if (!notifications.length) {

        addText(
            list,
            "p",
            "No notifications yet."
        );

        return;
    }

    notifications.reverse().forEach(item => {

        const notification = addText(

            list,

            "div",

            item.message,

            "notification-item"

        );

        if (item.createdAt) {

            addText(
                notification,
                "p",
                new Date(item.createdAt)
                    .toLocaleString("en-IN"),
                "muted"
            );

        }

    });
}

// NOTIFICATION BELL

$("notificationBell").addEventListener(
    "click",
    () => {

        const panel = $("notificationPanel");

        panel.hidden = !panel.hidden;

        if (!panel.hidden) {

            const notifications = readData(
                NOTIFICATION_KEY
            );

            notifications.forEach(item => {

                if (
                    item.recipient === currentAccount
                ) {

                    item.read = true;

                }

            });

            saveData(
                NOTIFICATION_KEY,
                notifications
            );

            renderNotifications();

            panel.scrollIntoView({
                behavior: "smooth"
            });

        }

        // Reading notifications does not stop
        // the ringtone for pending requests.

        updateIncomingAlert();

    }
);

// AUTOMATIC UPDATES BETWEEN BROWSER TABS

window.addEventListener(
    "storage",
    event => {

        if (
            event.key === BOOKING_KEY ||
            event.key === null
        ) {

            renderBookings();

            updateIncomingAlert();

        }

        if (event.key === NOTIFICATION_KEY) {

            let oldNotifications = [];

            try {

                const previous = JSON.parse(
                    event.oldValue || "[]"
                );

                if (Array.isArray(previous)) {
                    oldNotifications = previous;
                }

            } catch {

                oldNotifications = [];

            }

            const oldIds = new Set(

                oldNotifications.map(
                    item => item.id
                )

            );

            const latest = readData(
                NOTIFICATION_KEY
            ).filter(item =>

                item.recipient === currentAccount &&

                !item.read &&

                !oldIds.has(item.id)

            );

            if (latest.length) {

                showToast(

                    "🔔 " +
                    latest[latest.length - 1].message

                );

            }

            renderNotifications();

            updateIncomingAlert();

        }

    }
);

// REFRESH STATE WHEN RETURNING TO THE TAB

window.addEventListener("focus", () => {

    renderBookings();

    renderNotifications();

    updateIncomingAlert();

});

// STOP AUDIO WHEN LEAVING THE PAGE

window.addEventListener("pagehide", () => {

    stopRingtone();

});

// RESTORE STATE WHEN RETURNING TO THE PAGE

window.addEventListener("pageshow", () => {

    renderBookings();

    renderNotifications();

    updateIncomingAlert();

});

// INITIALIZE PAGE

const today = new Date();

$("bookingDate").min =

    today.getFullYear() + "-" +

    String(today.getMonth() + 1)
        .padStart(2, "0") + "-" +

    String(today.getDate())
        .padStart(2, "0");

$("bookingDate").value =
    $("bookingDate").min;

loadChargers();

renderDashboard();
