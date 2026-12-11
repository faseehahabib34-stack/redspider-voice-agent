
import { Router } from "express";

import {
  getDashboardOverview,
  getRecentCalls,
  getRecentLeads,
} from "./dashboard.controller.js";

const router = Router();

router.get("/overview", getDashboardOverview);
router.get("/recent-calls", getRecentCalls);
router.get("/recent-leads", getRecentLeads);

export const dashboardRoutes = router;
