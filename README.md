# BriefReady – AI-Powered Project Brief Review

**EnCode 2027: Code To Innovate**

> From vague client requests to clear, structured and actionable project briefs.

## About the Project

BriefReady is an AI-powered web application that helps transform unclear client requests into structured project briefs.

Clients often describe their project ideas through incomplete messages, vague requirements or unstructured information. This creates confusion between clients and developers and can lead to misunderstandings, delays and scope changes.

BriefReady analyses these requests using AI, identifies unclear or missing information, highlights possible risks and generates a structured project brief that users can review and edit.

## Problem We Solve

Before starting a project, developers and project managers need to understand exactly what the client expects.

However, client requests often contain:
- Unclear project requirements.
- Missing information.
- Vague descriptions of features.
- Uncertain deadlines and deliverables.
- Possible conflicts in expectations.
- Requirements that may lead to scope creep.

BriefReady helps identify these issues before development begins.

## Key Features

- **Requirement Extraction:** Converts unstructured client requests into organised project requirements.
- **Ambiguity Detection:** Identifies vague statements that need clarification.
- **Missing Information Detection:** Highlights important details that are not provided.
- **Risk Identification:** Finds possible project risks and unclear commitments.
- **Clarification Questions:** Generates useful questions to ask clients.
- **Evidence Linking:** Connects AI findings to the original client statements.
- **Project Brief Generation:** Creates a structured project brief.
- **Editable Brief:** Allows users to review and update generated information.

## How It Works

1. **Enter Project Request:** Paste a client message or project description.
2. **AI Analysis:** The system analyses the request and extracts important information.
3. **Identify Issues:** Detects ambiguities, missing details and possible risks.
4. **Generate Questions:** Creates questions to clarify client expectations.
5. **Create Project Brief:** Generates a structured and editable project brief.
6. **Review and Finalise:** Users review the information before finalising the brief.

## Technology Stack

### Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- Lucide React

### Backend
- Python
- FastAPI
- Pydantic
- SQLAlchemy

### AI Integration
- Large Language Model (LLM) API
- Structured JSON responses
- AI-based requirement analysis
- Prompt-based information extraction

### Database
- SQLite

### Deployment
- Vercel (Frontend)
- Render (Backend)

## System Architecture

```text
       USER
         |
         v
   REACT FRONTEND
         |
         v
     REST APIs
         |
         v
    FASTAPI BACKEND
         |
         v
    AI ANALYSIS ENGINE
         |
    +----+-----+----------+
    |    |     |          |
    v    v     v          v
   Req  Ambiguity Risk   Missing
   Ext. Detection Analysis Info.
    |    |     |          |
    +----+-----+----------+
         |
         v
  CLARIFICATION QUESTIONS
         |
         v
   PROJECT BRIEF
         |
         v
   SQLITE DATABASE
         |
         v
  EDITABLE FINAL BRIEF
```

## Project Structure

```text
BriefReady/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── layouts/
│       ├── services/
│       ├── hooks/
│       ├── types/
│       └── styles/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── database/
│   │   └── core/
│   ├── tests/
│   └── requirements.txt
│
└── README.md
```

## Getting Started

Follow these steps to run BriefReady locally.

### Prerequisites

- Node.js and npm
- Python 3.10+
- Git
- LLM API key

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd BriefReady
```

### 2. Setup Frontend

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory if required.

```env
VITE_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

### 3. Setup Backend

Open another terminal:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend directory:

```env
LLM_API_KEY=your_api_key_here
DATABASE_URL=sqlite:///./briefready.db
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

### 4. Access the Application

Frontend:

```text
http://localhost:5173
```

Backend API:

```text
http://localhost:8000
```

API documentation:

```text
http://localhost:8000/docs
```

**Note:** Replace the environment variable names and commands if your actual implementation uses different configurations. Never commit API keys to GitHub.

## Unique Improvements

### 1. Evidence-Linked AI Reasoning
Every AI finding can be connected to the original client statement, helping users understand why the system identified a particular issue.

### 2. Scope Creep and Risk Detection
Helps identify unclear commitments, missing deliverables and possible project risks before development starts.

### 3. Interactive Brief Validation
Allows users to review, edit and resolve unclear requirements before generating the final project brief.

## Design Approach

BriefReady uses an Apple-inspired glassmorphism design to provide a clean and modern experience.

**Primary Colours:**
- Ice Silver: `#DDE3E8`
- Deep Aubergine: `#3A0F34`
- Marigold: `#EAAA00`

The interface focuses on translucent cards, smooth animations, elegant typography and responsive layouts.

## Team

**EnCode 2027 – Code To Innovate**

Developed by a two-member team.

| Member | Contribution |
|---|---|
| Zeeshan Inamdar | Frontend Development, UI/UX and Integration |
| Gaurang Yadav | Backend Development, AI Integration and Database |

## Future Scope

- Support for multiple document formats.
- Improved AI analysis accuracy.
- More detailed project risk assessment.
- Export briefs into multiple formats.
- Client collaboration and approval workflow.
- Support for multiple languages.

## Conclusion

BriefReady aims to make project planning clearer and more reliable by converting vague client requests into structured project requirements.

Instead of spending time understanding incomplete messages manually, users can analyse, review and organise project information in one place.

**BriefReady – Start Every Project With Clarity.**

---

**Built for EnCode 2027: Code To Innovate.**
