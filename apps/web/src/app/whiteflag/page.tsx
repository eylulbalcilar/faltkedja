// White Flag Register tab (ToR 2.3): register, check at a time, withdraw, AI text check.
import { ModulePage } from "@/components/ModulePage";
import { WhiteFlagTab } from "@/components/WhiteFlagTab";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("whiteflag")!}>
      <WhiteFlagTab />
    </ModulePage>
  );
}
