"use client";

import { useEffect, useRef } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";

type Props = {
  html: string;
  onChange: (html: string) => void;
  onUpload: (file: File) => Promise<string | null>;
};

const Sep = () => <span className="mx-0.5 h-4 w-px shrink-0 bg-[#e6e6e6]" />;

export default function RichEditor({ html, onChange, onUpload }: Props) {
  const uploadRef = useRef(onUpload);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    uploadRef.current = onUpload;
  }, [onUpload]);

  const editor = useEditor({
    immediatelyRender: false,
    // Tiptap v3 does not re-render on every transaction by default, so the
    // toolbar kept showing the old bold/heading state until the next keystroke.
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: { HTMLAttributes: { class: "code-block" } },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({
        // only when the document is truly empty: an empty first paragraph in a
        // non-empty post must not paint "Start writing…" over the line
        placeholder: ({ editor: e }) =>
          e.state.doc.childCount === 1 && e.state.doc.textContent.length === 0
            ? "Start writing…"
            : "",
      }),
    ],
    content: html,
    editorProps: {
      attributes: { class: "tiptap" },
      handlePaste(_view, event) {
        const file = Array.from(event.clipboardData?.files ?? [])[0];
        if (!file) return false;
        uploadRef.current(file).then((url) => {
          if (url) editorRef.current?.chain().focus().setImage({ src: url, alt: url.split("/").pop() ?? "" }).run();
        });
        return true;
      },
      handleDrop(_view, event) {
        const file = Array.from((event as DragEvent).dataTransfer?.files ?? [])[0];
        if (!file) return false;
        event.preventDefault();
        uploadRef.current(file).then((url) => {
          if (url) editorRef.current?.chain().focus().setImage({ src: url, alt: url.split("/").pop() ?? "" }).run();
        });
        return true;
      },
    },
    onUpdate({ editor: e }) {
      onChange(e.getHTML());
    },
  });

  const editorRef = useRef(editor);
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // replace content when the loaded post changes
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== html) editor.commands.setContent(html, { emitUpdate: false });
  }, [editor, html]);

  if (!editor) return <div className="mt-3 h-[55vh] rounded-xl border border-[#dcdcdc] bg-white" />;

  const btn = (active: boolean) =>
    `flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${
      active ? "bg-[#2c2c2c] text-[#f7f7f7]" : "text-[#2c2c2c] hover:bg-[#ececec]"
    }`;

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-[#dcdcdc] bg-white focus-within:border-[#2c2c2c]">
      <div className="flex items-center border-b border-[#e6e6e6]">
      <div className="flex flex-1 items-center gap-0.5 overflow-x-auto px-1.5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button type="button" title="Heading 2" aria-label="Heading 2" className={`${btn(editor.isActive("heading", { level: 2 }))} text-[11px] font-semibold`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          H2
        </button>
        <button type="button" title="Heading 3" aria-label="Heading 3" className={`${btn(editor.isActive("heading", { level: 3 }))} text-[11px] font-semibold`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          H3
        </button>
        <Sep />
        <button type="button" title="Bold" aria-label="Bold" className={`${btn(editor.isActive("bold"))} font-bold`}
          onClick={() => editor.chain().focus().toggleBold().run()}>
          B
        </button>
        <button type="button" title="Italic" aria-label="Italic" className={`${btn(editor.isActive("italic"))} font-serif italic`}
          onClick={() => editor.chain().focus().toggleItalic().run()}>
          I
        </button>
        <button type="button" title="Inline code" aria-label="Inline code" className={btn(editor.isActive("code"))}
          onClick={() => editor.chain().focus().toggleCode().run()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        </button>
        <Sep />
        <button type="button" title="Bullet list" aria-label="Bullet list" className={btn(editor.isActive("bulletList"))}
          onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="9" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="9" y1="18" x2="21" y2="18"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor" stroke="none"/></svg>
        </button>
        <button type="button" title="Numbered list" aria-label="Numbered list" className={btn(editor.isActive("orderedList"))}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M3 5h1.5v4" strokeWidth="1.6"/><path d="M2.8 15.2c0-.7.6-1.2 1.3-1.2s1.2.5 1.2 1.1c0 1.2-2.5 1.6-2.5 3.4h2.6" strokeWidth="1.4"/></svg>
        </button>
        <button type="button" title="Quote" aria-label="Quote" className={btn(editor.isActive("blockquote"))}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 6C4.9 6 3 7.9 3 10.2c0 2.2 1.7 4 3.9 4 .3 0 .6 0 .8-.1-.4 1.4-1.7 2.5-3.2 2.8l.5 1.6c3.2-.6 5.6-3.4 5.6-6.8V10c0-2.3-1.6-4-3.4-4zm10 0c-2.3 0-4.2 1.9-4.2 4.2 0 2.2 1.7 4 3.9 4 .3 0 .6 0 .8-.1-.4 1.4-1.7 2.5-3.2 2.8l.5 1.6c3.2-.6 5.6-3.4 5.6-6.8V10c0-2.3-1.6-4-3.4-4z"/></svg>
        </button>
        <button type="button" title="Code block" aria-label="Code block" className={btn(editor.isActive("codeBlock"))}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="4" width="19" height="16" rx="2.5"/><polyline points="8 10 6 12 8 14"/><polyline points="16 10 18 12 16 14"/></svg>
        </button>
        <Sep />
        <button type="button" title="Link" aria-label="Link" className={btn(editor.isActive("link"))}
          onClick={() => {
            const prev = editor.getAttributes("link").href as string | undefined;
            const url = window.prompt("Link URL", prev ?? "https://");
            if (url === null) return;
            if (url === "") editor.chain().focus().unsetLink().run();
            else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
          }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/></svg>
        </button>
        <button type="button" title="Remove formatting" aria-label="Remove formatting" className={btn(false)}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h16"/><path d="M9 4h11"/><path d="M14 4 6.5 20"/><path d="M4 8h7"/></svg>
        </button>
      </div>
        <button type="button" title="Insert image" aria-label="Insert image" className={`${btn(false)} mr-1.5 ml-1 border-l border-[#e6e6e6] pl-1 rounded-l-none`} onClick={() => fileRef.current?.click()}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.8" cy="8.8" r="1.8"/><path d="m21 15.5-4.5-4.5L7 20.5"/></svg>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              uploadRef.current(f).then((url) => {
                if (url) editor.chain().focus().setImage({ src: url, alt: url.split("/").pop() ?? "" }).run();
              });
            }
            e.target.value = "";
          }}
        />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
