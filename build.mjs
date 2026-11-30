// Construit Camp d'hiver.
//   node build.mjs          → site/ : la web app publiée sur GitHub Pages (React inclus, hors ligne)
//   node build.mjs --artifact → dist/camp.html : la version artefact Claude (React depuis cdnjs)
//   node build.mjs --test   → dist/test/ : les tests du moteur pour Node
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const root = new URL(".", import.meta.url).pathname;
const args = process.argv.slice(2);

if (args.includes("--test")) {
  mkdirSync(root + "dist", { recursive: true });
  const entries = readdirSync(root + "test").filter((f) => f.endsWith(".test.ts")).map((f) => root + "test/" + f);
  await build({
    entryPoints: entries,
    outdir: root + "dist/test",
    outExtension: { ".js": ".mjs" },
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    define: { __TARGET__: JSON.stringify("pwa") },
    logLevel: "warning",
  });
  process.exit(0);
}

const FONTS =
  "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=IBM+Plex+Mono:wght@400;500;600&display=swap";

let sha = "dev";
try {
  sha = execSync("git rev-parse --short HEAD", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
} catch {}
const stamp = new Date().toLocaleString("fr-FR", { timeZone: "Europe/Amsterdam", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const version = `${sha} · ${stamp}`;
const css = readFileSync(root + "src/styles.css", "utf8");
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(0) + " Ko";

if (args.includes("--artifact")) {
  mkdirSync(root + "dist", { recursive: true });
  const result = await build({
    entryPoints: [root + "src/main.tsx"],
    bundle: true,
    write: false,
    format: "iife",
    target: ["es2020", "safari15"],
    minify: true,
    jsxFactory: "React.createElement",
    jsxFragment: "React.Fragment",
    alias: {
      react: root + "src/shims/react.ts",
      "react-dom/client": root + "src/shims/react-dom.ts",
    },
    define: { __VERSION__: JSON.stringify(version), __TARGET__: JSON.stringify("artifact") },
    logLevel: "warning",
  });
  const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const page = `<title>Camp d'hiver</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<style>
${css}
</style>
<div id="app"><div class="boot"><span class="boot-mark">Camp d'hiver</span><span class="boot-sub">Chargement…</span></div></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js" crossorigin></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js" crossorigin></script>
<script>
${js}
</script>
`;
  writeFileSync(root + "dist/camp.html", page);
  console.log(`dist/camp.html ${kb(page)}`);
  process.exit(0);
}

// ---------- Web app (GitHub Pages) ----------
const out = root + "site/";
rmSync(out, { recursive: true, force: true });
mkdirSync(out + "icons", { recursive: true });

const result = await build({
  entryPoints: [root + "src/main.tsx"],
  bundle: true,
  write: false,
  format: "iife",
  target: ["es2020", "safari15"],
  minify: true,
  jsxFactory: "React.createElement",
  jsxFragment: "React.Fragment",
  define: {
    __VERSION__: JSON.stringify(version),
    __TARGET__: JSON.stringify("pwa"),
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  logLevel: "warning",
});
const js = result.outputFiles[0].text;
writeFileSync(out + "app.js", js);
writeFileSync(out + "app.css", css);

const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Camp d'hiver</title>
<meta name="description" content="Neuf semaines de préparation physique : muscu, boxe, assiette, pas, sommeil.">
<meta name="theme-color" content="#e8ecf0" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c1117" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Camp d'hiver">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>
<link rel="stylesheet" href="app.css?v=${sha}">
</head>
<body>
<div id="app"><div class="boot"><span class="boot-mark">Camp d'hiver</span><span class="boot-sub">Chargement…</span></div></div>
<script src="app.js?v=${sha}"></script>
</body>
</html>
`;
writeFileSync(out + "index.html", html);

const manifest = {
  name: "Camp d'hiver",
  short_name: "Camp",
  description: "Neuf semaines de préparation physique : muscu, boxe, assiette, pas, sommeil.",
  lang: "fr",
  start_url: "./#jour",
  scope: "./",
  display: "standalone",
  background_color: "#e8ecf0",
  theme_color: "#111823",
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};
writeFileSync(out + "manifest.webmanifest", JSON.stringify(manifest, null, 2));

if (existsSync(root + "public")) cpSync(root + "public", out, { recursive: true });

// Lecteur de codes-barres : un fichier à part, chargé seulement à l'ouverture du scanner.
const scanner = await build({
  entryPoints: [root + "src/scanner.ts"],
  bundle: true,
  write: false,
  format: "iife",
  target: ["es2020", "safari15"],
  minify: true,
  logLevel: "warning",
});
writeFileSync(out + "scanner.js", scanner.outputFiles[0].text);

const sw = readFileSync(root + "src/sw.js", "utf8").replace("__CACHE_VERSION__", sha + "-" + Date.now().toString(36));
writeFileSync(out + "sw.js", sw);
writeFileSync(out + ".nojekyll", "");
console.log(`site/ : app.js ${kb(js)}, scanner.js ${kb(scanner.outputFiles[0].text)}, app.css ${kb(css)}, version ${version}`);
