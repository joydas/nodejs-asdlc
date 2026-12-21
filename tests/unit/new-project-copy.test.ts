import {
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  removeOwnedStaging,
  stageTemplateCopy,
} from "../../scripts/new-project-copy.mjs";

const roots: string[] = [];
const testFs = { lstat, mkdir, readFile, readdir, realpath, rm, writeFile };
const prefix = "new-project-stage-";

async function tempRoot() {
  const root = await (
    await import("node:fs/promises")
  ).mkdtemp(join(tmpdir(), "project-copy-"));
  roots.push(root);
  return root;
}

afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

async function caughtError(action: Promise<unknown>) {
  try {
    await action;
  } catch (error) {
    if (error instanceof Error) return error as Error & { code?: string };
    throw new Error("Expected an Error instance.");
  }
  throw new Error("Expected the operation to fail.");
}

describe("stageTemplateCopy", () => {
  it.each(["source-missing", "source-symlink", "parent-file"] as const)(
    "returns COPY_ROOT_INVALID for %s",
    async (kind) => {
      const root = await tempRoot();
      const source = join(root, "template");
      const parent = join(root, "out");
      await mkdir(parent);
      let sourcePath = source;
      if (kind === "source-symlink") {
        await mkdir(source);
        sourcePath = source;
      } else if (kind === "parent-file") {
        await mkdir(source);
      }
      const fsStub = {
        ...testFs,
        async lstat(input: string) {
          if (kind === "source-symlink" && input === sourcePath) {
            return {
              isSymbolicLink: () => true,
              isDirectory: () => false,
              isFile: () => false,
            };
          }
          if (kind === "parent-file" && input === parent) {
            return {
              isSymbolicLink: () => false,
              isDirectory: () => false,
              isFile: () => true,
            };
          }
          return lstat(input);
        },
      };
      await expect(
        stageTemplateCopy(fsStub, sourcePath, parent),
      ).rejects.toMatchObject({
        code: "COPY_ROOT_INVALID",
      });
    },
  );

  it("prunes excluded directories before reading them", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(join(source, "node_modules"));
    await mkdir(join(source, "docs"));
    await mkdir(join(source, "docs", "status"));
    await mkdir(join(source, "src"));
    await mkdir(join(source, "src", "routes"));
    await mkdir(join(source, "src", "routes", "status"));
    await writeFile(join(source, "src", "routes", "status", "index.ts"), "ok");
    const visited: string[] = [];
    const fsStub = {
      ...testFs,
      async readdir(dir: string, options?: { withFileTypes?: boolean }) {
        visited.push(dir);
        return readdir(dir, options as { withFileTypes: true });
      },
    };
    const result = await stageTemplateCopy(fsStub, source, parent);
    expect(visited).not.toContain(join(source, "node_modules"));
    expect(visited).not.toContain(join(source, "docs", "status"));
    expect(visited).toContain(join(source, "src", "routes", "status"));
    expect(
      await readFile(
        join(result.path, "src", "routes", "status", "index.ts"),
        "utf8",
      ),
    ).toBe("ok");
  });

  it("copies CRLF text and binary files byte-for-byte", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    const textBytes = Buffer.from("first\r\nsecond\r\n", "utf8");
    const binaryBytes = Buffer.from([0, 255, 13, 10, 128, 65]);
    await writeFile(join(source, "sample.txt"), textBytes);
    await writeFile(join(source, "sample.bin"), binaryBytes);
    const result = await stageTemplateCopy(testFs, source, parent);
    expect(await readFile(join(result.path, "sample.txt"))).toEqual(textBytes);
    expect(await readFile(join(result.path, "sample.bin"))).toEqual(
      binaryBytes,
    );
  });

  it("copies an empty directory", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(join(source, "empty"));
    const result = await stageTemplateCopy(testFs, source, parent);
    expect(await readdir(join(result.path, "empty"))).toEqual([]);
  });

  it("copies only allowed files and their required directories", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(join(source, "tracked"));
    await mkdir(join(source, "untracked"));
    await mkdir(join(source, "docs"));
    await mkdir(join(source, "docs", "status"));
    await writeFile(join(source, "tracked", "yes.txt"), "yes");
    await writeFile(join(source, "untracked", "no.txt"), "no");
    await writeFile(join(source, "docs", "status", "excluded.txt"), "no");
    const result = await stageTemplateCopy(
      testFs,
      source,
      parent,
      undefined,
      undefined,
      new Set(["tracked/yes.txt", "docs/status/excluded.txt"]),
    );
    expect(
      await readFile(join(result.path, "tracked", "yes.txt"), "utf8"),
    ).toBe("yes");
    expect(await readdir(result.path)).toEqual(["tracked"]);
    expect(await readdir(join(result.path, "tracked"))).toEqual(["yes.txt"]);
  });

  it("copies nothing when the allowed file set is empty", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await writeFile(join(source, "file.txt"), "content");
    const result = await stageTemplateCopy(
      testFs,
      source,
      parent,
      undefined,
      undefined,
      new Set(),
    );
    expect(result.filesCopied).toBe(0);
    expect(await readdir(result.path)).toEqual([]);
  });

  it("uses unique staging names and retries a collision", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(join(parent, `${prefix}aaaa`));
    const chunks = [
      Buffer.from("aaaa", "hex"),
      Buffer.from("bbbb", "hex"),
      Buffer.from("cccc", "hex"),
    ];
    const nextBytes = () => chunks.shift() ?? Buffer.from("dddd", "hex");
    const first = await stageTemplateCopy(
      testFs,
      source,
      parent,
      undefined,
      nextBytes,
    );
    const second = await stageTemplateCopy(
      testFs,
      source,
      parent,
      undefined,
      nextBytes,
    );
    expect(first.path).toBe(join(parent, `${prefix}bbbb`));
    expect(second.path).toBe(join(parent, `${prefix}cccc`));
  });

  it("reports bounded stage-name exhaustion after EEXIST collisions", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(join(parent, `${prefix}1111`));
    await expect(
      stageTemplateCopy(testFs, source, parent, undefined, () =>
        Buffer.from("1111", "hex"),
      ),
    ).rejects.toMatchObject({ code: "STAGING_NAME_EXHAUSTED" });
  });

  it("reports a distinct error if a reserved staging path is not a directory", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    const fsStub = {
      ...testFs,
      async lstat(input: string) {
        if (input.startsWith(parent) && input !== parent) {
          return {
            isSymbolicLink: () => false,
            isDirectory: () => false,
            isFile: () => true,
          };
        }
        return lstat(input);
      },
    };
    await expect(
      stageTemplateCopy(fsStub, source, parent),
    ).rejects.toMatchObject({
      code: "STAGING_PATH_INVALID",
    });
  });

  it("reports a non-collision staging mkdir error", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    const fsStub = {
      ...testFs,
      mkdir() {
        const error = new Error("denied") as NodeJS.ErrnoException;
        error.code = "EACCES";
        return Promise.reject(error);
      },
    };
    await expect(
      stageTemplateCopy(fsStub, source, parent),
    ).rejects.toMatchObject({
      code: "STAGING_CREATE_FAILED",
    });
  });

  it("reports a source read failure as COPY_FAILED", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await writeFile(join(source, "broken.txt"), "content");
    const fsStub = {
      ...testFs,
      readFile() {
        const error = new Error("I/O failure") as NodeJS.ErrnoException;
        error.code = "EIO";
        return Promise.reject(error);
      },
    };
    await expect(
      stageTemplateCopy(fsStub, source, parent),
    ).rejects.toMatchObject({
      code: "COPY_FAILED",
    });
  });

  it("cleans only its stage after a mid-copy failure", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    const destination = join(parent, "destination");
    const sibling = join(parent, "keep-me");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(destination);
    await writeFile(join(destination, "sentinel"), "destination");
    await writeFile(sibling, "sibling");
    await writeFile(join(source, "a.txt"), "a");
    await writeFile(join(source, "b.txt"), "b");
    let writes = 0;
    const fsStub = {
      ...testFs,
      async writeFile(file: string, bytes: Uint8Array) {
        writes += 1;
        if (writes === 2)
          throw Object.assign(new Error("injected"), { code: "EIO" });
        await writeFile(file, bytes);
      },
    };
    await expect(
      stageTemplateCopy(fsStub, source, parent),
    ).rejects.toMatchObject({
      code: "COPY_FAILED",
    });
    expect(await readdir(parent)).toEqual(["destination", "keep-me"]);
    expect(await readFile(join(destination, "sentinel"), "utf8")).toBe(
      "destination",
    );
    expect(await readFile(sibling, "utf8")).toBe("sibling");
  });

  it("includes stage path and preserves the copy error as cleanup failure cause", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await writeFile(join(source, "broken.txt"), "content");
    let stagePath = "";
    const fsStub = {
      ...testFs,
      async mkdir(input: string, options?: { recursive?: boolean }) {
        const result = await mkdir(input, options);
        if (!options?.recursive) stagePath = input;
        return result;
      },
      readFile() {
        return Promise.reject(
          Object.assign(new Error("read failed"), { code: "EIO" }),
        );
      },
      rm() {
        return Promise.reject(new Error("remove failed"));
      },
    };
    const error = await caughtError(stageTemplateCopy(fsStub, source, parent));
    expect(error.code).toBe("STAGING_CLEANUP_FAILED");
    expect(error.message).toContain(stagePath);
    expect((error as Error & { cause?: { code?: string } }).cause?.code).toBe(
      "COPY_FAILED",
    );
  });

  it("applies the allowed set after exclusions", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await mkdir(join(source, "docs"));
    await mkdir(join(source, "docs", "status"));
    await writeFile(join(source, "docs", "status", "hidden.txt"), "hidden");
    const result = await stageTemplateCopy(
      testFs,
      source,
      parent,
      undefined,
      undefined,
      new Set(["docs/status/hidden.txt"]),
    );
    expect(await readdir(result.path)).toEqual([]);
  });

  it("refuses symlink source entries with the relative path", async ({
    skip,
  }) => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await writeFile(join(source, "target"), "target");
    try {
      await symlink(join(source, "target"), join(source, "link"));
    } catch (error) {
      if (
        ["EPERM", "EACCES", "ENOTSUP"].includes(
          (error as NodeJS.ErrnoException).code ?? "",
        )
      ) {
        skip(`Symlink creation is unavailable: ${(error as Error).message}`);
      }
      throw error;
    }
    const error = await caughtError(stageTemplateCopy(testFs, source, parent));
    expect(error.code).toBe("COPY_SOURCE_ENTRY_INVALID");
    expect(error.message).toContain("link");
  });

  it("refuses a source entry that is neither a file nor a directory", async () => {
    const root = await tempRoot();
    const source = join(root, "template");
    const parent = join(root, "out");
    await mkdir(source);
    await mkdir(parent);
    await writeFile(join(source, "special"), "fixture");
    const fsStub = {
      ...testFs,
      async lstat(input: string) {
        if (input === join(source, "special")) {
          return {
            isSymbolicLink: () => false,
            isDirectory: () => false,
            isFile: () => false,
          };
        }
        return lstat(input);
      },
    };
    const error = await caughtError(stageTemplateCopy(fsStub, source, parent));
    expect(error.code).toBe("COPY_SOURCE_ENTRY_INVALID");
    expect(error.message).toContain("special");
  });
});

describe("removeOwnedStaging", () => {
  it("removes a direct child with the staging prefix", async () => {
    const root = await tempRoot();
    const parent = join(root, "out");
    const stage = join(parent, `${prefix}abcd`);
    await mkdir(parent);
    await mkdir(stage);
    await writeFile(join(stage, "file"), "x");
    await removeOwnedStaging(testFs, parent, stage);
    expect(await readdir(parent)).toEqual([]);
  });

  it("accepts a canonical staging parent path different from its input path", async () => {
    const root = await tempRoot();
    const parent = join(root, "out");
    const stage = join(parent, `${prefix}canon`);
    const canonicalParent = join(root, "canonical-out");
    await mkdir(parent);
    await mkdir(stage);
    const fsStub = {
      ...testFs,
      async realpath(input: string) {
        if (input === parent) return canonicalParent;
        if (input === stage) return join(canonicalParent, `${prefix}canon`);
        return realpath(input);
      },
    };
    await expect(
      removeOwnedStaging(fsStub, parent, stage),
    ).resolves.toBeUndefined();
    expect(await readdir(parent)).toEqual([]);
  });

  it("refuses cleanup when the real staging parent differs from the real parent", async () => {
    const root = await tempRoot();
    const parent = join(root, "out");
    const stage = join(parent, `${prefix}outside`);
    await mkdir(parent);
    await mkdir(stage);
    const fsStub = {
      ...testFs,
      async realpath(input: string) {
        if (input === stage) return join(root, "elsewhere", `${prefix}outside`);
        return realpath(input);
      },
    };
    await expect(
      removeOwnedStaging(fsStub, parent, stage),
    ).rejects.toMatchObject({
      code: "STAGING_OWNERSHIP_REFUSED",
    });
  });

  it.each(["outside-parent", "wrong-prefix", "symlink", "file"] as const)(
    "refuses an owned-stage cleanup attempt for %s",
    async (kind) => {
      const root = await tempRoot();
      const parent = join(root, "out");
      await mkdir(parent);
      let stage = join(parent, `${prefix}abcd`);
      if (kind === "outside-parent") {
        stage = join(root, `${prefix}abcd`);
        await mkdir(stage);
      } else if (kind === "wrong-prefix") {
        stage = join(parent, "ordinary-dir");
        await mkdir(stage);
      } else if (kind === "symlink") {
        await mkdir(stage);
      } else {
        await writeFile(stage, "file");
      }
      const fsStub =
        kind === "symlink"
          ? {
              ...testFs,
              async lstat(input: string) {
                if (input === stage) {
                  return {
                    isSymbolicLink: () => true,
                    isDirectory: () => false,
                    isFile: () => false,
                  };
                }
                return lstat(input);
              },
            }
          : testFs;
      await expect(
        removeOwnedStaging(fsStub, parent, stage),
      ).rejects.toMatchObject({
        code: "STAGING_OWNERSHIP_REFUSED",
      });
    },
  );
});
