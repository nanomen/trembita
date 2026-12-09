import { build } from "esbuild";
import { mkdir, cp, copyFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const pages = process.argv.includes("--pages");
const output = pages ? "docs" : "dist";
await mkdir(output, { recursive: true });
await build({
  entryPoints: ["src/main.jsx"],
  outfile: join(output, "game.js"),
  bundle: true,
  minify: true,
  loader: { ".woff2": "file", ".woff": "file" },
  assetNames: "fonts/[name]-[hash]",
  target: "es2020",
  define: {
    "process.env.NODE_ENV": '"production"',
    __SOLO_ONLY__: String(pages),
  },
});
await Promise.all([
  cp("assets", join(output, "assets"), {
    recursive: true,
    filter: (path) => !pages || !path.endsWith("voice-worklet.js"),
  }),
  cp("data", join(output, "data"), { recursive: true }),
  copyFile("index.html", join(output, "index.html")),
  ...["rubik", "ibm-plex-mono"].map((font) =>
    copyFile(
      "node_modules/@fontsource/" + font + "/LICENSE",
      join(output, "fonts", font + "-LICENSE.txt"),
    ),
  ),
]);
if (pages) await writeFile(join(output, ".nojekyll"), "");
