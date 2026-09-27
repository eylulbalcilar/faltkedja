// Problem Portfolio: living registry of the problems the Terms of Reference list with the seven criteria scores.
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
