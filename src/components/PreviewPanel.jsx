import React, { useMemo } from "react";
import { Eye } from "lucide-react";

const METADATA_LABELS = {
  siglum: "SIGLUM",
  literaturetype: "LITERATURE TYPE",
  literatureType: "LITERATURE TYPE",
  corpustype: "CORPUS TYPE",
  corpusType: "CORPUS TYPE",
  corpus: "CORPUS TYPE",
  digitaledition: "DIGITAL EDITION",
  digitalEdition: "DIGITAL EDITION",
  digitization: "DIGITAL EDITION",
  mainlanguage: "MAIN LANGUAGE",
  mainLanguage: "MAIN LANGUAGE",
  languagetext: "MAIN LANGUAGE",
  languageText: "MAIN LANGUAGE",
  scripta: "SCRIPTA",
  scriptatext: "SCRIPTA",
  scriptaText: "SCRIPTA",
  textdate: "TEXT DATE",
  textDate: "TEXT DATE",
  datetext: "TEXT DATE",
  dateText: "TEXT DATE",
};

const HI_STYLES = {
  italic: { fontStyle: "italic" },
  bold: { fontWeight: 700 },
  small: { fontSize: "0.8em" },
  sc: { fontVariant: "small-caps" },
  sup: { verticalAlign: "super", fontSize: "0.75em" },
};

function renderNode(node, keyCounterRef) {
  if (!node) return null;

  // Priority 1: Text node (React auto-escapes string content)
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || "";
  }

  // Priority 2: Non-element nodes (comment, CDATA, PI, etc.)
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const tagName = node.tagName.toLowerCase();
  const children = Array.from(node.childNodes || []);

  const renderChildren = () =>
    children.map((child) => renderNode(child, keyCounterRef)).filter((c) => c !== null);

  // Priority 3 & 4: <hi> formatting
  if (tagName === "hi") {
    const rend = (node.getAttribute("rend") || "").toLowerCase();
    const renderedChildren = renderChildren();

    if (rend === "superscript" || rend === "sup") {
      return <sup key={`k-${keyCounterRef.current++}`}>{renderedChildren}</sup>;
    }

    const style = HI_STYLES[rend] || {};
    return (
      <span key={`k-${keyCounterRef.current++}`} style={style}>
        {renderedChildren}
      </span>
    );
  }

  // Priority 5: 7 metadata tags
  const metaLabel = METADATA_LABELS[tagName];
  if (metaLabel) {
    const renderedChildren = renderChildren();
    const textVal = (node.textContent || "").trim();
    const attrVal =
      node.getAttribute("type") ||
      node.getAttribute("xml:lang") ||
      node.getAttribute("when") ||
      node.getAttribute("xml:id") ||
      node.getAttribute("sameAs") ||
      "";
    const hasContent = textVal.length > 0 || attrVal.length > 0 || renderedChildren.length > 0;
    let valueToDisplay = null;
    if (textVal.length > 0) {
      valueToDisplay = renderedChildren; // Preserves nested <hi> tag formatting components
    } else if (attrVal.length > 0) {
      valueToDisplay = attrVal;
    } else if (renderedChildren.length > 0) {
      valueToDisplay = renderedChildren;
    }

    return (
      <div
        key={`k-${keyCounterRef.current++}`}
        className="preview-metadata-row"
        style={{
          display: "grid",
          gridTemplateColumns: "140px minmax(0, 1fr)",
          gap: "12px",
          alignItems: "baseline",
          marginBottom: "10px",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            color: "#8c8c8c",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            fontWeight: 600,
            fontFamily: "sans-serif",
          }}
        >
          {metaLabel}
        </span>
        <span style={{ fontSize: "14px", color: "#111827", fontWeight: 400 }}>
          {!hasContent || !valueToDisplay ? (
            <span style={{ fontStyle: "italic", color: "#8c8c8c", fontWeight: 400 }}>
              empty
            </span>
          ) : (
            valueToDisplay
          )}
        </span>
      </div>
    );
  }

  // Priority 6: <p> paragraph
  if (tagName === "p") {
    return (
      <p key={`k-${keyCounterRef.current++}`} style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
        {renderChildren()}
      </p>
    );
  }

  // Priority 7: Transparent passthrough (unknown / container tags)
  return (
    <span key={`k-${keyCounterRef.current++}`} style={{ display: "contents" }}>
      {renderChildren()}
    </span>
  );
}

function parseAndRenderXml(xmlContent) {
  if (!xmlContent || !xmlContent.trim()) {
    return { state: "empty" };
  }

  // Strip leading <?xml ...?> declaration and <!DOCTYPE ...> declaration before wrapping in synthetic root
  // to avoid browser "XML or text declaration not at start of entity" parser errors.
  const sanitizedXml = xmlContent
    .replace(/<\?xml[^>]*\?>/gi, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "");

  try {
    const parser = new DOMParser();
    const wrapped = `<preview-root>${sanitizedXml}</preview-root>`;
    const doc = parser.parseFromString(wrapped, "text/xml");

    const parserError = doc.querySelector("parsererror");
    if (parserError) {
      return {
        state: "malformed",
        plainText: xmlContent.replace(/<[^>]*>/g, ""),
      };
    }

    const keyCounter = { current: 0 };
    const root = doc.documentElement;
    const renderedNodes = Array.from(root.childNodes || [])
      .map((child) => renderNode(child, keyCounter))
      .filter((n) => n !== null);

    return {
      state: "valid",
      content: renderedNodes,
    };
  } catch {
    return {
      state: "malformed",
      plainText: xmlContent.replace(/<[^>]*>/g, ""),
    };
  }
}

export default function PreviewPanel({ xml, xmlContent }) {
  const activeXml = xml ?? xmlContent ?? "";

  const preview = useMemo(() => parseAndRenderXml(activeXml), [activeXml]);

  return (
    <div
      className="preview-panel"
      role="region"
      aria-label="Live preview"
      aria-live="polite"
      style={{
        height: "100%",
        backgroundColor: "#FAF9F6",
        border: "1px solid #e8eaed",
        borderRadius: "12px",
        padding: "16px",
        overflowY: "auto",
        boxSizing: "border-box",
        fontFamily: "Merriweather, Georgia, 'Times New Roman', serif",
      }}
    >
      <div
        className="preview-panel-header"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "16px",
          paddingBottom: "8px",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        <Eye size={16} color="#8c8c8c" />
        <span
          style={{
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#8c8c8c",
            fontFamily: "sans-serif",
          }}
        >
          LIVE PREVIEW
        </span>
      </div>

      <div data-testid="preview-content" className="preview-panel-body">
        {preview.state === "empty" && (
          <div
            style={{
              color: "#8c8c8c",
              fontStyle: "italic",
              fontSize: "14px",
            }}
          >
            Preview will appear here…
          </div>
        )}

        {preview.state === "malformed" && (
          <div data-testid="preview-parse-error" className="preview-parse-error">
            <div
              style={{
                color: "#d97706",
                fontWeight: 600,
                fontSize: "13px",
                marginBottom: "8px",
                fontFamily: "sans-serif",
              }}
            >
              ⚠ XML is not well-formed — showing plain text:
            </div>
            <div
              style={{
                whiteSpace: "pre-wrap",
                fontSize: "14px",
                color: "#374151",
                lineHeight: 1.5,
              }}
            >
              {preview.plainText}
            </div>
          </div>
        )}

        {preview.state === "valid" && (
          <div className="preview-rendered-nodes">{preview.content}</div>
        )}
      </div>
    </div>
  );
}
