import { Router } from "express";
import { createLead, updateLead } from "./lead.controller.js";

const router = Router();

router.post("/", createLead);
router.patch("/:id", updateLead);

export const leadRoutes = router;