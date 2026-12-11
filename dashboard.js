
const $ = id => document.getElementById(id);

const page = document.body.dataset.page;

function readData(key, fallback = []) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

const demoChargers = [
    {
        id: "demo1",
        name: "Community Charging Hub",
        location: "Davanagere",
        type: "Home",
        vehicle: "bike",
        connector: "Manufacturer-approved connector",
        power: 1,
        price: 10,
        start: "08:00",
        end: "20:00",
        demo: true
    },
    {
        id: "demo2",
        name: "City EV Charging Point",
        location: "Davanagere",
        type: "Shop",
        vehicle: "bike",
        connector: "Manufacturer-approved connector",
        power: 2,
        price: 12,
        start: "09:00",
        end: "21:00",
        demo: true
    },
    {
        id: "demo3",
        name: "Green Energy Station",
        location: "Bengaluru",
        type: "Public",
        vehicle: "car",
        connector: "Type 2 AC",
        power: 7.4,
        price: 18,
        start: "08:00",
        end: "22:00",
        demo: true
    }
];

function getChargers() {
    return [
        ...demoChargers,
        ...readData("ev_chargers")
    ];
}

let selectedVehicle = "bike";

function renderChargers() {
    const search = $("search").value.toLowerCase();
    const type = $("typeFilter").value;
    const sort = $("sortFilter").value;

    let chargers = getChargers().filter(charger => {
        const vehicleMatch =
            charger.vehicle === selectedVehicle ||
            charger.vehicle === "both";

        const searchMatch =
            charger.name.toLowerCase().includes(search) ||
            charger.location.toLowerCase().includes(search);

        const typeMatch =
            type === "all" || charger.type === type;

        return vehicleMatch && searchMatch && typeMatch;
    });

    if (sort === "price") {
        chargers.sort((a, b) => a.price - b.price);
    }

    if (sort === "power") {
        chargers.sort((a, b) => b.power - a.power);
    }

    $("chargerList").innerHTML = chargers.map(c => `
        <article class="charger-card">
            <span class="status">Demo · Not verified</span>

            <h3>⚡ ${escapeHTML(c.name)}</h3>

            <p>📍 ${escapeHTML(c.location)}</p>

            <p>Type: ${escapeHTML(c.type)}</p>

            <p>Connector: ${escapeHTML(c.connector)}</p>

            <p>Power: ${c.power} kW</p>

            <p>Hours: ${escapeHTML(c.start)}
                - ${escapeHTML(c.end)}</p>

            <p class="price">₹${c.price}/kWh</p>

            <button class="btn"
                data-book="${escapeHTML(c.id)}">
                Request Booking
            </button>
        </article>
    `).join("") || "<p>No matching chargers found.</p>";
}

function requestBooking(id) {
    const charger = getChargers().find(c => c.id === id);

    if (!charger) return;

    const bookings = readData("ev_bookings");

    const alreadyRequested = bookings.some(b =>
        b.chargerId === id &&
        ["Pending", "Accepted"].includes(b.status)
    );

    if (alreadyRequested) {
        alert("You already have an active request.");
        return;
    }

    bookings.push({
        id: crypto.randomUUID(),
        chargerId: charger.id,
        chargerName: charger.name,
        status: "Pending",
        date: new Date().toLocaleString(),
        demo: charger.demo
    });

    saveData("ev_bookings", bookings);

    renderBookings();

    alert("Demo booking request submitted.");
}

function renderBookings() {
    const bookings = readData("ev_bookings");

    $("bookingList").innerHTML = bookings.map(b => `
        <article class="charger-card">
            <span class="status">
                ${escapeHTML(b.status)}
            </span>

            <h3>${escapeHTML(b.chargerName)}</h3>

            <p>Requested: ${escapeHTML(b.date)}</p>

            <p>Demo booking</p>

            ${["Pending", "Accepted"].includes(b.status) ? `
                <button class="btn secondary"
                    data-cancel="${escapeHTML(b.id)}">
                    Cancel Request
                </button>
            ` : ""}
        </article>
    `).join("") || "<p>No booking requests yet.</p>";
}

function updateBooking(id, status) {
    const bookings = readData("ev_bookings");

    const booking = bookings.find(b => b.id === id);

    if (!booking) return;

    if (status === "Cancelled") {
        if (!["Pending", "Accepted"].includes(booking.status)) {
            return;
        }
    } else if (booking.status !== "Pending") {
        return;
    }

    booking.status = status;

    saveData("ev_bookings", bookings);

    if (page === "user") renderBookings();

    if (page === "host") renderHostDashboard();
}

function renderHostDashboard() {
    const chargers = readData("ev_chargers");
    const bookings = readData("ev_bookings");

    const ids = chargers.map(c => c.id);

    const requests = bookings.filter(b =>
        ids.includes(b.chargerId) || b.demo
    );

    $("totalChargers").textContent = chargers.length;

    $("pendingRequests").textContent =
        requests.filter(b => b.status === "Pending").length;

    $("acceptedRequests").textContent =
        requests.filter(b => b.status === "Accepted").length;

    $("hostChargerList").innerHTML = chargers.map(c => `
        <article class="charger-card">
            <span class="status">Demo · Not verified</span>

            <h3>${escapeHTML(c.name)}</h3>

            <p>${escapeHTML(c.location)}</p>

            <p>${escapeHTML(c.connector)}</p>

            <p>${c.power} kW</p>

            <p class="price">₹${c.price}/kWh</p>
        </article>
    `).join("") || "<p>No charging points registered.</p>";

    $("requestList").innerHTML = requests.map(b => `
        <article class="charger-card">
            <span class="status">
                ${escapeHTML(b.status)}
            </span>

            <h3>${escapeHTML(b.chargerName)}</h3>

            <p>Requested: ${escapeHTML(b.date)}</p>

            ${b.status === "Pending" ? `
                <button class="btn"
                    data-accept="${escapeHTML(b.id)}">
                    Accept
                </button>

                <button class="btn secondary"
                    data-reject="${escapeHTML(b.id)}">
                    Reject
                </button>
            ` : ""}
        </article>
    `).join("") || "<p>No booking requests yet.</p>";
}

if (page === "user") {

    document.querySelectorAll(".vehicle").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".vehicle")
                .forEach(b => b.classList.remove("active"));

            button.classList.add("active");

            selectedVehicle = button.dataset.vehicle;

            renderChargers();
        });
    });

    $("search").addEventListener("input", renderChargers);

    $("typeFilter").addEventListener("change", renderChargers);

    $("sortFilter").addEventListener("change", renderChargers);

    $("chargerList").addEventListener("click", event => {
        const button = event.target.closest("[data-book]");

        if (button) requestBooking(button.dataset.book);
    });

    $("bookingList").addEventListener("click", event => {
        const button = event.target.closest("[data-cancel]");

        if (button) {
            updateBooking(button.dataset.cancel, "Cancelled");
        }
    });

    $("calculatorForm").addEventListener("submit", event => {
        event.preventDefault();

        const energy = Number($("energy").value);
        const rate = Number($("rate").value);
        const power = Number($("power").value);

        if (energy <= 0 || rate < 0 || power <= 0) {
            $("calculationResult").textContent =
                "Enter valid charging values.";
            return;
        }

        const cost = energy * rate;
        const minutes = Math.ceil(energy / power * 60);

        $("calculationResult").textContent =
            `Estimated cost: ₹${cost.toFixed(2)} | ` +
            `Ideal charging time: ${Math.floor(minutes / 60)}h ` +
            `${minutes % 60}m. Excludes losses and extra fees.`;
    });

    renderChargers();
    renderBookings();
}

if (page === "host") {

    $("chargerForm").addEventListener("submit", event => {
        event.preventDefault();

        if ($("endTime").value <= $("startTime").value) {
            $("hostMessage").textContent =
                "End time must be later than start time.";
            return;
        }

        const name = $("chargerName").value.trim();
        const location = $("location").value.trim();

        if (!name || !location) {
            $("hostMessage").textContent =
                "Enter a valid name and locality.";
            return;
        }

        const chargers = readData("ev_chargers");

        chargers.push({
            id: crypto.randomUUID(),
            name: name,
            location: location,
            type: $("chargerType").value,
            vehicle: $("vehicleType").value,
            connector: $("connector").value,
            power: Number($("chargerPower").value),
            price: Number($("chargerPrice").value),
            start: $("startTime").value,
            end: $("endTime").value,
            demo: true
        });

        saveData("ev_chargers", chargers);

        $("hostMessage").textContent =
            "Demo charging point registered successfully!";

        event.target.reset();

        renderHostDashboard();
    });

    $("requestList").addEventListener("click", event => {
        const accept = event.target.closest("[data-accept]");
        const reject = event.target.closest("[data-reject]");

        if (accept) {
            updateBooking(accept.dataset.accept, "Accepted");
        }

        if (reject) {
            updateBooking(reject.dataset.reject, "Rejected");
        }
    });

    renderHostDashboard();
}

window.addEventListener("storage", () => {
    if (page === "user") {
        renderChargers();
        renderBookings();
    }

    if (page === "host") {
        renderHostDashboard();
    }
});
