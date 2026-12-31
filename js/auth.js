
const API_URL = (["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://127.0.0.1:8000" : "https://interviewai-02j5.onrender.com") + "/api/users";

// Display messages
function showMessage(message, isError = false) {
    const messageBox = document.getElementById("formMessage");

    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.style.color = isError ? "#ff6b6b" : "#4ade80";
}

// Handle API error responses
async function getResponseData(response) {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.detail || data.message || `Server error: ${response.status}`
        );
    }

    return data;
}

// ===============================
// PASSWORD VISIBILITY
// ===============================

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const targetId = button.dataset.target;
        const input = document.getElementById(targetId);

        if (!input) return;

        if (input.type === "password") {
            input.type = "text";
            button.textContent = "Hide";
        } else {
            input.type = "password";
            button.textContent = "Show";
        }
    });
});


// ===============================
// SAVE USER SESSION
// ===============================

function saveUserSession(data) {
    sessionStorage.setItem(
        "interviewaiUser",
        JSON.stringify(data.user)
    );

    // Store the JWT for authenticated API requests.
    sessionStorage.setItem(
        "interviewaiToken",
        data.access_token
    );
}


// ===============================
// USER REGISTRATION
// ===============================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const fullName =
            document.getElementById("fullName").value.trim();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const terms =
            document.getElementById("terms");

        if (password !== confirmPassword) {
            showMessage("Passwords do not match!", true);
            return;
        }

        if (password.length < 8) {
            showMessage(
                "Password must contain at least 8 characters.",
                true
            );
            return;
        }

        if (!terms.checked) {
            showMessage(
                "Please accept the Terms and Conditions.",
                true
            );
            return;
        }

        const submitButton =
            registerForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Creating Account...";

        try {

            const response = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: fullName,
                    email: email,
                    password: password
                })
            });

            const data = await getResponseData(response);

            showMessage(
                "Account created successfully! Redirecting..."
            );

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {

            console.error("Registration error:", error);

            showMessage(
                error.message || "Unable to connect to server.",
                true
            );

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Create Account →";

        }

    });
}


// ===============================
// USER LOGIN
// ===============================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        const submitButton =
            loginForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
        submitButton.textContent = "Signing In...";

        try {

            const response = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const data = await getResponseData(response);

            // Save user details and authentication token
            saveUserSession(data);

            showMessage("Login successful! Redirecting...");

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1000);

        } catch (error) {

            console.error("Login error:", error);

            showMessage(
                error.message || "Unable to connect to server.",
                true
            );

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Sign In →";

        }

    });
}
