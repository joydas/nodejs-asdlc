import { randomBytes } from "node:crypto";
import path from "node:path";
import { createCopyPlan } from "./new-project-lib.mjs";

const STAGING_PREFIX = "new-project-stage-";
const STAGING_ATTEMPTS = 8;

function failure(code, message, cause) {
  return Object.assign(new Error(message, { cause }), { code });
}

function isCode(error, code) {
  return /** @type {{code?:string}} */ (error).code === code;
}

/** @param {CopyFileSystem} fs @param {string} stagingParent @param {string} stagingPath @param {typeof path} pathApi */
export async function removeOwnedStaging(
  fs,
  stagingParent,
  stagingPath,
  pathApi = path,
) {
  const parent = pathApi.resolve(stagingParent);
  const stage = pathApi.resolve(stagingPath);
  if (
    pathApi.dirname(stage) !== parent ||
    !pathApi.basename(stage).startsWith(STAGING_PREFIX)
  ) {
    throw failure(
      "STAGING_OWNERSHIP_REFUSED",
      "Refusing cleanup because the staging path is not a direct child with the generator staging prefix.",
    );
  }
  let parentInfo;
  let stageInfo;
  try {
    parentInfo = await fs.lstat(parent);
    stageInfo = await fs.lstat(stage);
    const realParent = pathApi.resolve(await fs.realpath(parent));
    const realStage = pathApi.resolve(await fs.realpath(stage));
    if (
      parentInfo.isSymbolicLink() ||
      !parentInfo.isDirectory() ||
      stageInfo.isSymbolicLink() ||
      !stageInfo.isDirectory() ||
      pathApi.dirname(realStage) !== realParent
    ) {
      throw failure(
        "STAGING_OWNERSHIP_REFUSED",
        "Refusing cleanup because the parent or staging path is not a real directory owned by this operation.",
      );
    }
  } catch (error) {
    if (isCode(error, "STAGING_OWNERSHIP_REFUSED")) throw error;
    throw failure(
      "STAGING_OWNERSHIP_REFUSED",
      "Refusing cleanup because the staging parent or directory cannot be safely verified.",
    );
  }
  await fs.rm(stage, { recursive: true, force: false });
}

/** @param {CopyFileSystem} fs @param {string} templateRoot @param {string} stagingParent @param {typeof path} pathApi @param {(size:number)=>Buffer} bytes */
export async function stageTemplateCopy(
  fs,
  templateRoot,
  stagingParent,
  pathApi = path,
  bytes = randomBytes,
  allowedFiles,
) {
  const source = pathApi.resolve(templateRoot);
  const parent = pathApi.resolve(stagingParent);
  try {
    const sourceInfo = await fs.lstat(source);
    const parentInfo = await fs.lstat(parent);
    if (
      sourceInfo.isSymbolicLink() ||
      !sourceInfo.isDirectory() ||
      parentInfo.isSymbolicLink() ||
      !parentInfo.isDirectory()
    ) {
      throw failure(
        "COPY_ROOT_INVALID",
        "Template source and staging parent must be regular directories; provide valid directory paths.",
      );
    }
  } catch (error) {
    if (isCode(error, "COPY_ROOT_INVALID")) throw error;
    throw failure(
      "COPY_ROOT_INVALID",
      "Template source or staging parent is missing or inaccessible; provide existing directories.",
    );
  }

  let stage;
  for (let attempt = 0; attempt < STAGING_ATTEMPTS; attempt += 1) {
    const candidate = pathApi.resolve(
      parent,
      `${STAGING_PREFIX}${bytes(8).toString("hex")}`,
    );
    try {
      await fs.mkdir(candidate);
      stage = candidate;
      break;
    } catch (error) {
      if (isCode(error, "EEXIST")) continue;
      throw failure(
        "STAGING_CREATE_FAILED",
        "Could not create a unique staging directory; check the staging parent and retry.",
      );
    }
  }
  if (!stage) {
    throw failure(
      "STAGING_NAME_EXHAUSTED",
      "Could not reserve a unique staging name after repeated collisions; remove stale generator staging directories or retry.",
    );
  }
  if (!(await isDirectory(fs, stage))) {
    throw failure(
      "STAGING_PATH_INVALID",
      "The reserved staging path is not a real directory; check for concurrent path changes and retry.",
    );
  }

  let filesCopied = 0;
  try {
    async function visit(sourceDir, relativeDir) {
      const entries = await fs.readdir(sourceDir, { withFileTypes: true });
      for (const entry of entries) {
        const relPath = relativeDir
          ? `${relativeDir}/${entry.name}`
          : entry.name;
        if (!createCopyPlan([relPath]).includes(relPath)) continue;
        if (
          allowedFiles &&
          ![...allowedFiles].some(
            (allowedPath) =>
              (allowedPath === relPath ||
                allowedPath.startsWith(`${relPath}/`)) &&
              createCopyPlan([allowedPath]).includes(allowedPath),
          )
        ) {
          continue;
        }
        const sourcePath = pathApi.resolve(sourceDir, entry.name);
        const targetPath = pathApi.resolve(stage, ...relPath.split("/"));
        let details;
        try {
          details = await fs.lstat(sourcePath);
        } catch {
          throw failure(
            "COPY_FAILED",
            `Could not inspect template entry ${relPath}; check the source tree and retry.`,
          );
        }
        if (
          details.isSymbolicLink() ||
          (!details.isDirectory() && !details.isFile())
        ) {
          throw failure(
            "COPY_SOURCE_ENTRY_INVALID",
            `Template entry ${relPath} is not a plain file or directory; remove it or replace it with a regular entry.`,
          );
        }
        if (details.isDirectory()) {
          await fs.mkdir(targetPath, { recursive: true });
          await visit(sourcePath, relPath);
        } else {
          if (allowedFiles && !allowedFiles.has(relPath)) continue;
          try {
            const content = await fs.readFile(sourcePath);
            await fs.mkdir(pathApi.dirname(targetPath), { recursive: true });
            await fs.writeFile(targetPath, content);
            filesCopied += 1;
          } catch {
            throw failure(
              "COPY_FAILED",
              `Could not copy template file ${relPath}; check source and staging permissions, then retry.`,
            );
          }
        }
      }
    }
    if (!allowedFiles || allowedFiles.size > 0) await visit(source, "");
    return { path: stage, filesCopied };
  } catch (error) {
    try {
      await removeOwnedStaging(fs, parent, stage, pathApi);
    } catch {
      throw failure(
        "STAGING_CLEANUP_FAILED",
        `Copy failed and owned staging could not be safely removed at ${stage}; inspect that path before retrying.`,
        error,
      );
    }
    throw error;
  }
}

async function isDirectory(fs, directory) {
  try {
    const details = await fs.lstat(directory);
    return details.isDirectory() && !details.isSymbolicLink();
  } catch {
    return false;
  }
}

/** @typedef {{lstat(path:string):Promise<FileInfo>;readdir(path:string,options:{withFileTypes:true}):Promise<DirectoryEntry[]>;mkdir(path:string,options?:{recursive?:boolean}):Promise<string|undefined>;readFile(path:string):Promise<Uint8Array>;writeFile(path:string,data:Uint8Array):Promise<void>;realpath(path:string):Promise<string>;rm(path:string,options:{recursive:true;force:boolean}):Promise<void>}} CopyFileSystem */
/** @typedef {{isSymbolicLink():boolean;isDirectory():boolean;isFile():boolean}} FileInfo */
/** @typedef {{name:string;isSymbolicLink():boolean;isDirectory():boolean;isFile():boolean}} DirectoryEntry */
