import { describe, expect, it } from "vitest";

import { kindsFor } from "./kinds";
import {
  attackReminderMessage,
  joinRequestMessage,
  minutesToResend,
  planBody,
  planTitle,
  RESEND_MINUTES,
  timeAgo,
} from "./messages";

const now = new Date("2026-12-27T12:00:00Z");
const before = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

describe("attack reminder", () => {
  it("asks the question and says which war it is", () => {
    expect(attackReminderMessage({ tag: "ZA", label: "War 3", battlegroup: 2 })).toEqual({
      title: "Did you join the attack?",
      body: "[ZA] War 3 · BG2 · tap to answer",
    });
  });
});

describe("plan messages", () => {
  it("says whether the plan is finished, and that it changed when sent again", () => {
    const title = (filled: number, sentBefore: boolean) =>
      planTitle({ kind: "war-plan", filled, sentBefore });
    expect(title(50, false)).toBe("Attack plan ready");
    expect(title(50, true)).toBe("Attack plan updated");
    expect(title(38, false)).toBe("Attack plan in progress");
    expect(title(38, true)).toBe("Attack plan in progress");
  });

  it("names the alliance, the war, the battlegroup and what the reader has to do", () => {
    const body = { kind: "war-plan", tag: "ZA", label: "War 3", battlegroup: 1 } as const;
    expect(planBody({ ...body, tasks: 4 })).toBe("[ZA] War 3 · BG1 · 4 fights for you");
    expect(planBody({ ...body, tasks: 1 })).toBe("[ZA] War 3 · BG1 · 1 fight for you");
    expect(planBody({ ...body, kind: "defense-plan", tasks: 0 })).toBe(
      "[ZA] War 3 · BG1 · no defenders for you",
    );
  });
});

describe("join request", () => {
  it("does not name the person: it can show on a locked phone", () => {
    expect(joinRequestMessage("ZA").body).toBe(
      "[ZA] Somebody is waiting to be linked to a player.",
    );
  });

  it("can be chosen only by who can answer it", () => {
    expect(kindsFor({ planner: false, player: true })).toEqual([
      "war-plan",
      "defense-plan",
      "attack-reminder",
    ]);
    expect(kindsFor({ planner: true, player: false })).toEqual(["join-request"]);
  });
});

describe("minutesToResend", () => {
  it("counts down from the last time it was sent", () => {
    expect(minutesToResend(now, now)).toBe(RESEND_MINUTES);
    expect(minutesToResend(before(RESEND_MINUTES - 0.5), now)).toBe(1);
    expect(minutesToResend(before(RESEND_MINUTES), now)).toBe(0);
  });
});

describe("timeAgo", () => {
  it.each([
    [0, "just now"],
    [5, "5 min ago"],
    [60 * 3 + 20, "3 h ago"],
    [60 * 24 * 2, "2 d ago"],
    [60 * 24 * 40, "Nov 17, 2026"],
  ])("%i minutes", (minutes, text) => {
    expect(timeAgo(before(minutes), now)).toBe(text);
  });
});
