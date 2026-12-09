import { describe, it, expect } from "vitest";
import { formatTimeAgo } from "../../src/utils/formatTimeAgo";

describe("formatTimeAgo", () => {
  const now = new Date("2026-12-09T10:00:00Z").getTime();

  it("returns 'just now' for a very recent post", () => {
    const fiveSecondsAgo = new Date(now - 5000);

    expect(formatTimeAgo(fiveSecondsAgo, now)).toBe("just now");
  });

  it("returns minutes ago", () => {
    const fiveMinutesAgo = new Date(now - 5 * 60 * 1000);

    expect(formatTimeAgo(fiveMinutesAgo, now)).toBe("5 minutes ago");
  });

  it("returns hours ago", () => {
    const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000);

    expect(formatTimeAgo(twoHoursAgo, now)).toBe("2 hours ago");
  });

  it("returns days ago", () => {
    const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000);

    expect(formatTimeAgo(threeDaysAgo, now)).toBe("3 days ago");
  });

  it("returns years ago", () => {
    const oneYearAgo = new Date(now - 2 * 366 * 24 * 60 * 60 * 1000);

    expect(formatTimeAgo(oneYearAgo, now)).toBe("2 years ago");
  });

  it("returns null for an invalid date", () => {
    expect(formatTimeAgo("not a date", now)).toBe(null);
  });

  it("handles a missing date", () => {
    expect(formatTimeAgo(undefined, now)).toBe(null);
  });
});
