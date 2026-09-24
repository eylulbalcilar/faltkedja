// Pro Bono Board: assignments, professional pool, matching, impact counter.
import { ModulePage } from "@/components/ModulePage";
import { ProBonoTab } from "@/components/ProBonoTab";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("probono")!}>
      <ProBonoTab />
    </ModulePage>
  );
}
