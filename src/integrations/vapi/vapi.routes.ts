import { Router } from "express";
import { handleVapiWebhook } from "../../modules/calls/call.controller.js";

const router = Router();

router.post("/webhook", handleVapiWebhook);

export const vapiRoutes = router;