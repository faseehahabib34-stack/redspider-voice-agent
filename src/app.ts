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

import authRoutes from "./modules/auth/auth.routes.js";
import { sessionMiddleware } from "./modules/auth/session.js";
import { requireManager } from "./modules/auth/auth.middleware.js";
import { managerServicesRoutes } from "./modules/manager-services/manager-services.routes.js";
import { managerKnowledgeRoutes } from "./modules/manager-knowledge/manager-knowledge.routes.js";
import { managerCompanyRoutes } from "./modules/manager-company/manager-company.routes.js";
const app = express();

app.set("trust proxy", 1);

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Manager sessions
app.use(sessionMiddleware);

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "RedSpider Voice Agent API is running",
  });
});
app.use("/api/manager/company", requireManager, managerCompanyRoutes);
app.use("/api/manager/knowledge", requireManager, managerKnowledgeRoutes);
app.use("/api/manager/services", requireManager, managerServicesRoutes);
// Dashboard frontend assets
app.use(
  "/dashboard-assets",
  express.static("dashboard/assets")
);

// Public manager login page
app.get("/", (_req, res) => {
  res.sendFile("login.html", { root: "dashboard" });
});

app.get("/login", (_req, res) => {
  res.sendFile("login.html", { root: "dashboard" });
});

// Protected manager dashboard page
app.get("/dashboard", requireManager, (_req, res) => {
  res.sendFile("index.html", { root: "dashboard" });
});
// Manager authentication
app.use("/api/auth", authRoutes);

// Existing Vapi/API-secret protected routes
app.use("/api/services", apiAuth, servicesRoutes);
app.use("/api/knowledge", apiAuth, knowledgeRoutes);
app.use("/api/leads", apiAuth, leadRoutes);

// Dashboard requires manager login
app.use("/api/dashboard", requireManager, dashboardRoutes);

// Vapi API Request tools
app.use("/api/vapi", apiAuth, vapiToolRoutes);

// Vapi webhook
app.use("/api/calls", vapiWebhookAuth, callRoutes);

app.use(errorHandler);

export default app;