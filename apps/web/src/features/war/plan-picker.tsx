"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";

import { warHref } from "./params";
import type { PlanListItem } from "./queries";

/** Native select of the plans: works with keyboard and screen readers, one tap on phones. */
export function PlanPicker({
  plans,
  current,
  bg,
}: {
  plans: PlanListItem[];
  current: number;
  bg: number;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center">
      <span className="sr-only">Plan</span>
      <select
        value={current}
        onChange={(event) =>
          router.push(warHref({ plan: Number(event.target.value), bg }) as Route)
        }
        className="heading text-fg h-10 max-w-44 truncate bg-transparent px-2 text-[17px] font-bold outline-none"
      >
        {plans.map((plan) => (
          <option key={plan.id} value={plan.id}>
            {plan.name}
          </option>
        ))}
      </select>
    </label>
  );
}
