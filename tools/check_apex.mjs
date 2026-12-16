// Parses every Apex class and trigger with the Apex parser that ships in prettier-plugin-apex (Java),
// and checks that every class that is not a test has a test class that uses it. Exit code 0 = all ok.
// This proves the files are valid Apex syntax. It does not compile them against an org or run the tests.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";
import * as apexPlugin from "prettier-plugin-apex";

const root = fileURLToPath(new URL("..", import.meta.url));
const dirs = ["force-app/main/default/classes", "force-app/main/default/triggers"];
const files = dirs.flatMap((d) =>
  readdirSync(join(root, d)).filter((f) => /\.(cls|trigger)$/.test(f)).map((f) => `${d}/${f}`));
let failed = 0;
const sources = {};
for (const f of files.sort()) {
  const src = readFileSync(join(root, f), "utf8");
  sources[f] = src;
  try {
    await prettier.format(src, { parser: "apex", plugins: [apexPlugin] });
    console.log(`ok   parses: ${f}`);
  } catch (e) {
    failed++;
    console.log(`FAIL parses: ${f}\n     ${String(e.message).split("\n")[0]}`);
  }
}
const isTest = (src) => /@IsTest/i.test(src);
const classes = Object.entries(sources).filter(([f, s]) => f.endsWith(".cls") && !isTest(s));
const tests = Object.entries(sources).filter(([f, s]) => f.endsWith(".cls") && isTest(s));
for (const [f] of classes) {
  const name = f.split("/").pop().replace(".cls", "");
  const user = tests.find(([tf, ts]) => !tf.endsWith("RoadieTestData.cls") && new RegExp(`\\b${name}\\b`).test(ts));
  if (user) console.log(`ok   ${name} is used by ${user[0].split("/").pop()}`);
  else { failed++; console.log(`FAIL ${name} has no test class that uses it`); }
}
const methods = tests.reduce((n, [, s]) => n + (s.match(/@IsTest\s+static void/gi) || []).length, 0);
console.log(`\n${files.length} Apex files parsed, ${classes.length} classes, ${tests.length} test classes, ${methods} test methods`);
process.exit(failed ? 1 : 0);
