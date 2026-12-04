import React, { useEffect, useId, useRef, useState } from "react";
export const pretty = (v) => JSON.stringify(v, null, 2) ?? "";
export function parseJSON(text, label = "JSON") {
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(label + ": " + e.message);
  }
}
export function JsonEditor({
  label,
  value,
  onChange,
  readOnly = false,
  rows = 15,
  maxBytes = 220000,
  onError,
}) {
  const id = useId(),
    [file, setFile] = useState("");
  return (
    <div className="json-editor">
      <header>
        <label htmlFor={id}>{label}</label>
        {!readOnly && (
          <label className="json-upload">
            Load JSON
            <input
              aria-label={"Load " + label + " JSON"}
              type="file"
              accept="application/json,.json"
              onChange={async (e) => {
                const f = e.target.files[0];
                if (!f) return;
                if (f.size > maxBytes) {
                  onError?.(
                    "Choose a JSON file smaller than " +
                      Math.round(maxBytes / 1000) +
                      " KB.",
                  );
                  e.target.value = "";
                  return;
                }
                try {
                  const text = await f.text();
                  parseJSON(text, label);
                  onChange(text);
                  setFile(f.name);
                } catch (err) {
                  onError?.(err.message);
                }
                e.target.value = "";
              }}
            />
          </label>
        )}
      </header>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        readOnly={readOnly}
        spellCheck="false"
        rows={rows}
      />
      {file && <span className="editor-file">{file}</span>}
    </div>
  );
}
export function SavedCheck({ checked, onSave, label, disabled }) {
  const [value, setValue] = useState(checked),
    [pending, setPending] = useState(false),
    latest = useRef(checked);
  latest.current = checked;
  useEffect(() => setValue(checked), [checked, label]);
  return (
    <label className="check saved-check">
      <input
        type="checkbox"
        checked={value}
        disabled={disabled || pending}
        onChange={async (e) => {
          setValue(e.target.checked);
          setPending(true);
          const ok = await onSave();
          if (!ok) setValue(latest.current);
          setPending(false);
        }}
      />
      {pending ? "Saving…" : label}
    </label>
  );
}
export function CodeBlock({ value }) {
  return (
    <pre className="code-block">
      <code>{pretty(value)}</code>
    </pre>
  );
}
