const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = 3000;
const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

ensureStorage();

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, "[]", "utf8");
  }
}

function readUsers() {
  const raw = fs.readFileSync(USERS_FILE, "utf8");
  return JSON.parse(raw);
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
      const users = readUsers();
      const user = users.find(entry => entry.email === normalizedEmail);

      if (!user || !timingSafeMatch(user.passwordHash, password, user.passwordSalt)) {
        sendJson(response, 401, { message: "Invalid email or password." });
        return;
      }

      sendJson(response, 200, {
        message: `Login successful. Welcome back, ${user.fullName}.`
      });
    });

    return;
  }

  sendJson(response, 404, { message: "Route not found." });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
