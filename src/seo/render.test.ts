import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vite-plus/test";

import { readOpenPanel } from "@lib/blankPanel";

import { CONTENT_PAGES } from "./pages";
import {
  ALL_PAGE_PATHS,
  PAGE_PATHS,
  SITE_FILE_NAMES,
  TEMPLATE_FILE_PATHS,
  TEMPLATE_PAGE_WIDTHS_HP,
  TEMPLATE_WIDTHS_HP,
  templateFilePath,
  templatePagePath,
} from "./paths";
import { renderSite, type PageAssets } from "./render";
import { SITE_ORIGIN } from "./site";
import {
  getPanelTemplate,
  INTELLIJEL_TEMPLATES,
  KOSMO_TEMPLATES,
  PULP_LOGIC_TEMPLATES,
} from "./templates";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const publicDir = path.join(rootDir, "public");

const ASSETS: PageAssets = {
  stylesheets: ["/assets/seo/style-test.css"],
  islands: {
    "hp-calculator": {
      script: "/assets/seo/hp-calculator-test.js",
      preloads: ["/assets/seo/shared-test.js"],
    },
  },
  analytics: true,
};

const ANALYTICS_TAGS = ["<script>", '<script defer src="/_vercel/insights/script.js">'];

const files = renderSite(ASSETS);
const pageFiles = CONTENT_PAGES.map((page) => {
  const file = files.find((candidate) => candidate.fileName === `${page.path.slice(1)}index.html`);
  if (!file) {
    throw new Error(`No file rendered for ${page.path}`);
  }
  return { page, html: file.source };
});

function attribute(html: string, pattern: RegExp): string | undefined {
  return pattern.exec(html)?.[1];
}

describe("content pages", () => {
  it("renders every page, with the templates, the sitemap, robots.txt and llms.txt", () => {
    expect(files.map((file) => file.fileName).sort()).toEqual(
      [
        ...CONTENT_PAGES.map((page) => `${page.path.slice(1)}index.html`),
        ...TEMPLATE_FILE_PATHS.map((filePath) => filePath.slice(1)),
        "llms-full.txt",
        "llms.txt",
        "robots.txt",
        "sitemap.xml",
      ].sort(),
    );
  });

  it.each(pageFiles)(
    "gives $page.path one heading, a short title and a canonical URL",
    ({ page, html }) => {
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(page.title.length).toBeLessThanOrEqual(60);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(attribute(html, /<link rel="canonical" href="([^"]+)">/)).toBe(
        `${SITE_ORIGIN}${page.path}`,
      );
    },
  );

  it.each(pageFiles)("only links $page.path to pages and files that exist", ({ html }) => {
    const known = new Set([
      "/",
      ...CONTENT_PAGES.map((page) => page.path),
      ...files.map((file) => `/${file.fileName}`),
    ]);
    // The editor starts a blank panel from "/?hp=<width>", and a format for 1U and Kosmo.
    const opensEditor = (href: string) =>
      href.startsWith("/?") && readOpenPanel(href.slice(1)) !== null;
    const links = [...html.matchAll(/href="(\/[^"]*)"/g)].map((match) =>
      match[1].replaceAll("&amp;", "&"),
    );
    const broken = links.filter(
      (href) =>
        !known.has(href) &&
        !opensEditor(href) &&
        !href.startsWith("/assets/") &&
        !existsSync(path.join(publicDir, href)),
    );
    expect(broken).toEqual([]);
  });

  it.each(pageFiles)("writes valid JSON-LD on $page.path", ({ page, html }) => {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)];
    const types = blocks.map((block) => (JSON.parse(block[1]) as { "@type": string })["@type"]);
    expect(types[0]).toBe("BreadcrumbList");
    expect(types.includes("FAQPage")).toBe(Boolean(page.faq?.length));
  });

  it.each(pageFiles)("shows the FAQ of $page.path that its JSON-LD describes", ({ page, html }) => {
    for (const entry of page.faq ?? []) {
      expect(html).toContain(`>${entry.question.replace(/'/g, "&#x27;")}<`);
    }
  });

  it("leaves the analytics beacon out when the pages do not count their visits", () => {
    for (const file of renderSite({ ...ASSETS, analytics: false })) {
      expect(file.source).not.toContain("/_vercel/insights/");
    }
  });

  it.each(pageFiles)(
    "loads no script on $page.path but the analytics beacon and its island's, and its styles from a stylesheet",
    ({ page, html }) => {
      const scripts = [...html.matchAll(/<script(?: [^>]*)?>/g)]
        .map((match) => match[0])
        .filter((tag) => !tag.includes('type="application/ld+json"'));
      const island = page.island ? ASSETS.islands[page.island] : undefined;
      expect(scripts).toEqual([
        ...ANALYTICS_TAGS,
        ...(island ? [`<script type="module" src="${island.script}">`] : []),
      ]);
      expect(html.includes(`<div id="${page.island}">`)).toBe(Boolean(island));
      expect(html.includes('<link rel="modulepreload" href="/assets/seo/shared-test.js">')).toBe(
        Boolean(island),
      );
      expect(html).toContain('<link rel="stylesheet" href="/assets/seo/style-test.css">');
    },
  );

  it.each(pageFiles)("paints $page.path on its dark ground before the stylesheet", ({ html }) => {
    const head = html.slice(0, html.indexOf("</head>"));
    const criticalStyles = head.indexOf("<style>html{background:#11110F;color-scheme:dark}");
    expect(head).toContain('<meta name="color-scheme" content="dark">');
    expect(criticalStyles).toBeGreaterThan(-1);
    expect(criticalStyles).toBeLessThan(head.indexOf('<link rel="stylesheet"'));
    expect(head).toContain("@view-transition{navigation:auto}");
  });

  it.each(pageFiles)("links $page.path to the terms of use from its footer", ({ html }) => {
    const nav = html.slice(html.indexOf("<nav"), html.indexOf("</nav>"));
    const footer = html.slice(html.indexOf("<footer"));
    expect(nav).not.toContain(`href="${PAGE_PATHS.terms}"`);
    expect(footer).toContain(`href="${PAGE_PATHS.terms}"`);
  });

  it("dates the terms of use by their text, not by the build", () => {
    const terms = pageFiles.find(({ page }) => page.path === PAGE_PATHS.terms);
    expect(terms?.page.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(terms?.html).toContain(`UPDATED ${terms?.page.updated}`);
    expect(terms?.html).not.toContain('id="editor-cta"');
  });

  it("lists every page in the sitemap and llms.txt", () => {
    const sitemap = files.find((file) => file.fileName === "sitemap.xml")?.source ?? "";
    const llms = files.find((file) => file.fileName === "llms.txt")?.source ?? "";
    for (const page of CONTENT_PAGES) {
      expect(sitemap).toContain(`<loc>${SITE_ORIGIN}${page.path}</loc>`);
      expect(llms).toContain(`(${SITE_ORIGIN}${page.path})`);
    }
  });

  it("quotes the pages as text in llms-full.txt, without the calculator's controls", () => {
    const full = files.find((file) => file.fileName === "llms-full.txt")?.source ?? "";
    expect(full).toContain("\n12 HP | 60.96 | 60.60 | DOEPFER\n");
    expect(full).toContain("How do I convert millimeters to HP?");
    expect(full).not.toContain("WIDTH IN HP");
  });

  it("publishes exactly the paths the dev server serves", () => {
    expect(CONTENT_PAGES.map((page) => page.path).sort()).toEqual([...ALL_PAGE_PATHS].sort());
    const siteFileNames = files
      .map((file) => file.fileName)
      .filter((fileName) => !fileName.endsWith("/index.html"));
    expect(siteFileNames.sort()).toEqual(
      [...SITE_FILE_NAMES, ...TEMPLATE_FILE_PATHS.map((filePath) => filePath.slice(1))].sort(),
    );
  });
});

describe("panel templates", () => {
  const source = (filePath: string) =>
    files.find((file) => file.fileName === filePath.slice(1))?.source ?? "";
  const hub = pageFiles.find(({ page }) => page.path === PAGE_PATHS.templates)?.html ?? "";

  it("offers every width on the templates page, with its files and the editor", () => {
    for (const widthHp of TEMPLATE_WIDTHS_HP) {
      const { files: templateFiles, editorUrl } = getPanelTemplate(widthHp);
      expect(hub).toContain(`href="${templateFiles.svg}" download`);
      expect(hub).toContain(`href="${templateFiles.stl}" download`);
      expect(hub).toContain(`href="${templateFiles.kicad_pcb}" download`);
      expect(hub).toContain(`href="${editorUrl}"`);
    }
  });

  it.each([
    [PAGE_PATHS.templates1u, [...INTELLIJEL_TEMPLATES, ...PULP_LOGIC_TEMPLATES]],
    [PAGE_PATHS.templatesKosmo, KOSMO_TEMPLATES],
  ])("offers every template of its format on %s, linked from the 3U ones", (path, templates) => {
    const html = pageFiles.find(({ page }) => page.path === path)?.html ?? "";
    expect(hub).toContain(`href="${path}"`);
    for (const { files: templateFiles, editorUrl, widthMm, heightMm } of templates) {
      expect(html).toContain(`href="${templateFiles.svg}" download`);
      expect(html).toContain(`href="${templateFiles.stl}" download`);
      expect(html).toContain(`href="${templateFiles.kicad_pcb}" download`);
      expect(html).toContain(`href="${editorUrl.replaceAll("&", "&amp;")}"`);
      expect(source(templateFiles.svg)).toContain(
        `viewBox="0 0 ${Number(widthMm.toFixed(3))} ${heightMm}"`,
      );
    }
  });

  it("links the pages of the widths from the templates page, not from the navigation", () => {
    const nav = hub.slice(hub.indexOf("<nav"), hub.indexOf("</nav>"));
    const footer = hub.slice(hub.indexOf("<footer"));
    for (const widthHp of TEMPLATE_PAGE_WIDTHS_HP) {
      const href = `href="${templatePagePath(widthHp)}"`;
      expect(hub).toContain(href);
      expect(nav).not.toContain(href);
      expect(footer).not.toContain(href);
    }
    expect(nav).toContain(`href="${PAGE_PATHS.templates}"`);
  });

  it("prints on a width's page the size and the holes of its files", () => {
    const page = pageFiles.find(({ page }) => page.path === templatePagePath(8));
    expect(page?.html).toContain("40.30 × 128.50 mm");
    expect(page?.html).toContain(`href="${templateFilePath(8, "stl")}" download`);
    expect(page?.html).toContain('href="/?hp=8"');
    // Two columns of two holes: 7.5 mm from the left edge, and 5 HP further along the rails.
    expect(page?.html).toContain(">32.90<");
    expect(page?.page.description).toContain("4 mounting holes");
    expect(page?.page.description).toMatch(/^An 8 HP Eurorack blank panel is /);
    expect(page?.html).toContain(`href="${templatePagePath(6)}"`);
    expect(page?.html).toContain(`href="${templatePagePath(10)}"`);
  });

  it("puts the templates page in the breadcrumb of a width's page", () => {
    const html = pageFiles.find(({ page }) => page.path === templatePagePath(8))?.html ?? "";
    const block = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)?.[1] ?? "{}";
    const breadcrumb = JSON.parse(block) as {
      itemListElement: { position: number; item: string }[];
    };
    expect(breadcrumb.itemListElement.map((entry) => [entry.position, entry.item])).toEqual([
      [1, `${SITE_ORIGIN}/`],
      [2, `${SITE_ORIGIN}${PAGE_PATHS.templates}`],
      [3, `${SITE_ORIGIN}${templatePagePath(8)}`],
    ]);
  });

  it("writes the files with the editor's export code, at the panel's size", () => {
    expect(source(templateFilePath(8, "svg"))).toContain('viewBox="0 0 40.3 128.5"');
    expect(source(templateFilePath(8, "svg")).match(/<circle /g)).toHaveLength(4);
    expect(source(templateFilePath(8, "stl"))).toMatch(/^solid eurorack_panel/);
    expect(source(templateFilePath(8, "kicad_pcb"))).toContain("Edge.Cuts");
  });

  it("lists the pages of the widths in the sitemap, under the other pages", () => {
    const sitemap = files.find((file) => file.fileName === "sitemap.xml")?.source ?? "";
    expect(sitemap).toContain(`<loc>${SITE_ORIGIN}${templatePagePath(8)}</loc>\n    <lastmod>`);
    expect(sitemap).toMatch(
      new RegExp(
        `${templatePagePath(8)}</loc>\\n\\s*<lastmod>[^<]+</lastmod>\\n\\s*<priority>0.6<`,
      ),
    );
  });

  it("keeps the STL and KiCad files out of search engines, and nothing else", () => {
    const config = JSON.parse(readFileSync(path.join(rootDir, "vercel.json"), "utf8")) as {
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    // vercel.json writes sources in path-to-regexp syntax: ":name" stands for one path segment.
    const noindex = config.headers
      .filter((entry) =>
        entry.headers.some(({ key, value }) => key === "X-Robots-Tag" && value === "noindex"),
      )
      .map(
        ({ source }) => new RegExp(`^${source.replace(/\./g, "\\.").replace(/:\w+/g, "[^/]+")}$`),
      );
    const isNoindex = (pathname: string) => noindex.some((pattern) => pattern.test(pathname));

    for (const filePath of TEMPLATE_FILE_PATHS) {
      expect([filePath, isNoindex(filePath)]).toEqual([filePath, !filePath.endsWith(".svg")]);
    }
    for (const pagePath of ["/", ...ALL_PAGE_PATHS]) {
      expect([pagePath, isNoindex(pagePath)]).toEqual([pagePath, false]);
    }
  });
});
