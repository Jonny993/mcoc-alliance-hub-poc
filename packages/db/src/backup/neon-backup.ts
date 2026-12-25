/**
 * Backup of the production database before a release: a Neon branch without compute, taken
 * from the production branch. Only branches named by this module are ever deleted.
 */
const API_URL = "https://console.neon.tech/api/v2";
const NAME_PREFIX = "backup/pre-release-";
const BACKUP_NAME = /^backup\/pre-release-\d{8}T\d{6}Z-[0-9a-f]{7}-r\d+$/;
const POLL_MS = 3000;
const ATTEMPTS = 40; // 2 minutes

/** Newest backups that survive the rotation. The Free plan allows 10 branches per project. */
export const BACKUPS_KEPT = 3;

interface Branch {
  id: string;
  name: string;
  parent_id?: string;
  current_state?: string;
  default?: boolean;
  protected?: boolean;
}

export interface BackupOptions {
  apiKey: string;
  projectId: string;
  /** Neon branch to copy. */
  branchId: string;
  /** Connection string the release is about to migrate; it must belong to `branchId`. */
  databaseUrl: string;
  commitSha: string;
  /** Workflow run: re-running it reuses the backup taken before the first attempt. */
  runId: string;
  fetch?: typeof fetch;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  log?: (message: string) => void;
}

export function backupName(now: Date, commitSha: string, runId: string): string {
  const stamp = now
    .toISOString()
    .replace(/\.\d{3}Z$/, "Z")
    .replace(/[-:]/g, "");
  return `${NAME_PREFIX}${stamp}-${commitSha.slice(0, 7)}-r${runId}`;
}

/** Backups to delete: everything this job created except the newest `keep`. */
export function expiredBackups(
  branches: Branch[],
  sourceBranchId: string,
  keep = BACKUPS_KEPT,
): Branch[] {
  const parents = new Set(branches.map((branch) => branch.parent_id));
  return (
    branches
      .filter((branch) => BACKUP_NAME.test(branch.name))
      // The name starts with the timestamp, so it sorts by age.
      .sort((a, b) => b.name.localeCompare(a.name))
      .slice(keep)
      .filter(
        (branch) =>
          branch.id !== sourceBranchId &&
          !branch.default &&
          !branch.protected &&
          !parents.has(branch.id),
      )
  );
}

const endpointHost = (host: string) => host.replace("-pooler.", ".");

/** Takes the backup and rotates old ones. Throws if there is no usable backup. */
export async function backupBeforeRelease(options: BackupOptions): Promise<string> {
  const {
    apiKey,
    projectId,
    branchId,
    fetch: request = fetch,
    now = () => new Date(),
    sleep = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    log = (message) => console.warn(message),
  } = options;
  const project = `/projects/${projectId}`;

  async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      const response = await request(`${API_URL}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${apiKey}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(30_000),
      });
      if (response.ok) return (await response.json()) as T;
      // 423: the project is busy with another operation.
      if (response.status === 423 && attempt < ATTEMPTS) {
        await sleep(POLL_MS);
        continue;
      }
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`Neon API ${method} ${path} answered ${response.status}: ${detail}`);
    }
  }

  const listBranches = async () =>
    (await api<{ branches: Branch[] }>("GET", `${project}/branches`)).branches;

  const { endpoints } = await api<{ endpoints: { host: string }[] }>(
    "GET",
    `${project}/branches/${branchId}/endpoints`,
  );
  const target = endpointHost(new URL(options.databaseUrl).host);
  if (!endpoints.some((endpoint) => endpointHost(endpoint.host) === target)) {
    throw new Error(
      `DATABASE_URL does not belong to Neon branch ${branchId}: refusing to back up the wrong database.`,
    );
  }

  const runSuffix = `-r${options.runId}`;
  let backup = (await listBranches()).find(
    (branch) => BACKUP_NAME.test(branch.name) && branch.name.endsWith(runSuffix),
  );
  const reused = backup !== undefined;
  if (!backup) {
    const name = backupName(now(), options.commitSha, options.runId);
    // No endpoints: the copy has no compute and only holds the data.
    backup = (
      await api<{ branch: Branch }>("POST", `${project}/branches`, {
        branch: { name, parent_id: branchId },
      })
    ).branch;
  }

  for (let attempt = 1; backup.current_state !== "ready"; attempt++) {
    // Neon archives idle branches; an archived backup is complete.
    if (backup.current_state === "archived") break;
    if (attempt > ATTEMPTS) throw new Error(`Backup branch ${backup.name} is not ready.`);
    await sleep(POLL_MS);
    backup = (await api<{ branch: Branch }>("GET", `${project}/branches/${backup.id}`)).branch;
  }
  log(`${reused ? "Reusing" : "Created"} backup branch ${backup.name} (${backup.id}).`);

  // A rerun keeps everything as it is. A failed rotation does not undo the backup.
  if (!reused) {
    try {
      for (const old of expiredBackups(await listBranches(), branchId)) {
        await api("DELETE", `${project}/branches/${old.id}`);
        log(`Deleted old backup branch ${old.name}.`);
      }
    } catch (error) {
      log(`::warning::Old backups were not deleted: ${(error as Error).message}`);
    }
  }

  return backup.name;
}
