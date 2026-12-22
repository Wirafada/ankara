/** Ekstensi editor di browser = ekstensi dasar (sama dengan validasi server) + tampilan grafik React + placeholder & penghitung. */
import { ReactNodeViewRenderer } from "@tiptap/react";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Chart, baseExtensions } from "@/lib/tulisan/schema";
import ChartView from "./ChartView";

export const ChartClient = Chart.extend({ addNodeView() { return ReactNodeViewRenderer(ChartView); } });
export function editorExtensions(onMath?: (n: PMNode, pos: number, block: boolean) => void) {
  return baseExtensions([
    Placeholder.configure({ placeholder: ({ node }) => node.type.name === "heading" ? "Subjudul" : "Tulis di sini… ketik / untuk menu cepat, $x^2$ untuk rumus, ** untuk tebal" }),
    CharacterCount,
  ], onMath, ChartClient);
}
export const readerExtensions = () => baseExtensions([], undefined, ChartClient);
