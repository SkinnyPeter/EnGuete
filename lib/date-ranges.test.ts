import { describe, expect, it } from "vitest";
import {
  APP_TIME_ZONE,
  formatDateKeyInTimeZone,
  getDateWindow,
  getZonedDayRange,
} from "@/lib/date-ranges";

describe("date range helpers", () => {
  it("groups instants by the app timezone date", () => {
    expect(
      formatDateKeyInTimeZone(new Date("2026-05-24T22:30:00.000Z"), APP_TIME_ZONE),
    ).toBe("2026-05-25");
  });

  it("computes local day boundaries in UTC", () => {
    const { end, start } = getZonedDayRange("2026-05-25", APP_TIME_ZONE);

    expect(start.toISOString()).toBe("2026-05-24T22:00:00.000Z");
    expect(end.toISOString()).toBe("2026-05-25T22:00:00.000Z");
  });

  it("returns empty days in a date window", () => {
    expect(getDateWindow("2026-05-27", 3)).toEqual([
      "2026-05-25",
      "2026-05-26",
      "2026-05-27",
    ]);
  });
});
