import React, { useState } from "react";
import "./AIAccelerator.css";
import { useNavigate } from "react-router-dom";
import { askQuestion, uploadDocuments } from "./services/api";

function AIAAccelerator() {
  const navigate = useNavigate();

  // Settings
  const [embeddingModel, setEmbeddingModel] = useState("all-MiniLM-L6-v2");
  const [chunkStrategy, setChunkStrategy] = useState("Recursive");
  const [retrievalStrategy, setRetrievalStrategy] = useState("Hybrid Search");
  const [topK, setTopK] = useState(5);
  const [scoreThreshold, setScoreThreshold] = useState(0.5);

  // PDF State
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [indexed, setIndexed] = useState(false);

  // Chat State
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [asking, setAsking] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) {
      setFile(null);
      setUploadMessage("");
      setIndexed(false);
      return;
    }

    const isPDF =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");

    if (!isPDF) {
      alert("Please select a PDF file.");
      e.target.value = "";
      setFile(null);
      setIndexed(false);
      return;
    }

    const maxSize = 20 * 1024 * 1024; // 20 MB
    if (selectedFile.size > maxSize) {
      alert("File size must be less than 20 MB.");
      e.target.value = "";
      setFile(null);
      setIndexed(false);
      return;
    }

    setFile(selectedFile);
    setUploadMessage("");
    setIndexed(false);
  };

  // UPLOAD / INDEX PDF -> POST /upload
  const handleIndexPDF = async () => {
    if (!file) {
      alert("Please select a PDF file first.");
      return;
    }

    setUploading(true);
    setUploadMessage("");
    setIndexed(false);

    try {
      const result = await uploadDocuments([file], chunkStrategy, embeddingModel);

      let successMessage = "PDF indexed successfully.";
      if (typeof result === "string") {
        successMessage = result;
      } else if (result?.message) {
        successMessage = result.message;
      }

      setUploadMessage(successMessage);
      setIndexed(true);
      setMessages([]);
      alert(successMessage);
    } catch (error) {
      console.error("Upload API Error:", error);
      let errorMessage = error?.message || "Unknown upload error.";
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        errorMessage = "Cannot connect to the document service.";
      }
      setUploadMessage(`Upload failed: ${errorMessage}`);
      setIndexed(false);
    } finally {
      setUploading(false);
    }
  };

  const getRetrievalMethod = () => {
    switch (retrievalStrategy) {
      case "Similarity":
        return "Similarity";
      case "Multi Query":
        return "Multi Query";
      case "Vector Search":
        return "Vector Search";
      case "Hybrid Search":
        return "Hybrid Search";
      default:
        return "Similarity";
    }
  };

  // ASK QUESTION -> POST /ask
  const handleAskAI = async () => {
    if (!question.trim()) {
      alert("Please enter your question.");
      return;
    }

    const userQuestion = question.trim();

    if (!indexed) {
      alert("Please upload and index a PDF before asking questions.");
      return;
    }

    setMessages((prev) => [...prev, { type: "user", text: userQuestion }]);
    setQuestion("");
    setAsking(true);

    try {
      const retrievalMethod = getRetrievalMethod();

      const requestBody = {
        question: userQuestion,
        retrieval_method: retrievalMethod,
        embedding_model: embeddingModel,
        top_k: Number(topK),
        score_threshold: Number(scoreThreshold),
        semantic_weight: 0.7,
        keyword_weight: 0.3,
        reranker_model: "None",
      };

      const result = await askQuestion(requestBody);

      let botResponse = "";
      if (typeof result === "string") {
        botResponse = result;
      } else if (result?.answer) {
        botResponse = result.answer;
      } else if (result?.response) {
        botResponse = result.response;
      } else if (result?.message) {
        botResponse = result.message;
      } else if (result?.result) {
        botResponse = result.result;
      } else {
        botResponse = JSON.stringify(result, null, 2);
      }

      setMessages((prev) => [...prev, { type: "bot", text: botResponse }]);
    } catch (error) {
      console.error("Ask API Error:", error);
      let errorMessage = error?.message || "Unknown error occurred.";
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        errorMessage = "Cannot connect to the document service.";
      }
      setMessages((prev) => [...prev, { type: "bot", text: `❌ ${errorMessage}` }]);
    } finally {
      setAsking(false);
    }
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

      <div className="container">
        <div className="header">
          <h1 className="main-title">📚 AI Accelerator</h1>
          <p className="subtitle">Ask Questions From Your Documents</p>
        </div>

        <div className="main-grid">
          {/* SETTINGS SIDEBAR */}
          <div className="settings-card">
            <h4>⚙️ Settings</h4>
            <hr />

            <div className="form-group">
              <label className="form-label">Embedding Model</label>
              <select
                className="form-select"
                value={embeddingModel}
                onChange={(e) => setEmbeddingModel(e.target.value)}
                disabled={uploading || asking}
              >
                <option value="all-MiniLM-L6-v2">all-MiniLM-L6-v2</option>
                <option value="bge-small-en-v1.5">bge-small-en-v1.5</option>
                <option value="bge-base-en-v1.5">bge-base-en-v1.5</option>
                <option value="multi-qa-MiniLM-L6-cos-v1">multi-qa-MiniLM-L6-cos-v1</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Chunk Strategy</label>
              <select
                className="form-select"
                value={chunkStrategy}
                onChange={(e) => setChunkStrategy(e.target.value)}
                disabled={uploading || asking}
              >
                <option value="Recursive">Recursive</option>
                <option value="Fixed">Fixed</option>
                <option value="Page">Page</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Retrieval Strategy</label>
              <select
                className="form-select"
                value={retrievalStrategy}
                onChange={(e) => setRetrievalStrategy(e.target.value)}
                disabled={asking}
              >
                <option value="Similarity">Similarity</option>
                <option value="Multi Query">Multi Query</option>
                <option value="Vector Search">Vector Search</option>
                <option value="Hybrid Search">Hybrid Search</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Top K</label>
              <input
                type="range"
                min="1"
                max="20"
                value={topK}
                disabled={asking}
                onChange={(e) => setTopK(Number(e.target.value))}
              />
              <div className="range-value">
                <span>1</span>
                <strong>{topK}</strong>
                <span>20</span>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Score Threshold</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={scoreThreshold}
                disabled={asking}
                onChange={(e) => setScoreThreshold(Number(e.target.value))}
              />
              <div className="range-value">
                <span>0</span>
                <strong>{scoreThreshold.toFixed(2)}</strong>
                <span>1</span>
              </div>
            </div>

            <hr />

            <div className="system-info">
              <h6>System Info</h6>
              <p><strong>LLM:</strong> Groq</p>
              <p><strong>Vector DB:</strong> ChromaDB</p>
              <p><strong>Backend:</strong> FastAPI</p>
              <p>
                <strong>Status:</strong>{" "}
                <span style={{ color: indexed ? "#16a34a" : "#6b7280" }}>
                  {indexed ? "PDF Indexed" : "Waiting for PDF"}
                </span>
              </p>
            </div>
          </div>

          {/* MAIN AREA */}
          <div>
            <div className="upload-card">
              <h4>📄 Upload PDF</h4>
              <input
                type="file"
                className="form-control"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                disabled={uploading}
              />

              {file && (
                <p style={{ marginTop: "10px", color: "#16a34a", fontSize: "14px" }}>
                  Selected: <strong>{file.name}</strong>
                </p>
              )}

              {uploadMessage && (
                <p
                  style={{
                    marginTop: "10px",
                    color: uploadMessage.toLowerCase().includes("failed")
                      ? "#dc2626"
                      : "#2563eb",
                    fontSize: "14px",
                    whiteSpace: "pre-line",
                  }}
                >
                  {uploadMessage}
                </p>
              )}

              <button
                className="btn btn-primary"
                onClick={handleIndexPDF}
                disabled={uploading || !file}
              >
                {uploading ? "⏳ Indexing..." : "🚀 Index PDF"}
              </button>
            </div>

            <div className="metrics-grid">
              <div className="metric-card">
                <h6>Embedding</h6>
                <h5>{embeddingModel}</h5>
              </div>
              <div className="metric-card">
                <h6>Chunking</h6>
                <h5>{chunkStrategy}</h5>
              </div>
              <div className="metric-card">
                <h6>Retrieval</h6>
                <h5>{retrievalStrategy}</h5>
              </div>
              <div className="metric-card">
                <h6>Top K</h6>
                <h5>{topK}</h5>
              </div>
            </div>

            <div className="chat-container">
              <div className="chat-header">🤖 AI Chat</div>

              <div className="chat-body">
                {messages.length === 0 ? (
                  <div className="empty-chat">
                    <div>
                      <div style={{ fontSize: "35px" }}>💬</div>
                      <p>
                        {indexed
                          ? "Ask anything about your PDF..."
                          : "Upload and index a PDF to start chatting."}
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((message, index) => (
                    <div
                      key={index}
                      className={`message ${
                        message.type === "user" ? "user-message" : "bot-message"
                      }`}
                    >
                      {message.text}
                    </div>
                  ))
                )}

                {asking && (
                  <div className="message bot-message">🤖 Thinking...</div>
                )}
              </div>

              <div className="chat-footer">
                <textarea
                  className="form-control chat-textarea"
                  rows="2"
                  placeholder={
                    !indexed
                      ? "Please upload and index a PDF first..."
                      : asking
                      ? "AI is generating answer..."
                      : "Ask anything about your PDF..."
                  }
                  value={question}
                  disabled={asking || !indexed}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (!asking && indexed && question.trim()) {
                        handleAskAI();
                      }
                    }
                  }}
                />

                <button
                  className="btn btn-success ask-button"
                  onClick={handleAskAI}
                  disabled={asking || !indexed || !question.trim()}
                >
                  {asking ? "⏳ Asking..." : "🤖 Ask AI"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default AIAAccelerator;