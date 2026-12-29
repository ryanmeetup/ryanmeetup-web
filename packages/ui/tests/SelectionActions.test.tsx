import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SelectionActions } from "../src/SelectionActions";

describe("SelectionActions", () => {
  // Arriving closed, they slid open on wide screens and moved the list below
  // just as it became clickable, so a click could miss its row.
  it("arrives from the server with its actions already open", () => {
    const html = renderToStaticMarkup(
      <SelectionActions
        total={2}
        selectedCount={1}
        scope="All orders"
        onClear={() => {}}
      >
        <button type="button">Archive</button>
      </SelectionActions>,
    );
    expect(html).toContain("Archive");
    expect(html).not.toContain("inert");
  });
});
