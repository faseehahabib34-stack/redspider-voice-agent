import { Router } from "express";
import { getKnowledge, getCompanyInfo } from "./knowledge.controller.js";

const router = Router();

router.get("/", getKnowledge);
router.get("/company-info", getCompanyInfo);

export const knowledgeRoutes = router;