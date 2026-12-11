import app from "./app.js";
import { env } from "./config/environment.js";
import { pool } from "./config/database.js";
pool.getConnection()
  .then((connection) => {
    console.log("MySQL connected successfully!");
    connection.release();
  })
  .catch((error) => {
    console.error("MySQL connection failed:", error.message);
  });
app.listen(env.port, "0.0.0.0", () => {
  console.log(`RedSpider Voice Agent running on port ${env.port}`);
});