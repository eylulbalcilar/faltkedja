// Problem Portfolio: living registry of ToR section 2 problems with the seven criteria scores.
import { ModulePage } from "@/components/ModulePage";
import { PortfolioTab } from "@/components/PortfolioTab";
import { findModule } from "@/lib/modules";

export default function Page() {
  return (
    <ModulePage module={findModule("portfolio")!}>
      <PortfolioTab />
    </ModulePage>
  );
}
