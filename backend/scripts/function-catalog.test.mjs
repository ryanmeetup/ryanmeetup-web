import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  catalogPath,
  functionCatalog,
  parameterNames,
  renderCatalog,
} from "./function-catalog.mjs";

test("the committed catalog matches the migrations", () => {
  assert.equal(readFileSync(catalogPath, "utf8"), renderCatalog());
});

test("callers can name IN, INOUT and VARIADIC parameters, not OUT or unnamed ones", () => {
  assert.deepEqual(
    parameterNames(
      "p_id uuid, in p_name text default 'x', inout p_count int, out p_total int, variadic p_tags text[], uuid, \"p_quoted\" text = null",
    ),
    ["p_id", "p_name", "p_count", "p_tags", "p_quoted"],
  );
});

test("only public functions are listed, and identical redefinitions once", () => {
  const catalog = functionCatalog([
    "create function public.add_task(p_title text) returns void as $$ $$;",
    "create or replace function add_task(p_title text) returns void as $$ $$;",
    'create or replace function "public"."add_task"(p_title text, p_due date) returns void as $$ $$;',
    "create function private.hidden(p_id uuid) returns void as $$ $$;",
    "create function auth.hook(event jsonb) returns jsonb as $$ $$;",
  ]);
  assert.deepEqual(catalog, { add_task: [["p_title"], ["p_title", "p_due"]] });
});
