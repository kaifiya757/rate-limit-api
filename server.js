const express = require("express");
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const Redis = require("ioredis");
const RedisStore = require("rate-limit-redis");

const app = express();
app.use(express.json());
const redisClient = new Redis("redis://default:XdyQtXNqFBOiNOzfgvXroGlOOmWvptQi@redis.railway.internal:6379");

/* 🔒 STEP 1: AUTH MIDDLEWARE (PUT HERE) */
function auth(req, res, next) {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(403).json({ message: "No token provided ❌" });
  }

  // Split "Bearer TOKEN"
  const token = authHeader.split(" ")[1];

  const jwt = require("jsonwebtoken");

  jwt.verify(token, "secretkey", (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Invalid token ❌" });
    }

    req.user = user;
    next();
  });
}

/* 🔒 STEP 2: RATE LIMIT */
const limiter = rateLimit({
  store: new RedisStore({
    client: redisClient,
  }),
  windowMs: 1 * 60 * 1000,
  max: 5,
  message: "Too many requests 😡",
});
app.use("/api", limiter);

/* 🟢 ROUTES START HERE */

app.get("/", (req, res) => {
  res.send("API is running 🚀");
});

app.post("/login", (req, res) => {
  const { username } = req.body || {};

  if (!username) {
    return res.status(400).json({ message: "Username required" });
  }

  const token = jwt.sign({ username }, "secretkey", {
    expiresIn: "1h",
  });

  res.json({ token });
});

/* 🔐 PROTECTED ROUTE */
app.get("/api/data", auth, (req, res) => {
  res.json({ message: "Secure data 🔐", user: req.user });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});