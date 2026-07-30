import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Modal, Input, Button, Alert, Spin, message } from "antd";
import SiglumBuildingBlocks from "./SiglumBuildingBlocks";
import SiglumEditor from "./SiglumEditor";
import PreviewPanel from "./PreviewPanel";
import {
  fetchLanguages,
  fetchSiglum,
  saveSiglum,
  createSiglum,
  getDefaultTemplate,
} from "../api/siglumApi";

// Simple in-module cache so /api/languages is only fetched once per session,
// per plan Phase 3.
let cachedLanguages = null;

const NAME_PATTERN = /^[A-Za-z0-9_-]+$/; // client-side instant-feedback only;
// server-side RNG validation (siglum.rng) is the source of truth.

export default function SiglumModal({ open, mode, siglumName, onClose, onSaved }) {
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [languages, setLanguages] = useState(cachedLanguages);
  const [xmlContent, setXmlContent] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [nameError, setNameError] = useState(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null); // { type: 'validation'|'conflict'|'server'|'network', message, details }

  const [dirty, setDirty] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [hasEditorSelection, setHasEditorSelection] = useState(false);
  const [isCursorInAttribute, setIsCursorInAttribute] = useState(false);

  const editorRef = useRef(null);
  const initialXmlRef = useRef("");

  // ---- Data loading (Phase 3) ----
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSaveError(null);
    setDirty(false);
    setNameInput("");
    setNameError(null);

    async function load() {
      try {
        const languagesPromise = cachedLanguages
          ? Promise.resolve(cachedLanguages)
          : fetchLanguages();

        if (isEdit) {
          const [siglumRes, languagesRes] = await Promise.all([
            fetchSiglum(siglumName),
            languagesPromise,
          ]);
          if (cancelled) return;
          cachedLanguages = languagesRes;
          setLanguages(languagesRes);
          setXmlContent(siglumRes.xml_content);
          initialXmlRef.current = siglumRes.xml_content;
        } else {
          const languagesRes = await languagesPromise;
          if (cancelled) return;
          cachedLanguages = languagesRes;
          setLanguages(languagesRes);
          const template = getDefaultTemplate();
          setXmlContent(template);
          initialXmlRef.current = template;
        }
      } catch (err) {
        if (cancelled) return;
        if (err.status === 503) {
          // Per plan: don't open the modal at all on 503 -- surface this
          // as a load error and let the parent decide to close/not-open.
          setLoadError(
            "Unable to load siglum data. eXist-db may be unavailable. Please try again later."
          );
        } else {
          setLoadError("Something went wrong while loading this siglum. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [open, isEdit, siglumName]);

  const handleEditorChange = useCallback((next) => {
    setXmlContent(next);
    setDirty(next !== initialXmlRef.current);
  }, []);

  // ---- Client-side name validation (Phase 2 / Phase 7) ----
  const validateName = useCallback((value) => {
    if (!value.trim()) return "Siglum name is required.";
    if (!NAME_PATTERN.test(value)) {
      return "Only letters, numbers, hyphens and underscores are allowed.";
    }
    return null;
  }, []);

  const handleNameBlur = useCallback(() => {
    setNameError(validateName(nameInput));
  }, [nameInput, validateName]);

  const handleNameChange = useCallback(
    (e) => {
      setNameInput(e.target.value); // do NOT auto-lowercase; identifier keeps its case
      setDirty(true);
      if (nameError) setNameError(validateName(e.target.value));
    },
    [nameError, validateName]
  );

  // ---- Save flow (Phase 7) ----
  const handleSave = useCallback(async () => {
    setSaveError(null);

    if (!isEdit) {
      const err = validateName(nameInput);
      if (err) {
        setNameError(err);
        return;
      }
    }

    setSaving(true);
    try {
      if (isEdit) {
        const res = await saveSiglum(siglumName, xmlContent);
        message.success(`Saved "${res.siglum_name}".`);
        onSaved?.(res);
      } else {
        const res = await createSiglum(nameInput, xmlContent);
        message.success(`Created "${res.siglum_name}".`);
        onSaved?.(res);
      }
      setDirty(false);
      onClose();
    } catch (err) {
      if (err.status === 400) {
        setSaveError({
          type: "validation",
          message: "Validation failed. Please correct the errors below.",
          details: err.details,
        });
      } else if (err.status === 409) {
        setNameError(`A siglum with the name "${nameInput}" already exists. Please choose a different name.`);
      } else if (err.status === 500) {
        setSaveError({
          type: "server",
          message: "Save failed. Please try again or contact support.",
        });
      } else {
        setSaveError({
          type: "network",
          message: "A network error occurred. Please check your connection and try again.",
        });
      }
    } finally {
      setSaving(false);
    }
  }, [isEdit, nameInput, siglumName, xmlContent, validateName, onSaved, onClose]);

  // ---- Lifecycle / guardrails (Phase 8) ----
  const requestClose = useCallback(() => {
    if (dirty) {
      setConfirmCloseOpen(true);
    } else {
      onClose();
    }
  }, [dirty, onClose]);

  const confirmDiscardAndClose = useCallback(() => {
    setConfirmCloseOpen(false);
    onClose();
  }, [onClose]);

  const validationDetails = useMemo(() => saveError?.details || [], [saveError]);

  const title = isEdit ? `Edit Siglum: ${siglumName}` : "Add Siglum";

  return (
    <>
      <Modal
        open={open}
        title={title}
        onCancel={requestClose}
        width="80%"
        style={{ maxWidth: 1200, top: 20 }}
        styles={{ body: { height: "70vh", overflowY: "auto" } }}
        maskClosable={false}
        role="dialog"
        aria-labelledby="siglum-modal-title"
        footer={[
          <Button key="cancel" onClick={requestClose} disabled={saving}>
            Cancel
          </Button>,
          <Button key="save" type="primary" loading={saving} disabled={saving || loading} onClick={handleSave}>
            {saving ? "Saving..." : "Save"}
          </Button>,
        ]}
        destroyOnHidden
      >
        {loading && (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}>
            <Spin size="large" tip="Loading siglum...">
              <div style={{ padding: 50 }} />
            </Spin>
          </div>
        )}

        {!loading && loadError && (
          <Alert type="error" message={loadError} showIcon />
        )}

        {!loading && !loadError && (
          <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            {!isEdit && (
              <div style={{ marginBottom: 16 }}>
                <label htmlFor="siglum-name-input" style={{ display: "block", marginBottom: 4, fontWeight: 500 }}>
                  Siglum Name
                </label>
                <Input
                  id="siglum-name-input"
                  value={nameInput}
                  onChange={handleNameChange}
                  onBlur={handleNameBlur}
                  status={nameError ? "error" : ""}
                  placeholder="e.g. MySigil"
                  style={{ maxWidth: 320 }}
                />
                <div style={{ fontSize: 12, color: nameError ? "#ff4d4f" : "#888", marginTop: 4 }}>
                  {nameError ||
                    "Used as the filename, e.g. 'MySigil' \u2192 stored as mysigil.xml -- the stored file is lowercased on the backend, but the identifier/xml:id you type keeps its case."}
                </div>
              </div>
            )}

            {saveError && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 16 }}
                message={saveError.message}
                description={
                  validationDetails.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: 20 }} aria-live="polite">
                      {validationDetails.map((d, i) => (
                        <li key={i}>
                          {d.line != null ? `Line ${d.line}${d.column != null ? `, col ${d.column}` : ""}: ` : ""}
                          {d.message}
                        </li>
                      ))}
                    </ul>
                  ) : null
                }
              />
            )}

            <div
              style={{
                display: "flex",
                gap: 16,
                flex: 1,
                minHeight: 0,
              }}
            >
              <div style={{ flex: "1 1 30%", minWidth: 0 }}>
                <SiglumBuildingBlocks
                  editorRef={editorRef}
                  hasEditorSelection={hasEditorSelection}
                  isCursorInAttribute={isCursorInAttribute}
                  languages={languages}
                />
              </div>
              <div style={{ flex: "1 1 40%", minWidth: 0 }}>
                <SiglumEditor
                  ref={editorRef}
                  value={xmlContent}
                  onChange={handleEditorChange}
                  disabled={saving}
                  onSelectionChange={setHasEditorSelection}
                  onCursorChange={setIsCursorInAttribute}
                />
              </div>
              <div style={{ flex: "1 1 30%", minWidth: 0 }}>
                <PreviewPanel xml={xmlContent} />
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={confirmCloseOpen}
        title="Unsaved changes"
        onOk={confirmDiscardAndClose}
        onCancel={() => setConfirmCloseOpen(false)}
        okText="Discard changes"
        cancelText="Keep editing"
        okButtonProps={{ danger: true }}
      >
        You have unsaved changes. Are you sure you want to close without saving?
      </Modal>
    </>
  );
}
