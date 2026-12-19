"use client";

import { useRouter } from "next/navigation";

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
  const groups = [...new Set(members.map((member) => member.battlegroup))].sort();
  return (
    <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
      Member
      <select
        value={selectedId}
        onChange={(event) => router.push(`/roster?member=${event.target.value}`)}
        className="border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none md:max-w-xs"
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
      </select>
    </label>
  );
}
