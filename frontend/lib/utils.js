// Option lists shared by forms and filters (must match the backend models)
export const PROJECT_STATUSES = ["Planning", "In Progress", "On Hold", "Completed"];
export const PROJECT_CATEGORIES = ["Web App", "Mobile App", "Full Stack", "Frontend", "Backend", "AI / ML", "Other"];
export const TASK_STATUSES = ["Planning", "To Do", "In Progress", "Under Review", "Completed"];
export const TASK_PRIORITIES = ["Low", "Medium", "High", "Urgent"];
export const BUG_SEVERITIES = ["Low", "Medium", "High", "Critical"];
export const BUG_PRIORITIES = ["Low", "Medium", "High", "Urgent"];
export const BUG_STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

// Which badge colour each value uses
const COLORS = {
  Planning: "amber", "In Progress": "blue", "On Hold": "red", Completed: "teal",
  "To Do": "gray", "Under Review": "amber", Review: "amber",
  Low: "green", Medium: "amber", High: "red", Urgent: "red", Critical: "red",
  Open: "red", Resolved: "teal", Closed: "gray",
  pending: "amber", approved: "green", changes_requested: "red",
  senior: "amber", junior: "blue",
  Pending: "gray",
};
export const badgeColor = (value) => COLORS[value] || "gray";

export function formatDate(value, withYear = false) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", ...(withYear && { year: "numeric" }) });
}

export const toInputDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");

export function timeAgo(value) {
  const seconds = Math.floor((Date.now() - new Date(value)) / 1000);
  if (seconds < 60) return "just now";
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [name, size] of units) {
    const n = Math.floor(seconds / size);
    if (n >= 1) return `${n} ${name}${n > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

export const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

export const isOverdue = (date) => date && new Date(date) < new Date(new Date().toDateString());

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Reads browser FileList into base64 Data-URL payloads accepted by our Express backend
export function readFilesAsPayload(fileList) {
  const files = Array.from(fileList || []).slice(0, 5);
  return Promise.all(
    files.map(
      (file) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ name: file.name, type: file.type || "application/octet-stream", dataUrl: reader.result });
          reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
          reader.readAsDataURL(file);
        })
    )
  );
}
