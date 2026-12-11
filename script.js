
// EV Aggregator
// Homepage, Login and Dashboard Navigation

let currentRole = "user";
let currentEmail = "";

// ==============================
// PAGE NAVIGATION
// ==============================

function showPage(pageId) {

    ["homePage", "loginPage", "dashboardPage"]
        .forEach(id => {

            const page = document.getElementById(id);

            if (page) {
                page.classList.add("hidden");
            }

        });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.remove("hidden");
    }

    window.scrollTo(0, 0);
}


// ==============================
// GO TO HOMEPAGE
// ==============================

function goHome() {

    showPage("homePage");

}


// ==============================
// LOGIN PORTAL
// ==============================

function openLogin(role) {

    currentRole = role;

    const isUser = role === "user";

    document.getElementById("loginTitle")
        .textContent = isUser
            ? "EV User Login"
            : "Charging Host Login";

    document.getElementById("loginSubtitle")
        .textContent = isUser
            ? "Your next charge starts here."
            : "Share your charger. Power your community.";

    document.getElementById("loginIcon")
        .textContent = isUser ? "ϟ" : "⌂";

    document.getElementById("switchRoleButton")
        .textContent = isUser
            ? "Sign in as Charging Host"
            : "Sign in as EV User";

    document.getElementById("loginForm").reset();

    document.getElementById("message")
        .textContent = "";

    document.getElementById("password")
        .type = "password";

    document.getElementById("passwordToggle")
        .textContent = "Show";

    showPage("loginPage");

}


// ==============================
// SWITCH LOGIN ROLE
// ==============================

function switchRole() {

    openLogin(
        currentRole === "user" ? "host" : "user"
    );

}


// ==============================
// SHOW / HIDE PASSWORD
// ==============================

function togglePassword() {

    const password = document.getElementById("password");

    const button = document.getElementById("passwordToggle");

    const hidden = password.type === "password";

    password.type = hidden ? "text" : "password";

    button.textContent = hidden ? "Hide" : "Show";

}


// ==============================
// LOGIN FORM VALIDATION
// ==============================

document.getElementById("loginForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const email = document.getElementById("email")
            .value.trim().toLowerCase();

        const password = document.getElementById("password")
            .value;

        const message = document.getElementById("message");

        message.textContent = "";

        // Email validation

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

            message.textContent =
                "Enter a valid email address.";

            return;

        }

        // Password validation

        if (password.length < 8) {

            message.textContent =
                "Password must contain at least 8 characters.";

            return;

        }

        // Demo login only
        // No password is stored

        currentEmail = email;

        // Store temporary demo session details

        sessionStorage.setItem("evEmail", currentEmail);

        sessionStorage.setItem("evRole", currentRole);

        this.reset();

        // Redirect to the respective dashboard

        openDashboard();

    });


// ==============================
// DASHBOARD REDIRECTION
// ==============================

function openDashboard() {

    if (currentRole === "user") {

        window.location.href = "user-dashboard.html";

    } else if (currentRole === "host") {

        window.location.href = "host-dashboard.html";

    }

}


// ==============================
// LOGOUT
// ==============================

function logout() {

    sessionStorage.removeItem("evEmail");

    sessionStorage.removeItem("evRole");

    currentEmail = "";

    currentRole = "user";

    window.location.href = "index.html";

}
