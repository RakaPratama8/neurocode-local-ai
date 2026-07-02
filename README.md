# ⚡ NeuroCode AI Studio

[![Python Version](https://img.shields.io/badge/python-3.14%2B-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.139%2B-00a393.svg)](https://fastapi.tiangolo.com/)
[![Ollama Engine](https://img.shields.io/badge/Ollama-qwen2.5--coder:3b-8A2BE2.svg)](https://ollama.com/)
[![Frontend: Vanilla CSS/JS](https://img.shields.io/badge/Frontend-Vanilla%20CSS%2FJS-00F0FF.svg)](frontend/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> **Demystify any code snippet with 100% local, private AI.** An intelligent programming assistant and code explainer studio powered by a high-performance **FastAPI** backend, a cyberpunk glassmorphism web studio, and local **Ollama** (`qwen2.5-coder`) LLM inference.

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Why NeuroCode AI?](#-why-neurocode-ai)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Application](#running-the-application)
- [Usage Examples](#-usage-examples)
  - [1. Web Studio UI Workflow](#1-web-studio-ui-workflow)
  - [2. REST API with cURL](#2-rest-api-with-curl)
  - [3. REST API with Python](#3-rest-api-with-python)
- [Project Structure](#-project-structure)
- [Documentation & Support](#-documentation--support)
- [Contributing](#-contributing)
- [Maintainers & License](#-maintainers--license)

---

## 🔎 Overview

**NeuroCode AI Studio** bridges the gap between complex source code and human-readable explanations. Whether you are dealing with unfamiliar legacy code, debugging intricate regex or recursive algorithms, or learning a new programming language, NeuroCode analyzes your AST and syntax patterns to deliver crystal-clear explanations in simple English.

Unlike cloud-based coding assistants that require external API keys and transmit proprietary source code to third-party servers, NeuroCode operates entirely on your local machine using [Ollama](https://ollama.com/) and state-of-the-art open-source code models like `qwen2.5-coder:3b`.

---

## ✨ Key Features

- **🧠 AST & Syntax Breakdown**: Instantly decodes complex functions, SQL JOINs, list comprehensions, and async operations into plain English.
- **🎨 Dark Cyberpunk Glassmorphism Studio**: A visually stunning, responsive dual-column web interface built with zero external UI frameworks (pure Vanilla CSS & JS).
- **🛠️ Live API Inspector Console**: An interactive cyberpunk terminal console embedded directly in the UI to execute REST endpoints, inspect HTTP headers, and debug JSON payloads in real-time.
- **📜 Session Bookmarks History**: Save, review, and compare previous code explanations during your debugging sessions without losing context.
- **🔊 Native Text-to-Speech**: Listen to code explanations read aloud hands-free via native Web Speech API integration.
- **🔒 100% Offline & Private**: Your codebase never leaves your machine. Powered by local Ollama REST endpoints with zero latency telemetry.
- **⚡ Zero-CORS Setup**: Pre-configured with FastAPI CORS middleware and static file mounting for seamless local development and multi-origin dev server testing.

---

## 💡 Why NeuroCode AI?

| Feature | NeuroCode AI Studio | Traditional Cloud Assistants |
| :--- | :--- | :--- |
| **Data Privacy** | 🟢 **100% Local** (No data leaves your PC) | 🔴 Code transmitted to cloud vendors |
| **API Costs** | 🟢 **Free Forever** (No tokens or subscriptions) | 🔴 Paid tiers or token rate-limiting |
| **Frontend Architecture** | 🟢 **Lightweight Vanilla CSS/JS** (< 50 KB total) | 🔴 Heavy JavaScript bundle dependencies |
| **API Testability** | 🟢 **Built-in Live Inspector & Swagger UI** | 🟡 Requires external tools (Postman/cURL) |
| **Latency** | 🟢 **Ultra-fast local IPC** (~1–2s inference) | 🟡 Network latency dependent |

---

## 🚀 Getting Started

### Prerequisites

To run NeuroCode AI Studio locally, ensure you have the following installed on your system:

1. **Python 3.14+** (or Python 3.10+): Managed via `uv`, `pyenv`, or standard Python distributions.
2. **[uv](https://docs.astral.sh/uv/)** or **pip**: For blazing-fast dependency management.
3. **[Ollama](https://ollama.com/)**: Required for local LLM code inference.

Ensure Ollama is installed and pull the required code model:

```bash
# Start the Ollama service (if not running as a background daemon)
ollama serve

# Pull the lightweight Qwen 2.5 Coder model (3B parameters)
ollama pull qwen2.5-coder:3b
```

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/pjar-m11.git
   cd pjar-m11
   ```

2. **Install dependencies**:
   If you are using `uv` (recommended):
   ```bash
   uv sync
   ```
   Or using standard `pip` with a virtual environment:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   pip install -r pyproject.toml  # or pip install fastapi uvicorn requests pydantic
   ```

### Running the Application

Start the FastAPI development server with automatic reload enabled:

```bash
fastapi dev main.py
```

*Alternatively, using standard Uvicorn:*
```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Once started, your terminal will confirm:
```text
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Application startup complete.
```

---

## 💻 Usage Examples

### 1. Web Studio UI Workflow

1. Open your web browser and navigate to the mounted studio interface:
   👉 **`http://127.0.0.1:8000/ui`**
2. Check the top status bar to verify both **API Server** and **Bot Engine** show `🟢 Online / Ready`.
3. Select a preset snippet (e.g., *⚡ JS Async Fetch* or *🗄️ Complex JOIN Query*) or paste your custom code into the editor.
4. Click **"✨ Explain Code"** to watch the AST engine synthesize a structured breakdown in real-time.

### 2. REST API with cURL

You can interact with the backend programmatically without the web UI.

**Check Server Health (`GET /`):**
```bash
curl -X GET http://127.0.0.1:8000/
# Output: {"Hello":"World!","web_studio":"http://127.0.0.1:8000/ui"}
```

**Verify Ollama Bot Ping (`GET /bot`):**
```bash
curl -X GET http://127.0.0.1:8000/bot
# Output: {"message":"hello from bot"}
```

**Explain a Code Snippet (`POST /bot/code`):**
```bash
curl -X POST http://127.0.0.1:8000/bot/code \
  -H "Content-Type: application/json" \
  -d '{
    "code": "def factorial(n):\n    return 1 if n <= 1 else n * factorial(n - 1)"
  }'
```

### 3. REST API with Python

```python
import requests

API_URL = "http://127.0.0.1:8000/bot/code"

payload = {
    "code": """
    async function fetchUser(id) {
        const res = await fetch(`/api/v1/users/${id}`);
        return await res.json();
    }
    """
}

response = requests.post(API_URL, json=payload)
if response.status_code == 200:
    print("💡 AI Explanation:\n", response.json()["message"])
else:
    print("❌ Error:", response.status_code, response.text)
```

---

## 🗂️ Project Structure

```text
pjar-m11/
├── frontend/                  # Frontend Web Studio Architecture
│   ├── index.html             # Semantic studio layout & interactive cards
│   ├── style.css              # Vanilla CSS dark cyberpunk design system
│   └── script.js              # AST request logic, UI state & live terminal
├── main.py                    # FastAPI application, CORS & Ollama routes
├── pyproject.toml             # Project metadata and dependency definitions
├── uv.lock                    # Exact dependency lockfile for reproducible builds
├── README.md                  # Project documentation
└── .gitignore                 # Version control exclusions
```

---

## 📚 Documentation & Support

- **Interactive API Documentation (Swagger UI)**: Once the server is running, visit [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) to test endpoints directly from your browser.
- **Alternative API Schema (ReDoc)**: Visit [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc) for clean, linear API schema documentation.
- **Troubleshooting & FAQ**: For common setup hurdles (such as port collisions or Ollama GPU memory allocation), please consult our [Issue Tracker](https://github.com/your-username/pjar-m11/issues).
- **Ollama Documentation**: Learn more about configuring custom LLM parameters at the [Ollama Official Docs](https://github.com/ollama/ollama/tree/main/docs).

---

## 🤝 Contributing

We welcome contributions from developers of all skill levels! Whether you want to add new language presets to the UI, optimize FastAPI async request handlers, or refine the cyberpunk aesthetics, here is how you can help:

1. **Fork the repository** on GitHub.
2. **Create a feature branch**:
   ```bash
   git checkout -b feature/amazing-new-preset
   ```
3. **Commit your changes**:
   ```bash
   git commit -m "feat: add Rust pattern matching sample snippet"
   ```
4. **Push to your branch**:
   ```bash
   git push origin feature/amazing-new-preset
   ```
5. **Open a Pull Request** against the `main` branch.

Please ensure your code follows standard PEP 8 formatting for Python and maintains the zero-dependency Vanilla CSS/JS philosophy for the frontend. For detailed development workflows, see our [CONTRIBUTING.md](CONTRIBUTING.md) guide.

---

## 👥 Maintainers & License

### Maintainers
- **Raka & Core Development Team** — *Initial Architect & Lead Engineer* — [@your-profile](https://github.com/)

### License
This project is open-source and licensed under the **MIT License**. See the [LICENSE](LICENSE) file for complete terms and copyright information.

---
<p align="center">
  Built with ❤️ using <strong>FastAPI</strong>, <strong>Vanilla CSS</strong>, and <strong>Ollama</strong>.
</p>
