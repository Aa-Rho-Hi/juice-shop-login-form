const loginForm = document.getElementById("loginForm");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const searchMessage = document.getElementById("searchMessage");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const messageBox = document.getElementById("message");
const togglePasswordButton = document.getElementById("togglePassword");
const cookieBanner = document.getElementById("cookieBanner");
const acceptCookiesButton = document.getElementById("acceptCookies");

function setMessage(text, type) {
  messageBox.textContent = text;
  messageBox.className = `message ${type}`;
}

function setSearchMessage(text, type) {
  searchMessage.textContent = text;
  searchMessage.className = `search-message ${type}`;
}

function sanitizeSearchQuery(query) {
  return query.replace(/[<>"'`]/g, "").slice(0, 80);
}

function containsBlockedSearchPattern(query) {
  return /<[^>]*>|javascript:|onerror\s*=|onload\s*=|script/iu.test(query);
}

function validateClientSide(email, password) {
  if (!email.trim() || !password.trim()) {
    return "Email and password are required.";
  }

  if (!email.includes("@")) {
    return 'Email must contain "@".';
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }

  return "";
}

async function submitLogin(event) {
  event.preventDefault();

  const email = emailInput.value;
  const password = passwordInput.value;
  const validationError = validateClientSide(email, password);

  if (validationError) {
    setMessage(validationError, "error");
    return;
  }

  try {
    const response = await fetch("/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();
    setMessage(result.message, response.ok ? "success" : "error");

    if (response.ok) {
      loginForm.reset();
      passwordInput.type = "password";
    }
  } catch (error) {
    setMessage("Unable to reach the server. Start server.js and try again.", "error");
  }
}

function submitSearch(event) {
  event.preventDefault();

  const query = searchInput.value.trim();

  if (!query) {
    setSearchMessage("Enter a search term first.", "error");
    return;
  }

  if (containsBlockedSearchPattern(query)) {
    setSearchMessage("Search contains blocked input.", "error");
    return;
  }

  const safeQuery = sanitizeSearchQuery(query);

  if (!safeQuery) {
    setSearchMessage("Search contains unsupported characters.", "error");
    return;
  }

  searchInput.value = safeQuery;
  setSearchMessage(`Search is ready. Query received: "${safeQuery}".`, "success");
}

function showPassword() {
  passwordInput.type = "text";
  togglePasswordButton.setAttribute("aria-label", "Hide password");
}

function hidePassword() {
  passwordInput.type = "password";
  togglePasswordButton.setAttribute("aria-label", "Show password");
}

function hideCookieBanner() {
  cookieBanner.classList.add("is-hidden");
}

passwordInput.type = "password";
searchForm.addEventListener("submit", submitSearch);
loginForm.addEventListener("submit", submitLogin);
togglePasswordButton.addEventListener("mousedown", showPassword);
togglePasswordButton.addEventListener("mouseup", hidePassword);
togglePasswordButton.addEventListener("mouseleave", hidePassword);
togglePasswordButton.addEventListener("touchstart", showPassword, { passive: true });
togglePasswordButton.addEventListener("touchend", hidePassword);
togglePasswordButton.addEventListener("click", event => {
  event.preventDefault();
});
acceptCookiesButton.addEventListener("click", hideCookieBanner);
