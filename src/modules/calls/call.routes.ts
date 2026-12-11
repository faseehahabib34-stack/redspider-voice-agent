
import { Router } from "express";
import { handleVapiWebhook } from "./call.controller.js";

const router = Router();

router.post("/webhook", handleVapiWebhook);

export const callRoutes = router;
