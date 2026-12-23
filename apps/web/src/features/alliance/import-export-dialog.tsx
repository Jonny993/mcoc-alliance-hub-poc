"use client";

import { Button } from "@mcoc/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mcoc/ui/dialog";
import { FileSpreadsheet } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { ImportExport } from "./import-export";

/** Import and export of the players: rare, so behind a button and in a modal. */
export function ImportExportDialog(props: ComponentProps<typeof ImportExport>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <FileSpreadsheet aria-hidden /> Import / export
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,560px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Import and export</DialogTitle>
            <DialogDescription>Players of the alliance as a CSV file.</DialogDescription>
            <ImportExport {...props} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
