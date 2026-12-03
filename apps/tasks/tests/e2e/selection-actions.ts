import { expect, type Page } from "@playwright/test";

/** Phones start with the selection actions collapsed; wider screens do not. */
export async function showSelectionActions(page: Page) {
  const actions = page.getByRole("region", {
    name: "Selection actions",
    exact: true,
  });
  await expect(actions).toBeVisible();
  const expand = actions.getByRole("button", {
    name: "Show actions",
    exact: true,
  });
  // Retry a click that lands before the page has hydrated.
  await expect(async () => {
    if (await expand.isVisible()) await expand.click();
    await expect(expand).toBeHidden({ timeout: 1_000 });
  }).toPass();
  return actions;
}

export async function expectNoSelection(page: Page) {
  const actions = await showSelectionActions(page);
  await expect(actions.getByRole("status")).toHaveText(/^0 of \d+ selected$/);
  await expect(
    actions.getByRole("button", { name: "Clear selection", exact: true }),
  ).toBeDisabled();
  // The phone toggle stays usable with nothing selected.
  const buttons = await actions
    .getByRole("button", { name: /^(?!Hide actions$)/ })
    .all();
  for (const button of buttons) await expect(button).toBeDisabled();
}
