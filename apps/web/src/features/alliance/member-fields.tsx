"use client";

import { BATTLEGROUPS, memberRoles, type AllianceMember } from "@mcoc/db/schema";
import { Input, NativeSelect } from "@mcoc/ui/input";

import { roleLabels } from "./schema";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
      {label}
      {children}
    </label>
  );
}

export function MemberFields({
  member,
  defaultBattlegroup,
  defaultName,
  disabled,
  focusName = false,
  lockBattlegroup = false,
  lockRole = false,
  onBattlegroupChange,
}: {
  member?: AllianceMember | undefined;
  defaultBattlegroup?: number | undefined;
  /** Suggested in-game name of a new member. */
  defaultName?: string | undefined;
  disabled: boolean;
  /** Start on the in-game name when the dialog opens, with the keyboard open on a phone. */
  focusName?: boolean;
  /** Show the battlegroup as fixed text instead of a choice (it is still submitted). */
  lockBattlegroup?: boolean;
  /** Show the role as fixed text instead of a choice (it is still submitted). */
  lockRole?: boolean;
  onBattlegroupChange?: ((battlegroup: number) => void) | undefined;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Field label="In-game name">
        <Input
          name="inGameName"
          data-autofocus={focusName || undefined}
          required
          maxLength={40}
          defaultValue={member?.inGameName ?? defaultName}
          disabled={disabled}
        />
      </Field>
      <Field label="Telegram name">
        <Input
          name="telegramName"
          maxLength={40}
          defaultValue={member?.telegramName ?? ""}
          placeholder="@handle"
          disabled={disabled}
        />
      </Field>
      {lockBattlegroup ? (
        <Field label="Battlegroup">
          <input type="hidden" name="battlegroup" value={defaultBattlegroup} />
          <Input
            readOnly
            tabIndex={-1}
            value={`BG ${defaultBattlegroup}`}
            aria-label="Battlegroup"
            className="bg-surface-2 cursor-not-allowed"
          />
        </Field>
      ) : (
        <Field label="Battlegroup">
          <NativeSelect
            name="battlegroup"
            defaultValue={member?.battlegroup ?? defaultBattlegroup ?? 1}
            onChange={(event) => onBattlegroupChange?.(Number(event.target.value))}
            disabled={disabled}
          >
            {BATTLEGROUPS.map((bg) => (
              <option key={bg} value={bg}>
                BG {bg}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {lockRole ? (
        <Field label="Role">
          <input type="hidden" name="role" value={member?.role ?? "member"} />
          <Input
            readOnly
            tabIndex={-1}
            value={roleLabels[member?.role ?? "member"]}
            aria-label="Role"
            className="bg-surface-2 cursor-not-allowed"
          />
        </Field>
      ) : (
        <Field label="Role">
          <NativeSelect name="role" defaultValue={member?.role ?? "member"} disabled={disabled}>
            {memberRoles.map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
    </div>
  );
}
