import { expect } from "@playwright/test";
import { test } from "./test";
import {
  DEMO_PREVIEW_COOKIE,
  DEMO_PREVIEW_VALUE,
} from "../../lib/demo-preview";

test("shows a project's lifecycle status in search results", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.context().addCookies([
    {
      name: DEMO_PREVIEW_COOKIE,
      value: DEMO_PREVIEW_VALUE,
      url: baseURL ?? "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/");

  await page
    .getByRole("combobox", { name: "Search tasks" })
    .fill("Website Refresh");

  const projectResult = page
    .getByRole("listbox", { name: "Task suggestions" })
    .getByRole("link")
    .filter({ hasText: "Website Refresh" });
  await expect(projectResult).toBeVisible();
  await expect(
    projectResult.getByText("Active", { exact: true }),
  ).toBeVisible();

  const taskResult = page
    .getByRole("listbox", { name: "Task suggestions" })
    .getByRole("option")
    .filter({ hasText: "Refresh partner brief" });
  await expect(
    taskResult.getByText("In Review", { exact: true }),
  ).toBeVisible();
});
