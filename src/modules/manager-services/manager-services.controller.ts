
import type { Request, Response } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../../config/database.js";

interface ServiceRow extends RowDataPacket {
  id: number;
  service_name: string;
  description: string | null;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface BusinessRow extends RowDataPacket {
  id: number;
}

async function getRedSpiderBusinessId(): Promise<number | null> {
  const [rows] = await pool.query<BusinessRow[]>(
    `SELECT id
     FROM businesses
     WHERE business_code = ?
     LIMIT 1`,
    ["redspider"]
  );

  return rows.length ? rows[0].id : null;
}

// GET: View all RedSpider services
export async function getManagerServices(
  _req: Request,
  res: Response
) {
  try {
    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [services] = await pool.query<ServiceRow[]>(
      `SELECT id, service_name, description
       FROM services
       WHERE business_id = ?
       ORDER BY service_name ASC`,
      [businessId]
    );

    return res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Manager services retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve services",
    });
  }
}

// POST: Add a new service
export async function createManagerService(
  req: Request,
  res: Response
) {
  try {
    const { serviceName, description } = req.body ?? {};

    if (
      typeof serviceName !== "string" ||
      !serviceName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Service name is required",
      });
    }

    if (serviceName.trim().length > 200) {
      return res.status(400).json({
        success: false,
        message: "Service name cannot exceed 200 characters",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be text",
      });
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const cleanName = serviceName.trim();
    const cleanDescription =
      typeof description === "string"
        ? description.trim() || null
        : null;

    // Prevent duplicate service names for RedSpider.
    const [existing] = await pool.query<ServiceRow[]>(
      `SELECT id, service_name, description
       FROM services
       WHERE business_id = ?
         AND LOWER(service_name) = LOWER(?)
       LIMIT 1`,
      [businessId, cleanName]
    );

    if (existing.length) {
      return res.status(409).json({
        success: false,
        message: "This service already exists",
      });
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO services
       (business_id, service_name, description)
       VALUES (?, ?, ?)`,
      [businessId, cleanName, cleanDescription]
    );

    return res.status(201).json({
      success: true,
      message: "Service added successfully",
      data: {
        id: result.insertId,
        serviceName: cleanName,
        description: cleanDescription,
      },
    });
  } catch (error) {
    console.error("Manager service creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add service",
    });
  }
}

// PUT: Update an existing service
export async function updateManagerService(
  req: Request,
  res: Response
) {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    const { serviceName, description } = req.body ?? {};

    if (serviceName === undefined && description === undefined) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update",
      });
    }

    if (
      serviceName !== undefined &&
      (
        typeof serviceName !== "string" ||
        !serviceName.trim() ||
        serviceName.trim().length > 200
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Service name must be valid and cannot exceed 200 characters",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be text",
      });
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [existing] = await pool.query<ServiceRow[]>(
      `SELECT id, service_name, description
       FROM services
       WHERE id = ? AND business_id = ?
       LIMIT 1`,
      [serviceId, businessId]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    if (serviceName !== undefined) {
      const cleanName = serviceName.trim();

      const [duplicates] = await pool.query<ServiceRow[]>(
        `SELECT id, service_name, description
         FROM services
         WHERE business_id = ?
           AND LOWER(service_name) = LOWER(?)
           AND id != ?
         LIMIT 1`,
        [businessId, cleanName, serviceId]
      );

      if (duplicates.length) {
        return res.status(409).json({
          success: false,
          message: "Another service already uses this name",
        });
      }

      updates.push("service_name = ?");
      values.push(cleanName);
    }

    if (description !== undefined) {
      updates.push("description = ?");
      values.push(
        typeof description === "string"
          ? description.trim() || null
          : null
      );
    }

    values.push(serviceId, businessId);

    await pool.execute<ResultSetHeader>(
      `UPDATE services
       SET ${updates.join(", ")}
       WHERE id = ? AND business_id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
    });
  } catch (error) {
    console.error("Manager service update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update service",
    });
  }
}

// DELETE: Delete a service only if no leads reference it
export async function deleteManagerService(
  req: Request,
  res: Response
) {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [existing] = await pool.query<ServiceRow[]>(
      `SELECT id, service_name, description
       FROM services
       WHERE id = ? AND business_id = ?
       LIMIT 1`,
      [serviceId, businessId]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    const [leadReferences] = await pool.query<CountRow[]>(
      `SELECT COUNT(*) AS total
       FROM leads
       WHERE service_id = ?
         AND business_id = ?`,
      [serviceId, businessId]
    );

    if (leadReferences[0].total > 0) {
      return res.status(409).json({
        success: false,
        message:
          "This service is linked to existing leads and cannot be deleted.",
        data: {
          linkedLeads: leadReferences[0].total,
        },
      });
    }

    await pool.execute<ResultSetHeader>(
      `DELETE FROM services
       WHERE id = ? AND business_id = ?`,
      [serviceId, businessId]
    );

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (error) {
    console.error("Manager service deletion error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete service",
    });
  }
}
