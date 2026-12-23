const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { httpError } = require("./helpers");

// Private local storage folder (NEVER served publicly with express.static)
const UPLOAD_ROOT = path.join(__dirname, "..", "uploads");
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per file

const ALLOWED_EXTENSIONS = new Set([
  ".pdf", ".doc", ".docx", ".txt", ".md", ".csv", ".json",
  ".png", ".jpg", ".jpeg", ".webp", ".gif",
  ".zip", ".rar",
  ".js", ".jsx", ".css", ".html", ".py", ".sql",
]);

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// Saves a base64 Data-URL file object { name, type, dataUrl } safely to disk
function saveUploadedFile(fileObj, subfolder = "files") {
  if (!fileObj || !fileObj.name || !fileObj.dataUrl) {
    throw httpError(400, "Invalid file upload payload");
  }

  const cleanOriginal = path.basename(String(fileObj.name)).slice(0, 180);
  const ext = path.extname(cleanOriginal).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw httpError(400, `File type "${ext || "unknown"}" is not allowed.`);
  }

  const parts = String(fileObj.dataUrl).split(",");
  const base64 = parts.length > 1 ? parts[1] : parts[0];
  const buffer = Buffer.from(base64, "base64");

  if (!buffer.length) throw httpError(400, "Uploaded file is empty");
  if (buffer.length > MAX_FILE_BYTES) {
    throw httpError(400, `File "${cleanOriginal}" exceeds the 10 MB limit.`);
  }

  const targetDir = path.join(UPLOAD_ROOT, subfolder);
  ensureDir(targetDir);

  const storedName = `${crypto.randomBytes(16).toString("hex")}${ext}`;
  const fullPath = path.join(targetDir, storedName);
  fs.writeFileSync(fullPath, buffer);

  return {
    originalName: cleanOriginal,
    storedName,
    mimeType: String(fileObj.type || "application/octet-stream"),
    size: buffer.length,
  };
}

// Safely resolves a stored file path (prevents path traversal attacks)
function getStoredFilePath(storedName, subfolder = "files") {
  const safeName = path.basename(String(storedName || ""));
  const fullPath = path.join(UPLOAD_ROOT, subfolder, safeName);
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}

function removeStoredFile(storedName, subfolder = "files") {
  try {
    const p = getStoredFilePath(storedName, subfolder);
    if (p) fs.unlinkSync(p);
  } catch {
    // Ignore cleanup errors
  }
}

module.exports = { saveUploadedFile, getStoredFilePath, removeStoredFile, MAX_FILE_BYTES };
