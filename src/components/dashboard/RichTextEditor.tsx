"use client";
import { useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";

export default function RichTextEditor({
  value,
  onChange,
  disabled,
  onBusy,
}: {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const [dialog, setDialog] = useState<"link" | "image" | null>(null);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: { openOnClick: false, autolink: false },
      }),
      Image.configure({ allowBase64: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableKit.configure({ table: { resizable: false } }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
    ],
    content: value,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: !disabled,
    editorProps: {
      attributes: {
        class: "rich-content",
        role: "textbox",
        "aria-label": "Article content",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });
  if (!editor) return <div className="rich-loading">Loading editor...</div>;
  const button = (
    label: string,
    icon: string,
    run: () => void,
    active = false,
    unavailable = false,
  ) => (
    <button
      key={label}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled || unavailable}
      className={active ? "is-active" : ""}
      onClick={run}
    >
      <i className={`bi bi-${icon}`} aria-hidden="true" />
    </button>
  );
  function insert() {
    const trimmed = url.trim();
    if (
      !/^(https?:\/\/|\/[^/])/.test(trimmed) &&
      !(dialog === "link" && /^(mailto:|tel:)/.test(trimmed))
    ) {
      setError("Enter a valid URL, such as https://example.com.");
      return;
    }
    if (dialog === "link")
      editor?.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
    else editor?.chain().focus().setImage({ src: trimmed, alt }).run();
    setDialog(null);
    setError("");
  }
  async function uploadImage(file?: File) {
    if (!file) return;
    setUploading(true);
    onBusy?.(true);
    setError("");
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      editor?.chain().focus().setImage({ src: result.url, alt }).run();
      setDialog(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not upload the image.");
    } finally {
      setUploading(false);
      onBusy?.(false);
    }
  }
  return (
    <div className={`rich-editor${disabled ? " is-disabled" : ""}`}>
      <div className="rich-toolbar" role="toolbar" aria-label="Article formatting">
        <select
          aria-label="Text heading level"
          disabled={disabled}
          value={
            [1, 2, 3, 4, 5, 6].find((level) => editor.isActive("heading", { level })) || "paragraph"
          }
          onChange={(event) =>
            event.target.value === "paragraph"
              ? editor.chain().focus().setParagraph().run()
              : editor
                  .chain()
                  .focus()
                  .toggleHeading({ level: Number(event.target.value) as 1 | 2 | 3 | 4 | 5 | 6 })
                  .run()
          }
        >
          <option value="paragraph">Paragraph</option>
          {[1, 2, 3, 4, 5, 6].map((level) => (
            <option key={level} value={level}>
              Heading {level} (H{level})
            </option>
          ))}
        </select>
        <span className="rich-divider" />
        {button(
          "Bold",
          "type-bold",
          () => editor.chain().focus().toggleBold().run(),
          editor.isActive("bold"),
        )}
        {button(
          "Italic",
          "type-italic",
          () => editor.chain().focus().toggleItalic().run(),
          editor.isActive("italic"),
        )}
        {button(
          "Underline",
          "type-underline",
          () => editor.chain().focus().toggleUnderline().run(),
          editor.isActive("underline"),
        )}
        {button(
          "Strikethrough",
          "type-strikethrough",
          () => editor.chain().focus().toggleStrike().run(),
          editor.isActive("strike"),
        )}
        {button(
          "Subscript",
          "subscript",
          () => editor.chain().focus().toggleSubscript().run(),
          editor.isActive("subscript"),
        )}
        {button(
          "Superscript",
          "superscript",
          () => editor.chain().focus().toggleSuperscript().run(),
          editor.isActive("superscript"),
        )}
        <label className="rich-color" title="Text color">
          <i className="bi bi-palette" />
          <input
            aria-label="Text color"
            type="color"
            disabled={disabled}
            value={editor.getAttributes("textStyle").color || "#24364b"}
            onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
          />
        </label>
        {button(
          "Highlight",
          "highlighter",
          () => editor.chain().focus().toggleHighlight().run(),
          editor.isActive("highlight"),
        )}
        <span className="rich-divider" />
        {button(
          "Bullet list",
          "list-ul",
          () => editor.chain().focus().toggleBulletList().run(),
          editor.isActive("bulletList"),
        )}
        {button(
          "Numbered list",
          "list-ol",
          () => editor.chain().focus().toggleOrderedList().run(),
          editor.isActive("orderedList"),
        )}
        {button(
          "Block quote",
          "quote",
          () => editor.chain().focus().toggleBlockquote().run(),
          editor.isActive("blockquote"),
        )}
        {button(
          "Indent list item",
          "text-indent-left",
          () => editor.chain().focus().sinkListItem("listItem").run(),
          false,
          !editor.can().sinkListItem("listItem"),
        )}
        {button(
          "Outdent list item",
          "text-indent-right",
          () => editor.chain().focus().liftListItem("listItem").run(),
          false,
          !editor.can().liftListItem("listItem"),
        )}
        {["left", "center", "right", "justify"].map((align) =>
          button(
            `Align ${align}`,
            `text-${align === "justify" ? "paragraph" : align}`,
            () => editor.chain().focus().setTextAlign(align).run(),
            editor.isActive({ textAlign: align }),
          ),
        )}
        <span className="rich-divider" />
        {button(
          "Insert link",
          "link-45deg",
          () => {
            setUrl(editor.getAttributes("link").href || "");
            setDialog("link");
            setError("");
          },
          editor.isActive("link"),
        )}
        {button(
          "Remove link",
          "link",
          () => editor.chain().focus().unsetLink().run(),
          false,
          !editor.isActive("link"),
        )}
        {button("Insert image", "image", () => {
          setUrl("");
          setAlt("");
          setDialog("image");
          setError("");
        })}
        {button("Insert table", "table", () =>
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
        )}
        {button(
          "Code block",
          "code-square",
          () => editor.chain().focus().toggleCodeBlock().run(),
          editor.isActive("codeBlock"),
        )}
        {button(
          "Inline code",
          "code",
          () => editor.chain().focus().toggleCode().run(),
          editor.isActive("code"),
        )}
        {button("Horizontal rule", "dash-lg", () =>
          editor.chain().focus().setHorizontalRule().run(),
        )}
        {button("Clear formatting", "eraser", () =>
          editor.chain().focus().unsetAllMarks().clearNodes().run(),
        )}
        {button(
          "Undo",
          "arrow-counterclockwise",
          () => editor.chain().focus().undo().run(),
          false,
          !editor.can().undo(),
        )}
        {button(
          "Redo",
          "arrow-clockwise",
          () => editor.chain().focus().redo().run(),
          false,
          !editor.can().redo(),
        )}
      </div>
      {editor.isActive("table") && (
        <div className="rich-table-tools">
          <span>Table:</span>
          {[
            ["Add row", () => editor.chain().focus().addRowAfter().run()],
            ["Add column", () => editor.chain().focus().addColumnAfter().run()],
            ["Delete row", () => editor.chain().focus().deleteRow().run()],
            ["Delete column", () => editor.chain().focus().deleteColumn().run()],
            ["Delete table", () => editor.chain().focus().deleteTable().run()],
          ].map(([label, action]) => (
            <button key={String(label)} type="button" onClick={action as () => void}>
              {String(label)}
            </button>
          ))}
        </div>
      )}
      {dialog && (
        <div className="rich-insert">
          <strong>{dialog === "link" ? "Add a link" : "Insert an image"}</strong>
          <input
            aria-label={dialog === "link" ? "Link URL" : "Image URL"}
            placeholder="https://..."
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          {dialog === "image" && (
            <input
              aria-label="Image description"
              placeholder="Describe the image (alt text)"
              value={alt}
              onChange={(event) => setAlt(event.target.value)}
            />
          )}
          {dialog === "image" && (
            <label className="rich-image-upload">
              {uploading ? "Uploading..." : "Upload image"}
              <input
                type="file"
                aria-label="Upload article image"
                disabled={uploading}
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => void uploadImage(event.target.files?.[0])}
              />
            </label>
          )}
          <button type="button" onClick={insert} disabled={uploading}>
            Insert
          </button>
          <button type="button" onClick={() => setDialog(null)}>
            Cancel
          </button>
          {error && <span role="alert">{error}</span>}
        </div>
      )}
      <EditorContent editor={editor} />
      <div className="rich-footer">
        <span>Rich text editor</span>
        <span>
          {editor.getText().split(/\s+/).filter(Boolean).length} words · Ctrl+B bold · Ctrl+I italic
        </span>
      </div>
    </div>
  );
}
