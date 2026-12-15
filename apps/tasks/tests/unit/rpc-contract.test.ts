import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Route tests mock the database client, so they can only check that a route
// calls a function with the parameters the test author expected. This checks
// the other side: every `.rpc("name", { ... })` the Tasks and store code sends
// to the shared database names a public function the backend defines, with
// parameter names that function accepts. A rename on either side fails here
// instead of at runtime on one instance.
//
// The backend publishes its function contract as a generated catalog,
// contract/functions.json in the ryanmeetup-backend repository. This test reads
// it from a checkout beside this one, or from RYANMEETUP_BACKEND_DIR. CI always
// provides it; locally the test is skipped, with a notice, when it is missing.

const repo = path.resolve(__dirname, "../../../..");
const backendDirectory = path.resolve(
  repo,
  process.env.RYANMEETUP_BACKEND_DIR ?? "../ryanmeetup-backend",
);
const catalogPath = path.join(backendDirectory, "contract/functions.json");
const catalogAvailable = existsSync(catalogPath);
if (!catalogAvailable && process.env.CI)
  throw new Error(
    `The backend function catalog is missing at ${catalogPath}. Check out ryanmeetup-backend there or set RYANMEETUP_BACKEND_DIR.`,
  );
if (!catalogAvailable)
  console.warn(
    `Skipping the database function contract: no ryanmeetup-backend checkout at ${backendDirectory}. Clone it there or set RYANMEETUP_BACKEND_DIR.`,
  );
const sourceRoots = [
  "apps/tasks/app",
  "apps/tasks/lib",
  "apps/store/app",
  "apps/store/lib",
  "packages",
].map((root) => path.join(repo, root));

/** Every public function the backend defines, with each definition's parameter names. */
function definedFunctions() {
  const { functions } = JSON.parse(readFileSync(catalogPath, "utf8")) as {
    functions: Record<string, string[][]>;
  };
  return new Map(
    Object.entries(functions).map(([name, definitions]) => [
      name,
      definitions.map((parameters) => new Set(parameters)),
    ]),
  );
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

describe.skipIf(!catalogAvailable)("database function contract", () => {
  const functions = catalogAvailable
    ? definedFunctions()
    : new Map<string, Set<string>[]>();
  const calls = rpcCalls();

  it("finds the calls and definitions it checks", () => {
    // Guards against the scan silently matching nothing.
    expect(calls.length).toBeGreaterThan(50);
    expect(functions.size).toBeGreaterThan(100);
  });

  it("calls only functions the backend defines, with parameters they accept", () => {
    const problems = calls.flatMap(({ where, name, keys }) => {
      const definitions = functions.get(name);
      if (!definitions)
        return [`${where}: the backend defines no function ${name}`];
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
