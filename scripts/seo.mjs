// Génère une page HTML par route indexable (projets.html, contact.html, ...) à partir de
// index.html : titre, description, canonical et Open Graph propres à chaque URL.
// Cloudflare Pages sert /projets depuis projets.html. Lancer : npm run build:seo
// Génère aussi sitemap.xml. Les métadonnées viennent des attributs data-doc-* de index.html.
import { readFileSync, writeFileSync } from "node:fs";

const ORIGIN = "https://hasiniaina.is-a.dev";
const ROUTES = ["projets", "contact", "bons-de-sortie", "signalement-routier", "taxi-brousse", "glpi", "rh-paie"];
const html = readFileSync("index.html", "utf8");

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function meta(route) {
  const m = html.match(new RegExp(`id="panel-${route}"[^>]*data-doc-title="([^"]*)"[^>]*data-doc-desc="([^"]*)"`));
  if (!m) throw new Error(`Métadonnées manquantes pour ${route}`);
  return { title: unesc(m[1]), desc: unesc(m[2]) };
}

function swap(src, re, value) {
  if (!re.test(src)) throw new Error(`Balise introuvable : ${re}`);
  return src.replace(re, () => value);
}

for (const route of ROUTES) {
  const { title, desc } = meta(route);
  const url = `${ORIGIN}/${route}`;
  let out = html;
  out = swap(out, /<title>.*?<\/title>/, `<title>${esc(title).replace(/&quot;/g, '"')}</title>`);
  out = swap(out, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`);
  out = swap(out, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  out = swap(out, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  out = swap(out, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`);
  out = swap(out, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`);
  out = swap(out, /<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`);
  out = swap(out, /<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(desc)}">`);
  writeFileSync(`${route}.html`, out);
}

const today = new Date().toISOString().slice(0, 10);
const urls = ["/", ...ROUTES.map((r) => `/${r}`)];
writeFileSync(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url>\n    <loc>${ORIGIN}${u}</loc>\n    <lastmod>${today}</lastmod>\n  </url>\n`).join("") +
    `</urlset>\n`
);
console.log(`${ROUTES.length} pages et sitemap.xml générés.`);
