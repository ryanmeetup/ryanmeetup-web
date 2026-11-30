import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Route tests mock the database client, so they can only check that a route
// calls a function with the parameters the test author expected. This checks
// the other side: every `.rpc("name", { ... })` the Tasks and store code sends
// to the shared database names a public function the migrations define, with
// parameter names that function accepts. A rename on either side fails here
// instead of at runtime on one instance.

const repo = path.resolve(__dirname, "../../../..");
const migrationsDir = path.join(repo, "apps/tasks/supabase/migrations");
const sourceRoots = [
  "apps/tasks/app",
  "apps/tasks/lib",
  "apps/store/app",
  "apps/store/lib",
  "packages",
].map((root) => path.join(repo, root));

/** The text between the parenthesis at `open` and its match. */
function parenthesized(sql: string, open: number) {
  let depth = 0;
  let quote: string | null = null;
  for (let index = open; index < sql.length; index += 1) {
    const character = sql[index];
    if (quote) {
      if (character === quote) quote = null;
    } else if (character === "'" || character === '"') quote = character;
    else if (character === "(") depth += 1;
    else if (character === ")" && --depth === 0)
      return sql.slice(open + 1, index);
  }
  throw new Error("Unbalanced function argument list.");
}

/** Top-level comma-separated parts, ignoring commas inside parentheses or quotes. */
function splitArguments(list: string) {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = "";
  for (const character of list) {
    if (quote) {
      if (character === quote) quote = null;
    } else if (character === "'" || character === '"') quote = character;
    else if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += character;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

/** The names a caller can pass to one function definition: named IN, INOUT, and VARIADIC parameters. */
function parameterNames(list: string) {
  return splitArguments(list).flatMap((argument) => {
    const declaration = argument
      .split(/\s+default\s+|\s*=\s*/i)[0]
      .trim()
      .split(/\s+/);
    const mode = declaration[0]?.toLowerCase();
    if (mode === "out") return [];
    if (mode === "in" || mode === "inout" || mode === "variadic")
      declaration.shift();
    // A lone type (`uuid`) is an unnamed parameter a caller cannot name.
    return declaration.length >= 2 ? [declaration[0].replace(/"/g, "")] : [];
  });
}

/** Every public function the migrations define, with each definition's parameter names. */
function definedFunctions() {
  const functions = new Map<string, Set<string>[]>();
  const definition =
    /create\s+(?:or\s+replace\s+)?function\s+(?:"?public"?\.)?"?([a-z_][a-z0-9_]*)"?\s*\(/gi;
  for (const file of readdirSync(migrationsDir).sort()) {
    if (!file.endsWith(".sql")) continue;
    const sql = readFileSync(path.join(migrationsDir, file), "utf8");
    for (const match of sql.matchAll(definition)) {
      // Functions in other schemas aren't reachable through the API.
      const prefix = sql.slice(Math.max(0, match.index - 1), match.index);
      if (/\w/.test(prefix)) continue;
      if (/function\s+"?(?!public)[a-z_]+"?\./i.test(match[0])) continue;
      const open = match.index + match[0].length - 1;
      const names = new Set(parameterNames(parenthesized(sql, open)));
      const name = match[1].toLowerCase();
      functions.set(name, [...(functions.get(name) ?? []), names]);
    }
  }
  return functions;
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    if (entry === "node_modules" || entry.startsWith(".")) return [];
    const full = path.join(directory, entry);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry) && !/\.(test|spec)\.tsx?$/.test(entry)
      ? [full]
      : [];
  });
}

type RpcCall = {
  where: string;
  name: string;
  keys: string[];
};

/** Every `.rpc("literal", { ... })` call, with the keys of an object-literal argument. */
function rpcCalls() {
  const calls: RpcCall[] = [];
  for (const file of sourceRoots.flatMap(sourceFiles)) {
    const text = readFileSync(file, "utf8");
    if (!text.includes(".rpc(")) continue;
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === "rpc" &&
        node.arguments[0] &&
        ts.isStringLiteralLike(node.arguments[0])
      ) {
        const argument = node.arguments[1];
        const keys =
          argument && ts.isObjectLiteralExpression(argument)
            ? argument.properties.flatMap((property) => {
                if (
                  (ts.isPropertyAssignment(property) ||
                    ts.isShorthandPropertyAssignment(property)) &&
                  (ts.isIdentifier(property.name) ||
                    ts.isStringLiteral(property.name))
                )
                  return [property.name.text];
                return [];
              })
            : [];
        const { line } = source.getLineAndCharacterOfPosition(node.getStart());
        calls.push({
          where: `${path.relative(repo, file)}:${line + 1}`,
          name: node.arguments[0].text,
          keys,
        });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return calls;
}

describe("database function contract", () => {
  const functions = definedFunctions();
  const calls = rpcCalls();

  it("finds the calls and definitions it checks", () => {
    // Guards against the scan silently matching nothing.
    expect(calls.length).toBeGreaterThan(50);
    expect(functions.size).toBeGreaterThan(100);
  });

  it("calls only functions the migrations define, with parameters they accept", () => {
    const problems = calls.flatMap(({ where, name, keys }) => {
      const definitions = functions.get(name);
      if (!definitions) return [`${where}: no migration defines ${name}`];
      const accepted = definitions.some((parameters) =>
        keys.every((key) => parameters.has(key)),
      );
      return accepted
        ? []
        : [
            `${where}: ${name} takes ${definitions
              .map((parameters) => `(${[...parameters].join(", ")})`)
              .join(" or ")}, not (${keys.join(", ")})`,
          ];
    });
    expect(problems).toEqual([]);
  });
});
