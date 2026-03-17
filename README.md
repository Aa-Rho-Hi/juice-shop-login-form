# Juice Shop Secure Login

This project is a secure login form inspired by OWASP Juice Shop. It keeps the familiar Juice Shop style while reducing common weaknesses such as SQL Injection, Cross-Site Scripting (XSS), and authentication bypass.

## Features

- Email and password login form
- Client-side validation for required fields, email format, and minimum password length
- Server-side validation that repeats the critical checks
- Password verification against salted `crypto.scrypt` hashes
- Output-safe UI messaging using `textContent`
- Content Security Policy and `nosniff` response headers
- Local JSON user store for demo accounts in `data/users.json`

## Project Files

- `index.html` contains the secure login page
- `style.css` provides the page styling
- `script.js` handles client-side validation and secure login submission
- `server.js` serves the files, validates requests, and securely verifies passwords
- `data/users.json` stores demo user records for local testing
- `package.json` defines the start command

## How To Run

1. Open a terminal in this project folder.
2. Run `npm start`.
3. Open `http://localhost:3000` in a browser.

## GitHub Link

Add your public repository URL in the page and keep it visible for assessment:

`https://github.com/your-username/juice-shop-login-form`

## Security Design

### SQL Injection Prevention

This demo does not build SQL queries from user input. Login data is validated on the server and matched against structured records instead of string-concatenated queries. In a production database-backed system, the same design should use parameterized queries or bound ORM parameters.

### XSS Prevention

User-facing messages are rendered with `textContent`, not `innerHTML`, so untrusted content is not executed in the browser. The server also sends a restrictive Content Security Policy to reduce the impact of injected scripts.

### Authentication Bypass Prevention

The server never trusts client-side checks. It validates email and password on receipt, normalizes the email, and verifies the provided password against a stored salted hash using `crypto.timingSafeEqual`. Failed logins return a generic error message, which reduces account-enumeration leakage.

## 100-Word Implementation Summary

I implemented a Juice Shop inspired login form using HTML, CSS, JavaScript, and a simple Node.js server. The page includes email and password input fields, client-side validation to prevent empty fields, and checks that the email contains `@` while the password is at least eight characters long. For part two, I added server-side validation so the backend also verifies the submitted values before processing login. The interface also includes a public GitHub repository link for assessment. I styled the page to resemble Juice Shop and documented the setup, features, validation flow, and file structure clearly in the README for users everywhere.
