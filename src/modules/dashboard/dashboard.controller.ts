
import type { Request, Response } from "express";
import type { RowDataPacket } from "mysql2";
import { pool } from "../../config/database.js";

// Database row interfaces
interface CountRow extends RowDataPacket {
  total: number;
}

interface RecentCall extends RowDataPacket {
  id: number;
  caller_phone: string | null;
  call_status: string | null;
  duration_seconds: number;
  summary: string | null;
  started_at: Date | null;
  created_at: Date;
}

interface RecentLead extends RowDataPacket {
  id: number;
  name: string | null;
  company_name: string | null;
  phone: string | null;
  email: string | null;
  service_name: string | null;
  created_at: Date;
}

// Helper: Find RedSpider business ID
async function getRedSpiderBusinessId(): Promise<number | null> {
  const [rows] = await pool.query<CountRow[]>(
    `SELECT id AS total
     FROM businesses
     WHERE business_code = ?
     LIMIT 1`,
    ["redspider"]
  );

  return rows.length ? rows[0].total : null;
}

// 1. Dashboard overview
export async function getDashboardOverview(
  _req: Request,
  res: Response
) {
  try {
    const businessId = await getRedSpiderBusinessId();

    if (businessId === null) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [calls] = await pool.query<CountRow[]>(
      `SELECT COUNT(*) AS total
       FROM call_logs
       WHERE business_id = ?`,
      [businessId]
    );

    const [leads] = await pool.query<CountRow[]>(
      `SELECT COUNT(*) AS total
       FROM leads
       WHERE business_id = ?`,
      [businessId]
    );

    const [services] = await pool.query<CountRow[]>(
      `SELECT COUNT(*) AS total
       FROM services
       WHERE business_id = ?`,
      [businessId]
    );

    return res.status(200).json({
      success: true,
      data: {
        totalCalls: calls[0].total,
        totalLeads: leads[0].total,
        totalServices: services[0].total,
      },
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard overview",
    });
  }
}

// 2. Recent calls
export async function getRecentCalls(
  _req: Request,
  res: Response
) {
  try {
    const businessId = await getRedSpiderBusinessId();

    if (businessId === null) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [rows] = await pool.query<RecentCall[]>(
      `SELECT id, caller_phone, call_status,
              duration_seconds, summary, started_at, created_at
       FROM call_logs
       WHERE business_id = ?
       ORDER BY created_at DESC
       LIMIT 10`,
      [businessId]
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Recent calls error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve recent calls",
    });
  }
}

// 3. Recent leads
export async function getRecentLeads(
  _req: Request,
  res: Response
) {
  try {
    const businessId = await getRedSpiderBusinessId();

    if (businessId === null) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [rows] = await pool.query<RecentLead[]>(
      `SELECT l.id, l.name, l.company_name, l.phone,
              l.email, s.service_name, l.created_at
       FROM leads l
       LEFT JOIN services s ON l.service_id = s.id
       WHERE l.business_id = ?
       ORDER BY l.created_at DESC
       LIMIT 10`,
      [businessId]
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Recent leads error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve recent leads",
    });
  }
}
