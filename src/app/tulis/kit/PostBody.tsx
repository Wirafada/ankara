"use client";
/** Merender dokumen tulisan secara hanya-baca dengan ekstensi yang sama seperti editor: format persis seperti saat ditulis. */
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import "katex/dist/katex.min.css";
import { FONTS, type FontKey } from "@/lib/tulisan/schema";
import { readerExtensions } from "./extensions";
import k from "./kit.module.css";

export default function PostBody({ content, font = "serif", size = 19 }: { content: JSONContent; font?: FontKey; size?: number }) {
  const ed = useEditor({ extensions: readerExtensions(), content, editable: false, immediatelyRender: false }, [JSON.stringify(content).length]);
  return <div className={k.prose} style={{ fontFamily: FONTS[font], ["--prose-size" as string]: size + "px" }}><EditorContent editor={ed}/></div>;
}
