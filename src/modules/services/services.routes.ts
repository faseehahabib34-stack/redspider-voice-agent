
import { Router } from "express";
import { getServicesController } from "./services.controller.js";

const router = Router();

router.get("/", getServicesController);

export const servicesRoutes = router;
