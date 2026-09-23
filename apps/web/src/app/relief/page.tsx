// Supply Trail tab (ToR 2.4): register items, hand over and accept custody, AI checks.
import { ModulePage } from "@/components/ModulePage";
import { SupplyTrailTab } from "@/components/SupplyTrailTab";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("supply")!}>
      <SupplyTrailTab />
    </ModulePage>
  );
}
