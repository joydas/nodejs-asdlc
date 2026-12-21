import {
  lstat,
  mkdtemp,
  mkdir,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { posix, win32 } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  classifyDestination,
  createCopyPlan,
  createRewritePlan,
  isExcludedPath,
  validateGitHubOwner,
  validateProjectName,
  validateTemplateSource,
} from "../../scripts/new-project-lib.mjs";

const tempDirs: string[] = [];
const testFs = { lstat, mkdir, readdir, realpath, writeFile };

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "new-project-lib-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

describe("validateProjectName", () => {
  it("accepts lowercase unscoped npm and Docker tag names through 128 characters", () => {
    expect(validateProjectName("service-api")).toMatchObject({ ok: true });
    expect(validateProjectName("a".repeat(128))).toMatchObject({ ok: true });
  });

  it.each<string>([
    "",
    ".",
    "..",
    "Upper",
    "@scope/name",
    "-bad",
    "bad-",
    "bad..name",
    "node_modules",
    "favicon.ico",
    "a".repeat(129),
  ])("rejects unsafe project name %s with a stable error", (name) => {
    const result = validateProjectName(name);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_PROJECT_NAME");
      expect(result.message.toLowerCase()).toContain("project name");
    }
  });
});

describe("validateGitHubOwner", () => {
  it("accepts alphanumeric owners with single internal hyphens through 39 characters", () => {
    expect(validateGitHubOwner("Joy-42")).toMatchObject({ ok: true });
    expect(validateGitHubOwner(`a${"b".repeat(37)}c`)).toMatchObject({
      ok: true,
    });
  });

  it.each<string>([
    "",
    "-owner",
    "owner-",
    "bad--owner",
    "bad_owner",
    "a".repeat(40),
  ])("rejects invalid owner %s with a stable error", (owner) => {
    const result = validateGitHubOwner(owner);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_GITHUB_OWNER");
      expect(result.message).toContain("GitHub owner");
    }
  });
});

describe("destination and template source classification", () => {
  it("rejects a destination file", async () => {
    const fsStub = {
      lstat(input: string) {
        const isDestination = input === "/destination";
        return Promise.resolve({
          isSymbolicLink: () => false,
          isDirectory: () => !isDestination,
        });
      },
      realpath(input: string) {
        return Promise.resolve(input);
      },
      readdir() {
        return Promise.resolve([]);
      },
    };
    expect(
      await classifyDestination(fsStub, "/destination", "/template", posix),
    ).toMatchObject({ ok: false, code: "DESTINATION_NOT_DIRECTORY" });
  });

  it("rejects a destination symlink", async () => {
    const fsStub = {
      lstat(input: string) {
        return Promise.resolve({
          isSymbolicLink: () => input === "/destination",
          isDirectory: () => true,
        });
      },
      realpath(input: string) {
        return Promise.resolve(input);
      },
      readdir() {
        return Promise.resolve([]);
      },
    };
    expect(
      await classifyDestination(fsStub, "/destination", "/template", posix),
    ).toMatchObject({ ok: false, code: "DESTINATION_PATH_ESCAPE" });
  });

  it("reports EACCES while reading destination entries", async () => {
    const fsStub = {
      lstat() {
        return Promise.resolve({
          isSymbolicLink: () => false,
          isDirectory: () => true,
        });
      },
      realpath(input: string) {
        return Promise.resolve(input);
      },
      readdir() {
        const error = new Error("denied") as NodeJS.ErrnoException;
        error.code = "EACCES";
        return Promise.reject(error);
      },
    };
    expect(
      await classifyDestination(fsStub, "/destination", "/template", posix),
    ).toMatchObject({ ok: false, code: "DESTINATION_INSPECTION_FAILED" });
  });

  it.each(["file", "symlink"] as const)(
    "rejects a template root that is a %s",
    async (kind) => {
      const fsStub = {
        lstat() {
          return Promise.resolve({
            isSymbolicLink: () => kind === "symlink",
            isDirectory: () => kind !== "file",
          });
        },
        realpath(input: string) {
          return Promise.resolve(input);
        },
        readdir() {
          return Promise.resolve([]);
        },
      };
      expect(await validateTemplateSource(fsStub, "/template")).toMatchObject({
        ok: false,
        code: "TEMPLATE_SOURCE_INVALID",
      });
    },
  );

  it("returns DESTINATION_PATH_ESCAPE when realpath fails with EIO", async () => {
    const fsStub = {
      lstat() {
        return Promise.resolve({
          isSymbolicLink: () => false,
          isDirectory: () => true,
        });
      },
      realpath() {
        const error = new Error("I/O error") as NodeJS.ErrnoException;
        error.code = "EIO";
        return Promise.reject(error);
      },
      readdir() {
        return Promise.resolve([]);
      },
    };
    expect(
      await classifyDestination(fsStub, "/destination", "/template", posix),
    ).toMatchObject({ ok: false, code: "DESTINATION_PATH_ESCAPE" });
  });

  it("classifies absent, empty, and non-empty destinations", async () => {
    const root = await makeTempDir();
    const template = join(root, "template");
    await mkdir(template);
    const absent = await classifyDestination(
      testFs,
      join(root, "absent"),
      template,
    );
    const emptyPath = join(root, "empty");
    await mkdir(emptyPath);
    const empty = await classifyDestination(testFs, emptyPath, template);
    const fullPath = join(root, "full");
    await mkdir(fullPath);
    await writeFile(join(fullPath, "keep.txt"), "keep");
    const full = await classifyDestination(testFs, fullPath, template);

    expect(absent).toMatchObject({ ok: true, value: { kind: "absent" } });
    expect(empty).toMatchObject({ ok: true, value: { kind: "empty" } });
    expect(full).toMatchObject({ ok: true, value: { kind: "non-empty" } });
  });

  it("rejects destinations inside or containing the template root", async () => {
    const root = await makeTempDir();
    const template = join(root, "template");
    await mkdir(template);
    expect(
      await classifyDestination(testFs, join(template, "generated"), template),
    ).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
    expect(await classifyDestination(testFs, root, template)).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
  });

  it("uses canonical existing ancestors and compares containment case-insensitively", async () => {
    const root = await makeTempDir();
    const template = join(root, "TemplateRoot");
    await mkdir(template);
    const descendant = join(template, "Nested");
    expect(
      await classifyDestination(testFs, descendant, template),
    ).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
    expect(
      await classifyDestination(
        testFs,
        join(root, "TEMPLATEROOT", "NewProject"),
        template,
      ),
    ).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
    expect(
      await classifyDestination(
        testFs,
        join(root, "Missing", "Child"),
        template,
      ),
    ).toMatchObject({ ok: true, value: { kind: "absent" } });
  });

  it("applies case-insensitive containment to Windows-style paths", async () => {
    const windowsFs = {
      lstat(path: string) {
        if (path.toLowerCase() === "c:\\template") {
          return Promise.resolve({
            isSymbolicLink: () => false,
            isDirectory: () => true,
          });
        }
        const error = new Error("missing") as NodeJS.ErrnoException;
        error.code = "ENOENT";
        return Promise.reject(error);
      },
      realpath(path: string) {
        return Promise.resolve(
          path.toLowerCase() === "c:\\template" ? "C:\\Template" : path,
        );
      },
      readdir() {
        return Promise.resolve([]);
      },
    };
    const result = await classifyDestination(
      windowsFs,
      "c:\\template\\Generated",
      "C:\\Template",
      win32,
    );
    expect(result).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
  });

  it.each([".\\out", "..\\proj", "\\\\server\\share\\proj", "\\\\?\\C:\\x"])(
    "resolves Windows destination form %s with the injected Windows path API",
    async (destination) => {
      const windowsFs = {
        lstat() {
          return Promise.resolve({
            isSymbolicLink: () => false,
            isDirectory: () => true,
          });
        },
        realpath(path: string) {
          return Promise.resolve(path);
        },
        readdir() {
          return Promise.resolve([]);
        },
      };
      const result = await classifyDestination(
        windowsFs,
        destination,
        "C:\\Template",
        win32,
      );
      expect(result.ok).toBe(true);
    },
  );

  it("uses the injected POSIX path API for POSIX paths", async () => {
    const root = await makeTempDir();
    const template = join(root, "template");
    await mkdir(template);
    const result = await classifyDestination(
      testFs,
      join(root, "outside"),
      template,
    );
    expect(result).toMatchObject({ ok: true, value: { kind: "absent" } });
  });

  it("treats drive-letter case differences as the same Windows path", async () => {
    const windowsFs = {
      lstat() {
        return Promise.resolve({
          isSymbolicLink: () => false,
          isDirectory: () => true,
        });
      },
      realpath(path: string) {
        return Promise.resolve(path);
      },
      readdir() {
        return Promise.resolve([]);
      },
    };
    const result = await classifyDestination(
      windowsFs,
      "c:\\template\\child",
      "C:\\Template",
      win32,
    );
    expect(result).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
  });

  it("supports an explicitly injected POSIX path API", async () => {
    const posixFs = {
      lstat(path: string) {
        if (path === "/repo/template" || path === "/") {
          return Promise.resolve({
            isSymbolicLink: () => false,
            isDirectory: () => true,
          });
        }
        const error = new Error("missing") as NodeJS.ErrnoException;
        error.code = "ENOENT";
        return Promise.reject(error);
      },
      realpath(path: string) {
        return Promise.resolve(path);
      },
      readdir() {
        return Promise.resolve([]);
      },
    };
    expect(
      await classifyDestination(
        posixFs,
        "/repo/output",
        "/repo/template",
        posix,
      ),
    ).toMatchObject({ ok: true, value: { kind: "absent" } });
  });

  it("treats a child named ..data as inside rather than a parent traversal", async () => {
    const root = await makeTempDir();
    const template = join(root, "template");
    await mkdir(template);
    const result = await classifyDestination(
      testFs,
      join(template, "..data"),
      template,
    );
    expect(result).toMatchObject({
      ok: false,
      code: "DESTINATION_CONTAINS_TEMPLATE_OR_IS_INSIDE_TEMPLATE",
    });
  });

  it("rejects symlink escapes where the platform supports directory symlinks", async ({
    skip,
  }) => {
    const root = await makeTempDir();
    const template = join(root, "template");
    const outside = join(root, "outside");
    await mkdir(template);
    await mkdir(outside);
    try {
      await symlink(outside, join(template, "linked-out"), "junction");
    } catch (error) {
      if (
        ["EPERM", "EACCES", "ENOTSUP"].includes(
          (error as NodeJS.ErrnoException).code ?? "",
        )
      ) {
        skip(
          `Directory symlink creation is unavailable: ${(error as Error).message}`,
        );
      }
      throw error;
    }
    expect(
      await classifyDestination(
        testFs,
        join(template, "linked-out", "project"),
        template,
      ),
    ).toMatchObject({
      ok: false,
      code: "DESTINATION_PATH_ESCAPE",
    });
  });

  it("reports a missing template source with a corrective validation error", async () => {
    const root = await makeTempDir();
    const result = await validateTemplateSource(testFs, join(root, "missing"));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("TEMPLATE_SOURCE_MISSING");
      expect(result.message).toContain("Template source");
    }
  });
});

describe("copy and rewrite plans", () => {
  it("exports the same exclusion predicate used by the copy plan", () => {
    expect(isExcludedPath("node_modules/child")).toBe(true);
    expect(isExcludedPath("src/routes/status/index.ts")).toBe(false);
  });

  const paths = [
    ".env",
    ".env.example",
    ".github/workflows/ci.yml",
    ".git/config",
    "README.md",
    "coverage/index.html",
    "docs/decisions/0001-package-manager.md",
    "docs/specs/project-generator.md",
    "docs/status/evidence.md",
    "node_modules/pkg/index.js",
    "package-lock.json",
    "scripts/metrics.mjs",
    "scripts/new-project-lib.mjs",
    "scripts/new-project-lib.d.mts",
    "scripts/new-project.ps1",
    "tests/unit/new-project-lib.test.ts",
    "src/lib/logger.ts",
    "tests/unit/logger.test.ts",
    "trace.log",
  ];

  it("returns a deterministic copy plan with the spec exclusions and .env.example retained", () => {
    expect(createCopyPlan(paths)).toEqual(createCopyPlan([...paths].reverse()));
    expect(createCopyPlan(paths)).toEqual([
      ".env.example",
      ".github/workflows/ci.yml",
      "README.md",
      "docs/decisions/0001-package-manager.md",
      "package-lock.json",
      "scripts/metrics.mjs",
      "src/lib/logger.ts",
      "tests/unit/logger.test.ts",
    ]);
  });

  it("returns a deterministic rewrite plan for every inventoried identity-bearing file", () => {
    const copyPlan = createCopyPlan([
      "package.json",
      "package-lock.json",
      "README.md",
      "Dockerfile",
      ".github/workflows/ci.yml",
      ".github/workflows/security.yml",
      "scripts/metrics.mjs",
      "src/lib/logger.ts",
      "tests/unit/logger.test.ts",
      "LICENSE",
      "CODEOWNERS",
      "SECURITY.md",
      ".github/PULL_REQUEST_TEMPLATE.md",
      "docs/decisions/0001-package-manager.md",
      "docs/decisions/0010-new.md",
      "docs/other.md",
      "logo.png",
      "unrelated.txt",
      "coverage/private.json",
      "docs/status/secret.md",
      "scripts/new-project-lib.d.mts",
    ]);
    const rewritePlan = createRewritePlan(copyPlan);
    expect(rewritePlan).toEqual(createRewritePlan([...copyPlan].reverse()));
    expect(rewritePlan.every(({ path }) => copyPlan.includes(path))).toBe(true);
    expect(rewritePlan.map(({ path }) => path)).not.toContain("logo.png");
    expect(rewritePlan.map(({ path }) => path)).not.toContain(
      "coverage/private.json",
    );
    expect(rewritePlan.map(({ path }) => path)).not.toContain(
      "docs/status/secret.md",
    );
    expect(rewritePlan.map(({ path }) => path)).toContain(
      ".github/workflows/security.yml",
    );
    expect(rewritePlan.map(({ path }) => path)).toContain(
      "docs/decisions/0010-new.md",
    );
    expect(rewritePlan.find(({ path }) => path === "package.json")?.kind).toBe(
      "package-json",
    );
    expect(
      rewritePlan.find(({ path }) => path === "package-lock.json")?.kind,
    ).toBe("package-lock");
    expect(rewritePlan.find(({ path }) => path === "docs/other.md")?.kind).toBe(
      "text",
    );
    expect(rewritePlan.find(({ path }) => path === "unrelated.txt")?.kind).toBe(
      "text",
    );
  });

  it("anchors status, coverage, and dist exclusions and matches excluded names case-insensitively", () => {
    const plan = createCopyPlan([
      "coverage/out.txt",
      "dist/app.js",
      "src/routes/status/index.ts",
      "src/node_modules/pkg/index.js",
      "docs/status/evidence.md",
      "src/coverage/keep.txt",
      "src/dist/keep.txt",
      "src/.ENV.production",
      "src/.ENV.EXAMPLE",
      "src/TRACE.LOG",
      "scripts/NEW-PROJECT-LIB.D.MTS",
      "tests/unit/New-Project-Lib.test.ts",
    ]);
    expect(plan).toContain("src/routes/status/index.ts");
    expect(plan).toContain("src/coverage/keep.txt");
    expect(plan).toContain("src/dist/keep.txt");
    expect(plan).toContain("src/.ENV.EXAMPLE");
    expect(plan).not.toContain("coverage/out.txt");
    expect(plan).not.toContain("dist/app.js");
    expect(plan).not.toContain("docs/status/evidence.md");
    expect(plan).not.toContain("src/node_modules/pkg/index.js");
    expect(plan).not.toContain("src/.ENV.production");
    expect(plan).not.toContain("src/TRACE.LOG");
    expect(plan).not.toContain("scripts/NEW-PROJECT-LIB.D.MTS");
    expect(plan).not.toContain("tests/unit/New-Project-Lib.test.ts");
  });
});
