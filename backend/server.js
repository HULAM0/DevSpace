require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const routes = require("./routes");
const securityHeaders = require("./middleware/securityHeaders");
const createRateLimiter = require("./middleware/rateLimit");
const { notFound, errorHandler } = require("./middleware/errorHandler");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const app = express();

// Hide Express version header and set basic security headers
app.disable("x-powered-by");
app.use(securityHeaders);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "15mb" })); // Allows 256x256 avatars and up to 10 MB project/task file uploads

// General rate limit for all API routes
app.use(
  "/api",
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 400,
    message: "Too many requests from this IP. Please slow down and try again.",
  })
);

// Simple request log: METHOD /path status time
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`));
  next();
});

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "DevSpace API" }));
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start the server only after the database is connected
if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => console.log(`DevSpace API running on http://localhost:${PORT}`));
  });
}

module.exports = app;
