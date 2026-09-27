// White Flag Register tab (for the problem of protection of sites and personnel): register, check at a time, withdraw, AI text check.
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
