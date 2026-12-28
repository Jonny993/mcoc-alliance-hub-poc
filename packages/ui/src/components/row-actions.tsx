"use client";

import { EllipsisVertical, type LucideIcon } from "lucide-react";

import { useHydrated } from "../lib/use-hydrated";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";

export interface RowAction {
  /** Accessible name of the button, for example "Edit Thor". */
  label: string;
  /** The words in the phone menu, for example "Edit". */
  menuLabel: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** Removal actions: shown in the danger colour. */
  destructive?: boolean;
  /** Written beside the icon on large screens. */
  text?: string;
}

export interface RowActionsProps {
  /** Whose row it is: names the menu button. */
  name: string;
  actions: readonly RowAction[];
  /** One of the actions is running. */
  pending?: boolean;
  /** Keep the actions in the menu at every size, not only on phone: for rows with many actions. */
  menuOnly?: boolean;
}

function ActionIconButton({
  action,
  disabled,
  pending,
}: {
  action: RowAction;
  disabled: boolean;
  pending: boolean;
}) {
  const { icon: Icon, text } = action;
  return (
    <Button
      size={text ? "md" : "icon"}
      variant={action.destructive ? "danger" : "secondary"}
      aria-label={action.label}
      title={action.label}
      disabled={disabled}
      loading={pending}
      onClick={action.onSelect}
    >
      {!pending && <Icon aria-hidden />}
      {text && <span className="hidden lg:inline">{text}</span>}
    </Button>
  );
}

/**
 * The actions of a list row. From the tablet up each one is its own button (unless `menuOnly`); on
 * phone two or more share a single menu, so the name of the row keeps its room.
 */
export function RowActions({ name, actions, pending = false, menuOnly = false }: RowActionsProps) {
  const disabled = !useHydrated();
  const [first, ...others] = actions;
  if (!first) return null;
  return (
    <>
      <div
        className={menuOnly && others.length > 0 ? "hidden" : "hidden items-center gap-1 md:flex"}
      >
        {actions.map((action) => (
          <ActionIconButton
            key={action.label}
            action={action}
            disabled={disabled || pending}
            pending={false}
          />
        ))}
      </div>
      <div className={menuOnly && others.length > 0 ? "flex" : "flex md:hidden"}>
        {others.length === 0 ? (
          <ActionIconButton action={first} disabled={disabled} pending={pending} />
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                aria-label={`Actions for ${name}`}
                disabled={disabled}
                loading={pending}
              >
                {!pending && <EllipsisVertical aria-hidden />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {actions.map(({ label, menuLabel, icon: Icon, onSelect, destructive }) => (
                <DropdownMenuItem
                  key={label}
                  {...(destructive !== undefined && { destructive })}
                  onSelect={onSelect}
                >
                  <Icon aria-hidden className="size-4" />
                  {menuLabel}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </>
  );
}
