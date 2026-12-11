
import type { Request, Response } from "express";
import { getServices } from "../../businesses/redspider/services.js";

export async function getServicesController(
  _req: Request,
  res: Response
) {
  try {
    const services = await getServices();

    return res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Services retrieval error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve services",
    });
  }
}
