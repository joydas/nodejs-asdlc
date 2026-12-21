import path from "node:path";

const PROJECT_NAME_MAX_LENGTH = 128;
const OWNER_MAX_LENGTH = 39;
const BINARY_EXTENSIONS = new Set([
  ".7z",
  ".avif",
  ".bmp",
  ".class",
  ".dll",
  ".doc",
  ".docx",
  ".exe",
  ".gif",
  ".gz",
  ".ico",
  ".jpeg",
  ".jpg",
  ".pdf",
  ".png",
  ".so",
  ".tar",
  ".webp",
  ".zip",
]);

function invalid(code, message) {
  return { ok: false, code, message };
}

function valid(value) {
  return { ok: true, value };
}

/** @param {unknown} name */
export function validateProjectName(name) {
  // node_modules is reserved by npm; favicon.ico is reserved to avoid a project
  // directory colliding with the common static asset name.
  if (
    typeof name !== "string" ||
    name.length === 0 ||
    name.length > PROJECT_NAME_MAX_LENGTH ||
    name === "." ||
    name === ".." ||
    name === "node_modules" ||
    name === "favicon.ico" ||
    !/^[a-z0-9]+(?:[._-][a-z0-9]+)*$/.test(name)
  ) {
    return invalid(
      "INVALID_PROJECT_NAME",
      `Invalid project name; use 1-${PROJECT_NAME_MAX_LENGTH} lowercase ASCII letters, digits, dots, underscores, or hyphens, with no scope or empty segments; do not use ., .., node_modules, or favicon.ico.`,
    );
  }
  return valid(name);
}

/** @param {unknown} owner */
export function validateGitHubOwner(owner) {
  if (
    typeof owner !== "string" ||
    owner.length === 0 ||
    owner.length > OWNER_MAX_LENGTH ||
    !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(owner)
  ) {
    return invalid(
      "INVALID_GITHUB_OWNER",
      `Invalid GitHub owner; use 1-${OWNER_MAX_LENGTH} alphanumeric characters with only single internal hyphens.`,
    );
  }
  return valid(owner);
}

function isWithin(parent, candidate, pathApi) {
  const relative = pathApi.relative(parent, candidate);
  return (
    relative === "" ||
    (relative !== ".." &&
      !relative.startsWith(`..${pathApi.sep}`) &&
      !pathApi.isAbsolute(relative))
  );
}

function sameOrWithin(parent, candidate, pathApi) {
  return isWithin(parent.toLowerCase(), candidate.toLowerCase(), pathApi);
}

async function resolveThroughExistingAncestor(fs, inputPath, pathApi) {
  let current = pathApi.resolve(inputPath);
  const suffix = [];
  while (true) {
    try {
      const details = await fs.lstat(current);
      if (details.isSymbolicLink()) {
        throw Object.assign(new Error("symbolic link path component"), {
          code: "EESCAPE",
        });
      }
      const real = await fs.realpath(current);
      return pathApi.resolve(real, ...suffix.reverse());
    } catch (error) {
      const code = /** @type {{code?:string}} */ (error).code;
      if (code === "EESCAPE") throw error;
      if (code !== "ENOENT") throw error;
      const parent = pathApi.dirname(current);
      if (parent === current) throw error;
      suffix.push(pathApi.basename(current));
      current = parent;
    }
  }
}

/** @typedef {{lstat(path:string):Promise<{isSymbolicLink():boolean,isDirectory():boolean}>;realpath(path:string):Promise<string>;readdir(path:string):Promise<string[]>}} FileSystemLike */

/** @param {FileSystemLike} fs @param {string} destination @param {string} templateRoot @param {typeof path} pathApi */
export async function classifyDestination(
  fs,
  destination,
  templateRoot,
  pathApi = path,
) {
  let resolvedDestination;
  let resolvedTemplate;
  try {
    [resolvedDestination, resolvedTemplate] = await Promise.all([
      resolveThroughExistingAncestor(fs, destination, pathApi),
      resolveThroughExistingAncestor(fs, templateRoot, pathApi),
    ]);
  } catch {
    return invalid(
      "DESTINATION_PATH_ESCAPE",
      "Cannot safely resolve destination or template path; remove symlink/reparse-point components and retry with ordinary paths.",
    );
  }
  if (
    sameOrWithin(resolvedTemplate, resolvedDestination, pathApi) ||
    sameOrWithin(resolvedDestination, resolvedTemplate, pathApi)
  ) {
    return invalid(
      "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
      "Destination overlaps the template root; choose a separate sibling directory outside the template tree.",
    );
  }

  try {
    const details = await fs.lstat(destination);
    if (details.isSymbolicLink()) {
      return invalid(
        "DESTINATION_PATH_ESCAPE",
        "Destination is a symlink or reparse point; choose a regular directory path.",
      );
    }
    if (!details.isDirectory()) {
      return invalid(
        "DESTINATION_NOT_DIRECTORY",
        "Destination exists as a file; choose an absent path or an empty directory.",
      );
    }
    const entries = await fs.readdir(destination);
    return valid({
      kind: entries.length === 0 ? "empty" : "non-empty",
      path: resolvedDestination,
    });
  } catch (error) {
    if (/** @type {{code?:string}} */ (error).code === "ENOENT") {
      return valid({ kind: "absent", path: resolvedDestination });
    }
    return invalid(
      "DESTINATION_INSPECTION_FAILED",
      "Cannot inspect destination; check path permissions and choose a readable parent directory.",
    );
  }
}

/** @param {FileSystemLike} fs @param {string} templateRoot */
export async function validateTemplateSource(fs, templateRoot) {
  try {
    const details = await fs.lstat(templateRoot);
    if (details.isSymbolicLink() || !details.isDirectory()) {
      return invalid(
        "TEMPLATE_SOURCE_INVALID",
        "Template source must be a regular directory; provide the template checkout root.",
      );
    }
    await fs.realpath(templateRoot);
    return valid(templateRoot);
  } catch {
    return invalid(
      "TEMPLATE_SOURCE_MISSING",
      "Template source directory is missing or inaccessible; run from a complete template checkout and provide its root path.",
    );
  }
}

function normalizedRelative(relPath) {
  return relPath.replace(/\\/g, "/").replace(/^\.\//, "");
}

export function isExcludedPath(relPath) {
  const parts = relPath.split("/");
  const lower = relPath.toLowerCase();
  const lowerParts = parts.map((part) => part.toLowerCase());
  if (lowerParts.some((part) => part === ".git" || part === "node_modules"))
    return true;
  if (lowerParts[0] === "coverage" || lowerParts[0] === "dist") return true;
  if (lowerParts[0] === "docs" && lowerParts[1] === "status") return true;
  const basename = lowerParts.at(-1) ?? "";
  // Match the spec's .env* rule while retaining .env.example.
  if (basename.startsWith(".env") && basename !== ".env.example") {
    return true;
  }
  if (basename.endsWith(".log")) return true;
  if (/^scripts\/new-project[^/]*$/.test(lower)) return true;
  if (
    parts.some((part) => part.toLowerCase().startsWith("new-project")) &&
    lowerParts.some((part) => part === "tests")
  )
    return true;
  return /^docs\/specs\/(?:version-endpoint|project-generator).*\.md$/.test(
    lower,
  );
}

/** @param {string[]} relativePaths */
export function createCopyPlan(relativePaths) {
  return [
    ...new Set(
      relativePaths
        .map(normalizedRelative)
        .filter((relPath) => !isExcludedPath(relPath)),
    ),
  ].sort();
}

/** @param {string[]} copyPlan */
export function createRewritePlan(copyPlan) {
  return [...new Set(copyPlan.map(normalizedRelative))]
    .filter(
      (relPath) =>
        !BINARY_EXTENSIONS.has(
          relPath.slice(relPath.lastIndexOf(".")).toLowerCase(),
        ),
    )
    .sort()
    .map((relPath) => ({
      path: relPath,
      kind:
        relPath === "package.json"
          ? "package-json"
          : relPath === "package-lock.json"
            ? "package-lock"
            : "text",
    }));
}
