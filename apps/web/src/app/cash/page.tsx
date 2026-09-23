// Cash Trail tab (ToR 2.2): open distributions, record steps, timeline, AI suggestions.
import { CashTrailTab } from "@/components/CashTrailTab";
import { ModulePage } from "@/components/ModulePage";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("cash")!}>
      <CashTrailTab />
    </ModulePage>
  );
}
