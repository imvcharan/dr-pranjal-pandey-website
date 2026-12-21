"use client";

import { useRef, useState } from "react";
import type { EditorialContentNode, EditorialImage } from "@/lib/editorial-content";
import { editorialHtmlToNodes, editorialNodesToHtml } from "@/lib/editorial-content-html";
import styles from "./admin.module.scss";

function isSafeLink(value: string) {
  const href = value.trim();
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    (href.startsWith("/") && !href.startsWith("//") && !href.includes("\\")) ||
    href.startsWith("#")
  );
}

export function EditorialContentEditor({
  content,
  images,
  name = "contentJson",
  label = "Article content",
  editorId = "content-editor",
}: {
  content: EditorialContentNode[];
  images: EditorialImage[];
  name?: string;
  label?: string;
  editorId?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<Range | null>(null);
  const [serialized, setSerialized] = useState(() => JSON.stringify(content));
  const [selectedImage, setSelectedImage] = useState("");
  const initialHtml = editorialNodesToHtml(content);

  function saveEditorContent() {
    const editor = editorRef.current;
    if (editor) {
      setSerialized(JSON.stringify(editorialHtmlToNodes(editor.innerHTML)));
    }
  }

  function execute(command: string, value?: string) {
    const editor = editorRef.current;
    editor?.focus();
    if (selectionRef.current) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(selectionRef.current);
    }
    document.execCommand(command, false, value);
    saveEditorContent();
  }

  function rememberSelection() {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (
      editor &&
      selection?.rangeCount &&
      selection.anchorNode &&
      editor.contains(selection.anchorNode)
    ) {
      selectionRef.current = selection.getRangeAt(0).cloneRange();
    }
  }

  function insertLink() {
    const href = window.prompt("Enter a secure link URL:");
    if (href && isSafeLink(href)) {
      execute("createLink", href.trim());
    }
  }

  function insertImage(value: string) {
    setSelectedImage("");
    if (!value) {
      return;
    }
    const image = JSON.parse(value) as EditorialImage;
    const escapeAttribute = (input: string) =>
      input.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const html = `<img src="${escapeAttribute(image.src)}" alt="${escapeAttribute(image.alt)}" width="${image.width}" height="${image.height}">`;
    execute("insertHTML", html);
  }

  return (
    <div className={`${styles.field} ${styles.wideField} ${styles.richEditorField}`}>
      <label id={`${editorId}-label`}>{label}</label>
      <div
        className={styles.editorToolbar}
        role="toolbar"
        aria-label={`${label} formatting`}
        onMouseDown={rememberSelection}
      >
        <button type="button" onClick={() => execute("bold")} aria-label="Bold">B</button>
        <button type="button" onClick={() => execute("italic")} aria-label="Italic"><em>I</em></button>
        <button type="button" onClick={() => execute("underline")} aria-label="Underline"><u>U</u></button>
        <button type="button" onClick={() => execute("formatBlock", "h2")}>Heading</button>
        <button type="button" onClick={() => execute("formatBlock", "blockquote")}>Quote</button>
        <button type="button" onClick={() => execute("insertUnorderedList")}>Bullets</button>
        <button type="button" onClick={() => execute("insertOrderedList")}>Numbered</button>
        <button type="button" onClick={insertLink}>Link</button>
        <label className={styles.editorImageSelect}>
          Insert image
          <select
            value={selectedImage}
            onChange={(event) => insertImage(event.target.value)}
            aria-label={`Insert an image into ${label.toLowerCase()}`}
          >
            <option value="">Choose image</option>
            {images.map((image) => (
              <option key={image.src} value={JSON.stringify(image)}>{image.alt || image.src}</option>
            ))}
          </select>
        </label>
      </div>
      <div
        ref={editorRef}
        className={styles.richEditor}
        contentEditable
        suppressContentEditableWarning
        aria-labelledby={`${editorId}-label`}
        role="textbox"
        aria-multiline="true"
        onInput={saveEditorContent}
        dangerouslySetInnerHTML={{ __html: initialHtml }}
      />
      <input type="hidden" name={name} value={serialized} />
      <span className={styles.helpText}>
        Format text with the toolbar. Changes are saved with the content.
      </span>
    </div>
  );
}
