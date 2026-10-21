import React, { useState } from "react";
import "./CounsellorWorkspaceLayout.css";

// Live Hugging Face Space FastAPI Backend Base URL
const API_BASE = "https://dnyanaihelpme-advanced-ai-counsellor.hf.space";

export default function CounsellorWorkspaceLayout() {
  const [candidateId, setCandidateId] = useState(`candidate-${Math.random().toString(36).substring(2, 10)}`);
  const [sessionId, setSessionId] = useState(`session-${Math.random().toString(36).substring(2, 12)}`);
  const [docType, setDocType] = useState("candidate_document");
  const [documentScope, setDocumentScope] = useState("candidate");
  const [inputPrompt, setInputPrompt] = useState("");
  
  // State for chat messages, trace logs, and upload status
  const [messages, setMessages] = useState([]);
  const [groupChatLog, setGroupChatLog] = useState([]);
  const [ragUploads, setRagUploads] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Helper function to map agent internal names to friendly labels
  const getAgentLabel = (name) => {
    const labels = {
      academic_agent: "📘 Knowledge & Learning Specialist",
      study_coach: "🗓️ Learning & Productivity Coach",
      exam_mentor: "📝 Exam & Assessment Mentor",
      career_advisor: "🧭 Career & Employment Advisor",
      college_advisor: "🏫 Education & College Advisor",
      admission_agent: "📄 Admission Specialist",
      wellbeing_agent: "💚 Wellbeing & Emotional Support Specialist",
      Supervisor: "🧠 Supervisor",
      Memory: "🗃️ Candidate Memory",
      User: "👤 User",
      Head_Counsellor: "💬 Head Counsellor",
    };
    return labels[name] || name?.replace(/_/g, " ").toUpperCase() || "Agent";
  };

  // ==========================================
  // RAG PDF UPLOAD HANDLER (/api/rag/upload)
  // ==========================================
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      alert("Only PDF files are currently supported.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("candidate_id", candidateId);
    formData.append("doc_type", docType);
    formData.append("scope", documentScope);

    setIsUploading(true);
    try {
      const response = await fetch(`${API_BASE}/api/rag/upload`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setRagUploads((prev) => [...prev, { filename: file.name, ...data }]);
        alert(`Successfully indexed document: ${file.name}`);
      } else {
        const errorText = await response.text();
        alert(`Document upload failed (${response.status}): ${errorText}`);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert(`Could not connect to server for upload: ${error.message}`);
    } finally {
      setIsUploading(false);
      e.target.value = null;
    }
  };

  // ==========================================
  // CHAT QUERY HANDLER (/api/chat)
  // ==========================================
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputPrompt.trim() || isLoading) return;

    const userQuery = inputPrompt.trim();
    setInputPrompt("");

    const updatedMessages = [...messages, { role: "user", content: userQuery }];
    setMessages(updatedMessages);
    setIsLoading(true);

    const payloadMessages = updatedMessages.map((msg) => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.content,
    }));

    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          messages: payloadMessages,
          candidate_id: candidateId,
          session_id: sessionId,
        }),
      });

      if (response.ok) {
        const data = await response.json();

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.response,
            selectedSpecialists: data.selected_specialists || [],
            memoryReused: data.memory_reused || false,
          },
        ]);

        if (data.group_chat_log) {
          setGroupChatLog(data.group_chat_log);
        }
      } else {
        const errorData = await response.text();
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Error (${response.status}): Unable to process request. Details: ${errorData}`,
          },
        ]);
      }
    } catch (error) {
      console.error("Chat API error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Network Error: Could not connect to multi-agent backend at ${API_BASE}.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset Session State
  const handleNewSession = () => {
    setMessages([]);
    setGroupChatLog([]);
    setRagUploads([]);
    setSessionId(`session-${Math.random().toString(36).substring(2, 12)}`);
  };

  return (
    <div className="cw-container">
      {/* LEFT SIDEBAR */}
      <aside className="cw-sidebar">
        <div className="cw-sidebar-brand">
          <div className="cw-brand-header">
            <span className="cw-brand-icon">💬</span>
            <h2>CounselAI</h2>
          </div>
          <p className="cw-brand-sub">
            Advanced multi-agent counselling workspace
          </p>
        </div>

        <hr className="cw-divider" />

        <div className="cw-sidebar-section">
          <label className="cw-section-title">Candidate session</label>
          <div className="cw-field-group">
            <div className="cw-label-row">
              <label>Candidate ID</label>
              <span className="cw-info-icon" title="Remote memory and uploaded documents are isolated using this ID.">
                ?
              </span>
            </div>
            <input
              type="text"
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value)}
              className="cw-input"
            />
          </div>
          <p className="cw-session-id-tag">Session ID: <code>{sessionId}</code></p>
        </div>

        <div className="cw-sidebar-section">
          <label className="cw-section-title">📚 RAG knowledge upload</label>

          <div className="cw-field-group">
            <div className="cw-label-row">
              <label>Upload candidate/context document</label>
              <span className="cw-info-icon" title="Upload PDF documents for RAG indexing">
                ?
              </span>
            </div>

            <div className="cw-file-upload-box">
              <label htmlFor="cw-file-input" className={`cw-upload-btn ${isUploading ? "disabled" : ""}`}>
                <span className="cw-upload-icon">{isUploading ? "⏳" : "📤"}</span>{" "}
                {isUploading ? "Indexing..." : "Upload PDF"}
              </label>
              <input
                id="cw-file-input"
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                disabled={isUploading}
                hidden
              />
              <span className="cw-file-hint">200MB per file • PDF</span>
            </div>
          </div>

          <div className="cw-field-group">
            <label>Document type</label>
            <div className="cw-select-wrapper">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="cw-select"
              >
                <option value="candidate_document">candidate_document</option>
                <option value="counselling_notes">counselling_notes</option>
                <option value="learning_notes">learning_notes</option>
                <option value="career_profile">career_profile</option>
                <option value="reference_material">reference_material</option>
                <option value="other">other</option>
              </select>
            </div>
          </div>

          {ragUploads.length > 0 && (
            <div className="cw-indexed-list">
              <label className="cw-indexed-title">Indexed this session:</label>
              {ragUploads.map((item, idx) => (
                <div key={idx} className="cw-indexed-item">
                  📄 {item.filename} ({item.chunks_indexed || 0} chunks)
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cw-sidebar-footer">
          <button className="cw-new-session-btn" onClick={handleNewSession}>
            <span>🗑️</span> New counselling session
          </button>
        </div>
      </aside>

      {/* RIGHT MAIN PANEL */}
      <main className="cw-main-content">
        <div className="cw-banner-card">
          <h1>Advanced AI Counsellor</h1>
          <p>
            A Head Counsellor works with a Supervisor, candidate-specific memory
            and a specialist agent panel. Specialists discuss relevant
            questions internally, resolve what they can from context, memory and
            RAG, and the Head Counsellor responds naturally or asks one focused
            clarification when needed.
          </p>
        </div>

        <div className="cw-panels-grid">
          {/* Left Column: Counselling Session */}
          <div className="cw-panel">
            <div className="cw-panel-title">
              <span>💬</span>
              <h3>Counselling session</h3>
            </div>

            <div className="cw-messages-area">
              {messages.map((msg, index) => (
                <div key={index} className={`cw-msg-wrapper ${msg.role}`}>
                  <div className={`cw-msg-bubble ${msg.role}`}>
                    {msg.content}
                  </div>
                  {msg.selectedSpecialists && msg.selectedSpecialists.length > 0 && (
                    <div className="cw-agent-badges">
                      {msg.selectedSpecialists.map((spec, sIdx) => (
                        <span key={sIdx} className="cw-agent-badge">
                          {getAgentLabel(spec)}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.memoryReused && (
                    <span className="cw-memory-tag">🧠 Candidate memory reused</span>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="cw-msg-bubble assistant loading">
                  <span className="cw-spinner">⏳</span> Consulting specialist agents...
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Agent Group Chat Trace */}
          <div className="cw-panel">
            <div className="cw-panel-title">
              <span>🧠</span>
              <h3>Agent group chat</h3>
            </div>
            <p className="cw-panel-subtitle">
              Developer trace of facts, unresolved questions, agent handoffs and
              sufficiency checks. Private chain-of-thought is not exposed.
            </p>

            <div className="cw-trace-container">
              {groupChatLog.length === 0 ? (
                <div className="cw-status-box"></div>
              ) : (
                groupChatLog.map((log, idx) => (
                  <div key={idx} className="cw-trace-card">
                    <div className="cw-trace-header">
                      <strong>
                        {getAgentLabel(log.sender || "Agent")}{" "}
                        {log.recipient ? `→ ${getAgentLabel(log.recipient)}` : ""}
                      </strong>
                    </div>
                    {log.query && <p className="cw-trace-query">Query: {log.query}</p>}
                    {log.rationale && <p className="cw-trace-rationale">{log.rationale}</p>}
                    {log.message && <p className="cw-trace-msg">"{log.message}"</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bottom Input Field Bar with Button INSIDE Input */}
        <div className="cw-chat-input-wrapper">
          <form onSubmit={handleSendMessage} className="cw-chat-form">
            <div className="cw-input-container">
              <input
                type="text"
                placeholder="What would you like help with?"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                className="cw-chat-input"
                disabled={isLoading}
              />
              <button
                type="submit"
                className="cw-send-btn"
                disabled={!inputPrompt.trim() || isLoading}
                aria-label="Send message"
              >
                {isLoading ? "..." : "↑"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}