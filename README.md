# Juice Shop Secure Login

This project is a secure login form inspired by OWASP Juice Shop. It keeps the familiar Juice Shop style while reducing common weaknesses such as SQL Injection, Cross-Site Scripting (XSS), and authentication bypass.

## Features

- Email and password login form
- Client-side validation for required fields, email format, and minimum password length
- Server-side validation that repeats the critical checks
- Parameterized SQLite query for user lookup
- Password verification against salted `crypto.scrypt` hashes
- Output-safe UI messaging using `textContent`
- Content Security Policy and `nosniff` response headers
- Local SQLite database stored in `data/juice-shop.db`

## Project Files

- `index.html` contains the secure login page
- `style.css` provides the page styling
- `script.js` handles client-side validation and secure login submission
- `server.js` serves the files, validates requests, runs the parameterized query, and securely verifies passwords
- `data/juice-shop.db` is created automatically on first run and stores demo user records
- `package.json` defines the start command

## How To Run

1. Open a terminal in this project folder.
2. Run `npm start`.
3. Open `http://localhost:3000` in a browser.

## Repository

GitHub repository:

`https://github.com/Aa-Rho-Hi/juice-shop-login-form`

## Security Design

### SQL Injection Prevention

This demo does not build SQL queries from user input. Login data is validated on the server and matched against structured records instead of string-concatenated queries. In a production database-backed system, the same design should use parameterized queries or bound ORM parameters.

In this implementation, the server uses SQLite with a prepared statement:

`SELECT id, full_name, email, password_hash, password_salt FROM users WHERE email = ?`

The email value is bound as a parameter instead of being concatenated into the SQL string.

### XSS Prevention

User-facing messages are rendered with `textContent`, not `innerHTML`, so untrusted content is not executed in the browser. The server also sends a restrictive Content Security Policy to reduce the impact of injected scripts.

### Authentication Bypass Prevention

The server never trusts client-side checks. It validates email and password on receipt, normalizes the email, and verifies the provided password against a stored salted hash using `crypto.timingSafeEqual`. Failed logins return a generic error message, which reduces account-enumeration leakage.

## Demo Credentials

- Email: `student@example.com`
- Password: `SecurePass1`

## Implementation Summary

I implemented a Juice Shop inspired login form using HTML, CSS, JavaScript, and a simple Node.js server. The page includes email and password input fields, client-side validation to prevent empty fields, and checks that the email contains `@` while the password is at least eight characters long. For part two, I added server-side validation and a SQLite database lookup using a parameterized query, so the backend verifies submitted values safely before processing login. I styled the page to resemble Juice Shop and documented the setup, features, validation flow, file structure, and repository details clearly in the README for assessment purposes.
