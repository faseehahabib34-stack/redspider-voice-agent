const fs = require("fs");
const mysql = require("mysql2/promise");

async function run() {
  const sql = fs.readFileSync(
    process.env.USERPROFILE + "/Downloads/redspider_voice_agent.sql",
    "utf8"
  );

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
   multipleStatements: true,
ssl: {
  rejectUnauthorized: false
}
  });

  try {
    await connection.query(sql);
    console.log("SQL IMPORT SUCCESSFUL");
    const [tables] = await connection.query("SHOW TABLES");
    console.log(tables);
  } finally {
    await connection.end();
  }
}

run().catch(error => {
  console.error("IMPORT FAILED:", error.message);
  process.exit(1);
});
