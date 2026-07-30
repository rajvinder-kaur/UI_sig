import React, { forwardRef, useImperativeHandle, useRef, useState, useCallback } from "react";
import MonacoEditor from "@monaco-editor/react";
import { Button, Tooltip } from "antd";
import { Undo2, Redo2, Copy, ClipboardPaste } from "lucide-react";

// Center panel: XML editor built with Monaco.
// Exposes insertAtCursor(text, { wrapSelection }) via ref so the Building
// Blocks panel (left) can push XML snippets into the right spot.

const MAX_HISTORY = 100;

const SiglumEditor = forwardRef(function SiglumEditor(
  { value, onChange, disabled, onSelectionChange, onCursorChange },
  ref
) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const historyRef = useRef([value]);
  const historyIndexRef = useRef(0);
  const suppressChangeRef = useRef(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const detectCursorInAttribute = useCallback((text, cursor) => {
    if (!text || cursor < 0) return false;

    let quote = null;
    for (let i = 0; i < cursor; i += 1) {
      const char = text[i];
      if ((char === '"' || char === "'") && (i === 0 || text[i - 1] !== "\\")) {
        if (quote === null) {
          quote = char;
        } else if (char === quote) {
          quote = null;
        }
      }
    }

    return quote !== null;
  }, []);

  const updateSelectionState = useCallback(
    (start, end) => {
      const selected = end > start;
      setHasSelection(selected);
      onSelectionChange?.(selected);
      const currentText = editorRef.current?.getModel()?.getValue() || "";
      onCursorChange?.(detectCursorInAttribute(currentText, start));
    },
    [detectCursorInAttribute, onCursorChange, onSelectionChange]
  );

  const pushHistory = useCallback((next) => {
    const history = historyRef.current;
    const idx = historyIndexRef.current;
    const truncated = history.slice(0, idx + 1);
    truncated.push(next);
    if (truncated.length > MAX_HISTORY) truncated.shift();
    historyRef.current = truncated;
    historyIndexRef.current = truncated.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  const emitChange = useCallback(
    (next, recordHistory = true) => {
      onChange(next);
      if (recordHistory) pushHistory(next);
    },
    [onChange, pushHistory]
  );

  const getSelection = useCallback(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model) return { start: 0, end: 0 };
    const selection = editor.getSelection();
    if (!selection) return { start: 0, end: 0 };
    const start = model.getOffsetAt(selection.getStartPosition());
    const end = model.getOffsetAt(selection.getEndPosition());
    return { start, end };
  }, []);

  const setCaret = useCallback((pos) => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!editor || !model) return;
    const position = model.getPositionAt(pos);
    editor.focus();
    editor.setPosition(position);
    editor.revealPositionInCenter(position);
  }, []);

  const insertAtCursor = useCallback(
    (snippet, { wrapSelection = false } = {}) => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (!editor || !model) return;

      const { start, end } = getSelection();
      const current = model.getValue();
      const selectedText = current.slice(start, end);

      let nextText = "";
      let caretPos = start;

      if (wrapSelection) {
        const [open = "", close = ""] = snippet.split("|");
        if (selectedText.length > 0) {
          nextText = current.slice(0, start) + open + selectedText + close + current.slice(end);
          caretPos = start + open.length + selectedText.length + close.length;
        } else {
          nextText = current.slice(0, start) + open + close + current.slice(end);
          caretPos = start + open.length;
        }
      } else {
        nextText = current.slice(0, start) + snippet + current.slice(end);
        caretPos = start + snippet.length;
      }

      // Set value directly — we manage undo history ourselves (pushHistory).
      // Reset suppress after async Monaco onChange has a chance to fire.
      suppressChangeRef.current = true;
      model.setValue(nextText);
      requestAnimationFrame(() => { suppressChangeRef.current = false; });
      emitChange(nextText);
      setCaret(caretPos);
    },
    [emitChange, getSelection, setCaret]
  );

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const prev = historyRef.current[historyIndexRef.current];
    onChange(prev, { skipHistory: true });
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(true);
  }, [onChange]);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const next = historyRef.current[historyIndexRef.current];
    onChange(next, { skipHistory: true });
    setCanUndo(true);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, [onChange]);

  const copySelection = useCallback(async () => {
    const { start, end } = getSelection();
    const currentText = editorRef.current?.getModel()?.getValue() || "";
    const text = currentText.slice(start, end);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard API may be unavailable; silently ignore */
    }
  }, [getSelection]);

  const pasteAtCursor = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) insertAtCursor(text);
    } catch {
      /* clipboard read may be blocked by permissions; user can still Ctrl+V */
    }
  }, [insertAtCursor]);

  useImperativeHandle(ref, () => ({
    insertAtCursor,
    focus: () => editorRef.current?.focus(),
  }));

  // ponytail: handleKeyDown was dead code — shortcuts are handled by editor.onKeyDown in onMount

  return (
    <div className="siglum-editor-panel" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div
        className="siglum-editor-toolbar"
        style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}
      >
        <Tooltip title="Undo (Ctrl+Z)">
          <Button
            size="small"
            icon={<Undo2 size={14} />}
            aria-label="Undo"
            disabled={disabled || !canUndo}
            onClick={undo}
          />
        </Tooltip>
        <Tooltip title="Redo (Ctrl+Y)">
          <Button
            size="small"
            icon={<Redo2 size={14} />}
            aria-label="Redo"
            disabled={disabled || !canRedo}
            onClick={redo}
          />
        </Tooltip>
        <Tooltip title="Copy selection (Ctrl+C)">
          <Button
            size="small"
            icon={<Copy size={14} />}
            aria-label="Copy selection"
            disabled={disabled || !hasSelection}
            onClick={copySelection}
          />
        </Tooltip>
        <Tooltip title="Paste at cursor (Ctrl+V)">
          <Button
            size="small"
            icon={<ClipboardPaste size={14} />}
            aria-label="Paste at cursor"
            disabled={disabled}
            onClick={pasteAtCursor}
          />
        </Tooltip>
      </div>

      <div style={{ flex: 1, minHeight: 0, border: "1px solid #d9d9d9", borderRadius: 4, overflow: "hidden" }}>
        <MonacoEditor
          height="100%"
          language="xml"
          theme="vs"
          value={value}
          options={{
            readOnly: disabled,
            minimap: { enabled: false },
            automaticLayout: true,
            fontFamily: "'Source Code Pro', 'Consolas', monospace",
            fontSize: 13,
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            wordWrap: "on",
            padding: { top: 8, bottom: 8 },
            renderLineHighlight: "line",
            tabSize: 2,
            formatOnPaste: true,
            formatOnType: false,
          }}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            monacoRef.current = monaco;
            editor.focus();
            editor.onDidChangeCursorSelection(() => {
              const { start, end } = getSelection();
              updateSelectionState(start, end);
            });
            editor.onDidChangeCursorPosition(() => {
              const { start, end } = getSelection();
              updateSelectionState(start, end);
            });
            editor.onKeyDown((e) => {
              if (e.ctrlKey || e.metaKey) {
                if (e.key === "z" && !e.shiftKey) {
                  e.preventDefault();
                  undo();
                } else if (e.key === "y" || (e.key === "z" && e.shiftKey)) {
                  e.preventDefault();
                  redo();
                }
              }
            });
          }}
          onChange={(nextValue) => {
            if (suppressChangeRef.current) return;
            emitChange(nextValue);
          }}
          beforeMount={(monaco) => {
            monaco.languages.setLanguageConfiguration("xml", {
              autoClosingPairs: [
                { open: "<", close: ">" },
                { open: '"', close: '"' },
                { open: "'", close: "'" },
              ],
            });
          }}
        />
      </div>
    </div>
  );
});

export default SiglumEditor;
