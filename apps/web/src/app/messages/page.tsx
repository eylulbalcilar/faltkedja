// Verified Messages tab (for the problem of verified crisis communication): compose, AI suggestions, publish, list, revoke.
import { ModulePage } from "@/components/ModulePage";
import { MessagesTab } from "@/components/MessagesTab";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("messages")!}>
      <MessagesTab />
    </ModulePage>
  );
}
