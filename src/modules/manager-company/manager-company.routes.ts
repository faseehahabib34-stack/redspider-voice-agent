
import { Router } from "express";

import {
  getManagerCompany,
  updateManagerCompany,
} from "./manager-company.controller.js";

const router = Router();

router.get("/", getManagerCompany);
router.put("/", updateManagerCompany);

export const managerCompanyRoutes = router;
