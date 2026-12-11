import { ItemService } from "./services/ItemService.js";

const service = new ItemService();
const form = document.querySelector("#application-form");
const submit = form.querySelector('button[type="submit"]');
const status = document.querySelector("#application-notice");
const getJobId = () => {
  const id = Number(window.location.hash.match(/^#\/item\/(\d+)$/)?.[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};
let selectedJobId = null;
const draftKey = "job-board-application-draft";

try {
  const draft = JSON.parse(localStorage.getItem(draftKey) || "{}");
  for (const name of ["name", "email", "phone", "linkedin"]) {
    if (typeof draft[name] === "string") form.elements[name].value = draft[name];
  }
} catch {
  localStorage.removeItem(draftKey);
}

const saveDraft = () => {
  const draft = Object.fromEntries(["name", "email", "phone", "linkedin"].map((name) => [name, form.elements[name].value]));
  localStorage.setItem(draftKey, JSON.stringify(draft));
};

form.addEventListener("input", saveDraft);
form.querySelector("#candidate-cv").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  const label = form.querySelector(".application__dropzone strong");
  if (file) label.textContent = file.name;
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (selectedJobId === null) {
    status.textContent = "Select a valid vacancy before applying.";
    return;
  }
  const cv = form.elements.cv.files[0];
  if (!cv || !/\.(pdf|doc|docx)$/i.test(cv.name)) {
    status.textContent = "Please upload a PDF, DOC or DOCX CV.";
    return;
  }
  const payload = {
    jobId: selectedJobId,
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim(),
    phone: form.elements.phone.value.trim(),
    linkedin: form.elements.linkedin.value.trim(),
    cvName: cv.name,
    date: new Date().toISOString(),
    status: "submitted"
  };
  submit.disabled = true;
  status.textContent = "Sending application...";
  try {
    await service.apply(payload);
    localStorage.removeItem(draftKey);
    form.reset();
    status.textContent = "Application submitted successfully!";
    submit.disabled = false;
  } catch {
    status.textContent = "Could not submit the application. Check that json-server is running.";
    submit.disabled = false;
  }
});

async function loadJob() {
  const id = getJobId();
  selectedJobId = null;
  submit.disabled = true;
  if (id === null) {
    status.textContent = "Choose a job from the catalog to apply.";
    return;
  }
  try {
    const job = await service.find(id);
    selectedJobId = id;
    submit.disabled = false;
    document.querySelector(".apply-sidebar__back").href = `./job-details.html#/item/${id}`;
    document.querySelector(".apply-sidebar__job-title").textContent = job.title;
    document.querySelector(".apply-sidebar__company").textContent = job.company;
    document.querySelector(".apply__title").textContent = `Apply for ${job.title}`;
    document.querySelector(".apply-sidebar__skills").replaceChildren(...(job.stack || []).map((tag) => {
      const li = document.createElement("li");
      li.textContent = tag;
      return li;
    }));
  } catch {
    status.textContent = "Job information could not be loaded. Return to the job catalog.";
  }
}
window.addEventListener("hashchange", loadJob);
loadJob();
