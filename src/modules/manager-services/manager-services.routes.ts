
import { Router } from "express";

import {
  getManagerServices,
  createManagerService,
  updateManagerService,
  deleteManagerService,
} from "./manager-services.controller.js";

const router = Router();

router.get("/", getManagerServices);
router.post("/", createManagerService);
router.put("/:id", updateManagerService);
router.delete("/:id", deleteManagerService);

export const managerServicesRoutes = router;
