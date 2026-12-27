export interface FocusTint {
  from: string;
  to: string;
}

/** The colour of each stat focus tile, as mcoc.gg paints them (top, bottom of the gradient). */
export const focusTints: Record<string, FocusTint> = {
  precision: { from: "#675818", to: "#d3b844" },
  cruelty: { from: "#675818", to: "#d3b844" },
  pierce: { from: "#511a61", to: "#ac46c9" },
  physicalresist: { from: "#16632b", to: "#1b953f" },
  special: { from: "#581649", to: "#992e7f" },
  armor: { from: "#07545d", to: "#1194a3" },
  protection: { from: "#0a441b", to: "#105e27" },
  glance: { from: "#582113", to: "#99452d" },
  energyresist: { from: "#442a50", to: "#84509c" },
  bulwark: { from: "#093817", to: "#15af44" },
  criticalpen: { from: "#133c4a", to: "#2c9ec4" },
  energypen: { from: "#582113", to: "#99452d" },
  physicalpen: { from: "#582113", to: "#99452d" },
  adrenaline: { from: "#0d5b42", to: "#47a98a" },
};
