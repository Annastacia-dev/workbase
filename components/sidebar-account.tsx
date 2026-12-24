import { LogOut } from "lucide-react";

import { signOut } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export function SidebarAccount({ email }: { email: string | null }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1">
      <p className="min-w-0 flex-1 truncate text-xs text-sidebar-foreground">
        {email}
      </p>
      <form action={signOut}>
        <Button
          type="submit"
          variant="ghost"
          size="sm"
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <LogOut />
          Sign out
        </Button>
      </form>
    </div>
  );
}
