# BriefReady Backend (EnCode 2027)

FastAPI backend and AI intelligence pipeline for **BriefReady**, an AI-powered project brief review platform.

## Architecture

```text
backend/
  app/
    main.py                     # FastAPI app factory, CORS, lifespan, Swagger config
    api/
      router.py                 # /api/v1 router
      routes/
        health.py               # GET /health, /api/health, /api/v1/health
        analyze.py              # Unified pipeline + modular AI endpoints + safe upload
        projects.py             # Project CRUD, saved analyses, and 14-section briefs
        briefs.py               # /api/v1/briefs endpoints
    core/
      config.py                 # pydantic-settings with SecretStr for API keys
      exceptions.py             # Global JSON error handlers (no secret/stack leaks)
      logging.py                # Structured stdout logging
    database/
      session.py                # SQLAlchemy engine, SessionLocal, get_db, init_db
    models/
      workspace.py              # users, projects, analyses, requirements, ambiguities,
                                # risks, clarification_questions, project_briefs
      brief.py                  # brief_submissions, brief_reviews
    schemas/                    # Strict Pydantic v2 request/response schemas
    services/
      llm_client.py             # Shared OpenAI-compatible JSON completion client
      requirement_extractor.py  # 9-category grounded requirement extraction
      ambiguity_detector.py     # Subjective phrase detection + clarifications
      missing_information.py    # Context-aware 10-area sufficiency check
      conflict_detector.py      # Contradiction & tension detection
      risk_analyzer.py          # 7-category confirmed vs potential risk analysis
      question_generator.py     # Prioritised, deduplicated client questions
      brief_generator.py        # 14-section brief compiler
      analysis_pipeline.py      # Unified 7-stage pipeline orchestrator
      project_crud.py           # SQLite/SQLAlchemy CRUD + optimistic locking
  tests/
```

## Core Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service & SQLite database health check |
| `POST` | `/api/analyze` | Unified 7-stage AI analysis pipeline |
| `POST` | `/api/analyze/upload` | Safe `.txt`/`.md` upload (<=1 MB) + unified pipeline |
| `POST` | `/api/projects` | Create project (preserves `original_input`) |
| `GET` | `/api/projects` | List saved projects |
| `GET` | `/api/projects/{id}` | Retrieve project with analyses & briefs |
| `PUT` | `/api/projects/{id}` | Update project metadata (`original_input` immutable) |
| `DELETE` | `/api/projects/{id}` | Delete project and cascade child records |
| `PUT` | `/api/briefs/{id}` | Update saved brief with `expected_version` conflict check |

Modular endpoints are also exposed at `/api/analyze/requirements`, `/api/analyze/ambiguities`, `/api/analyze/missing-information`, `/api/analyze/risks`, `/api/analyze/conflicts`, and `/api/analyze/questions`.

## Local Setup & Testing

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

Run tests:

```powershell
pytest -v
```

## Render Deployment

A ready-to-use Blueprint is provided at `../render.yaml`.
1. Connect the repository to Render as a Blueprint or Python Web Service (`Root Directory`: `backend`).
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set `LLM_API_KEY` and `CORS_ORIGINS` in the Render dashboard environment variables.
5. Health Check Path: `/api/health`
