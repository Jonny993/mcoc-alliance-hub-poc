"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { linkErrorMessage } from "./providers";

/**
 * For a profile outside every alliance, typically a double made by signing in another way:
 * deleting it frees that method, to be connected to the real profile.
 */
export function DeleteProfile() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function remove() {
    setPending(true);
    setError(undefined);
    const result = await authClient.deleteUser();
    if (result.error) {
      setError(linkErrorMessage(result.error.code ?? ""));
      setPending(false);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden /> Delete this profile
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="md:w-[min(92vw,480px)]">
          <>
            <DialogHeader>
              <DialogTitle>Delete this profile?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <DialogDescription>
                The profile and its sign-in are removed for good. If you already have another
                profile, sign in to it and connect this method from Settings.
              </DialogDescription>
            </DialogBody>
            <DialogFooter
              message={
                error && (
                  <p role="alert" className="text-small text-danger">
                    {error}
                  </p>
                )
              }
            >
              <Button variant="danger" loading={pending} onClick={() => void remove()}>
                Delete profile
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </>
        </DialogContent>
      </Dialog>
    </>
  );
}
