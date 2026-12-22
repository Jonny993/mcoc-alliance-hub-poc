import { describe, expect, it } from "vitest";

import { exportFileName, exportStamp, exportTitle } from "./export-names";

describe("export names", () => {
  const date = new Date(2026, 11, 20, 12, 56);

  it("stamps year, month, day, hour and minute", () => {
    expect(exportStamp(date)).toBe("202612201256");
    expect(exportStamp(new Date(2027, 0, 5, 7, 3))).toBe("202701050703");
  });

  it("names the files alliance, group, kind and time, in capitals", () => {
    expect(exportFileName("Za", 1, "map", date)).toBe("ZA-BG1-MAP-202612201256.png");
    expect(exportFileName("Za", 1, "players", date)).toBe("ZA-BG1-202612201256.png");
    expect(exportFileName("Zeta Álpha!", 3, "map", date)).toBe(
      "ZETA-ALPHA-BG3-MAP-202612201256.png",
    );
    expect(exportFileName("Za", 1, "map", date, "ATK")).toBe("ZA-BG1-ATK-MAP-202612201256.png");
    expect(exportFileName("Za", 2, "players", date, "ATK")).toBe("ZA-BG2-ATK-202612201256.png");
    expect(exportFileName("???", 2, "players", date)).toBe("ALLIANCE-BG2-202612201256.png");
  });

  it("titles the image with the alliance, the season or off season and the group", () => {
    expect(exportTitle("ZA", { number: 71, kind: "season" }, 1)).toBe(
      "ZA - Season #71 - BG1 Defense",
    );
    expect(exportTitle("ZA", { number: 72, kind: "off_season" }, 2)).toBe(
      "ZA - Off Season - BG2 Defense",
    );
  });
});
