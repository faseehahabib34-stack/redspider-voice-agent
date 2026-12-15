
import type { Request, Response } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../../config/database.js";
import { isValidEmail, isValidPhone } from "../../core/validation.js";

interface IdRow extends RowDataPacket {
  id: number;
}

interface ExistingLeadRow extends RowDataPacket {
  id: number;
  requirements: string | null;
}

export async function createLead(req: Request, res: Response) {
  try {
    const {
      name,
      companyName,
      phone,
      email,
      serviceId,
      requirements,
      callId,
    } = req.body ?? {};

    // Validate phone
    if (typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer phone number is required",
      });
    }

    const normalizedPhone = phone.trim();

    if (!isValidPhone(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number",
      });
    }

    if (normalizedPhone.length > 30) {
      return res.status(400).json({
        success: false,
        message: "Phone number must not exceed 30 characters",
      });
    }

    // Validate optional service ID
    let parsedServiceId: number | null = null;

    if (
      serviceId !== undefined &&
      serviceId !== null &&
      serviceId !== ""
    ) {
      parsedServiceId = Number(serviceId);

      if (!Number.isInteger(parsedServiceId) || parsedServiceId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid service ID",
        });
      }
    }

    // Validate call ID
    let normalizedCallId: string | null = null;

    if (callId !== undefined && callId !== null) {
      if (typeof callId !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid call ID",
        });
      }

      normalizedCallId = callId.trim() || null;

      if (normalizedCallId && normalizedCallId.length > 150) {
        return res.status(400).json({
          success: false,
          message: "Call ID must not exceed 150 characters",
        });
      }
    }

    // Validate name
    if (name !== undefined && name !== null && typeof name !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid customer name",
      });
    }

    const normalizedName =
      typeof name === "string" ? name.trim() || null : null;

    if (normalizedName && normalizedName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Name must not exceed 150 characters",
      });
    }

    // Validate company name
    if (
      companyName !== undefined &&
      companyName !== null &&
      typeof companyName !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid company name",
      });
    }

    const normalizedCompanyName =
      typeof companyName === "string"
        ? companyName.trim() || null
        : null;

    if (
      normalizedCompanyName &&
      normalizedCompanyName.length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Company name must not exceed 200 characters",
      });
    }

    // Validate email
    if (email !== undefined && email !== null && email !== "") {
      if (typeof email !== "string" || !isValidEmail(email.trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address",
        });
      }
    }

    const normalizedEmail =
      typeof email === "string" ? email.trim() || null : null;

    if (normalizedEmail && normalizedEmail.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Email must not exceed 150 characters",
      });
    }

    // Validate requirements
    if (
      requirements !== undefined &&
      (
        requirements === null ||
        typeof requirements !== "object" ||
        Array.isArray(requirements)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Requirements must be a JSON object",
      });
    }

    const normalizedRequirements = JSON.stringify(requirements ?? {});

    // Find RedSpider business
    const [businesses] = await pool.query<IdRow[]>(
      `SELECT id
       FROM businesses
       WHERE business_code = ?
       LIMIT 1`,
      ["redspider"]
    );

    if (!businesses.length) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const businessId = businesses[0].id;

    // Validate service only when a service ID is provided
    if (parsedServiceId !== null) {
      const [services] = await pool.query<IdRow[]>(
        `SELECT id
         FROM services
         WHERE id = ? AND business_id = ?
         LIMIT 1`,
        [parsedServiceId, businessId]
      );

      if (!services.length) {
        return res.status(400).json({
          success: false,
          message: "Selected service does not belong to RedSpider",
        });
      }
    }

    // Insert a new lead or update an existing lead for the same call.
    // The unique index on (business_id, call_id) handles duplicate calls.
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO leads
       (
         business_id,
         call_id,
         name,
         company_name,
         phone,
         email,
         service_id,
         requirements
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         id = LAST_INSERT_ID(id),
         name = COALESCE(VALUES(name), name),
         company_name = COALESCE(VALUES(company_name), company_name),
         phone = COALESCE(VALUES(phone), phone),
         email = COALESCE(VALUES(email), email),
         service_id = COALESCE(VALUES(service_id), service_id),
         requirements = CASE
           WHEN VALUES(requirements) = '{}' THEN requirements
           ELSE VALUES(requirements)
         END`,
      [
        businessId,
        normalizedCallId,
        normalizedName,
        normalizedCompanyName,
        normalizedPhone,
        normalizedEmail,
        parsedServiceId,
        normalizedRequirements,
      ]
    );

    const wasUpdated = result.affectedRows !== 1;

    return res.status(wasUpdated ? 200 : 201).json({
      success: true,
      message: wasUpdated
        ? "Existing customer enquiry updated successfully"
        : "Customer enquiry saved successfully",
      data: {
        leadId: result.insertId,
        updated: wasUpdated,
      },
    });
  } catch (error) {
    console.error("Lead creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save customer enquiry",
    });
  }
}

export async function updateLead(req: Request, res: Response) {
  try {
    const rawLeadId = req.params.id ?? req.body?.leadId;
    const leadId = Number(rawLeadId);

    if (!Number.isInteger(leadId) || leadId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }

    const {
      name,
      companyName,
      phone,
      email,
      serviceId,
      requirements,
    } = req.body ?? {};

    // Check that this lead belongs to RedSpider.
    const [existingLeads] = await pool.query<ExistingLeadRow[]>(
      `SELECT id, requirements
       FROM leads
       WHERE id = ?
         AND business_id = (
           SELECT id FROM businesses
           WHERE business_code = ?
           LIMIT 1
         )
       LIMIT 1`,
      [leadId, "redspider"]
    );

    if (!existingLeads.length) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    if (name !== undefined) {
      if (name !== null && typeof name !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid customer name",
        });
      }

      updates.push("name = ?");
      values.push(typeof name === "string" ? name.trim() || null : null);
    }

    if (companyName !== undefined) {
      if (companyName !== null && typeof companyName !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid company name",
        });
      }

      updates.push("company_name = ?");
      values.push(
        typeof companyName === "string"
          ? companyName.trim() || null
          : null
      );
    }

    if (phone !== undefined) {
      if (typeof phone !== "string" || !isValidPhone(phone.trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number",
        });
      }

      if (phone.trim().length > 30) {
        return res.status(400).json({
          success: false,
          message: "Phone number must not exceed 30 characters",
        });
      }

      updates.push("phone = ?");
      values.push(phone.trim());
    }

    if (email !== undefined) {
      if (
        email !== null &&
        email !== "" &&
        (typeof email !== "string" || !isValidEmail(email.trim()))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address",
        });
      }

      if (typeof email === "string" && email.trim().length > 150) {
        return res.status(400).json({
          success: false,
          message: "Email must not exceed 150 characters",
        });
      }

      updates.push("email = ?");
      values.push(
        typeof email === "string" ? email.trim() || null : null
      );
    }

    if (serviceId !== undefined) {
      if (serviceId === null || serviceId === "") {
        updates.push("service_id = ?");
        values.push(null);
      } else {
        const parsedServiceId = Number(serviceId);

        if (!Number.isInteger(parsedServiceId) || parsedServiceId <= 0) {
          return res.status(400).json({
            success: false,
            message: "A valid service ID is required",
          });
        }

        const [services] = await pool.query<IdRow[]>(
          `SELECT id
           FROM services
           WHERE id = ?
             AND business_id = (
               SELECT id FROM businesses
               WHERE business_code = ?
               LIMIT 1
             )
           LIMIT 1`,
          [parsedServiceId, "redspider"]
        );

        if (!services.length) {
          return res.status(400).json({
            success: false,
            message: "Selected service does not belong to RedSpider",
          });
        }

        updates.push("service_id = ?");
        values.push(parsedServiceId);
      }
    }

    if (requirements !== undefined) {
      if (
        requirements === null ||
        typeof requirements !== "object" ||
        Array.isArray(requirements)
      ) {
        return res.status(400).json({
          success: false,
          message: "Requirements must be a JSON object",
        });
      }

      let existingRequirements: Record<string, unknown> = {};

      try {
        const storedRequirements = existingLeads[0].requirements;

        if (storedRequirements) {
          const parsed = JSON.parse(storedRequirements);

          if (
            parsed === null ||
            typeof parsed !== "object" ||
            Array.isArray(parsed)
          ) {
            throw new Error("Stored requirements are not a JSON object");
          }

          existingRequirements = parsed as Record<string, unknown>;
        }
      } catch {
        return res.status(500).json({
          success: false,
          message: "Existing lead requirements contain invalid JSON",
        });
      }

      const mergedRequirements = {
        ...existingRequirements,
        ...requirements,
      };

      updates.push("requirements = ?");
      values.push(JSON.stringify(mergedRequirements));
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update",
      });
    }

    const sql = `
      UPDATE leads
      SET ${updates.join(", ")}
      WHERE id = ?
        AND business_id = (
          SELECT id FROM businesses
          WHERE business_code = ?
          LIMIT 1
        )
    `;

    const params = [...values, leadId, "redspider"];

    const [result] = await pool.execute<ResultSetHeader>(sql, params);

    return res.status(200).json({
      success: true,
      message: "Lead updated successfully",
      data: {
        leadId,
        affectedRows: result.affectedRows,
      },
    });
  } catch (error) {
    console.error("Lead update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update customer enquiry",
    });
  }
}
