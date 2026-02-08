import { useEffect, useRef, useState } from "react";

import "./popup.css";

import type { AuthStatus, GenerateResult, ProfileCompleteness } from "~lib/api";
import {
  checkAuthStatus,
  checkProfileCompleteness,
  getDownloadUrl,
  getJobDetailUrl,
  getLoginUrl,
  getSettingsUrl,
  getUploadCvUrl,
} from "~lib/api";

const API_BASE = "http://localhost:3000";

interface PageData {
  url: string;
  pageTitle: string;
  extractedText: string;
  isJobPage: boolean;
}

type View =
  | { type: "init" }
  | { type: "not-logged-in" }
  | { type: "no-cv" }
  | { type: "no-job"; pageData: PageData }
  | { type: "job-ready"; pageData: PageData }
  | { type: "generating" }
  | { type: "result"; result: GenerateResult }
  | { type: "error"; message: string }
  | { type: "preview"; text: string };

function Popup() {
  const [view, setView] = useState<View>({ type: "init" });
  const [copied, setCopied] = useState(false);
  const [plan, setPlan] = useState<"FREE" | "STANDARD" | "PREMIUM">("FREE");
  const [completeness, setCompleteness] = useState<ProfileCompleteness | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pageDataRef = useRef<PageData | null>(null);

  useEffect(() => {
    initialize();
  }, []);

  async function initialize() {
    try {
      // 1. Check auth status
      const status: AuthStatus = await checkAuthStatus();

      if (!status.authenticated) {
        setView({ type: "not-logged-in" });
        return;
      }

      if (status.plan) {
        setPlan(status.plan);
      }

      if (!status.hasReferenceCv) {
        setView({ type: "no-cv" });
        return;
      }

      // Check profile completeness (non-blocking)
      try {
        const comp = await checkProfileCompleteness();
        setCompleteness(comp);
      } catch {
        // Non-critical
      }

      // 2. Get active tab
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (
        !tab?.id ||
        !tab.url ||
        tab.url.startsWith("chrome://") ||
        tab.url.startsWith("chrome-extension://") ||
        tab.url.startsWith("about:")
      ) {
        setView({
          type: "no-job",
          pageData: {
            url: tab?.url || "",
            pageTitle: tab?.title || "",
            extractedText: "",
            isJobPage: false,
          },
        });
        return;
      }

      // 3. Query content script for page detection + extraction
      try {
        const response: PageData = await chrome.tabs.sendMessage(tab.id, {
          type: "DETECT_AND_EXTRACT",
        });
        pageDataRef.current = response;

        if (response.isJobPage) {
          setView({ type: "job-ready", pageData: response });
        } else {
          setView({ type: "no-job", pageData: response });
        }
      } catch {
        setView({
          type: "error",
          message:
            "Could not connect to the page. Please refresh and try again.",
        });
      }
    } catch (err) {
      setView({
        type: "error",
        message: err instanceof Error ? err.message : "Something went wrong",
      });
    }
  }

  async function handleGenerate() {
    const data = pageDataRef.current;
    if (!data) return;

    setView({ type: "generating" });
    abortRef.current = new AbortController();

    try {
      const res = await fetch(`${API_BASE}/api/cv/generate`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: data.url,
          pageTitle: data.pageTitle,
          jobText: data.extractedText,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error || "Generation failed");
      }

      const result: GenerateResult = await res.json();
      setView({ type: "result", result });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // User cancelled — restore previous view
        if (pageDataRef.current) {
          const pd = pageDataRef.current;
          setView(
            pd.isJobPage
              ? { type: "job-ready", pageData: pd }
              : { type: "no-job", pageData: pd },
          );
        }
        return;
      }
      setView({
        type: "error",
        message: err instanceof Error ? err.message : "Generation failed",
      });
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
  }

  function openTab(url: string) {
    chrome.tabs.create({ url });
  }

  function handleCopySummary(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function goBack() {
    const pd = pageDataRef.current;
    if (pd) {
      setView(
        pd.isJobPage
          ? { type: "job-ready", pageData: pd }
          : { type: "no-job", pageData: pd },
      );
    } else {
      initialize();
    }
  }

  function getScoreClass(score: number): string {
    if (score >= 70) return "score-high";
    if (score >= 40) return "score-medium";
    return "score-low";
  }

  return (
    <div className="popup">
      <div className="header">
        <div className="logo">AG</div>
        <h1>Application Genie</h1>
      </div>

      {/* State: Loading */}
      {view.type === "init" && (
        <div className="center">
          <div className="spinner" />
          <p className="message">Loading...</p>
        </div>
      )}

      {/* State 1: Not logged in */}
      {view.type === "not-logged-in" && (
        <div className="content">
          <div className="state-icon">&#128274;</div>
          <h2>Login Required</h2>
          <p className="message">
            Sign in to Application Genie to get started.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => openTab(getLoginUrl())}
          >
            Open Web App to Login
          </button>
        </div>
      )}

      {/* State 2: No reference CV */}
      {view.type === "no-cv" && (
        <div className="content">
          <div className="state-icon">&#128196;</div>
          <h2>Upload Your CV</h2>
          <p className="message">
            Upload a reference CV to start generating tailored applications.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => openTab(getUploadCvUrl())}
          >
            Upload Reference CV
          </button>
        </div>
      )}

      {/* State 3: Non-job page */}
      {view.type === "no-job" && (
        <div className="content">
          <div className="state-icon">&#128269;</div>
          <h2>No Job Detected</h2>
          <p className="message">This page doesn't look like a job posting.</p>
          {view.pageData.extractedText ? (
            <>
              <button className="btn btn-primary" onClick={handleGenerate}>
                Generate Anyway
              </button>
              <button
                className="btn btn-secondary"
                onClick={() =>
                  setView({
                    type: "preview",
                    text: view.pageData.extractedText,
                  })
                }
              >
                Preview Extracted Text
              </button>
            </>
          ) : (
            <p className="message-sub">
              Navigate to a job posting page and try again.
            </p>
          )}
        </div>
      )}

      {/* State 4: Job page ready */}
      {view.type === "job-ready" && (
        <div className="content">
          <div className="state-icon">&#9989;</div>
          <h2>Job Detected</h2>
          {view.pageData.pageTitle && (
            <p className="page-info" title={view.pageData.pageTitle}>
              {view.pageData.pageTitle}
            </p>
          )}
          <p className="page-url" title={view.pageData.url}>
            {(() => {
              try {
                return new URL(view.pageData.url).hostname;
              } catch {
                return view.pageData.url;
              }
            })()}
          </p>

          {/* Profile completeness warning */}
          {completeness && !completeness.isComplete && (
            <div className="warning-banner">
              <p>Your profile is incomplete. CVs will be generated without full contact info.</p>
              <button
                className="btn-link"
                onClick={() => openTab(getSettingsUrl())}
              >
                Open Settings
              </button>
            </div>
          )}

          {/* Guidance note for paid plans */}
          {(plan === "STANDARD" || plan === "PREMIUM") && (
            <div className="guidance-note">
              Your guidance preferences will be applied to this generation.
            </div>
          )}

          <button className="btn btn-primary" onClick={handleGenerate}>
            Generate Tailored CV
          </button>
          <button
            className="btn btn-secondary"
            onClick={() =>
              setView({ type: "preview", text: view.pageData.extractedText })
            }
          >
            Preview Extracted Text
          </button>
        </div>
      )}

      {/* State 5: Generating */}
      {view.type === "generating" && (
        <div className="center">
          <div className="spinner" />
          <p className="message">Generating your tailored CV...</p>
          <p className="message-sub">This may take 15–30 seconds</p>
          <button className="btn btn-cancel" onClick={handleCancel}>
            Cancel
          </button>
        </div>
      )}

      {/* State 6: Result */}
      {view.type === "result" && (
        <div className="content">
          {view.result.summary ? (
            <div className="result-card">
              <div className="result-header">
                <span
                  className={`score-badge ${getScoreClass(view.result.summary.matchScore)}`}
                >
                  {view.result.summary.matchScore}/100
                </span>
                {view.result.summary.fitScore != null && (
                  <span className="fit-badge">
                    Fit: {view.result.summary.fitScore}/10
                  </span>
                )}
                {view.result.cached && (
                  <span className="cached-badge">Cached</span>
                )}
              </div>
              <p className="role-title">
                {view.result.summary.targetRoleTitle}
              </p>

              {/* Strengths & Gaps */}
              {(view.result.summary.strengths?.length || view.result.summary.gaps?.length) ? (
                <div className="fit-details">
                  {view.result.summary.strengths && view.result.summary.strengths.length > 0 && (
                    <div className="fit-section">
                      <span className="fit-label fit-label-strengths">Strengths</span>
                      <ul className="fit-list">
                        {view.result.summary.strengths.map((s: string, i: number) => (
                          <li key={i} className="fit-item fit-item-strength">+ {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {view.result.summary.gaps && view.result.summary.gaps.length > 0 && (
                    <div className="fit-section">
                      <span className="fit-label fit-label-gaps">Gaps</span>
                      <ul className="fit-list">
                        {view.result.summary.gaps.map((g: string, i: number) => (
                          <li key={i} className="fit-item fit-item-gap">- {g}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : null}

              {view.result.summary.notesForUser.length > 0 && (
                <ul className="notes">
                  {view.result.summary.notesForUser.map((note: string, i: number) => (
                    <li key={i}>{note}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="result-card">
              <p className="role-title">CV Generated Successfully</p>
              {view.result.cached && (
                <span className="cached-badge">Cached result</span>
              )}
            </div>
          )}

          <div className="actions">
            <button
              className="btn btn-primary"
              onClick={() => openTab(getJobDetailUrl(view.result.jobRecordId))}
            >
              Open Report
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => openTab(getDownloadUrl(view.result.generatedCvId))}
            >
              Download PDF
            </button>
          </div>
          {view.result.summary && (
            <button
              className="btn btn-tertiary"
              onClick={() => handleCopySummary(view.result.summary!.summary)}
            >
              {copied ? "Copied!" : "Copy Summary"}
            </button>
          )}
        </div>
      )}

      {/* Error state */}
      {view.type === "error" && (
        <div className="content">
          <div className="state-icon">&#9888;&#65039;</div>
          <div className="error-box">{view.message}</div>
          <button className="btn btn-primary" onClick={initialize}>
            Retry
          </button>
        </div>
      )}

      {/* Preview extracted text */}
      {view.type === "preview" && (
        <div className="content">
          <h2>Extracted Text</h2>
          <textarea className="preview-text" readOnly value={view.text} />
          <button className="btn btn-secondary" onClick={goBack}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}

export default Popup;
