
import { pool } from "../../config/database.js";
import type { RowDataPacket } from "mysql2";

interface Service extends RowDataPacket {
  id: number;
  service_name: string;
  description: string | null;
}

export async function getServices(): Promise<Service[]> {
  const [rows] = await pool.query<Service[]>(
    `SELECT id, service_name, description
     FROM services
     WHERE business_id = (
       SELECT id FROM businesses
       WHERE business_code = ?
       LIMIT 1
     )
     ORDER BY service_name ASC`,
    ["redspider"]
  );

  return rows;
}
