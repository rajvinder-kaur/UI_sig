import React, { useState } from "react";
import { Button, Select, Input, Popover, Divider, Tooltip } from "antd";

const { Option } = Select;

// Left panel: forked from LemmaDiscussionTab.jsx's tagging controls, but
// re-scoped to the Siglum building blocks in the plan (Phase 4) and moved
// from center to left in this modal's layout.
//
// Props:
//   editorRef        - ref to SiglumEditor, used to call insertAtCursor()
//   hasEditorSelection - whether the editor currently has a text selection
//                         (drives disabling Inline Layout controls)
//   isCursorInAttribute - true when cursor is inside an xml:id/attribute
//                         context; Inline Layout stays disabled here too
//   languages        - { main_languages, scripta_languages } from /api/languages

export default function SiglumBuildingBlocks({
  editorRef,
  hasEditorSelection,
  isCursorInAttribute,
  languages,
}) {
  const [literatureType, setLiteratureType] = useState("primary");
  const [corpus, setCorpus] = useState("medicine");
  const [mainLanguage, setMainLanguage] = useState(null);
  const [digitization, setDigitization] = useState("false");
  const [scripta, setScripta] = useState(null);
  const [textDate, setTextDate] = useState("");
  const [numDate, setNumDate] = useState("");
  const [dateOpen, setDateOpen] = useState(false);

  const insert = (snippet, opts) => editorRef.current?.insertAtCursor(snippet, opts);

  const inlineLayoutDisabled = !hasEditorSelection || isCursorInAttribute;

  return (
    <div
      className="siglum-building-blocks-panel"
      style={{
        height: "100%",
        overflowY: "auto",
        padding: 12,
        background: "#f5f5f5",
        border: "1px solid #e8e8e8",
        borderRadius: 4,
      }}
    >
      {/* STRUCTURE */}
      <div className="bb-section">
        <div className="bb-section-title">Structure</div>
        <Tooltip title="Wraps selection (or inserts at cursor) as <siglum xml:id=&quot;...&quot;>...</siglum>">
          <Button
            block
            aria-label="Insert siglum element"
            onClick={() =>
              insert('<siglum xml:id="SIGLUMNAME">|</siglum>', { wrapSelection: true })
            }
          >
            Siglum
          </Button>
        </Tooltip>
      </div>

      <Divider style={{ margin: "12px 0" }} />

      {/* METADATA */}
      <div className="bb-section">
        <div className="bb-section-title">Metadata</div>

        <div className="bb-row" style={{ marginBottom: 8 }}>
          <div className="bb-label">Literature Type</div>
          <Select
            style={{ width: "100%" }}
            value={literatureType}
            onChange={setLiteratureType}
            aria-label="Literature type"
          >
            <Option value="primary">Primary</Option>
            <Option value="secondary">Secondary</Option>
            <Option value="tertiary">Tertiary</Option>
          </Select>
          <Button
            block
            size="small"
            style={{ marginTop: 4 }}
            aria-label="Insert literature type"
            onClick={() => insert(`<literatureType type="${literatureType}"/>`)}
          >
            Insert
          </Button>
        </div>

        <div className="bb-row" style={{ marginBottom: 8 }}>
          <div className="bb-label">Corpus</div>
          <Select style={{ width: "100%" }} value={corpus} onChange={setCorpus} aria-label="Corpus">
            <Option value="medicine">Medicine</Option>
            <Option value="law">Law</Option>
          </Select>
          <Button
            block
            size="small"
            style={{ marginTop: 4 }}
            aria-label="Insert corpus"
            onClick={() => insert(`<corpus type="${corpus}"/>`)}
          >
            Insert
          </Button>
        </div>

        <div className="bb-row" style={{ marginBottom: 8 }}>
          <div className="bb-label">Main Language</div>
          <Select
            style={{ width: "100%" }}
            placeholder="Select language"
            value={mainLanguage}
            onChange={setMainLanguage}
            aria-label="Main language"
          >
            {(languages?.main_languages || []).map((lang) => (
              <Option key={lang.iso_639_3 || lang.privateuse_language_code} value={JSON.stringify(lang)}>
                {lang.display_name}
              </Option>
            ))}
          </Select>
          <Button
            block
            size="small"
            style={{ marginTop: 4 }}
            disabled={!mainLanguage}
            aria-label="Insert main language"
            onClick={() => {
              const lang = JSON.parse(mainLanguage);
              const code = lang.iso_639_3 || lang.privateuse_language_code;
              insert(`<languageText xml:lang="${code}">\n    ${lang.display_name}\n</languageText>`);
            }}
          >
            Insert
          </Button>
        </div>

        <div className="bb-row" style={{ marginBottom: 8 }}>
          <div className="bb-label">Digital Edition</div>
          <Select
            style={{ width: "100%" }}
            value={digitization}
            onChange={setDigitization}
            aria-label="Digital edition"
          >
            <Option value="true">Yes</Option>
            <Option value="false">No</Option>
          </Select>
          <Button
            block
            size="small"
            style={{ marginTop: 4 }}
            aria-label="Insert digitization"
            onClick={() => insert(`<digitization type="${digitization}"/>`)}
          >
            Insert
          </Button>
        </div>
      </div>

      <Divider style={{ margin: "12px 0" }} />

      {/* CONTENT */}
      <div className="bb-section">
        <div className="bb-section-title">Content</div>

        <div className="bb-row" style={{ marginBottom: 8 }}>
          <div className="bb-label">Scripta</div>
          <Select
            style={{ width: "100%" }}
            placeholder="Select scripta language"
            value={scripta}
            onChange={setScripta}
            aria-label="Scripta language"
          >
            {(languages?.scripta_languages || []).map((lang, i) => (
              <Option key={`${lang.code}-${i}`} value={JSON.stringify(lang)}>
                {lang.display_name}
                {!lang.code ? " (no code)" : ""}
              </Option>
            ))}
          </Select>
          <Button
            block
            size="small"
            style={{ marginTop: 4 }}
            disabled={!scripta}
            aria-label="Insert scripta text"
            onClick={() => {
              const lang = JSON.parse(scripta);
              if (lang.code) {
                insert(`<scriptaText xml:lang="${lang.code}">\n    ${lang.display_name}\n</scriptaText>`);
              } else {
                insert(`<scriptaText>\n    ${lang.display_name}\n</scriptaText>`);
              }
            }}
          >
            Insert
          </Button>
        </div>
      </div>

      <Divider style={{ margin: "12px 0" }} />

      {/* TEXT DATE */}
      <div className="bb-section">
        <div className="bb-section-title">Text Date</div>
        <Popover
          open={dateOpen}
          onOpenChange={setDateOpen}
          trigger="click"
          title="Insert date"
          content={
            <div style={{ width: 240 }}>
              <div className="bb-label">TEXTDATE (free text)</div>
              <Input
                placeholder="e.g. mid-14th century"
                value={textDate}
                onChange={(e) => setTextDate(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <div className="bb-label">NUMDATE (structured)</div>
              <Input
                placeholder="e.g. 1350"
                value={numDate}
                onChange={(e) => setNumDate(e.target.value)}
                style={{ marginBottom: 8 }}
              />
              <Button
                block
                type="primary"
                onClick={() => {
                  insert(
                    `<dateText type="preferred" when="${numDate}">\n    ${textDate}\n</dateText>`
                  );
                  setDateOpen(false);
                }}
              >
                Insert Date
              </Button>
            </div>
          }
        >
          <Button block aria-label="Open insert date dialog">
            Insert Date...
          </Button>
        </Popover>
      </div>

      <Divider style={{ margin: "12px 0" }} />

      {/* INLINE LAYOUT */}
      <div className="bb-section">
        <div className="bb-section-title">Inline Layout</div>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 6 }}>
          Applies only to selected display text -- never to xml:id or other
          attribute values.
        </div>
        {inlineLayoutDisabled && (
          <div style={{ fontSize: 12, color: "#d46b08", marginBottom: 6 }} role="status">
            Select text in the editor first.
          </div>
        )}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Button
            size="small"
            disabled={inlineLayoutDisabled}
            aria-label="Make selection italic"
            onClick={() => insert('<hi rend="italic">|</hi>', { wrapSelection: true })}
          >
            <i>Italic</i>
          </Button>
          <Button
            size="small"
            disabled={inlineLayoutDisabled}
            aria-label="Make selection bold"
            onClick={() => insert('<hi rend="bold">|</hi>', { wrapSelection: true })}
          >
            <b>Bold</b>
          </Button>
          <Button
            size="small"
            disabled={inlineLayoutDisabled}
            aria-label="Make selection small caps"
            onClick={() => insert('<hi rend="sc">|</hi>', { wrapSelection: true })}
          >
            Small
          </Button>
          <Button
            size="small"
            disabled={inlineLayoutDisabled}
            aria-label="Make selection superscript"
            onClick={() => insert('<hi rend="sup">|</hi>', { wrapSelection: true })}
          >
            Sup
          </Button>
        </div>
      </div>
    </div>
  );
}
