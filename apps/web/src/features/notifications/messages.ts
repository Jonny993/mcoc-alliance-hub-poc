import { WAR_NODE_COUNT } from "@mcoc/db/schema";

import type { NotificationKind } from "@mcoc/db/schema";

import type { PlanKind } from "./kinds";

/*
 * The words of every notification. They can show on a locked phone: no names of accounts, no
 * emails, nothing that is not already on the war map.
 */

export interface Message {
  title: string;
  body: string;
}

/** Which alliance it is about, first thing in the title: a person can be in more than one. */
export const tagged = (tag: string, title: string) => `[${tag}] ${title}`;

export function joinRequestMessage(tag: string): Message {
  return {
    title: tagged(tag, "New join request"),
    body: "Somebody is waiting to be linked to a player.",
  };
}

export function acceptedMessage(alliance: { tag: string; name: string }): Message {
  return { title: tagged(alliance.tag, "You are in"), body: `Welcome to ${alliance.name}.` };
}

export interface PlanState {
  kind: PlanKind;
  /** Nodes with an attacker, or defenders placed, out of 50. */
  filled: number;
  /** An officer already sent this one. */
  sentBefore: boolean;
}

export const isComplete = (filled: number) => filled >= WAR_NODE_COUNT;

export function planTitle({ kind, filled, sentBefore }: PlanState): string {
  const plan = kind === "war-plan" ? "Attack plan" : "Defense";
  if (!isComplete(filled)) return `${plan} in progress`;
  return `${plan} ${sentBefore ? "updated" : "ready"}`;
}

/** "War 3 · BG1 · 4 fights for you" */
export function planBody(input: {
  kind: PlanKind;
  /** "War 3" or "Season 72". */
  label: string;
  battlegroup: number;
  /** Fights, or defenders to place, of the person who reads it. */
  tasks: number;
}): string {
  const { kind, label, battlegroup, tasks } = input;
  const [one, many] = kind === "war-plan" ? ["fight", "fights"] : ["defender", "defenders"];
  const mine = tasks === 0 ? `no ${many} for you` : `${tasks} ${tasks === 1 ? one : many} for you`;
  return `${label} · BG${battlegroup} · ${mine}`;
}

const TAP_TO_ANSWER = "tap to answer";

/** The text of a notification the person already acted on: it must not ask again. */
export function handledBody(kind: NotificationKind, body: string): string {
  if (kind !== "attack-reminder") return body;
  return body.endsWith(TAP_TO_ANSWER) ? `${body.slice(0, -TAP_TO_ANSWER.length)}answered` : body;
}

/** The question comes back until the player says yes. "[ZA] Did you join the attack?" */
export function attackReminderMessage(input: {
  tag: string;
  /** "War 3". */
  label: string;
  battlegroup: number;
}): Message {
  return {
    title: tagged(input.tag, "Did you join the attack?"),
    body: `${input.label} · BG${input.battlegroup} · ${TAP_TO_ANSWER}`,
  };
}

/** How long before the same plan can be sent again: a double tap must not reach anybody. */
export const RESEND_MINUTES = 5;

/** Whole minutes left before a plan sent at `sentAt` can go out again; 0 when it can. */
export function minutesToResend(sentAt: Date, now: Date): number {
  const left = RESEND_MINUTES * 60_000 - (now.getTime() - sentAt.getTime());
  return Math.max(0, Math.ceil(left / 60_000));
}

/** "just now", "5 min ago", "3 h ago", "1d 3:20 ago" (days, then hours and minutes, as in war), then the date. */
export function timeAgo(date: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) {
    const clock = `${hours % 24}:${String(minutes % 60).padStart(2, "0")}`;
    return `${days}d ${clock} ago`;
  }
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

/** Why a notification can no longer be opened. */
export const expiredLabel = (kind: NotificationKind) =>
  kind === "join-request" ? "Handled" : "Ended";

/** The label of one the person already dealt with, and that still opens. */
export const HANDLED_LABEL = "Handled";
