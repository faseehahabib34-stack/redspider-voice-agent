import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { pool } from "../src/config/database.js";

dotenv.config();

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required.");
  }

  if (password.length < 12) {
    throw new Error("Password must be at least 12 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await pool.execute(
    `INSERT INTO admin_users (email, password_hash)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE
       password_hash = VALUES(password_hash),
       is_active = TRUE`,
    [email, passwordHash]
  );

  console.log(`Manager account created/updated: ${email}`);
}

createAdmin()
  .catch((error) => {
    console.error("Could not create manager:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });