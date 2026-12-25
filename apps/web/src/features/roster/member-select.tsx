"use client";

import { NativeSelect } from "@mcoc/ui/input";
import { Loader } from "@mcoc/ui/loader";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { appLoaderVariant } from "@/lib/brand";

export interface MemberOption {
  id: number;
  name: string;
  battlegroup: number;
}

/**
 * Chooses whose roster to show. Only until accounts exist: then everyone sees their own roster
 * and this becomes the admin / officer view of other members (placement still to be decided).
 */
export function MemberSelect({
  members,
  selectedId,
}: {
  members: MemberOption[];
  selectedId: number;
}) {
  const router = useRouter();
  // The address of the page itself, alliance included: without it the server has to guess.
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const groups = [...new Set(members.map((member) => member.battlegroup))].sort();
  return (
    <>
      <label className="text-small text-fg-muted flex min-w-0 flex-1 flex-col gap-1 md:flex-none">
        Member
        <NativeSelect
          value={selectedId}
          disabled={pending}
          onChange={(event) =>
            startTransition(() => router.push(`${pathname}?member=${event.target.value}` as Route))
          }
          className="md:max-w-xs"
        >
          {groups.map((group) => (
            <optgroup key={group} label={`Battlegroup ${group}`}>
              {members
                .filter((member) => member.battlegroup === group)
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </NativeSelect>
      </label>
      {pending && <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />}
    </>
  );
}
