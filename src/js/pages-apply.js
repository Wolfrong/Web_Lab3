import { ItemService } from "./services/ItemService.js";
import { HashRouter, parseRoute, routeHref } from "./router/HashRouter.js";

const service = new ItemService();
const form = document.querySelector("#application-form");
const submit = form.querySelector('button[type="submit"]');
const status = document.querySelector("#application-notice");
const jobStatus = document.querySelector("#apply-job-status");
const feedback = document.querySelector("#apply-job-feedback");
const retry = document.querySelector("#apply-job-retry");
const content = document.querySelectorAll(".apply__header, .apply__layout");
const breadcrumb = document.querySelector("#apply-job-breadcrumb");
const back = document.querySelector(".apply .page-back");
const phone = form.elements.phone;
const cvInput = form.elements.cv;
const fileLabel = form.querySelector(".application__dropzone strong");
const draftKey = "job-board-application-draft";
const fields = ["name", "email", "phone", "linkedin"];
let selectedJobId = null;
let currentRequest = 0;

const getJobId = () => {
  const route = parseRoute(location.hash);
  return route.page === "item" ? route.id : null;
};
const showContent = (visible) => {
  content.forEach((element) => { element.hidden = !visible; });
  feedback.hidden = visible;
};
const notify = (message, type = "") => {
  status.textContent = message;
  status.classList.toggle("application__notice--error", type === "error");
  status.classList.toggle("application__notice--success", type === "success");
};
const validatePhone = () => {
  const digits = phone.value.replace(/\D/g, "").length;
  phone.setCustomValidity(phone.value && (digits < 7 || digits > 15) ? "Enter a phone number with 7 to 15 digits." : "");
};
const validateCv = () => {
  const file = cvInput.files?.[0];
  cvInput.setCustomValidity(file && !/\.(pdf|doc|docx)$/i.test(file.name) ? "Please upload a PDF, DOC or DOCX CV." : "");
  fileLabel.textContent = file ? file.name : "Drop your CV here";
};
const clearDraft = () => {
  try { localStorage.removeItem(draftKey); } catch { /* Storage may be unavailable. */ }
};
try {
  const draft = JSON.parse(localStorage.getItem(draftKey) || "{}");
  for (const name of fields) {
    if (typeof draft[name] === "string") { form.elements[name].value = draft[name]; }
  }
} catch {
  clearDraft();
}
validatePhone();
form.addEventListener("input", () => {
  validatePhone();
  try {
    const draft = Object.fromEntries(fields.map((name) => [name, form.elements[name].value]));
    localStorage.setItem(draftKey, JSON.stringify(draft));
  } catch { /* POST remains available without local storage. */ }
});
cvInput.addEventListener("change", () => {
  validateCv();
  if (!cvInput.validity.valid) { notify(cvInput.validationMessage, "error"); }
  else { notify(""); }
});
form.addEventListener("invalid", (event) => {
  notify(event.target.validationMessage, "error");
}, true);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  validatePhone();
  validateCv();
  if (!form.reportValidity()) { return; }
  if (selectedJobId === null || submit.disabled) { return; }
  const request = currentRequest;
  const payload = {
    jobId: selectedJobId,
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim(),
    phone: phone.value.trim(),
    linkedin: form.elements.linkedin.value.trim(),
    cvName: cvInput.files[0].name,
    date: new Date().toISOString(),
    status: "submitted"
  };
  submit.disabled = true;
  notify("Sending application...");
  try {
    await service.apply(payload);
    if (request !== currentRequest) { return; }
    clearDraft();
    form.reset();
    validatePhone();
    validateCv();
    notify("Application submitted successfully!", "success");
  } catch {
    if (request === currentRequest) {
      notify("Could not submit the application. Check that json-server is running and try again.", "error");
    }
  } finally {
    if (request === currentRequest) { submit.disabled = false; }
  }
});

async function loadJob(force = false) {
  const request = ++currentRequest;
  const id = getJobId();
  selectedJobId = null;
  submit.disabled = true;
  retry.hidden = true;
  showContent(false);
  notify("");
  jobStatus.classList.remove("apply__status--error");
  jobStatus.textContent = "Loading job information...";
  breadcrumb.textContent = "Job details";
  const listHref = routeHref("list", { search: location.search });
  breadcrumb.href = listHref;
  back.href = listHref;
  for (const link of document.querySelectorAll('.breadcrumbs a[data-i18n="common.jobsCatalog"]')) {
    link.href = listHref;
  }
  back.lastChild.textContent = "Back to all jobs";
  document.title = "Job Board | Apply";
  if (id === null) {
    jobStatus.textContent = "Choose a job from the catalog to apply.";
    return;
  }
  try {
    const job = await service.find(id, force);
    if (request !== currentRequest) { return; }
    const detailsHref = routeHref("item", { id, search: location.search });
    breadcrumb.textContent = job.title;
    breadcrumb.href = detailsHref;
    back.href = detailsHref;
    back.lastChild.textContent = "Back to job details";
    document.title = `Apply for ${job.title} | Job Board`;
    document.querySelector(".apply-sidebar__back").href = detailsHref;
    document.querySelector(".apply-sidebar__job-title").textContent = job.title;
    document.querySelector(".apply-sidebar__company").textContent = job.company;
    document.querySelector(".apply__title").textContent = `Apply for ${job.title}`;
    document.querySelector(".apply-sidebar__skills").replaceChildren(...(job.stack || []).map((tag) => {
      const li = document.createElement("li");
      li.textContent = tag;
      return li;
    }));
    selectedJobId = id;
    submit.disabled = false;
    showContent(true);
  } catch {
    if (request !== currentRequest) { return; }
    jobStatus.textContent = "Job information could not be loaded. Check the local API or return to the job catalog.";
    jobStatus.classList.add("apply__status--error");
    retry.hidden = false;
  }
}
retry.addEventListener("click", () => loadJob(true));
const router = new HashRouter(() => loadJob());
router.resolve();
