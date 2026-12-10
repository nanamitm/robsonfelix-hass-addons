const device = {
  identifiers: ["antigravity_usage"],
  name: "Antigravity Usage",
  manufacturer: "Google",
  model: "Antigravity CLI",
};

const discoveryPrefix = "homeassistant/sensor/antigravity_usage";
const baseTopic = "antigravity/usage";

export const topics = {
  bridge: `${baseTopic}/bridge`,
  freshness: `${baseTopic}/availability`,
  status: `${baseTopic}/status`,
  bucket: (id) => `${baseTopic}/${id}/state`,
};

export function statusDiscovery() {
  return {
    topic: `${discoveryPrefix}/status/config`,
    payload: JSON.stringify({
      name: "Status",
      has_entity_name: true,
      unique_id: "antigravity_usage_status",
      object_id: "antigravity_usage_status",
      state_topic: topics.status,
      value_template: "{{ value_json.state }}",
      json_attributes_topic: topics.status,
      availability_topic: topics.bridge,
      payload_available: "online",
      payload_not_available: "offline",
      entity_category: "diagnostic",
      icon: "mdi:information-outline",
      device,
    }),
  };
}

export function bucketDiscovery(bucket) {
  const label = `${bucket.group} ${bucket.window || bucket.name}`;
  return [
    { suffix: "remaining", name: `${label} Remaining`, key: "remaining_percent", unit: "%", icon: "mdi:gauge-low", stateClass: "measurement" },
    { suffix: "used", name: `${label} Used`, key: "used_percent", unit: "%", icon: "mdi:gauge", stateClass: "measurement" },
    { suffix: "reset", name: `${label} Reset`, key: "reset_at", icon: "mdi:clock-outline", deviceClass: "timestamp" },
  ].map((sensor) => ({
    topic: `${discoveryPrefix}/${bucket.id}_${sensor.suffix}/config`,
    payload: JSON.stringify({
      name: sensor.name,
      has_entity_name: true,
      unique_id: `antigravity_usage_${bucket.id}_${sensor.suffix}`,
      object_id: `antigravity_usage_${bucket.id}_${sensor.suffix}`,
      state_topic: topics.bucket(bucket.id),
      value_template: `{{ value_json.${sensor.key} if value_json.${sensor.key} is not none else 'None' }}`,
      availability_mode: "all",
      availability: [
        { topic: topics.bridge, payload_available: "online", payload_not_available: "offline" },
        { topic: topics.freshness, payload_available: "online", payload_not_available: "offline" },
        { topic: topics.bucket(bucket.id), value_template: `{{ 'online' if value_json.${sensor.key} is not none else 'offline' }}`, payload_available: "online", payload_not_available: "offline" },
      ],
      ...(sensor.unit ? { unit_of_measurement: sensor.unit } : {}),
      ...(sensor.stateClass ? { state_class: sensor.stateClass } : {}),
      ...(sensor.deviceClass ? { device_class: sensor.deviceClass } : {}),
      icon: sensor.icon,
      device,
    }),
  }));
}
