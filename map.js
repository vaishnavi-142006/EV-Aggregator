
// ==========================================
// EV AGGREGATOR - NATIONWIDE MAP MODULE
// ==========================================

const $ = id => document.getElementById(id);

const currentRole =
    sessionStorage.getItem("evRole") || "user";

const currentEmail =
    sessionStorage.getItem("evEmail") || "";

const STORAGE_KEY = "evMapChargersV1";

const defaultLocation = {
    lat: 14.4644,
    lng: 75.9218
};

let userLocation = { ...defaultLocation };

let selectedVehicle = "two-wheeler";

let map = null;
let chargerLayer = null;
let userMarker = null;
let radiusCircle = null;
let hostMarker = null;

let selectingLocation = false;
let locationRequest = 0;
let lastSearchTime = 0;

const locationCache = new Map();

// ==========================================
// FICTIONAL DEMONSTRATION CHARGERS
// These are not real charging stations.
// ==========================================

const demoChargers = [

    {
        id: "demo-1",
        name: "Green Community Charger",
        area: "Vidyanagar, Davanagere",
        type: "Home",
        vehicle: "two-wheeler",
        connector: "Portable AC",
        power: 1.5,
        price: 8,
        rating: 4.7,
        status: "Available",
        lat: 14.471,
        lng: 75.918
    },

    {
        id: "demo-2",
        name: "Eco Ride Charging Hub",
        area: "PJ Extension, Davanagere",
        type: "Shop",
        vehicle: "two-wheeler",
        connector: "Portable AC",
        power: 2,
        price: 10,
        rating: 4.5,
        status: "Available",
        lat: 14.459,
        lng: 75.914
    },

    {
        id: "demo-3",
        name: "Smart Scooter Charging",
        area: "MCC B Block, Davanagere",
        type: "Public",
        vehicle: "two-wheeler",
        connector: "LECCS",
        power: 3,
        price: 14,
        rating: 4.8,
        status: "Available",
        lat: 14.451,
        lng: 75.925
    },

    {
        id: "demo-4",
        name: "Community Power Point",
        area: "Shamanur, Davanagere",
        type: "Home",
        vehicle: "two-wheeler",
        connector: "Portable AC",
        power: 1,
        price: 7,
        rating: 4.3,
        status: "Busy",
        lat: 14.445,
        lng: 75.908
    },

    {
        id: "demo-5",
        name: "Urban EV Charging Hub",
        area: "Davanagere City",
        type: "Public",
        vehicle: "car",
        connector: "CCS2",
        power: 30,
        price: 20,
        rating: 4.8,
        status: "Available",
        lat: 14.479,
        lng: 75.934
    },

    {
        id: "demo-6",
        name: "Green Car Charging",
        area: "Vidyanagar, Davanagere",
        type: "Home",
        vehicle: "car",
        connector: "Type 2",
        power: 7.4,
        price: 12,
        rating: 4.6,
        status: "Available",
        lat: 14.468,
        lng: 75.913
    },

    {
        id: "demo-7",
        name: "City Shopping EV Charger",
        area: "Davanagere City",
        type: "Shop",
        vehicle: "car",
        connector: "Type 2",
        power: 11,
        price: 16,
        rating: 4.4,
        status: "Busy",
        lat: 14.466,
        lng: 75.936
    }

];

// ==========================================
// LOCAL STORAGE
// ==========================================

function getHostChargers() {

    try {

        const data = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(data) ? data : [];

    } catch (error) {

        console.error(error);
        return [];

    }

}

function getAllChargers() {

    return [
        ...demoChargers,
        ...getHostChargers()
    ].filter(charger =>

        charger &&
        Number.isFinite(charger.lat) &&
        Number.isFinite(charger.lng) &&
        Math.abs(charger.lat) <= 90 &&
        Math.abs(charger.lng) <= 180 &&
        Number.isFinite(charger.power) &&
        charger.power > 0 &&
        Number.isFinite(charger.price) &&
        charger.price >= 0

    );

}

// ==========================================
// SAFE HTML DISPLAY
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );

}

// ==========================================
// INITIALIZE MAP
// ==========================================

function initializeMap() {

    if (typeof L === "undefined") {

        $("map").textContent =
            "Map could not load. Check your internet connection.";

        return;

    }

    map = L.map("map").setView(
        [userLocation.lat, userLocation.lng],
        13
    );

    L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom: 19,
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }
    ).addTo(map);

    chargerLayer = L.layerGroup().addTo(map);

    updateUserMarker();

    map.on("click", event => {

        if (!selectingLocation ||
            currentRole !== "host") {

            return;

        }

        // Approximate location for privacy.

        const lat = Number(
            event.latlng.lat.toFixed(2)
        );

        const lng = Number(
            event.latlng.lng.toFixed(2)
        );

        $("latitude").value = lat;
        $("longitude").value = lng;

        if (hostMarker) {

            map.removeLayer(hostMarker);

        }

        hostMarker = L.marker([lat, lng])
            .addTo(map)
            .bindPopup("Approximate charger location")
            .openPopup();

        selectingLocation = false;

        $("hostMessage").textContent =
            "Location selected successfully.";

        $("locationStatus").textContent =
            "Approximate host location selected.";

        $("hostSection").scrollIntoView({
            behavior: "smooth"
        });

    });

}

// ==========================================
// UPDATE SEARCH LOCATION MARKER
// ==========================================

function updateUserMarker() {

    if (!map) return;

    if (userMarker) {

        map.removeLayer(userMarker);

    }

    userMarker = L.circleMarker(
        [userLocation.lat, userLocation.lng],
        {
            radius: 9,
            color: "#ffffff",
            weight: 3,
            fillColor: "#2563eb",
            fillOpacity: 1
        }
    )
    .addTo(map)
    .bindPopup("Current search location");

}

function updateRadiusCircle() {

    if (!map) return;

    if (radiusCircle) {

        map.removeLayer(radiusCircle);
        radiusCircle = null;

    }

    const radius = $("radiusFilter").value;

    if (radius === "all") return;

    radiusCircle = L.circle(
        [userLocation.lat, userLocation.lng],
        {
            radius: Number(radius) * 1000,
            color: "#16a34a",
            weight: 2,
            fillColor: "#42e695",
            fillOpacity: 0.08,
            interactive: false
        }
    ).addTo(map);

}

function changeLocation(lat, lng, message) {

    userLocation = { lat, lng };

    $("searchInput").value = "";

    updateUserMarker();

    $("locationStatus").textContent = message;

    renderChargers();

    if (map) {

        if (radiusCircle) {

            map.fitBounds(
                radiusCircle.getBounds(),
                {
                    padding: [20, 20],
                    maxZoom: 14
                }
            );

        } else {

            map.setView([lat, lng], 13);

        }

    }

}

// ==========================================
// SEARCH ANY LOCATION IN INDIA
// ==========================================

async function searchLocation(event) {

    event.preventDefault();

    const query = $("cityInput").value.trim();

    if (!query) {

        $("locationStatus").textContent =
            "Please enter a city or locality.";

        return;

    }

    const button = $("searchLocationButton");

    if (button.disabled) return;

    const cacheKey = query.toLowerCase();

    const requestId = ++locationRequest;

    button.disabled = true;

    $("locationStatus").textContent =
        "Searching for " + query + "...";

    try {

        let results = locationCache.get(cacheKey);

        if (!results) {

            // Limit requests to the public demo service.
            // No autocomplete or bulk geocoding.

            const wait = Math.max(
                0,
                1100 - (Date.now() - lastSearchTime)
            );

            if (wait > 0) {

                await new Promise(
                    resolve => setTimeout(resolve, wait)
                );

            }

            const url = new URL(
                "https://nominatim.openstreetmap.org/search"
            );

            url.searchParams.set("format", "jsonv2");
            url.searchParams.set("q", query);
            url.searchParams.set("countrycodes", "in");
            url.searchParams.set("limit", "5");

            lastSearchTime = Date.now();

            const controller = new AbortController();

            const timer = setTimeout(
                () => controller.abort(),
                15000
            );

            try {

                const response = await fetch(
                    url.toString(),
                    {
                        signal: controller.signal
                    }
                );

                if (!response.ok) {

                    throw new Error(
                        "Location service unavailable."
                    );

                }

                results = await response.json();

                if (!Array.isArray(results)) {

                    throw new Error("Invalid search result.");

                }

                locationCache.set(cacheKey, results);

            } finally {

                clearTimeout(timer);

            }

        }

        if (requestId !== locationRequest) return;

        if (results.length === 0) {

            $("locationStatus").textContent =
                "Location not found. Try adding the state or PIN code.";

            return;

        }

        let location = results[0];

        // Let users choose when a place name is ambiguous.

        if (results.length > 1) {

            const choices = results.map(
                (item, index) =>
                    `${index + 1}. ${item.display_name}`
            ).join("\n");

            const answer = prompt(
                "Choose your location:\n\n" + choices,
                "1"
            );

            if (answer === null) {

                $("locationStatus").textContent =
                    "Location search cancelled.";

                return;

            }

            const index = Number(answer) - 1;

            if (!Number.isInteger(index) ||
                !results[index]) {

                $("locationStatus").textContent =
                    "Invalid selection. Search again.";

                return;

            }

            location = results[index];

        }

        const lat = Number(location.lat);
        const lng = Number(location.lon);

        if (!Number.isFinite(lat) ||
            !Number.isFinite(lng)) {

            throw new Error("Invalid coordinates.");

        }

        changeLocation(
            lat,
            lng,
            "Searching near: " + location.display_name
        );

    } catch (error) {

        if (requestId === locationRequest) {

            $("locationStatus").textContent =
                "Unable to search location. Check your internet " +
                "connection or try again later.";

        }

        console.error(error);

    } finally {

        button.disabled = false;

    }

}

// ==========================================
// DETECT CURRENT GPS LOCATION
// ==========================================

function detectLocation() {

    if (!navigator.geolocation) {

        $("locationStatus").textContent =
            "Location detection is not supported.";

        return;

    }

    const requestId = ++locationRequest;

    $("locationButton").disabled = true;

    $("locationStatus").textContent =
        "Detecting your current location...";

    navigator.geolocation.getCurrentPosition(

        position => {

            $("locationButton").disabled = false;

            if (requestId !== locationRequest) return;

            changeLocation(

                position.coords.latitude,

                position.coords.longitude,

                "Current location detected. Distances are straight-line estimates."

            );

        },

        error => {

            $("locationButton").disabled = false;

            if (requestId !== locationRequest) return;

            $("locationStatus").textContent =
                "Location unavailable. Search your city manually.";

            console.error(error.message);

        },

        {
            enableHighAccuracy: false,
            timeout: 12000,
            maximumAge: 60000
        }

    );

}

// ==========================================
// HAVERSINE DISTANCE CALCULATION
// ==========================================

function calculateDistance(lat1, lng1, lat2, lng2) {

    const R = 6371;

    const rad = value => value * Math.PI / 180;

    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);

    const a =

        Math.sin(dLat / 2) ** 2 +

        Math.cos(rad(lat1)) *
        Math.cos(rad(lat2)) *
        Math.sin(dLng / 2) ** 2;

    const safeA = Math.max(0, Math.min(1, a));

    return R * 2 * Math.atan2(
        Math.sqrt(safeA),
        Math.sqrt(1 - safeA)
    );

}

// ==========================================
// FILTER AND SORT CHARGERS
// ==========================================

function filterChargers() {

    const search =
        $("searchInput").value.toLowerCase().trim();

    const type = $("typeFilter").value;
    const connector = $("connectorFilter").value;
    const price = $("priceFilter").value;
    const power = Number($("powerFilter").value);
    const radius = $("radiusFilter").value;
    const sort = $("sortFilter").value;

    let chargers = getAllChargers().map(charger => ({

        ...charger,

        distance: calculateDistance(
            userLocation.lat,
            userLocation.lng,
            charger.lat,
            charger.lng
        )

    }));

    chargers = chargers.filter(charger => {

        const matchesVehicle =

            charger.vehicle === selectedVehicle ||

            charger.vehicle === "both" ||

            (
                selectedVehicle === "two-wheeler" &&
                charger.vehicle === "bike"
            );

        const matchesSearch =

            String(charger.name)
                .toLowerCase().includes(search) ||

            String(charger.area)
                .toLowerCase().includes(search);

        return (

            matchesVehicle &&

            matchesSearch &&

            (type === "all" ||
                charger.type === type) &&

            (connector === "all" ||
                charger.connector === connector) &&

            (price === "all" ||
                charger.price <= Number(price)) &&

            charger.power >= power &&

            (radius === "all" ||
                charger.distance <= Number(radius))

        );

    });

    if (sort === "price") {

        chargers.sort((a, b) => a.price - b.price);

    } else if (sort === "rating") {

        chargers.sort(
            (a, b) => (b.rating || 0) - (a.rating || 0)
        );

    } else if (sort === "power") {

        chargers.sort((a, b) => b.power - a.power);

    } else {

        chargers.sort(
            (a, b) => a.distance - b.distance
        );

    }

    return chargers;

}

// ==========================================
// CUSTOM MAP MARKERS
// ==========================================

function getMarkerIcon(type) {

    const colors = {
        Home: "#16a34a",
        Shop: "#ea580c",
        Public: "#7c3aed"
    };

    const icons = {
        Home: "⌂",
        Shop: "▣",
        Public: "ϟ"
    };

    return L.divIcon({

        className: "",

        html: `
            <div class="map-pin"
                 style="background:${colors[type] || "#16a34a"}">
                ${icons[type] || "ϟ"}
            </div>
        `,

        iconSize: [36, 36],

        iconAnchor: [18, 18]

    });

}

function renderMapMarkers(chargers) {

    if (!map || !chargerLayer) return;

    chargerLayer.clearLayers();

    chargers.forEach(charger => {

        const marker = L.marker(
            [charger.lat, charger.lng],
            {
                icon: getMarkerIcon(charger.type)
            }
        );

        marker.chargerId = charger.id;

        marker.bindPopup(`

            <strong>${escapeHTML(charger.name)}</strong>

            <p>${escapeHTML(charger.area)}</p>

            <p>
                ${escapeHTML(charger.type)} |
                ${escapeHTML(charger.connector)}
            </p>

            <p>
                ${charger.power} kW |
                ₹${charger.price}/kWh
            </p>

            <p>
                Distance:
                ${charger.distance.toFixed(2)} km
            </p>

            <small>Demo listing — not verified</small>

        `);

        chargerLayer.addLayer(marker);

    });

}

// ==========================================
// UPDATE STATISTICS
// ==========================================

function updateStatistics(chargers) {

    $("totalCount").textContent = chargers.length;

    $("availableCount").textContent =

        chargers.filter(
            charger => charger.status === "Available"
        ).length;

    $("lowestPrice").textContent = chargers.length

        ? "₹" + Math.min(
            ...chargers.map(charger => charger.price)
        )

        : "--";

    $("nearestDistance").textContent = chargers.length

        ? Math.min(
            ...chargers.map(charger => charger.distance)
        ).toFixed(1) + " km"

        : "--";

}

// ==========================================
// DISPLAY CHARGER CARDS
// ==========================================

function renderChargers() {

    const chargers = filterChargers();

    const list = $("chargerList");

    list.innerHTML = "";

    $("resultCount").textContent =
        `${chargers.length} matching charging points`;

    updateStatistics(chargers);

    updateRadiusCircle();

    renderMapMarkers(chargers);

    if (chargers.length === 0) {

        list.innerHTML = `

            <div class="empty-state">

                <h3>No charging points found</h3>

                <p>
                    No matching charger records are currently
                    stored for this location.
                </p>

                <p>
                    Try increasing the search radius or
                    changing your filters.
                </p>

                <p>
                    Charging hosts can register new
                    demonstration facilities in this city.
                </p>

            </div>

        `;

        return;

    }

    chargers.forEach(charger => {

        const card = document.createElement("article");

        card.className = "charger-card";

        const icons = {
            Home: "🏠",
            Shop: "🏪",
            Public: "⚡"
        };

        const available =
            charger.status === "Available";

        const vehicleLabel =

            charger.vehicle === "both"
                ? "Both Vehicles"

                : charger.vehicle === "car"
                    ? "🚘 Electric Car"
                    : "🛵 Two-Wheeler";

        card.innerHTML = `

            <div class="card-top">

                <div class="charger-icon">
                    ${icons[charger.type] || "⚡"}
                </div>

                <span class="availability
                    ${available ? "available" : "busy"}">

                    ${escapeHTML(charger.status)}

                </span>

            </div>

            <h3>${escapeHTML(charger.name)}</h3>

            <p class="charger-area">
                📍 ${escapeHTML(charger.area)}
            </p>

            <div class="charger-details">

                <span>
                    ◎ ${charger.distance.toFixed(2)} km
                </span>

                <span>⚡ ${charger.power} kW</span>

                <span>
                    🔌 ${escapeHTML(charger.connector)}
                </span>

                <span>
                    ⭐ ${escapeHTML(charger.rating || "Not rated")}
                </span>

                <span>
                    ${escapeHTML(charger.type)} Charger
                </span>

                <span>${vehicleLabel}</span>

            </div>

            <div class="charger-price">

                ₹${charger.price}

                <small>/ kWh</small>

            </div>

            <div class="card-actions">

                <button class="outline-button view-button">
                    View on Map
                </button>

                <button class="primary-button cost-button">
                    Estimate Cost
                </button>

            </div>

            <p class="demo-label">
                Demo listing • Not verified
            </p>

        `;

        card.querySelector(".view-button")
            .addEventListener("click", () => {

                focusCharger(charger);

            });

        card.querySelector(".cost-button")
            .addEventListener("click", () => {

                estimateCost(charger);

            });

        list.appendChild(card);

    });

}

// ==========================================
// VIEW CHARGER ON MAP
// ==========================================

function focusCharger(charger) {

    if (!map) {

        alert("Map unavailable.");

        return;

    }

    map.setView(
        [charger.lat, charger.lng],
        16
    );

    chargerLayer.eachLayer(marker => {

        if (marker.chargerId === charger.id) {

            marker.openPopup();

        }

    });

    $("map").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}

// ==========================================
// CHARGING COST ESTIMATION
// ==========================================

function estimateCost(charger) {

    const defaultEnergy =
        selectedVehicle === "car" ? "20" : "2";

    const input = prompt(
        "Enter required energy in kWh:",
        defaultEnergy
    );

    if (input === null) return;

    const energy = Number(input);

    if (!Number.isFinite(energy) || energy <= 0) {

        alert("Enter a valid energy value.");

        return;

    }

    const cost = energy * charger.price;

    const hours = energy / charger.power;

    alert(

        "CHARGING COST ESTIMATE\n\n" +

        "Charger: " + charger.name + "\n" +

        "Energy: " + energy + " kWh\n" +

        "Estimated Cost: ₹" +
        cost.toFixed(2) + "\n" +

        "Ideal Charging Time: " +
        hours.toFixed(2) + " hours\n\n" +

        "Demo estimate. Actual charging cost and time may vary."

    );

}

// ==========================================
// VEHICLE SELECTION
// ==========================================

document.querySelectorAll(".vehicle-button")
    .forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".vehicle-button")
                .forEach(item => {

                    item.classList.remove("active");

                });

            button.classList.add("active");

            selectedVehicle = button.dataset.vehicle;

            $("connectorFilter").value = "all";

            renderChargers();

        });

    });

// ==========================================
// SEARCH AND FILTER EVENTS
// ==========================================

$("locationForm").addEventListener(
    "submit",
    searchLocation
);

$("locationButton").addEventListener(
    "click",
    detectLocation
);

$("searchInput").addEventListener(
    "input",
    renderChargers
);

[
    "typeFilter",
    "connectorFilter",
    "priceFilter",
    "powerFilter",
    "radiusFilter",
    "sortFilter"

].forEach(id => {

    $(id).addEventListener(
        "change",
        renderChargers
    );

});

// ==========================================
// RESET MAP
// ==========================================

$("resetMapButton").addEventListener("click", () => {

    locationRequest++;

    $("cityInput").value = "";
    $("searchInput").value = "";

    $("typeFilter").value = "all";
    $("connectorFilter").value = "all";
    $("priceFilter").value = "all";
    $("powerFilter").value = "0";
    $("radiusFilter").value = "10";
    $("sortFilter").value = "distance";

    changeLocation(

        defaultLocation.lat,

        defaultLocation.lng,

        "Default location: Davanagere, Karnataka"

    );

});

// ==========================================
// CHARGING HOST PORTAL
// ==========================================

if (currentRole === "host") {

    $("hostSection").classList.remove("hidden");

    $("dashboardLink").href = "host-dashboard.html";

}

$("pickLocationButton").addEventListener("click", () => {

    if (currentRole !== "host") return;

    if (!map) {

        $("hostMessage").textContent =
            "Map unavailable. Check your internet connection.";

        return;

    }

    selectingLocation = true;

    $("locationStatus").textContent =
        "Click an approximate charging locality on the map.";

    $("map").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

});

// ==========================================
// REGISTER CHARGER IN ANY CITY
// ==========================================

$("hostForm").addEventListener("submit", function(event) {

    event.preventDefault();

    if (currentRole !== "host" || !currentEmail) {

        $("hostMessage").textContent =
            "Please log in as a charging host.";

        return;

    }

    if (!$("latitude").value ||
        !$("longitude").value) {

        $("hostMessage").textContent =
            "Please select a location on the map.";

        return;

    }

    const name = $("chargerName").value.trim();
    const area = $("chargerArea").value.trim();

    const power = Number($("hostPower").value);
    const price = Number($("hostPrice").value);

    const lat = Number($("latitude").value);
    const lng = Number($("longitude").value);

    if (

        !name ||
        !area ||

        !Number.isFinite(power) ||
        power <= 0 ||

        !Number.isFinite(price) ||
        price < 0 ||

        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||

        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180

    ) {

        $("hostMessage").textContent =
            "Please enter valid charger details.";

        return;

    }

    const newCharger = {

        id: "host-" + (

            typeof crypto.randomUUID === "function"

                ? crypto.randomUUID()

                : Date.now() + "-" + Math.random()
        ),

        name: name,

        area: area,

        type: $("hostType").value,

        vehicle: $("hostVehicle").value,

        connector: $("hostConnector").value,

        power: power,

        price: price,

        rating: 0,

        status: $("hostAvailability").value,

        lat: Number(lat.toFixed(2)),

        lng: Number(lng.toFixed(2)),

        verified: false,

        dataStatus: "demo"

    };

    try {

        const chargers = getHostChargers();

        chargers.push(newCharger);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(chargers)
        );

    } catch (error) {

        $("hostMessage").textContent =
            "Unable to save charger information.";

        return;

    }

    selectedVehicle =

        newCharger.vehicle === "both"

            ? "two-wheeler"

            : newCharger.vehicle;

    document.querySelectorAll(".vehicle-button")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.vehicle === selectedVehicle
            );

        });

    $("typeFilter").value = "all";
    $("connectorFilter").value = "all";
    $("priceFilter").value = "all";
    $("powerFilter").value = "0";
    $("radiusFilter").value = "10";

    this.reset();

    if (hostMarker && map) {

        map.removeLayer(hostMarker);

        hostMarker = null;

    }

    selectingLocation = false;

    changeLocation(

        newCharger.lat,

        newCharger.lng,

        "Searching near: " + newCharger.area

    );

    $("hostMessage").textContent =
        "Demo charging point registered successfully!";

});

// ==========================================
// LOGOUT
// ==========================================

$("logoutButton").addEventListener("click", () => {

    sessionStorage.removeItem("evEmail");

    sessionStorage.removeItem("evRole");

    window.location.href = "index.html";

});

// ==========================================
// SYNCHRONIZE BETWEEN SAME-ORIGIN TABS
// ==========================================

window.addEventListener("storage", event => {

    if (event.key === STORAGE_KEY) {

        renderChargers();

    }

});

// ==========================================
// START APPLICATION
// ==========================================

initializeMap();

renderChargers();
