import { Monitor, Smartphone, Tablet } from "lucide-react";

import type { Device } from "./device";

const icons = { phone: Smartphone, tablet: Tablet, desktop: Monitor } as const;
const names = { phone: "Phone", tablet: "Tablet", desktop: "Computer" } as const;

/** The kind of device before a name. Nothing when it is not known (entries from before it was kept). */
export function DeviceIcon({ device }: { device: Device | null }) {
  if (!device) return null;
  const Icon = icons[device];
  return <Icon aria-label={names[device]} role="img" className="text-fg-muted size-4 shrink-0" />;
}
