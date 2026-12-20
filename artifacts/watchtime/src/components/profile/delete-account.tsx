import React, { useState } from "react";
import { useClerk } from "@clerk/react";
import { useDeleteMe } from "@workspace/api-client-react";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

/**
 * In-app account deletion. The server deletes the user's app data and the sign-in
 * account; the administrator account is refused server-side, so it is not offered.
 */
export function DeleteAccountSection({ isAdmin }: { isAdmin: boolean }) {
  const { signOut } = useClerk();
  const { toast } = useToast();
  const deleteMe = useDeleteMe();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

  const confirmed = confirmText === "DELETE";

  const submit = () => {
    deleteMe.mutate(
      { data: { confirm: "DELETE" } },
      {
        onSuccess: async () => {
          try {
            await signOut({ redirectUrl: basePath });
          } catch {
            // The sign-in account no longer exists; just leave the signed-in area.
            window.location.assign(basePath);
          }
        },
        onError: (error: unknown) => {
          const status = (error as { status?: number })?.status;
          toast({
            title: status === 502 ? "Almost done" : "Could not delete your account",
            description:
              status === 502
                ? "Your data was deleted, but removing your sign-in account did not finish. Please press Delete again."
                : status === 409
                  ? "The administrator account cannot be deleted from the app."
                  : "Please try again in a moment.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <section
      className="bg-card border border-destructive/30 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm"
      aria-labelledby="delete-account-heading"
    >
      <div className="max-w-xl">
        <h2 id="delete-account-heading" className="text-xl font-display font-bold text-foreground">
          Delete account
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {isAdmin
            ? "The administrator account cannot be deleted from the app. Contact the person who runs this service."
            : "Permanently deletes your account, watchlist, watch history, imports, preferences, safety contributions, reports and feedback. This cannot be undone."}
        </p>
      </div>
      {!isAdmin && (
        <AlertDialog
          open={open}
          onOpenChange={(next) => {
            if (deleteMe.isPending) return;
            setOpen(next);
            if (!next) setConfirmText("");
          }}
        >
          <AlertDialogTrigger asChild>
            <Button
              variant="outline"
              className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive rounded-full whitespace-nowrap"
            >
              <Trash2 className="mr-2 w-4 h-4" /> Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account permanently?</AlertDialogTitle>
              <AlertDialogDescription>
                Everything tied to your account will be erased and you will be signed out. There is no way to recover it.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="delete-account-confirm">Type DELETE to confirm</Label>
              <Input
                id="delete-account-confirm"
                value={confirmText}
                onChange={(event) => setConfirmText(event.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleteMe.isPending}>Cancel</AlertDialogCancel>
              <Button
                variant="destructive"
                disabled={!confirmed || deleteMe.isPending}
                onClick={submit}
              >
                {deleteMe.isPending ? "Deleting…" : "Delete my account"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}
