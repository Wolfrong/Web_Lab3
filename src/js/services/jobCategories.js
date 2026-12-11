export const categoryForJob = (job) => {
  const category = String(job.category || "").toLowerCase();
  if (category === "data-ai") {
    return "data-science";
  }
  if (["frontend", "backend", "devops"].includes(category)) {
    return "programming";
  }
  if (category === "design") {
    return "design";
  }
  if (category !== "other") {
    return category;
  }
  const title = String(job.title || "").toLowerCase();
  if (title.includes("marketing")) {
    return "marketing";
  }
  if (title.includes("qa") || title.includes("engineer") || title.includes("developer")) {
    return "programming";
  }
  return "other";
};
