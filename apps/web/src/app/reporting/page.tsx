// Reporting: weekly update and monthly management summary drafted from the progress file.
import { ModulePage } from "@/components/ModulePage";
import { ReportingTab } from "@/components/ReportingTab";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("reporting")!}>
      <ReportingTab />
    </ModulePage>
  );
}
