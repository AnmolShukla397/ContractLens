import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Root, Profile, Field, Empty, Footer, Dialog, date } from "./Kit.jsx";
import { Brand, download } from "./UI.jsx";
import {
  JsonEditor,
  parseJSON,
  pretty,
  SavedCheck,
  CodeBlock,
} from "./Workbench.jsx";
import {
  sampleContracts,
  compareContracts,
  reportMarkdown,
  SUPPORTED_RULES,
} from "../lib/engine.mjs";
import ProductFlip from "./fx/3d-product-flip/Effect.jsx";
import LiquidReveal from "./fx/liquid-cursor-reveal/Effect.jsx";
import ClickPathReveal from "./fx/click-path-reveal/Effect.jsx";
import "./base.css";
import "./style.css";
const config = {
  id: "contractlens",
  name: "ContractLens",
  tagline: "Make API changes reviewable.",
  signupTitle: "Keep the contract in view.",
  loginTitle: "Back to the release review.",
  saved: "Comparison saved.",
  source: "https://spec.openapis.org/oas/v3.1.1.html",
  dataNote:
    "ContractLens compares a documented subset of OpenAPI 3.0/3.1 JSON structural compatibility rules. It does not call your API, fetch external references or prove complete compatibility. Reviewed findings retain their original severity. Composition, changed constraints and unknown references need manual review.",
};
const example = sampleContracts(),
  sampleReport = compareContracts(example.before, example.after);
function Landing({ onDemo, onLogin, onSignup, busy }) {
  const [flipped, setFlipped] = useState(false),
    [lens, setLens] = useState(false),
    [stage, setStage] = useState(0),
    [docs, setDocs] = useState(false);
  const codeBefore =
      "GET /parcels\n\nquery.limit   optional integer\nresponse.id   required string\nresponse.status required string\n\nGET /health   200 OK",
    codeAfter =
      "GET /parcels\n\nquery.limit   REQUIRED integer\nresponse.id   required string\nresponse.status REMOVED\n\nGET /health   REMOVED";
  const face = (version, code) => (
    <div className="contract-proof" data-ui>
      <header>
        <span>Parcel API</span>
        <b>{version}</b>
      </header>
      <pre>{code}</pre>
      <footer>
        <span>OpenAPI 3.1</span>
        <span>Illustrative contracts</span>
      </footer>
    </div>
  );
  return (
    <>
      <header className="public-nav lens-nav">
        <Brand config={config} />
        <nav>
          <button onClick={() => setDocs(true)}>Supported checks</button>
          <button onClick={onLogin}>Sign in</button>
          <button onClick={onSignup}>Create workspace</button>
        </nav>
      </header>
      <main id="main">
        <section className="lens-hero">
          <div className="hero-copy">
            <h1>
              Know what
              <br />
              breaks.
            </h1>
            <div>
              <p>
                A release review for your API contract. Compare two OpenAPI
                files and trace each detected change to its source.
              </p>
              <button className="primary" disabled={busy} onClick={onDemo}>
                {busy ? "Opening the workbench…" : "Open sample comparison"}
              </button>
            </div>
          </div>
          <div className="proof-toolbar">
            <span>Move the lens across the contract.</span>
            <div>
              <button aria-pressed={lens} onClick={() => setLens(!lens)}>
                {lens ? "Close the change lens" : "Reveal changes"}
              </button>
              <button
                aria-pressed={flipped}
                onClick={() => setFlipped(!flipped)}
              >
                {flipped ? "Show baseline" : "Flip to candidate"}
              </button>
            </div>
          </div>
          <ProductFlip
            flipped={flipped}
            front={
              <LiquidReveal
                open={lens}
                base={face("v1.0.0", codeBefore)}
                reveal={face("v2.0.0", codeAfter)}
              />
            }
            back={face("v2.0.0", codeAfter)}
          />
          <div className="proof-result" data-ui>
            <strong>{sampleReport.counts.breaking} breaking findings</strong>
            <span>
              {sampleReport.counts.review} need manual review ·{" "}
              {sampleReport.counts.addition} addition
            </span>
            <span>
              Detected by the same engine used in the workbench and CLI.
            </span>
          </div>
        </section>
        <section className="tech-story lens-story">
          <h2>
            A change needs
            <br />a clear trail.
          </h2>
          <ClickPathReveal
            labels={["Compare", "Inspect", "Review"]}
            selected={stage}
            onSelect={setStage}
          />
          <div className="review-proof" data-ui>
            <span>
              {
                [
                  "Two contracts, one baseline",
                  "Every finding has a location",
                  "Reviewed does not mean harmless",
                ][stage]
              }
            </span>
            <h3>
              {
                [
                  "Start with what shipped.",
                  "Read the actual change.",
                  "Keep the decision beside it.",
                ][stage]
              }
            </h3>
            <p>
              {
                [
                  "Upload a baseline and a candidate JSON document. No API calls or remote reference fetching happen behind the scenes.",
                  "Removed operations, required inputs and lost response guarantees are located and explained. Unsupported cases remain visible as review findings.",
                  "Mark a finding reviewed, keep a note and export Markdown. Severity stays intact, and the CLI can fail CI when breaking changes are detected.",
                ][stage]
              }
            </p>
            <code>
              {
                [
                  "node cli.mjs before.json after.json",
                  "GET /parcels / query:limit",
                  "node cli.mjs before.json after.json --markdown",
                ][stage]
              }
            </code>
          </div>
        </section>
      </main>
      <Footer config={config} />
      {docs && (
        <Dialog title="Compatibility coverage" onClose={() => setDocs(false)}>
          <p>
            These are structural checks, not a full proof that every client
            remains compatible.
          </p>
          <ul>
            {SUPPORTED_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <p>
            External references, composed schemas and changed constraints are
            surfaced for manual review. JSON only; OpenAPI 3.0 and 3.1.
          </p>
        </Dialog>
      )}
    </>
  );
}
function OperationContext({ record, finding }) {
  const [open, setOpen] = useState(false);
  const match = finding.location.match(
    /^(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD|TRACE) (\S+)/i,
  );
  if (!match) return null;
  const method = match[1].toLowerCase(),
    path = match[2];
  return (
    <div className="operation-context">
      <button aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? "Hide operation context" : "View operation context"}
      </button>
      {open && (
        <>
          <h4>
            Baseline / {match[1]} {path}
          </h4>
          <CodeBlock
            value={
              (typeof record.before === "string"
                ? JSON.parse(record.before)
                : record.before
              ).paths?.[path]?.[method] ?? {
                message: "Operation absent from baseline",
              }
            }
          />
          <h4>
            Candidate / {match[1]} {path}
          </h4>
          <CodeBlock
            value={
              (typeof record.after === "string"
                ? JSON.parse(record.after)
                : record.after
              ).paths?.[path]?.[method] ?? {
                message: "Operation absent from candidate",
              }
            }
          />
        </>
      )}
    </div>
  );
}
function Workspace({ ws }) {
  const [selected, setSelected] = useState(null),
    [findingId, setFindingId] = useState(null),
    [filter, setFilter] = useState("all"),
    [view, setView] = useState("findings"),
    [modal, setModal] = useState(null);
  const record = ws.records.find((r) => r.id === selected) || ws.records[0],
    rows =
      record?.report.findings.filter(
        (f) => filter === "all" || f.severity === filter,
      ) || [],
    finding =
      record?.report.findings.find((f) => f.id === findingId) || rows[0];
  return (
    <div className="lens-app">
      <header className="lens-top">
        <Brand config={config} />
        <span>
          {ws.account.demo
            ? "Sample release review"
            : "Private contract workspace"}
        </span>
        <Profile ws={ws} config={config} />
      </header>
      <main id="main" className="lens-workbench">
        <aside className="comparison-history">
          <div>
            <h1>Comparisons</h1>
            <button className="primary" onClick={() => setModal("new")}>
              New comparison
            </button>
          </div>
          {ws.records.map((r) => (
            <button
              key={r.id}
              className={record?.id === r.id ? "chosen" : ""}
              onClick={() => {
                setSelected(r.id);
                setFindingId(null);
                setView("findings");
              }}
            >
              <strong>{r.title}</strong>
              <span>
                {r.report.baseline.version} / {r.report.candidate.version}
              </span>
              <small>
                {r.report.counts.breaking} breaking · {date(r.updatedAt)}
              </small>
            </button>
          ))}
        </aside>
        <section className="comparison-canvas">
          {!record ? (
            <Empty
              title="The next release starts with a baseline"
              onAction={() => setModal("new")}
              label="Compare two contracts"
            >
              Load the OpenAPI JSON that shipped and the version you want to
              ship.
            </Empty>
          ) : (
            <>
              <div className="comparison-title">
                <div>
                  <h2>{record.title}</h2>
                  <p>
                    {record.report.baseline.version} to{" "}
                    {record.report.candidate.version} ·{" "}
                    {record.report.comparedOperations} matched operations
                    checked
                  </p>
                </div>
                <button onClick={() => setModal("rerun")}>
                  Update candidate
                </button>
              </div>
              <div className="lens-counts">
                <div>
                  <strong>{record.report.counts.breaking}</strong>
                  <span>breaking findings</span>
                </div>
                <div>
                  <strong>{record.report.counts.review}</strong>
                  <span>need manual review</span>
                </div>
                <div>
                  <strong>{record.reviewed.length}</strong>
                  <span>findings reviewed</span>
                </div>
                <button
                  onClick={() => {
                    download(
                      reportMarkdown(record.report),
                      "contractlens-report.md",
                      "text/markdown",
                    );
                    ws.setNotice("Markdown report downloaded.");
                  }}
                >
                  Export Markdown
                </button>
              </div>
              <nav className="lens-tabs" aria-label="Comparison views">
                <button
                  aria-current={view === "findings" ? "page" : undefined}
                  onClick={() => setView("findings")}
                >
                  Findings
                </button>
                <button
                  aria-current={view === "source" ? "page" : undefined}
                  onClick={() => setView("source")}
                >
                  Source documents
                </button>
                <button onClick={() => setModal("note")}>Review note</button>
                <button onClick={() => ws.exportData()}>Export summary</button>
              </nav>
              {view === "source" ? (
                <div className="source-pair">
                  <JsonEditor
                    label="Baseline JSON"
                    readOnly
                    value={pretty(record.before)}
                  />
                  <JsonEditor
                    label="Candidate JSON"
                    readOnly
                    value={pretty(record.after)}
                  />
                </div>
              ) : (
                <>
                  <div className="findings-toolbar">
                    <h3>Detected changes</h3>
                    <Field label="Finding severity">
                      <select
                        value={filter}
                        onChange={(e) => {
                          setFilter(e.target.value);
                          setFindingId(null);
                        }}
                      >
                        <option value="all">All severities</option>
                        <option value="breaking">Breaking</option>
                        <option value="review">Manual review</option>
                        <option value="addition">Additions</option>
                      </select>
                    </Field>
                  </div>
                  <div className="findings-layout">
                    <div className="finding-list">
                      {rows.length ? (
                        rows.map((f) => (
                          <button
                            key={f.id}
                            className={finding?.id === f.id ? "selected" : ""}
                            onClick={() => setFindingId(f.id)}
                          >
                            <span className={"severity " + f.severity}>
                              {f.severity === "review"
                                ? "manual review"
                                : f.severity}
                            </span>
                            <strong>{f.rule.replaceAll("-", " ")}</strong>
                            <code>{f.location}</code>
                            <small>
                              {record.reviewed.includes(f.id)
                                ? "Reviewed"
                                : "Not reviewed"}
                            </small>
                          </button>
                        ))
                      ) : (
                        <Empty title="No findings in this view">
                          This means no matching rule findings were detected,
                          not a guarantee of full compatibility.
                        </Empty>
                      )}
                    </div>
                    <aside className="finding-detail">
                      {finding ? (
                        <>
                          <span className={"severity " + finding.severity}>
                            {finding.severity}
                          </span>
                          <h3>{finding.rule.replaceAll("-", " ")}</h3>
                          <code>{finding.location}</code>
                          <p>{finding.message}</p>
                          <OperationContext
                            key={finding.id}
                            record={record}
                            finding={finding}
                          />
                          <SavedCheck
                            key={record.id + finding.id}
                            checked={record.reviewed.includes(finding.id)}
                            disabled={ws.busy}
                            onSave={() =>
                              ws.act(record, "review", {
                                findingId: finding.id,
                              })
                            }
                            label="Mark this finding reviewed"
                          />
                          <p className="detail-note">
                            Reviewing a finding does not remove its severity or
                            change the CLI result.
                          </p>
                        </>
                      ) : (
                        <p>No finding selected.</p>
                      )}
                    </aside>
                  </div>
                </>
              )}
              <p className="coverage-note">{record.report.scope}</p>
              {record.note && (
                <div className="saved-review-note">
                  <h3>Review note</h3>
                  <p>{record.note}</p>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      {modal === "new" && (
        <CompareForm
          ws={ws}
          onClose={() => setModal(null)}
          onSaved={(r) => {
            setSelected(r.id);
            setFindingId(null);
            setModal(null);
            setFilter("all");
          }}
        />
      )}
      {modal === "rerun" && record && (
        <CompareForm
          ws={ws}
          existing={record}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            setFindingId(null);
          }}
        />
      )}
      {modal === "note" && record && (
        <NoteForm ws={ws} record={record} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
function CompareForm({ ws, existing, onClose, onSaved }) {
  const [title, setTitle] = useState(existing?.title || ""),
    [before, setBefore] = useState(existing ? pretty(existing.before) : ""),
    [after, setAfter] = useState(existing ? pretty(existing.after) : "");
  async function save(e) {
    e.preventDefault();
    let a, b;
    try {
      a = parseJSON(before, "Baseline");
      b = parseJSON(after, "Candidate");
    } catch (err) {
      ws.setError(err.message);
      return;
    }
    const r = existing
      ? await ws.act(existing, "rerun", { after: b })
      : await ws.create({ title, before: a, after: b });
    if (r) onSaved(r);
  }
  return (
    <Dialog
      title={
        existing ? "Update candidate contract" : "Compare OpenAPI contracts"
      }
      onClose={onClose}
      className="wide-dialog"
    >
      <form onSubmit={save}>
        {!existing && (
          <Field label="Comparison name">
            <input
              required
              maxLength="100"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
        )}
        <div className="source-pair">
          <JsonEditor
            label="Baseline JSON"
            value={before}
            readOnly={!!existing}
            onChange={setBefore}
            onError={ws.setError}
          />
          <JsonEditor
            label="Candidate JSON"
            value={after}
            onChange={setAfter}
            onError={ws.setError}
          />
        </div>
        <p className="field-help">
          OpenAPI 3.0/3.1 JSON. Each file up to 220 KB. External references are
          not fetched.
        </p>
        <div className="dialog-actions">
          <button
            type="button"
            onClick={() => {
              setBefore(pretty(example.before));
              setAfter(pretty(example.after));
              if (!title) setTitle("Parcel API comparison");
            }}
          >
            Load example files
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={ws.busy}>
            {ws.busy ? "Comparing…" : "Run comparison"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function NoteForm({ ws, record, onClose }) {
  const [note, setNote] = useState(record.note);
  return (
    <Dialog title="Keep a release-review note" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (await ws.act(record, "note", { note })) onClose();
        }}
      >
        <Field label="Review note">
          <textarea
            rows="6"
            maxLength="3000"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <div className="dialog-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={ws.busy}>
            Save note
          </button>
        </div>
      </form>
    </Dialog>
  );
}
createRoot(document.getElementById("root")).render(
  <Root config={config} landing={Landing}>
    {(ws) => <Workspace ws={ws} />}
  </Root>,
);
