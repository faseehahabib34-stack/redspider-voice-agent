import { Router } from "express";

import { getServicesController } from "../services/services.controller.js";
import {
  getKnowledge,
  getCompanyInfo,
} from "../knowledge/knowledge.controller.js";
import {
  createLead,
  updateLead,
} from "../leads/lead.controller.js";

const router = Router();

router.get("/company-info", getCompanyInfo);
router.get("/services", getServicesController);
router.get("/knowledge", getKnowledge);
router.post("/leads", createLead);
router.patch("/leads/:id", updateLead);

export const vapiToolRoutes = router;