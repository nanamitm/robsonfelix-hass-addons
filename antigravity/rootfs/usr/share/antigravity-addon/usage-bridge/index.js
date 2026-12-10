import { MqttClient } from "./mqtt.js";
import { bucketDiscovery, statusDiscovery, topics } from "./entities.js";
import { fetchUsage } from "./usage.js";
import fs from "node:fs";

const host = process.env.MQTT_HOST;
if (!host) throw new Error("MQTT_HOST is not set");
const port = Number.parseInt(process.env.MQTT_PORT || "1883", 10);
const pollSeconds = Number.parseInt(process.env.USAGE_POLL_SECONDS || "300", 10);
const client = new MqttClient({
  host,
  port,
  ssl: process.env.MQTT_SSL === "true",
  username: process.env.MQTT_USERNAME || undefined,
  password: process.env.MQTT_PASSWORD || undefined,
  clientId: "ha-antigravity-usage",
  keepAlive: 60,
  will: { topic: topics.bridge, payload: "offline", retain: true },
});

const bucketFile = "/data/antigravity-usage-buckets.json";
let previousBuckets = [];
try {
  previousBuckets = JSON.parse(fs.readFileSync(bucketFile, "utf8"));
} catch {
  // The first run has no bucket index yet.
}
const knownBuckets = new Set(Array.isArray(previousBuckets)
  ? previousBuckets.filter((id) => typeof id === "string" && /^[a-zA-Z0-9_-]+$/.test(id))
  : []);
let polling = false;
let lastFailure = null;

function publish(topic, value) {
  client.publish(topic, typeof value === "string" ? value : JSON.stringify(value), { retain: true });
}

async function poll() {
  if (polling) return;
  polling = true;
  try {
    const buckets = await fetchUsage();
    publish(topics.freshness, "offline");
    const current = new Set(buckets.map((bucket) => bucket.id));
    for (const id of knownBuckets) {
      if (current.has(id)) continue;
      for (const suffix of ["remaining", "used", "reset"]) {
        publish(`homeassistant/sensor/antigravity_usage/${id}_${suffix}/config`, "");
      }
      publish(topics.bucket(id), "");
    }
    for (const bucket of buckets) {
      for (const config of bucketDiscovery(bucket)) publish(config.topic, config.payload);
      publish(topics.bucket(bucket.id), bucket);
    }
    knownBuckets.clear();
    for (const id of current) knownBuckets.add(id);
    fs.writeFileSync(`${bucketFile}.next`, JSON.stringify([...knownBuckets]), { mode: 0o600 });
    fs.renameSync(`${bucketFile}.next`, bucketFile);
    publish(topics.status, { state: "ready", checked_at: buckets[0].checked_at, quota_count: buckets.length });
    publish(topics.freshness, "online");
    if (lastFailure) {
      console.log("[usage] quota reporting recovered");
      lastFailure = null;
    }
  } catch (error) {
    publish(topics.freshness, "offline");
    publish(topics.status, { state: "unavailable", reason: error.message });
    if (error.message !== lastFailure) {
      console.log(`[usage] ${error.message}`);
      lastFailure = error.message;
    }
  } finally {
    polling = false;
  }
}

client.on("connect", () => {
  console.log(`[usage] connected to ${host}:${port}; checking every ${pollSeconds}s`);
  publish(topics.bridge, "online");
  publish(topics.freshness, "offline");
  const status = statusDiscovery();
  publish(status.topic, status.payload);
  publish(topics.status, { state: "waiting" });
  poll();
  setInterval(poll, pollSeconds * 1000);
});

client.on("error", (error) => {
  console.log(`[usage] MQTT connection lost: ${error.message}`);
  process.exit(1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    publish(topics.bridge, "offline");
    client.end();
    process.exit(0);
  });
}

client.connect();
