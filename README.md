# Expense Intelligence - Fintech Analytics

A production-grade web application for ingesting and analyzing Mega Image receipt data.

## Features
- **AI Financial Analyst**: Automated Romanian-language summaries using **Gemini 2.5 Flash** (Free API) with actionable savings insights.
- **Curated Data**: Real-world receipt data sourced from **Mega Image** and meticulously curated by **NotebookLM** for high-precision analytical testing.
- **Premium Dashboards**: Interactive charts (Recharts), glassy cards, and smooth Framer Motion animations.
- **Robust Ingestion**: Detects and repairs common CSV corruption (concatenated lines, outer-quoted rows, unquoted commas in fields).
- **Upload Management**: Complete history view with the ability to monitor total spending per ingest and delete specific batches.
- **MoM Comparison**: Deep side-by-side analysis of monthly spending with delta impact tracking.
- **Global Discovery**: Search across thousands of items instantly by merchant or product name.
- **Mobile Responsive**: Fully optimized for mobile with a dedicated bottom navigation bar.

## Tech Stack
- **Frontend**: Next.js 15+, Tailwind CSS, Framer Motion, Lucide Icons.
- **API**: FastAPI (Python 3.11), Pandas, SQLModel.
- **Intelligence**: Gemini 2.0 Flash SDK (`google-genai`).
- **Database**: PostgreSQL 15.
- **Orchestration**: Docker Compose with Healthchecks.

## Quick Start
1.  **Clone the repo**.
2.  **Create `.env` file**:
    ```bash
    cp .env.example .env
    ```
    *Make sure to add your `GOOGLE_API_KEY` (or `GEMINI_API_KEY`).*
3.  **Start with Docker**:
    ```bash
    docker-compose up --build -d
    ```

## Production Deployment
The Dockerfiles are multi-stage and optimized for production.
- **Security**: Containers run as non-root users (`appuser`/`nextjs`).
- **CORS**: Configurable via `ALLOWED_ORIGINS` (comma-separated list).
- **Restart Policy**: Services automatically restart on failure (`unless-stopped`).
- **Rate Limiting**: Enabled by default (5 uploads/min per IP).
- **Max File Size**: 5MB per CSV.
- **Stability**: API uses a single worker by default to prevent database race conditions during table creation on startup.

## Testing
### 🧪 Unit Tests
Focuses on CSV parsing and data normalization:
```bash
pytest api/test_ingestion.py
```

### 🔗 Integration Tests
Verifies API health, CORS, and rate limiting (requires running API):
```bash
pytest api/test_integration.py
```

## Database Operations
### 💾 Backup
To backup the Postgres database:
```bash
docker exec expense-db pg_dump -U user bonuri > backup_$(date +%F).sql
```

### 🔄 Restore
To restore from a backup:
```bash
cat backup.sql | docker exec -i expense-db psql -U user bonuri
```

## Environment Variables
- `APP_PASSWORD`: The password required to log in.
- `DB_USER` / `DB_PASSWORD`: Database credentials.
- `JWT_SECRET`: Secret for session signing.
- `GOOGLE_API_KEY`: API Key for Gemini 2.0.
- `ALLOWED_ORIGINS`: Comma-separated list of permitted CORS origins (default: `*`).

## CSV Schema
The application expects the following columns in your CSV:
`source_title, data_bon, index_zi, merchant, nume_produs, bucati, cantitate, unitate, pret_unitar, pret_linie, currency, raw_line`
