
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

    const keywords = [
      ...new Set(
        search
          .toLowerCase()
          .split(/\s+/)
          .filter((word) => word.length > 1)
      ),
    ];

    if (keywords.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid search term",
      });
    }

    const conditions = keywords
      .map(() => "(title LIKE ? OR content LIKE ?)")
      .join(" OR ");

    const relevance = keywords
      .map(
        () =>
          `(CASE
            WHEN title LIKE ? THEN 3
            WHEN content LIKE ? THEN 1
            ELSE 0
          END)`
      )
      .join(" + ");

    const searchParams = keywords.flatMap((word) => [
      `%${word}%`,
      `%${word}%`,
    ]);

    const relevanceParams = keywords.flatMap((word) => [
      `%${word}%`,
      `%${word}%`,
    ]);

    const [rows] = await pool.query<KnowledgeDocument[]>(
      `SELECT id, title, content
       FROM knowledge_documents
       WHERE business_id = (
         SELECT id FROM businesses
         WHERE business_code = ?
         LIMIT 1
       )
       AND (${conditions})
       ORDER BY (${relevance}) DESC, title ASC
       LIMIT 10`,
      ["redspider", ...searchParams, ...relevanceParams]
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
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
        id,
        name,
        business_code,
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
       WHERE business_code = ?
       LIMIT 1`,
      ["redspider"]
    );

    if (rows.length === 0) {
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
    console.error("Company information retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve company information",
    });
  }
}
