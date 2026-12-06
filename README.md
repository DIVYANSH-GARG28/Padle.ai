<div align="center">

# padhle.ai

**Interactive PDF Retrieval-Augmented Generation (RAG) Web Application**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![WebGL2](https://img.shields.io/badge/WebGL2-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![n8n](https://img.shields.io/badge/n8n-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)](https://n8n.io/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com/)

Upload any PDF, index it into a vector store, and ask questions in real time with verbatim source references — wrapped in a zero-build, hardware-accelerated WebGL2 interface.

🔗 **Live Demo (Demo Purpose):** [https://padle-ai.vercel.app/](https://padle-ai.vercel.app/)  
*(Note: The n8n automation backend might not work when the self-hosted server is offline.)*

</div>

---

## 📸 Preview

### Hero Section
<p align="center">
  <img src="./assets/hero-preview.svg" alt="padhle.ai Hero Section" width="100%" />
</p>

### Upload &amp; RAG Workspace
<p align="center">
  <img src="./assets/workspace-live.png" alt="padhle.ai Upload &amp; RAG Workspace" width="100%" />
</p>

### Live RAG Q&amp;A + Auto-Highlighted PDF Viewer
<p align="center">
  <img src="./assets/rag-workspace-live.jpg" alt="padhle.ai Live RAG Q&amp;A with ThoughtLine and Auto-Highlighted PDF Viewer" width="100%" />
</p>

### n8n RAG Workflow
<p align="center">
  <img src="./assets/n8n-workflow.jpg" alt="padhle.ai n8n RAG Workflow" width="100%" />
</p>

---

## ✨ Features

- **Zero-Build Frontend**: Pure HTML, CSS, and Vanilla JavaScript — runs directly in any modern browser with no Node/bundler setup required.
- **Physics-Driven Light / Dark Mode**: A custom SVG pendant lamp in the top-right corner with a **manual pull-rope** featuring damped spring-pendulum physics that switches the entire site and all WebGL shaders between Light and Dark Mode.
- **Drag & Drop PDF Indexing**: Upload documents (`PDF`, `PNG`, `JPG`) directly to an n8n `POST` webhook (`FormData`) from a sleek horizontal upload bar, with an upload-before-query guard.
- **Embedded PDF.js Viewer & Auto-Highlighting**: Side-by-side scrollable PDF preview (`03 • Document Viewer`) that automatically highlights the best-matching source cluster in yellow and scrolls it into view when a RAG answer arrives.
- **Live RAG Q&A Dialog (`PromptBar` + `ThoughtLine`)**:
  - **PromptBar**: Auto-growing textarea, `+` quick actions, `/` slash commands (`/summarize`, `/explain`, `/key-points`, `/quiz`), and an Effort toggle (`Max` triggers drifting sparks).
  - **ThoughtLine**: Live shimmering `Thinking…` timer (`0.0s`) with collapsible trace steps that settle into `Thought for X.Xs`.
- **Interactive WebGL2 & Canvas Visuals** (adapted from React Bits to Vanilla JS):
  - **Hero**: `GradientASCII` horizon + `ParticleText` (`padhle.ai`) + `Crosshair` target-locking cursor.
  - **Navigation**: `GooeyNav` floating pill bar with metaball droplet transitions.
  - **Workspace**: `WebThreads` background + `ElectricBorder` (WebGL2) around glass panels + `StarBorder` on action buttons.
  - **Footer**: `GradientWaves` raymarched 3D waves.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Frontend ["Frontend (index.html)"]
        A["Upload Form\n(Name, Email, PDF)"]
        B["Ask AI Dialog\n(Query Input)"]
    end

    subgraph n8n ["n8n Cloud Workflow"]
        W1["Upload PDF Webhook\n(POST)"]
        L["Default Data Loader\n+ Text Splitter"]
        E1["Embeddings Google Gemini\n(text-embedding-001)"]
        VS1[("Simple Vector Store\n(Insert)")]
        R1["Respond Upload"]

        W2["RAG Query Webhook\n(POST)"]
        AG["AI Agent\n(Gemini 2.5 Flash)"]
        VT["Vector Store Tool\n(Retrieve Top-K)"]
        R2["Respond Query"]
    end

    A -->|"multipart/form-data"| W1 --> VS1
    L --> VS1
    E1 --> VS1
    VS1 --> R1 -->|"Indexed Confirmation"| A

    B -->|"JSON { query }"| W2 --> AG
    AG <--> VT <--> VS1
    AG --> R2 -->|"Formatted Answer + References"| B
```

> [!NOTE]
> **Upcoming Scalability Update**: Currently powered by **Gemini 2.5 Flash** + **`text-embedding-001`** on n8n `Simple Vector Store`. Next up, **Qdrant** (with per-user session/namespace isolation) and additional queue/worker tools will be integrated to scale smoothly for 100+ concurrent users.

---

## 📁 Project Structure

| File | Purpose |
| :--- | :--- |
| `index.html` | Main single-page application: Hero, Upload + Ask AI workspace, Footer, Light/Dark physics rope, and n8n webhook integration. |
| `GradientASCII.js` / `.css` | WebGL2 ASCII-art gradient horizon background for the hero section. |
| `ParticleText.js` | Interactive canvas particle text renderer for `padhle.ai` with gather intro, pointer repulsion, and click burst. |
| `Crosshair.js` | Canvas crosshair overlay with coordinate tags, click pulses, and target-lock brackets. |
| `GooeyNav.js` / `.css` | Fixed floating navigation bar with WebGL2 metaball droplet transitions. |
| `WebThreads.js` / `.css` | WebGL2 weaving-threads background for the workspace section with hover focus and click surges. |
| `GradientWaves.js` / `.css` | WebGL2 raymarched 3D wave background for the footer. |
| `padhle-ai-n8n-workflow.json` | Ready-to-import n8n workflow containing both webhooks, vector store indexing, and Gemini AI Agent. |

---

## 🚀 Setup & Usage

### 1. Import the n8n Workflow
1. Open your n8n workspace and go to **Workflows → Import from File**.
2. Select `padhle-ai-n8n-workflow.json`.
3. Add your free **Google Gemini (PaLM) API** key (from [Google AI Studio](https://aistudio.google.com/apikey)) to:
   - `Google Gemini Chat Model`
   - `Google Gemini Chat Model (Tool)`
   - `Embeddings Google Gemini (Index)`
   - `Embeddings Google Gemini (Query)`
4. **Save** and **Activate** the workflow.

### 2. Connect Your Webhook URLs
In `index.html`, update the two production webhook URLs to match your n8n instance:

```javascript
const N8N_UPLOAD_WEBHOOK_URL = 'https://your-instance.app.n8n.cloud/webhook/<upload-id>';
const N8N_QUERY_WEBHOOK_URL = 'https://your-instance.app.n8n.cloud/webhook/<query-id>';
```

### 3. Run Locally
Open `index.html` directly in any modern browser (Chrome, Edge, Firefox) or serve it with any static server:

```bash
npx serve .
```

---

## 👤 Author & Support

**Divyansh Garg**
- 📧 Email: [divyansh2282006@gmail.com](mailto:divyansh2282006@gmail.com) *(Feel free to reach out if you need help!)*
- 💻 GitHub: [@DIVYANSH-GARG28](https://github.com/DIVYANSH-GARG28)
- 🔗 LinkedIn: [Divyansh Garg](https://www.linkedin.com/in/divyansh-garg-305819271/)
