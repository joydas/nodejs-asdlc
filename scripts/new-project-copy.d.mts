import type { PathApi } from "./new-project-lib.mjs";

export interface CopyFileSystem {
  lstat(path: string): Promise<{
    isSymbolicLink(): boolean;
    isDirectory(): boolean;
    isFile(): boolean;
  }>;
  readdir(
    path: string,
    options: { withFileTypes: true },
  ): Promise<DirectoryEntry[]>;
  mkdir(
    path: string,
    options?: { recursive?: boolean },
  ): Promise<string | undefined>;
  readFile(path: string): Promise<Uint8Array>;
  writeFile(path: string, data: Uint8Array): Promise<void>;
  realpath(path: string): Promise<string>;
  rm(path: string, options: { recursive: true; force: boolean }): Promise<void>;
}

export interface DirectoryEntry {
  name: string;
  isSymbolicLink(): boolean;
  isDirectory(): boolean;
  isFile(): boolean;
}

export function stageTemplateCopy(
  fs: CopyFileSystem,
  templateRoot: string,
  stagingParent: string,
  pathApi?: PathApi,
  bytes?: (size: number) => Buffer,
  allowedFiles?: Set<string>,
): Promise<{ path: string; filesCopied: number }>;

export function removeOwnedStaging(
  fs: CopyFileSystem,
  stagingParent: string,
  stagingPath: string,
  pathApi?: PathApi,
): Promise<void>;
