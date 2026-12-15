import type { Request, Response } from "express";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { pool } from "../../config/database.js";

interface KnowledgeRow extends RowDataPacket {
  id: number;
  title: string;
  content: string;
  source: string | null;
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

function getDocumentId(value: string | string[]): number | null {
  if (typeof value !== "string") {
    return null;
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

// GET: View all RedSpider knowledge documents
export async function getManagerKnowledge(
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

    const [rows] = await pool.query<KnowledgeRow[]>(
      `SELECT id, title, content, source
       FROM knowledge_documents
       WHERE business_id = ?
       ORDER BY updated_at DESC, title ASC`,
      [businessId]
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Manager knowledge retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve knowledge documents",
    });
  }
}

// POST: Add a knowledge document
export async function createKnowledgeDocument(
  req: Request,
  res: Response
) {
  try {
    const { title, content, source = null } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title and content are required",
      });
    }

    if (
      source !== null &&
      typeof source !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Source must be text or null",
      });
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO knowledge_documents
       (business_id, title, content, source)
       VALUES (?, ?, ?, ?)`,
      [
        businessId,
        title.trim(),
        content.trim(),
        source?.trim() || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Knowledge document added successfully",
      data: {
        id: result.insertId,
        title: title.trim(),
        content: content.trim(),
        source: source?.trim() || null,
      },
    });
  } catch (error) {
    console.error("Knowledge document creation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add knowledge document",
    });
  }
}

// PUT: Update a knowledge document
export async function updateKnowledgeDocument(
  req: Request,
  res: Response
) {
  try {
    const documentId = getDocumentId(req.params.id);

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid knowledge document ID",
      });
    }

    const { title, content, source } = req.body;

    if (
      title === undefined &&
      content === undefined &&
      source === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update",
      });
    }

    if (
      title !== undefined &&
      (typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Title must be a non-empty string",
      });
    }

    if (
      content !== undefined &&
      (typeof content !== "string" || !content.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Content must be a non-empty string",
      });
    }

    if (
      source !== undefined &&
      source !== null &&
      typeof source !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Source must be text or null",
      });
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [existing] = await pool.query<KnowledgeRow[]>(
      `SELECT id, title, content, source
       FROM knowledge_documents
       WHERE id = ? AND business_id = ?
       LIMIT 1`,
      [documentId, businessId]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Knowledge document not found",
      });
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (title !== undefined) {
      updates.push("title = ?");
      values.push(title.trim());
    }

    if (content !== undefined) {
      updates.push("content = ?");
      values.push(content.trim());
    }

    if (source !== undefined) {
      updates.push("source = ?");
      values.push(source?.trim() || null);
    }

    updates.push("updated_at = CURRENT_TIMESTAMP");

    values.push(documentId, businessId);

    await pool.query(
      `UPDATE knowledge_documents
       SET ${updates.join(", ")}
       WHERE id = ? AND business_id = ?`,
      values
    );

    return res.status(200).json({
      success: true,
      message: "Knowledge document updated successfully",
    });
  } catch (error) {
    console.error("Knowledge document update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update knowledge document",
    });
  }
}

// DELETE: Delete a knowledge document
export async function deleteKnowledgeDocument(
  req: Request,
  res: Response
) {
  try {
    const documentId = getDocumentId(req.params.id);

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid knowledge document ID",
      });
    }

    const businessId = await getRedSpiderBusinessId();

    if (!businessId) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const [existing] = await pool.query<KnowledgeRow[]>(
      `SELECT id, title, content, source
       FROM knowledge_documents
       WHERE id = ? AND business_id = ?
       LIMIT 1`,
      [documentId, businessId]
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Knowledge document not found",
      });
    }

    await pool.query(
      `DELETE FROM knowledge_documents
       WHERE id = ? AND business_id = ?`,
      [documentId, businessId]
    );

    return res.status(200).json({
      success: true,
      message: "Knowledge document deleted successfully",
    });
  } catch (error) {
    console.error("Knowledge document deletion error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete knowledge document",
    });
  }
}