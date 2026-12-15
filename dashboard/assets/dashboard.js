"use strict";

// ==========================================
// REDSPIDER MANAGER DASHBOARD
// ==========================================

// DOM ELEMENTS

const statsContainer = document.getElementById("statsContainer");
const leadsTable = document.getElementById("leadsTable");
const callsTable = document.getElementById("callsTable");
const servicesTable = document.getElementById("servicesTable");
const knowledgeTable = document.getElementById("knowledgeTable");

const pageMessage = document.getElementById("pageMessage");
const pageTitle = document.getElementById("pageTitle");

const SERVICES_API = "/api/manager/services";
const KNOWLEDGE_API = "/api/manager/knowledge";
const COMPANY_API = "/api/manager/company";

let editingServiceId = null;
let editingKnowledgeId = null;
let currentSection = null;


// ==========================================
// API REQUEST FUNCTION
// ==========================================

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...(options.headers || {})
    }
  });

  if (response.status === 401) {
    window.location.href = "/login";
    throw new Error("Your session has expired. Please log in again.");
  }

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Request failed.");
  }

  return result;
}


// ==========================================
// COMMON HELPER FUNCTIONS
// ==========================================

function getData(result) {
  return result.data ?? result.overview ?? result;
}

function getArray(result, possibleKeys) {
  const data = getData(result);

  if (Array.isArray(data)) return data;

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(result?.[key])) return result[key];
  }

  return [];
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
}

function addCell(row, value) {
  const cell = document.createElement("td");
  cell.textContent = formatValue(value);
  row.appendChild(cell);
}

function showTableMessage(table, message, columns) {
  table.replaceChildren();

  const row = document.createElement("tr");
  const cell = document.createElement("td");

  cell.colSpan = columns;
  cell.textContent = message;

  row.appendChild(cell);
  table.appendChild(row);
}


// ==========================================
// 1. OVERVIEW
// ==========================================

function renderStats(result) {
  const data = getData(result);
  const values = [];

  function collect(object) {
    if (!object || typeof object !== "object" || Array.isArray(object)) {
      return;
    }

    for (const [key, value] of Object.entries(object)) {
      if (value && typeof value === "object") {
        collect(value);
      } else if (
        typeof value === "number" &&
        /(total|count|calls|leads)/i.test(key)
      ) {
        values.push({
          label: key,
          value
        });
      }
    }
  }

  collect(data);
  statsContainer.replaceChildren();

  if (!values.length) {
    const card = document.createElement("div");
    card.className = "stat-card";
    card.textContent = "No overview statistics available.";
    statsContainer.appendChild(card);
    return;
  }

  values.slice(0, 6).forEach((item) => {
    const card = document.createElement("div");
    card.className = "stat-card";

    const label = document.createElement("p");
    label.className = "stat-label";
    label.textContent = item.label.replace(/_/g, " ");

    const value = document.createElement("h3");
    value.textContent = item.value;

    card.append(label, value);
    statsContainer.appendChild(card);
  });
}

async function loadDashboard() {
  pageMessage.textContent = "Loading dashboard information...";

  try {
    const manager = await apiRequest("/api/auth/me");

    document.getElementById("managerEmail").textContent =
      manager.manager?.email || "Manager";

    const overview = await apiRequest("/api/dashboard/overview");

    renderStats(overview);

    pageMessage.textContent = "Dashboard information loaded.";
  } catch (error) {
    pageMessage.textContent = error.message;
    console.error(error);
  }
}


// ==========================================
// 2. LEADS
// ==========================================

function renderLeads(result) {
  const leads = getArray(result, [
    "leads",
    "recentLeads",
    "results"
  ]);

  leadsTable.replaceChildren();

  if (!leads.length) {
    showTableMessage(leadsTable, "No leads found.", 5);
    return;
  }

  leads.forEach((lead) => {
    const row = document.createElement("tr");

    addCell(row, lead.full_name ?? lead.name ?? lead.customer_name);
    addCell(row, lead.phone ?? lead.customer_phone);
    addCell(row, lead.service_name ?? lead.service ?? lead.service_interest);
    addCell(row, lead.status ?? lead.lead_status);
    addCell(row, lead.created_at);

    leadsTable.appendChild(row);
  });
}

async function loadLeads() {
  showTableMessage(leadsTable, "Loading leads...", 5);

  try {
    const result = await apiRequest("/api/dashboard/recent-leads");
    renderLeads(result);
  } catch (error) {
    showTableMessage(leadsTable, error.message, 5);
    console.error(error);
  }
}


// ==========================================
// 3. CALL LOGS
// ==========================================

function renderCalls(result) {
  const calls = getArray(result, [
    "calls",
    "recentCalls",
    "results"
  ]);

  callsTable.replaceChildren();

  if (!calls.length) {
    showTableMessage(callsTable, "No call records found.", 5);
    return;
  }

  calls.forEach((call) => {
    const row = document.createElement("tr");

    addCell(row, call.caller_phone ?? call.phone);
    addCell(row, call.status);
    addCell(row, call.duration);
    addCell(row, call.summary);
    addCell(row, call.created_at ?? call.started_at);

    callsTable.appendChild(row);
  });
}

async function loadCalls() {
  showTableMessage(callsTable, "Loading calls...", 5);

  try {
    const result = await apiRequest("/api/dashboard/recent-calls");
    renderCalls(result);
  } catch (error) {
    showTableMessage(callsTable, error.message, 5);
    console.error(error);
  }
}


// ==========================================
// 4. SERVICES MANAGEMENT
// ==========================================

const serviceForm = document.getElementById("serviceForm");
const serviceNameInput = document.getElementById("serviceName");
const serviceDescriptionInput = document.getElementById("serviceDescription");
const serviceMessage = document.getElementById("serviceMessage");
const serviceFormTitle = document.getElementById("serviceFormTitle");
const saveServiceButton = document.getElementById("saveServiceButton");
const cancelEditButton = document.getElementById("cancelEditButton");

function showServiceMessage(message, type = "success") {
  serviceMessage.textContent = message;
  serviceMessage.className = `service-message ${type}`;
}

function resetServiceForm() {
  editingServiceId = null;
  serviceForm.reset();

  serviceFormTitle.textContent = "Add New Service";
  saveServiceButton.textContent = "Add Service";
  cancelEditButton.classList.add("hidden");
}

async function loadServices() {
  showTableMessage(servicesTable, "Loading services...", 4);

  try {
    const result = await apiRequest(SERVICES_API);
    renderServices(result.data || []);
  } catch (error) {
    showTableMessage(servicesTable, error.message, 4);
    showServiceMessage(error.message, "error");
  }
}

function renderServices(services) {
  servicesTable.replaceChildren();

  if (!services.length) {
    showTableMessage(servicesTable, "No services found.", 4);
    return;
  }

  services.forEach((service) => {
    const row = document.createElement("tr");

    addCell(row, service.id);
    addCell(row, service.service_name);
    addCell(row, service.description);

    const actionsCell = document.createElement("td");
    actionsCell.className = "service-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit-button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      startEditingService(service);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      deleteService(service.id, service.service_name);
    });

    actionsCell.append(editButton, deleteButton);
    row.appendChild(actionsCell);
    servicesTable.appendChild(row);
  });
}

function startEditingService(service) {
  editingServiceId = service.id;

  serviceNameInput.value = service.service_name || "";
  serviceDescriptionInput.value = service.description || "";

  serviceFormTitle.textContent = "Edit Service";
  saveServiceButton.textContent = "Save Changes";
  cancelEditButton.classList.remove("hidden");

  showServiceMessage("Editing: " + service.service_name);
  serviceNameInput.focus();
}

serviceForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const serviceName = serviceNameInput.value.trim();
  const description = serviceDescriptionInput.value.trim();

  if (!serviceName) {
    showServiceMessage("Please enter a service name.", "error");
    return;
  }

  const body = {
    serviceName,
    description: description || null
  };

  const isEditing = editingServiceId !== null;

  const url = isEditing
    ? `${SERVICES_API}/${editingServiceId}`
    : SERVICES_API;

  try {
    saveServiceButton.disabled = true;
    saveServiceButton.textContent = isEditing ? "Saving..." : "Adding...";

    const result = await apiRequest(url, {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    resetServiceForm();

    showServiceMessage(
      result.message || "Service saved successfully."
    );

    await loadServices();
  } catch (error) {
    showServiceMessage(error.message, "error");
  } finally {
    saveServiceButton.disabled = false;
    saveServiceButton.textContent =
      editingServiceId !== null ? "Save Changes" : "Add Service";
  }
});

cancelEditButton.addEventListener("click", () => {
  resetServiceForm();
  showServiceMessage("Edit cancelled.");
});

async function deleteService(serviceId, serviceName) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${serviceName}"?`
  );

  if (!confirmed) return;

  try {
    const result = await apiRequest(`${SERVICES_API}/${serviceId}`, {
      method: "DELETE"
    });

    if (editingServiceId === serviceId) {
      resetServiceForm();
    }

    showServiceMessage(
      result.message || "Service deleted successfully."
    );

    await loadServices();
  } catch (error) {
    showServiceMessage(error.message, "error");
  }
}


// ==========================================
// 5. KNOWLEDGE BASE MANAGEMENT
// ==========================================

const knowledgeForm = document.getElementById("knowledgeForm");
const knowledgeTitleInput = document.getElementById("knowledgeTitle");
const knowledgeContentInput = document.getElementById("knowledgeContent");
const knowledgeSourceInput = document.getElementById("knowledgeSource");
const knowledgeMessage = document.getElementById("knowledgeMessage");
const knowledgeFormTitle = document.getElementById("knowledgeFormTitle");
const saveKnowledgeButton = document.getElementById("saveKnowledgeButton");
const cancelKnowledgeEditButton = document.getElementById("cancelKnowledgeEditButton");

function showKnowledgeMessage(message, type = "success") {
  knowledgeMessage.textContent = message;
  knowledgeMessage.className = `service-message ${type}`;
}

function resetKnowledgeForm() {
  editingKnowledgeId = null;
  knowledgeForm.reset();

  knowledgeFormTitle.textContent = "Add Knowledge Document";
  saveKnowledgeButton.textContent = "Add Document";
  cancelKnowledgeEditButton.classList.add("hidden");
}

async function loadKnowledge() {
  showTableMessage(knowledgeTable, "Loading documents...", 4);

  try {
    const result = await apiRequest(KNOWLEDGE_API);
    renderKnowledge(result.data || []);
  } catch (error) {
    showTableMessage(knowledgeTable, error.message, 4);
    showKnowledgeMessage(error.message, "error");
  }
}

function renderKnowledge(documents) {
  knowledgeTable.replaceChildren();

  if (!documents.length) {
    showTableMessage(
      knowledgeTable,
      "No knowledge documents found.",
      4
    );
    return;
  }

  documents.forEach((knowledgeDoc) => {
    const row = document.createElement("tr");

    addCell(row, knowledgeDoc.id);
    addCell(row, knowledgeDoc.title);
    addCell(row, knowledgeDoc.source);

    const actionsCell = document.createElement("td");
    actionsCell.className = "knowledge-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit-button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      startEditingKnowledge(knowledgeDoc);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      deleteKnowledge(knowledgeDoc.id, knowledgeDoc.title);
    });

    actionsCell.append(editButton, deleteButton);
    row.appendChild(actionsCell);
    knowledgeTable.appendChild(row);
  });
}

function startEditingKnowledge(knowledgeDoc) {
  editingKnowledgeId = knowledgeDoc.id;

  knowledgeTitleInput.value = knowledgeDoc.title || "";
  knowledgeContentInput.value = knowledgeDoc.content || "";
  knowledgeSourceInput.value = knowledgeDoc.source || "";

  knowledgeFormTitle.textContent = "Edit Knowledge Document";
  saveKnowledgeButton.textContent = "Save Changes";
  cancelKnowledgeEditButton.classList.remove("hidden");

  showKnowledgeMessage(
    "Editing: " + knowledgeDoc.title
  );

  knowledgeTitleInput.focus();
}

knowledgeForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = knowledgeTitleInput.value.trim();
  const content = knowledgeContentInput.value.trim();
  const source = knowledgeSourceInput.value.trim();

  if (!title || !content) {
    showKnowledgeMessage(
      "Title and content are required.",
      "error"
    );
    return;
  }

  const body = {
    title,
    content,
    source: source || null
  };

  const isEditing = editingKnowledgeId !== null;

  const url = isEditing
    ? `${KNOWLEDGE_API}/${editingKnowledgeId}`
    : KNOWLEDGE_API;

  try {
    saveKnowledgeButton.disabled = true;
    saveKnowledgeButton.textContent = isEditing ? "Saving..." : "Adding...";

    const result = await apiRequest(url, {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    resetKnowledgeForm();

    showKnowledgeMessage(
      result.message || "Knowledge document saved successfully."
    );

    await loadKnowledge();
  } catch (error) {
    showKnowledgeMessage(error.message, "error");
  } finally {
    saveKnowledgeButton.disabled = false;
    saveKnowledgeButton.textContent =
      editingKnowledgeId !== null ? "Save Changes" : "Add Document";
  }
});

cancelKnowledgeEditButton.addEventListener("click", () => {
  resetKnowledgeForm();
  showKnowledgeMessage("Editing cancelled.");
});

async function deleteKnowledge(documentId, documentTitle) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${documentTitle}"?`
  );

  if (!confirmed) return;

  try {
    const result = await apiRequest(
      `${KNOWLEDGE_API}/${documentId}`,
      { method: "DELETE" }
    );

    if (editingKnowledgeId === documentId) {
      resetKnowledgeForm();
    }

    showKnowledgeMessage(
      result.message || "Knowledge document deleted successfully."
    );

    await loadKnowledge();
  } catch (error) {
    showKnowledgeMessage(error.message, "error");
  }
}



// ==========================================
// 6. COMPANY INFORMATION MANAGEMENT
// ==========================================

const companyForm = document.getElementById("companyForm");
const companyMessage = document.getElementById("companyMessage");
const saveCompanyButton = document.getElementById("saveCompanyButton");

const companyRecord = document.getElementById("companyRecord");
const companyRecordCard = document.getElementById("companyRecordCard");
const companyEditCard = document.getElementById("companyEditCard");

const editCompanyButton = document.getElementById("editCompanyButton");
const cancelCompanyEditButton = document.getElementById("cancelCompanyEditButton");
const refreshCompanyButton = document.getElementById("refreshCompanyButton");

const companyFields = {
  website: document.getElementById("companyWebsite"),
  email: document.getElementById("companyEmail"),
  phone: document.getElementById("companyPhone"),
  languages: document.getElementById("companyLanguages"),
  experience: document.getElementById("companyExperience"),
  projectsCompleted: document.getElementById("companyProjects"),
  reviews: document.getElementById("companyReviews"),
  address: document.getElementById("companyAddress"),
  description: document.getElementById("companyDescription")
};

let savedCompanyData = null;

function showCompanyMessage(message, type = "success") {
  companyMessage.textContent = message;
  companyMessage.className = `service-message ${type}`;
}

function populateCompanyForm(company) {
  companyFields.website.value = company.website || "";
  companyFields.email.value = company.email || "";
  companyFields.phone.value = company.phone || "";
  companyFields.languages.value = company.languages || "";

  companyFields.experience.value = company.experience ?? "";
  companyFields.projectsCompleted.value =
    company.projects_completed ?? "";

  companyFields.reviews.value = company.reviews ?? "";
  companyFields.address.value = company.address || "";
  companyFields.description.value = company.description || "";
}

function addCompanyRecordItem(label, value, fullWidth = false) {
  const item = document.createElement("div");
  item.className = "company-record-item";

  if (fullWidth) {
    item.classList.add("company-record-full-width");
  }

  const heading = document.createElement("span");
  heading.className = "company-record-label";
  heading.textContent = label;

  const content = document.createElement("p");
  content.className = "company-record-value";
  content.textContent =
    value === null || value === undefined || value === ""
      ? "Not provided"
      : String(value);

  item.append(heading, content);
  companyRecord.appendChild(item);
}

function renderCompanyRecord(company) {
  companyRecord.replaceChildren();

  addCompanyRecordItem("Website", company.website);
  addCompanyRecordItem("Email", company.email);
  addCompanyRecordItem("Phone", company.phone);
  addCompanyRecordItem("Languages", company.languages);

  addCompanyRecordItem(
    "Years of Experience",
    company.experience !== null && company.experience !== undefined
      ? `${company.experience}+ years`
      : null
  );

  addCompanyRecordItem(
    "Projects Completed",
    company.projects_completed
  );

  addCompanyRecordItem("Reviews", company.reviews);

  addCompanyRecordItem(
    "Office Address",
    company.address,
    true
  );

  addCompanyRecordItem(
    "Company Description",
    company.description,
    true
  );
}

function openCompanyEditMode() {
  if (!savedCompanyData) return;

  populateCompanyForm(savedCompanyData);

  companyRecordCard.classList.add("hidden");
  companyEditCard.classList.remove("hidden");

  showCompanyMessage("");
}

function closeCompanyEditMode() {
  companyEditCard.classList.add("hidden");
  companyRecordCard.classList.remove("hidden");

  if (savedCompanyData) {
    renderCompanyRecord(savedCompanyData);
  }

  showCompanyMessage("Editing cancelled.");
}

async function loadCompany() {
  showCompanyMessage("Loading company information...");

  try {
    const result = await apiRequest(COMPANY_API);
    const company = result.data;

    if (!company) {
      throw new Error("Company information was not returned.");
    }

    savedCompanyData = company;

    renderCompanyRecord(company);
    populateCompanyForm(company);

    companyEditCard.classList.add("hidden");
    companyRecordCard.classList.remove("hidden");

    showCompanyMessage("Company information loaded.");
  } catch (error) {
    showCompanyMessage(error.message, "error");
    console.error("Company loading error:", error);
  }
}

editCompanyButton.addEventListener("click", openCompanyEditMode);

cancelCompanyEditButton.addEventListener(
  "click",
  closeCompanyEditMode
);

refreshCompanyButton.addEventListener("click", loadCompany);

companyForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const body = {
    website: companyFields.website.value.trim(),
    email: companyFields.email.value.trim(),
    phone: companyFields.phone.value.trim(),
    languages: companyFields.languages.value.trim(),

    experience: companyFields.experience.value === ""
      ? null
      : Number(companyFields.experience.value),

    projectsCompleted: companyFields.projectsCompleted.value === ""
      ? null
      : Number(companyFields.projectsCompleted.value),

    reviews: companyFields.reviews.value === ""
      ? null
      : Number(companyFields.reviews.value),

    address: companyFields.address.value.trim(),
    description: companyFields.description.value.trim()
  };

  for (const key of [
    "experience",
    "projectsCompleted",
    "reviews"
  ]) {
    if (
      body[key] !== null &&
      (!Number.isInteger(body[key]) || body[key] < 0)
    ) {
      showCompanyMessage(
        "Experience, projects and reviews must be non-negative whole numbers.",
        "error"
      );
      return;
    }
  }

  try {
    saveCompanyButton.disabled = true;
    saveCompanyButton.textContent = "Saving...";

    const result = await apiRequest(COMPANY_API, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    showCompanyMessage(
      result.message || "Company information updated successfully."
    );

    await loadCompany();

  } catch (error) {
    showCompanyMessage(error.message, "error");
  } finally {
    saveCompanyButton.disabled = false;
    saveCompanyButton.textContent = "Save Changes";
  }
});

// ==========================================
// 7. TAB NAVIGATION
// ==========================================

const pageTitles = {
  overview: "Dashboard Overview",
  company: "Company Information",
  knowledge: "Knowledge Base",
  services: "Services Management",
  leads: "Customer Leads",
  calls: "Call Logs"
};

async function showSection(sectionId) {
  if (!Object.prototype.hasOwnProperty.call(pageTitles, sectionId)) {
    sectionId = "overview";
  }

  if (currentSection === sectionId) return;

  currentSection = sectionId;

  document.querySelectorAll(".content-section").forEach((section) => {
    section.classList.remove("active-section");
  });

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.remove("active");
  });

  const selectedSection = document.getElementById(sectionId);

  const selectedLink = document.querySelector(
    `.nav-link[data-section="${sectionId}"]`
  );

  if (selectedSection) {
    selectedSection.classList.add("active-section");
  }

  if (selectedLink) {
    selectedLink.classList.add("active");
  }

  pageTitle.textContent = pageTitles[sectionId];

  if (sectionId === "overview") {
    await loadDashboard();
  } else if (sectionId === "company") {
    await loadCompany();
  } else if (sectionId === "services") {
    await loadServices();
  } else if (sectionId === "knowledge") {
    await loadKnowledge();
  } else if (sectionId === "leads") {
    await loadLeads();
  } else if (sectionId === "calls") {
    await loadCalls();
  }
}


// ==========================================
// NAVIGATION EVENTS
// ==========================================

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();

    const sectionId = link.dataset.section;

    history.replaceState(null, "", `#${sectionId}`);

    showSection(sectionId);
  });
});


// ==========================================
// REFRESH BUTTONS
// ==========================================

document.getElementById("refreshButton")
  .addEventListener("click", loadLeads);

document.getElementById("refreshServicesButton")
  .addEventListener("click", loadServices);

document.getElementById("refreshKnowledgeButton")
  .addEventListener("click", loadKnowledge);

document.getElementById("refreshCallsButton")
  .addEventListener("click", loadCalls);


// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logoutButton")
  .addEventListener("click", async () => {
    try {
      await apiRequest("/api/auth/logout", {
        method: "POST"
      });

      window.location.href = "/login";
    } catch (error) {
      alert(error.message);
    }
  });


// ==========================================
// INITIAL DASHBOARD LOAD
// ==========================================

const initialSection =
  window.location.hash.replace("#", "") || "overview";

showSection(initialSection);