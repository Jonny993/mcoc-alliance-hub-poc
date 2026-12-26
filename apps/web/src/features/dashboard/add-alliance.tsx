"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";

import { useState } from "react";

import { CreateAllianceForm } from "@/features/alliance/forms";

/** The "Add alliance" button of the hub admin, with the form in a modal. */
export function AddAlliance() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ActionButton action="add" label="Add alliance" onClick={() => setOpen(true)} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,480px)]">
          <DialogHeader>
            <DialogTitle>Add an alliance</DialogTitle>
            <DialogDescription>
              After creating it, enter it to add its players in Members.
            </DialogDescription>
          </DialogHeader>
          <CreateAllianceForm canEdit onCreated={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
