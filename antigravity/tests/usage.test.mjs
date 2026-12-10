import test from "node:test";
import assert from "node:assert/strict";
import { parseUsage, UsageError } from "../rootfs/usr/share/antigravity-addon/usage-bridge/usage.js";
import { bucketDiscovery } from "../rootfs/usr/share/antigravity-addon/usage-bridge/entities.js";

const report = {
  status: "SUCCESS",
  command: {
    name: "usage",
    data: {
      groups: [
        {
          name: "Gemini Models",
          buckets: [
            { id: "gemini-weekly", name: "Weekly Limit Remaining", window: "weekly", remaining_fraction: 0.9378, reset_time: "2026-12-17T12:00:00Z" },
            { id: "gemini-5h", name: "Five Hour Limit Remaining", window: "5h", remaining_fraction: 0, reset_time: "" },
          ],
        },
        { name: "Claude and GPT models", buckets: [{ id: "3p-weekly", window: "weekly", remaining_fraction: 1 }] },
      ],
    },
  },
};

test("parses the CLI quota JSON into model bucket percentages", () => {
  const buckets = parseUsage(JSON.stringify(report), new Date("2026-12-10T12:00:00Z"));
  assert.equal(buckets.length, 3);
  assert.deepEqual(buckets.map((bucket) => bucket.id), ["gemini-weekly", "gemini-5h", "3p-weekly"]);
  assert.equal(buckets[0].remaining_percent, 93.8);
  assert.equal(buckets[0].used_percent, 6.2);
  assert.equal(buckets[0].reset_at, "2026-12-17T12:00:00Z");
  assert.equal(buckets[1].remaining_percent, 0);
  assert.equal(buckets[1].used_percent, 100);
  assert.equal(buckets[1].reset_at, null);
});

test("rejects an error or a quota report with no measurable buckets", () => {
  assert.throws(() => parseUsage(JSON.stringify({ status: "ERROR" })), UsageError);
  assert.throws(() => parseUsage(JSON.stringify({ status: "SUCCESS", command: { name: "usage", data: { groups: [] } } })), UsageError);
});

test("MQTT discovery makes a missing reset unavailable without hiding zero percent", () => {
  const [remaining, used, reset] = bucketDiscovery(parseUsage(JSON.stringify(report))[1]);
  const remainingConfig = JSON.parse(remaining.payload);
  const usedConfig = JSON.parse(used.payload);
  const resetConfig = JSON.parse(reset.payload);
  assert.match(remainingConfig.value_template, /is not none/);
  assert.match(usedConfig.value_template, /is not none/);
  assert.equal(resetConfig.device_class, "timestamp");
  assert.equal(resetConfig.availability.length, 3);
  assert.equal(remainingConfig.unique_id, "antigravity_usage_gemini-5h_remaining");
});
