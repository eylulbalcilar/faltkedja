// Server-side render checks of the shared components that carry product rules: the AI
// suggestion label, the confirm dialog and role badges.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RoleBadge } from "@/components/RoleBadge";
import { SuggestionLabel } from "@/components/SuggestionLabel";
import { TxStatus } from "@/components/TxStatus";

describe("SuggestionLabel", () => {
  it("says it is an AI suggestion and that nothing is written without confirmation", () => {
    const html = renderToStaticMarkup(<SuggestionLabel>Draft text</SuggestionLabel>);
    expect(html).toContain("AI suggestion");
    expect(html).toContain("until you confirm");
    expect(html).toContain("Draft text");
  });
});

describe("ConfirmDialog", () => {
  it("renders nothing when closed and the summary when open", () => {
    const props = { title: "Publish message", role: "communicator" as const, lines: [{ label: "Hash", value: "0xabc" }], onConfirm: () => {}, onCancel: () => {} };
    expect(renderToStaticMarkup(<ConfirmDialog open={false} {...props} />)).toBe("");
    const html = renderToStaticMarkup(<ConfirmDialog open {...props} />);
    expect(html).toContain("Publish message");
    expect(html).toContain("0xabc");
    expect(html).toContain("Communicator");
    expect(html).toContain("cannot be deleted");
    expect(html).toContain("Confirm and sign");
  });
});

describe("RoleBadge and TxStatus", () => {
  it("shows role labels and a confirmed transaction with gas", () => {
    expect(renderToStaticMarkup(<RoleBadge role="partnerSociety" />)).toContain("Partner society");
    const html = renderToStaticMarkup(
      <TxStatus state={{ kind: "confirmed", result: { module: "messages", txHash: "0x01", blockNumber: "5", gasUsed: "31337", effectiveGasPrice: "1" } }} />,
    );
    expect(html).toContain("Recorded on-chain");
    expect(html).toContain("gas used 31337");
  });
});
