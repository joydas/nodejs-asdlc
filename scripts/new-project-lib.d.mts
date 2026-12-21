export type ValidationResult<T = string> =
  { ok: true; value: T } | { ok: false; code: string; message: string };

export type DestinationResult = ValidationResult<{
  kind: "absent" | "empty" | "non-empty";
  path: string;
}>;

export interface FileSystemLike {
  lstat(path: string): Promise<{
    isSymbolicLink(): boolean;
    isDirectory(): boolean;
  }>;
  realpath(path: string): Promise<string>;
  readdir(path: string): Promise<string[]>;
}

export interface PathApi {
  sep: string;
  resolve(...paths: string[]): string;
  relative(from: string, to: string): string;
  isAbsolute(path: string): boolean;
  dirname(path: string): string;
  basename(path: string): string;
}

export function validateProjectName(name: unknown): ValidationResult;
export function validateGitHubOwner(owner: unknown): ValidationResult;
export function classifyDestination(
  fs: FileSystemLike,
  destination: string,
  templateRoot: string,
  pathApi?: PathApi,
): Promise<DestinationResult>;
export function validateTemplateSource(
  fs: FileSystemLike,
  templateRoot: string,
): Promise<ValidationResult>;
export function createCopyPlan(relativePaths: string[]): string[];
export function isExcludedPath(relativePath: string): boolean;
export type RewriteEntry = {
  path: string;
  kind: "package-json" | "package-lock" | "text";
};
export function createRewritePlan(copyPlan: string[]): RewriteEntry[];
