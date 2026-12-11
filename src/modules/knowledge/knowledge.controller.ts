
import type { Request, Response } from "express";
import type { RowDataPacket } from "mysql2";
import { pool } from "../../config/database.js";

interface KnowledgeDocument extends RowDataPacket {
  id: number;
  title: string;
  content: string;
}

export async function getKnowledge(req: Request, res: Response) {
  try {
    const search = String(req.query.search || "").trim();

    if (!search) {
      return res.status(400).json({
        success: false,
        message: "Please provide a search term",
      });
    }

    const [rows] = await pool.query<KnowledgeDocument[]>(
      `SELECT id, title, content
       FROM knowledge_documents
       WHERE business_id = (
         SELECT id FROM businesses
         WHERE business_code = ?
         LIMIT 1
       )
       AND (title LIKE ? OR content LIKE ?)
       ORDER BY title ASC
       LIMIT 10`,
      ["redspider", `%${search}%`, `%${search}%`]
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Knowledge retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve company knowledge",
    });
  }
}
export async function getCompanyInfo(_req: Request, res: Response) {
  try {
    const [rows] = await pool.query<KnowledgeDocument[]>(
      `SELECT id, title, content
       FROM knowledge_documents
       WHERE business_id = (
         SELECT id FROM businesses
         WHERE business_code = ?
         LIMIT 1
       )
       ORDER BY title ASC`,
      ["redspider"]
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("Company information retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve company information",
    });
  }
}