
import type { Request, Response } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../../config/database.js";

interface CompanyRow extends RowDataPacket {
  id: number;
  name: string;
  website: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  experience: number | null;
  projects_completed: number | null;
  reviews: number | null;
  languages: string | null;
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

// GET: Retrieve RedSpider company information
export async function getManagerCompany(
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

    const [rows] = await pool.query<CompanyRow[]>(
      `SELECT
         id,
         name,
         website,
         description,
         email,
         phone,
         address,
         experience,
         projects_completed,
         reviews,
         languages
       FROM businesses
       WHERE id = ?
       LIMIT 1`,
      [businessId]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Company information not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("Manager company retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve company information",
    });
  }
}

// PUT: Update RedSpider company information
export async function updateManagerCompany(
  req: Request,
  res: Response
) {
  try {
    const {
      website,
      description,
      email,
      phone,
      address,
      experience,
      projectsCompleted,
      reviews,
      languages,
    } = req.body ?? {};

    const textFields = [
      { key: "website", value: website, max: 255 },
      { key: "description", value: description },
      { key: "email", value: email, max: 150 },
      { key: "phone", value: phone, max: 50 },
      { key: "address", value: address },
      { key: "languages", value: languages, max: 255 },
    ];

    const numericFields = [
      { key: "experience", value: experience },
      { key: "projectsCompleted", value: projectsCompleted },
      { key: "reviews", value: reviews },
    ];

    const providedFields = [
      ...textFields.filter((field) => field.value !== undefined),
      ...numericFields.filter((field) => field.value !== undefined),
    ];

    if (!providedFields.length) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update",
      });
    }

    for (const field of textFields) {
      if (field.value === undefined || field.value === null) {
        continue;
      }

      if (typeof field.value !== "string") {
        return res.status(400).json({
          success: false,
          message: `${field.key} must be text`,
        });
      }

      if (
        field.max !== undefined &&
        field.value.trim().length > field.max
      ) {
        return res.status(400).json({
          success: false,
          message: `${field.key} cannot exceed ${field.max} characters`,
        });
      }
    }

    for (const field of numericFields) {
      if (field.value === undefined || field.value === null) {
        continue;
      }

      if (
        typeof field.value !== "number" ||
        !Number.isInteger(field.value) ||
        field.value < 0
      ) {
        return res.status(400).json({
          success: false,
          message: `${field.key} must be a non-negative whole number`,
        });
      }
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    const addTextUpdate = (
      column: string,
      value: string | null | undefined
    ) => {
      if (value === undefined) return;

      updates.push(`${column} = ?`);
      values.push(
        typeof value === "string"
          ? value.trim() || null
          : null
      );
    };

    const addNumberUpdate = (
      column: string,
      value: number | null | undefined
    ) => {
      if (value === undefined) return;

      updates.push(`${column} = ?`);
      values.push(value);
    };

    addTextUpdate("website", website);
    addTextUpdate("description", description);
    addTextUpdate("email", email);
    addTextUpdate("phone", phone);
    addTextUpdate("address", address);
    addTextUpdate("languages", languages);

    addNumberUpdate("experience", experience);
    addNumberUpdate("projects_completed", projectsCompleted);
    addNumberUpdate("reviews", reviews);

    values.push(businessId);

    await pool.execute<ResultSetHeader>(
      `UPDATE businesses
       SET ${updates.join(", ")}
       WHERE id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: "Company information updated successfully",
    });
  } catch (error) {
    console.error("Manager company update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update company information",
    });
  }
}
