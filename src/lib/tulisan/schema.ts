/** Skema dokumen Ruang tulis yang sama untuk editor, tampilan pembaca, dan validasi server.
 *  Dokumen disimpan sebagai JSON ProseMirror (bukan HTML), jadi format terjaga persis dan tidak ada HTML mentah yang dirender. */
import { Extension, InputRule, Node, getSchema, mergeAttributes, type AnyExtension, type JSONContent } from "@tiptap/core";
import { Node as PMNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Typography from "@tiptap/extension-typography";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Mathematics } from "@tiptap/extension-mathematics";

export const FONTS = {
  serif: "'Noto Serif','Source Serif 4',Georgia,'Times New Roman',serif",
  sans: "var(--font-isi),'Montserrat',system-ui,sans-serif",
  mono: "'JetBrains Mono','Fira Code',ui-monospace,Menlo,monospace",
  klasik: "var(--font-judul),'Cinzel',Georgia,serif",
} as const;
export type FontKey = keyof typeof FONTS;
export const HIGHLIGHTS = ["#FFE58A", "#B8F0C9", "#BFE3FF", "#FFC9D6"] as const;
export const COLORS = ["#C0392B", "#1F7A4D", "#1F5FA8", "#8E44AD"] as const;
export const CHART_KINDS = ["bar", "line", "pie"] as const;
export type ChartKind = (typeof CHART_KINDS)[number];

/** Tautan: https, http, mailto, atau tautan internal ANKARA yang diawali "/". */
export function allowedHref(href: string) {
  if (/^\/(?!\/)[\w\-./?=&#%~]*$/.test(href)) return true;
  try { const u = new URL(href); return ["https:", "http:", "mailto:"].includes(u.protocol); } catch { return false; }
}
/** Gambar: data URL raster yang sudah diperkecil di perangkat, atau https. */
export const allowedImage = (src: string) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(src) || /^https:\/\/[^\s"'<>]+$/.test(src);

/** Grafik dari data yang diketik penulis (bar, garis, lingkaran). Tampilan React ditambahkan di sisi klien. */
export const Chart = Node.create({
  name: "chart", group: "block", atom: true, draggable: true, selectable: true,
  addAttributes() {
    return {
      kind: { default: "bar" }, title: { default: "" }, unit: { default: "" }, source: { default: "" },
      labels: { default: ["A", "B", "C"] }, values: { default: [3, 5, 2] },
    };
  },
  parseHTML() { return [{ tag: "figure[data-type=chart]", getAttrs: el => { try { return JSON.parse((el as HTMLElement).dataset.chart ?? "{}"); } catch { return false; } } }]; },
  renderHTML({ node }) { return ["figure", { "data-type": "chart", "data-chart": JSON.stringify(node.attrs) }, node.attrs.title || "Grafik"]; },
});

/** Kotak info / catatan / peringatan. */
export const Callout = Node.create({
  name: "callout", group: "block", content: "block+", defining: true,
  addAttributes() { return { tone: { default: "info", parseHTML: el => el.getAttribute("data-tone") ?? "info", renderHTML: a => ({ "data-tone": a.tone }) } }; },
  parseHTML() { return [{ tag: "aside[data-callout]" }]; },
  renderHTML({ HTMLAttributes }) { return ["aside", mergeAttributes(HTMLAttributes, { "data-callout": "" }), 0]; },
});

/** Gambar dengan kredit foto (disimpan di atribut title). */
export const Figure = Image.extend({
  addAttributes() { return { ...this.parent?.(), title: { default: "" } }; },
  addNodeView: null,
  renderHTML({ HTMLAttributes }) {
    const { title, ...img } = HTMLAttributes as Record<string, string>;
    return title ? ["figure", { class: "ank-fig" }, ["img", { ...img, title }], ["figcaption", {}, title]] : ["img", img];
  },
}).configure({ allowBase64: true, inline: false });

/** Pintasan LaTeX gaya umum: $x$ → rumus sebaris, $$x$$ di baris sendiri → rumus blok. */
export const LatexShortcuts = Extension.create({
  name: "latexShortcuts", priority: 1000,
  addInputRules() {
    return [
      new InputRule({
        find: /^\$\$([^$]+)\$\$$/,
        handler: ({ state, range, match }) => {
          const type = state.schema.nodes.blockMath; if (!type) return;
          const $from = state.doc.resolve(range.from);
          state.tr.replaceRangeWith($from.before(), $from.after(), type.create({ latex: match[1].trim() }));
        },
      }),
      new InputRule({
        find: /(?:^|[\s(])\$([^$\s](?:[^$]*[^$\s])?)\$$/,
        handler: ({ state, range, match }) => {
          const type = state.schema.nodes.inlineMath; if (!type) return;
          const start = range.from + (match[0].startsWith("$") ? 0 : 1);
          state.tr.replaceWith(start, range.to, type.create({ latex: match[1] }));
        },
      }),
    ];
  },
});

type MathClick = (node: PMNode, pos: number, block: boolean) => void;
export function baseExtensions(extra: AnyExtension[] = [], onMath?: MathClick, chart: AnyExtension = Chart): AnyExtension[] {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: { openOnClick: false, autolink: true, defaultProtocol: "https", protocols: ["mailto"],
        isAllowedUri: (url) => allowedHref(url), HTMLAttributes: { rel: "noopener noreferrer nofollow" } },
    }),
    Highlight.extend({ inclusive: false }).configure({ multicolor: true }), TextStyle, Color,
    TaskList, TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    Figure, TextAlign.configure({ types: ["heading", "paragraph"] }), Typography,
    Mathematics.configure({ katexOptions: { throwOnError: false, strict: false },
      inlineOptions: onMath ? { onClick: (n, pos) => onMath(n, pos, false) } : {}, blockOptions: onMath ? { onClick: (n, pos) => onMath(n, pos, true) } : {} }),
    LatexShortcuts, Callout, chart, ...extra,
  ];
}

const schema = getSchema(baseExtensions());

/** Validasi di server: struktur sesuai skema, tautan & gambar aman, ukuran wajar. Melempar Error bila tidak lolos. */
export function checkDoc(json: JSONContent) {
  const doc = PMNode.fromJSON(schema, json);
  doc.check();
  let images = 0;
  doc.descendants(n => {
    for (const m of n.marks) if (m.type.name === "link" && !allowedHref(String(m.attrs.href ?? ""))) throw Error("tautan tidak diizinkan");
    if (n.type.name === "image") { images++; if (!allowedImage(String(n.attrs.src ?? ""))) throw Error("gambar tidak diizinkan"); }
    if (n.type.name === "chart") {
      const { labels, values, kind } = n.attrs as { labels: unknown; values: unknown; kind: string };
      if (!Array.isArray(labels) || !Array.isArray(values) || labels.length !== values.length || labels.length > 24
        || !values.every(v => typeof v === "number" && Number.isFinite(v)) || !(CHART_KINDS as readonly string[]).includes(kind)) throw Error("grafik tidak valid");
    }
  });
  if (images > 8) throw Error("maksimal 8 gambar");
  const text = doc.textBetween(0, doc.content.size, " ", " ");
  return { words: text.trim().split(/\s+/).filter(Boolean).length, images, text };
}
