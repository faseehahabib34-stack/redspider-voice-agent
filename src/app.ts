
import express from "express";
import cors from "cors";

import { errorHandler } from "./middleware/errorHandler.js";
import { apiAuth } from "./middleware/apiAuth.js";
import { vapiWebhookAuth } from "./middleware/vapiWebhookAuth.js";

import { leadRoutes } from "./modules/leads/lead.routes.js";
import { callRoutes } from "./modules/calls/call.routes.js";
import { knowledgeRoutes } from "./modules/knowledge/knowledge.routes.js";
import { dashboardRoutes } from "./modules/dashboard/dashboard.routes.js";
import { servicesRoutes } from "./modules/services/services.routes.js";
import { vapiToolRoutes } from "./modules/vapi-tools/vapi-tools.routes.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "RedSpider Voice Agent API is running",
  });
});

// Existing routes
app.use("/api/services", apiAuth, servicesRoutes);
app.use("/api/knowledge", apiAuth, knowledgeRoutes);
app.use("/api/leads", apiAuth, leadRoutes);
app.use("/api/dashboard", apiAuth, dashboardRoutes);

// Separate authenticated endpoints for Vapi API Request tools
app.use("/api/vapi", apiAuth, vapiToolRoutes);

// Protected Vapi webhook
app.use("/api/calls", vapiWebhookAuth, callRoutes);

app.use(errorHandler);

export default app;
