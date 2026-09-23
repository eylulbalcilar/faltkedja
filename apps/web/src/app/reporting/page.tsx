// Module tab "reporting". Placeholder frame until the module is built; see src/lib/modules.ts.
import { ModulePage } from "@/components/ModulePage";
import { findModule } from "@/lib/modules";

export default function Page() {
  return <ModulePage module={findModule("reporting")!} />;
}
