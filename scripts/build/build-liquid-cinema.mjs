import { build } from "esbuild";

await build({
  entryPoints: ["scripts/build/liquid-cinema/entry.tsx"],
  outfile: "template/pingfangvideo/js/liquid-cinema.min.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2021",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": JSON.stringify("production") }
});
