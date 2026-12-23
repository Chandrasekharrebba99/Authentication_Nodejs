const express = require("express");
const path = require("path");

const { open } = require("sqlite");
const sqlite3 = require("sqlite3");
const app = express();

const dbPath = path.join(__dirname, "userData.db");

let db = null;

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
    app.listen(3000, () => {
      console.log("Server Running at http://localhost:3000/");
    });
  } catch (e) {
    console.log(`DB Error: ${e.message}`);
    process.exit(1);
  }
};

initializeDBAndServer();
app.use(express.json());
const bcrypt = require("bcrypt");
//

app.post("/register/", async (request, response) => {
  const { username, name, password, gender, location } = request.body;
  if (typeof username !== "string" || !username.trim()) {
    return response.status(400).send("Invalid user");
  }
  if (typeof password !== "string" || password.length < 5) {
    return response.status(400).send("Password is too short");
  }
  const dbUser = await db.get("SELECT username FROM user WHERE username = ?", username);
  if (dbUser) return response.status(400).send("User already exists");

  const hashedPassword = await bcrypt.hash(password, 10);
  await db.run(
    "INSERT INTO user (username, name, password, gender, location) VALUES (?, ?, ?, ?, ?)",
    username, name, hashedPassword, gender, location
  );
  response.send("User created successfully");
});

app.post("/login/", async (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== "string") return res.status(400).send("Invalid user");
  const user = await db.get("SELECT password FROM user WHERE username = ?", username);
  if (!user) return res.status(400).send("Invalid user");
  if (typeof password !== "string" || !(await bcrypt.compare(password, user.password))) {
    return res.status(400).send("Invalid password");
  }
  res.send("Login success!");
});

app.put("/change-password/", async (req, res) => {
  const { username, oldPassword, newPassword } = req.body;
  if (typeof username !== "string") return res.status(400).send("Invalid user");
  const user = await db.get("SELECT password FROM user WHERE username = ?", username);
  if (!user || typeof oldPassword !== "string" || !(await bcrypt.compare(oldPassword, user.password))) {
    return res.status(400).send("Invalid current password");
  }
  if (typeof newPassword !== "string" || newPassword.length < 5) {
    return res.status(400).send("Password is too short");
  }
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  const result = await db.run(
    "UPDATE user SET password = ? WHERE username = ? AND password = ?",
    hashedPassword, username, user.password
  );
  if (!result.changes) return res.status(400).send("Invalid current password");
  res.send("Password updated");
});

module.exports = app;
