import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

export class UsageError extends Error {}

export function parseUsage(text, now = new Date()) {
  let report;
  try {
    report = JSON.parse(text);
  } catch {
    throw new UsageError("Antigravity returned invalid JSON");
  }
  if (report.status !== "SUCCESS" || report.command?.name !== "usage") {
    throw new UsageError("Antigravity usage command did not succeed");
  }

  const groups = report.command.data?.groups;
  if (!Array.isArray(groups)) {
    throw new UsageError("Antigravity usage report has no quota groups");
  }

  const buckets = [];
  const seen = new Set();
  for (const group of groups) {
    if (!group || !Array.isArray(group.buckets)) continue;
    for (const bucket of group.buckets) {
      if (!bucket || typeof bucket !== "object") continue;
      const id = bucket.id;
      if (typeof id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(id) || seen.has(id)) {
        continue;
      }
      const fraction = bucket.remaining_fraction;
      if (typeof fraction !== "number" || !Number.isFinite(fraction)) continue;
      seen.add(id);
      const remaining = Math.max(0, Math.min(100, Math.round(fraction * 1000) / 10));
      const reset = typeof bucket.reset_time === "string" &&
        !Number.isNaN(Date.parse(bucket.reset_time)) ? bucket.reset_time : null;
      buckets.push({
        id,
        group: typeof group.name === "string" ? group.name : "Models",
        name: typeof bucket.name === "string" ? bucket.name : id,
        window: typeof bucket.window === "string" ? bucket.window : "",
        remaining_percent: remaining,
        used_percent: Math.round((100 - remaining) * 10) / 10,
        reset_at: reset,
        checked_at: now.toISOString(),
      });
    }
  }
  if (buckets.length === 0) {
    throw new UsageError("Antigravity usage report has no measurable quotas");
  }
  return buckets;
}

export async function fetchUsage() {
  let stdout;
  try {
    ({ stdout } = await run("agy", ["usage", "--json"], {
      timeout: 60_000,
      maxBuffer: 2 * 1024 * 1024,
      env: Object.fromEntries(Object.entries(process.env).filter(([key]) =>
        !key.startsWith("MQTT_") && !["SUPERVISOR_TOKEN", "HA_TOKEN", "HA_URL"].includes(key))),
    }));
  } catch (error) {
    if (error.killed) throw new UsageError("Antigravity usage command timed out");
    throw new UsageError("Antigravity usage command failed; sign in with agy or check its log");
  }
  return parseUsage(stdout);
}
