import { Router } from "express";

import {
  getManagerKnowledge,
  createKnowledgeDocument,
  updateKnowledgeDocument,
  deleteKnowledgeDocument,
} from "./manager-knowledge.controller.js";

const router = Router();

router.get("/", getManagerKnowledge);
router.post("/", createKnowledgeDocument);
router.put("/:id", updateKnowledgeDocument);
router.delete("/:id", deleteKnowledgeDocument);

export const managerKnowledgeRoutes = router;