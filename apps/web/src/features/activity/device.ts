export type Device = "phone" | "tablet" | "desktop";

export const devices: readonly Device[] = ["phone", "tablet", "desktop"];

/** What kind of device a request comes from, read from its User-Agent. Desktop when unsure. */
export function deviceOf(userAgent: string | null | undefined): Device {
  const agent = userAgent ?? "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(agent)) return "tablet";
  // An Android browser without "Mobile" is a tablet.
  if (/Android/i.test(agent) && !/Mobile/i.test(agent)) return "tablet";
  if (/iPhone|iPod|Android|Mobile|Windows Phone/i.test(agent)) return "phone";
  return "desktop";
}

export function asDevice(value: string | null | undefined): Device | null {
  return devices.find((device) => device === value) ?? null;
}
