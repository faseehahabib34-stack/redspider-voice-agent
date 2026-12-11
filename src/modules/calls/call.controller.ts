
import type { Request, Response } from "express";
import type { RowDataPacket } from "mysql2";
import { pool } from "../../config/database.js";

interface IdRow extends RowDataPacket {
  id: number;
}

export async function handleVapiWebhook(
  req: Request,
  res: Response
) {
  try {
    const message = req.body?.message;

    if (message?.type !== "end-of-call-report") {
      return res.status(200).json({
        success: true,
        message: "Event received; no call log required",
      });
    }

    const call = message.call;
    const callId = call?.id;

    if (typeof callId !== "string" || !callId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Call ID is missing",
      });
    }

    const [businesses] = await pool.query<IdRow[]>(
      `SELECT id
       FROM businesses
       WHERE business_code = ?
       LIMIT 1`,
      ["redspider"]
    );

    if (businesses.length === 0) {
      return res.status(404).json({
        success: false,
        message: "RedSpider business not found",
      });
    }

    const businessId = businesses[0].id;

    const startedAt = call.startedAt
      ? new Date(call.startedAt)
      : null;

    const endedAt = call.endedAt
      ? new Date(call.endedAt)
      : null;

    const validStartedAt =
      startedAt && !Number.isNaN(startedAt.getTime())
        ? startedAt
        : null;

    const validEndedAt =
      endedAt && !Number.isNaN(endedAt.getTime())
        ? endedAt
        : null;

    const durationSeconds =
      validStartedAt && validEndedAt
        ? Math.max(
            0,
            Math.round(
              (validEndedAt.getTime() -
                validStartedAt.getTime()) / 1000
            )
          )
        : 0;

    const callerPhone =
      typeof call.customer?.number === "string"
        ? call.customer.number
        : null;

    const callStatus =
      typeof message.endedReason === "string"
        ? message.endedReason
        : "completed";

    const transcript =
      typeof message.artifact?.transcript === "string"
        ? message.artifact.transcript
        : null;

    const summary =
      typeof message.analysis?.summary === "string"
        ? message.analysis.summary
        : null;

    await pool.execute(
      `INSERT INTO call_logs
       (business_id, vapi_call_id, caller_phone, call_status,
        duration_seconds, transcript, summary, started_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         caller_phone = VALUES(caller_phone),
         call_status = VALUES(call_status),
         duration_seconds = VALUES(duration_seconds),
         transcript = VALUES(transcript),
         summary = VALUES(summary),
         started_at = VALUES(started_at),
         ended_at = VALUES(ended_at)`,
      [
        businessId,
        callId,
        callerPhone,
        callStatus,
        durationSeconds,
        transcript,
        summary,
        validStartedAt,
        validEndedAt,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Call report saved successfully",
      data: {
        callId,
        durationSeconds,
      },
    });
  } catch (error) {
    console.error("Vapi webhook error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process call report",
    });
  }
}
