// Module tab "admin": the dashboard for the Product Owner and the Innovation lead.
import { AdminTab } from "@/components/AdminTab";
import { ModulePage } from "@/components/ModulePage";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("admin")!}>
      <AdminTab />
    </ModulePage>
  );
}
