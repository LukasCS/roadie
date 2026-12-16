// Builds site/app.js: the Lightning web components from force-app, compiled with open-source LWC, with every
// "@salesforce/apex/Class.method" import pointed at the in-browser stand-in (site-src/standin/apex.mjs).
import { fileURLToPath } from "node:url";
import lwc from "@lwc/rollup-plugin";
import replace from "@rollup/plugin-replace";
import resolve from "@rollup/plugin-node-resolve";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const components = ["roadieBoard", "roadieTourDetail", "roadieShowForm", "roadieFormat"];

const apexStandin = {
    name: "apex-standin",
    resolveId(source) {
        return source.startsWith("@salesforce/apex/") ? "\0apex:" + source.slice("@salesforce/apex/".length) : null;
    },
    load(id) {
        if (!id.startsWith("\0apex:")) return null;
        const method = id.slice("\0apex:".length);
        return (
            `import { call } from ${JSON.stringify(here("./standin/apex.mjs"))};\n` +
            `export default (params) => call(${JSON.stringify(method)}, params);\n`
        );
    }
};

export default {
    input: here("./main.js"),
    output: { file: here("../site/app.js"), format: "iife", sourcemap: false },
    plugins: [
        apexStandin,
        replace({ preventAssignment: true, values: { "process.env.NODE_ENV": JSON.stringify("production") } }),
        lwc({
            modules: components.map((c) => ({
                name: `c/${c}`,
                path: here(`../force-app/main/default/lwc/${c}/${c}.js`)
            }))
        }),
        resolve()
    ]
};
