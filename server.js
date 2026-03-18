const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");

const PORT = 3000;
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "juice-shop.db");
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const db = initializeDatabase();

function initializeDatabase() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const database = new DatabaseSync(DB_FILE);
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  const existingUser = database
    .prepare("SELECT id FROM users WHERE email = ?")
    .get("student@example.com");

  if (!existingUser) {
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = hashPassword("SecurePass1", salt).toString("hex");

    database.prepare(`
      INSERT INTO users (id, full_name, email, password_hash, password_salt, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      "Test User",
      "student@example.com",
      passwordHash,
      salt,
      new Date().toISOString()
    );
  }

  return database;
}

function sendFile(response, filePath) {
  const extension = path.extname(filePath);
  const contentType = MIME_TYPES[extension] || "text/plain; charset=utf-8";

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("File not found.");
      return;
    }

    response.writeHead(200, {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
    });
    response.end(data);
  });
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(payload));
}

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

function validateLoginInput(email, password) {
  if (!email || !password) {
    return "Email and password are required.";
  }

  if (typeof email !== "string" || typeof password !== "string") {
    return "Invalid input types.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Email address is invalid.";
  }

  if (password.length < 8 || password.length > 128) {
    return "Password must be between 8 and 128 characters.";
  }

  return "";
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64);
}

function timingSafeMatch(storedHashHex, providedPassword, salt) {
  const storedHash = Buffer.from(storedHashHex, "hex");
  const candidateHash = hashPassword(providedPassword, salt);

  if (storedHash.length !== candidateHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(storedHash, candidateHash);
}

function parseBody(request, callback) {
  let body = "";

  request.on("data", chunk => {
    body += chunk;

    if (body.length > 10_000) {
      request.socket.destroy();
    }
  });

  request.on("end", () => {
    try {
      callback(null, JSON.parse(body || "{}"));
    } catch (error) {
      callback(error);
    }
  });
}

const server = http.createServer((request, response) => {
  if (request.method === "GET") {
    const requestedPath = request.url === "/" ? "/index.html" : request.url;
    const safePath = path.join(__dirname, path.normalize(requestedPath));

    if (!safePath.startsWith(__dirname)) {
      sendJson(response, 403, { message: "Access denied." });
      return;
    }

    sendFile(response, safePath);
    return;
  }

  if (request.method === "POST" && request.url === "/login") {
    parseBody(request, (error, payload) => {
      if (error) {
        sendJson(response, 400, { message: "Invalid request payload." });
        return;
      }

      const { email, password } = payload;
      const validationError = validateLoginInput(email, password);

      if (validationError) {
        sendJson(response, 400, { message: validationError });
        return;
      }

      const normalizedEmail = normalizeEmail(email);
      // Parameterized query prevents SQL injection by binding the email value safely.
      const user = db.prepare(`
        SELECT id, full_name, email, password_hash, password_salt
        FROM users
        WHERE email = ?
      `).get(normalizedEmail);

      if (!user || !timingSafeMatch(user.password_hash, password, user.password_salt)) {
        sendJson(response, 401, { message: "Invalid email or password." });
        return;
      }

      sendJson(response, 200, {
        message: `Login successful. Welcome back, ${user.full_name}.`
      });
    });

    return;
  }

  sendJson(response, 404, { message: "Route not found." });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
