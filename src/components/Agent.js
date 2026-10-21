import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Agent.css";

export default function Agent() {
  const navigate = useNavigate();

  // Form states
  const [question, setQuestion] = useState("");
  const [streamOverride, setStreamOverride] = useState("Science");
  const [languageOverride, setLanguageOverride] = useState("English");
  const [compilePdf, setCompilePdf] = useState(false);

  // UI states
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);

  const askAI = async () => {
    if (!question.trim()) return;

    setLoading(true);
    setAnswer(null);

    const primaryUrl = "https://dnyanaihelpme-teacher-agent.hf.space/api/v1/generate";
    const fallbackUrl = "https://dnyanaihelpme-teacher-agent.hf.space/generate";

    // Sending full payload compatibility keys
    const payload = {
      query: question,
      user_query: question,
      compile_pdf: compilePdf,
      should_pdf: compilePdf,
      language_override: languageOverride,
      medium_choice: languageOverride,
      stream_override: streamOverride,
      stream_choice: streamOverride,
    };

    try {
      let response = await fetch(primaryUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 404) {
        response = await fetch(fallbackUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = "An error occurred while fetching the response.";
        if (errorData.detail) {
          if (typeof errorData.detail === "string") {
            errorMessage = errorData.detail;
          } else if (Array.isArray(errorData.detail)) {
            errorMessage = errorData.detail
              .map((err) => `${err.loc?.join(".") || "field"}: ${err.msg}`)
              .join(" | ");
          } else {
            errorMessage = JSON.stringify(errorData.detail);
          }
        } else {
          errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log("Backend Response:", data);
      setAnswer(data);
    } catch (error) {
      console.error("API Error:", error);
      alert(`API Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Helper to construct secure PDF download URL from any backend key variant
  const getPdfUrl = () => {
    if (!answer) return null;
    const rawPath = answer.pdf_download_url || answer.pdf_filename || answer.pdffile;
    if (!rawPath) return null;

    if (rawPath.startsWith("http://") || rawPath.startsWith("https://")) {
      return rawPath;
    }
    
    // If it's a relative filename like "science_studynotes_xxx.pdf", route it through the download endpoint
    if (!rawPath.includes("/")) {
      return `https://dnyanaihelpme-teacher-agent.hf.space/api/v1/download/${rawPath}`;
    }

    const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    return `https://dnyanaihelpme-teacher-agent.hf.space${cleanPath}`;
  };

  // Helper to clean up raw text (removes '***' artifacts and formats nicely)
  const getCleanContent = () => {
    if (!answer) return "";
    const rawText = answer.markdown_content || answer.content || answer.output || "";
    if (typeof rawText !== "string") return JSON.stringify(rawText, null, 2);

    // Clean up unwanted '***' markdown artifacts while preserving bold/structure
    return rawText
      .replace(/\*\*\*/g, "")
      .replace(/EXT_LINK_PORTAL_TRIGGER/g, "Official Resources");
  };

  return (
    <>
      <nav className="terms-navbar">
        <div className="terms-nav-left">
          <button className="nav-back-btn" onClick={() => navigate("/")}>
            ← Back
          </button>
        </div>

        <div className="terms-nav-right">
          <button
            className="nav-contact-btn"
            onClick={() => navigate("/contact", { state: { openForm: true } })}
          >
            Contact Us
          </button>
        </div>
      </nav>

      <div className="education-agent-container">
        <div className="hero-section">
          <span className="agent-badge">Education Agent</span>
          <p>Empowering students with personalized learning guidance.</p>
        </div>

        <div className="query-card">
          <textarea
            rows="5"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask your question (e.g., Explain photosynthesis for class 9)..."
          />

          <div className="options-container">
            <div className="option-group">
              <label htmlFor="streamOverride"><strong>Stream:</strong></label>
              <select
                id="streamOverride"
                value={streamOverride}
                onChange={(e) => setStreamOverride(e.target.value)}
              >
                <option value="Science">Science</option>
                <option value="Commerce">Commerce</option>
                <option value="Arts">Arts</option>
              </select>
            </div>

            <div className="option-group">
              <label htmlFor="languageOverride"><strong>Medium:</strong></label>
              <select
                id="languageOverride"
                value={languageOverride}
                onChange={(e) => setLanguageOverride(e.target.value)}
              >
                <option value="English">English</option>
                <option value="Marathi">Marathi</option>
              </select>
            </div>

            <div className="option-group checkbox-group">
              <input
                type="checkbox"
                id="compilePdf"
                checked={compilePdf}
                onChange={(e) => setCompilePdf(e.target.checked)}
              />
              <label htmlFor="compilePdf"><strong>Generate PDF</strong></label>
            </div>
          </div>

          <button onClick={askAI} disabled={loading}>
            {loading ? "Generating..." : "Ask Education Agent"}
          </button>

          {loading && <p className="loading-text">Loading response from Agent...</p>}

          {answer && (
            <div className="response-card">
              {answer.variety && (
                <p>
                  <strong>Variety:</strong> {answer.variety}
                </p>
              )}

              {answer.grade_level && (
                <p>
                  <strong>Grade:</strong> {answer.grade_level}
                </p>
              )}

              {answer.subject && (
                <p>
                  <strong>Subject:</strong> {answer.subject}
                </p>
              )}

              {answer.board && (
                <p>
                  <strong>Board:</strong> {answer.board}
                </p>
              )}

              {getCleanContent() && (
                <div className="markdown-output">
                  {getCleanContent()}
                </div>
              )}

              {/* PDF Download Button (Visible whenever backend returns any PDF reference) */}
              {getPdfUrl() && (
                <a
                  href={getPdfUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="pdf-download-btn"
                >
                  📥 Download PDF
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}