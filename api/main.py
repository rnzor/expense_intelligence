import os
import io
import hashlib
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlmodel import Session, create_engine, SQLModel, select, desc, func
from models import Upload, Item
from ingestion import compute_checksum, parse_csv_robustly
from analytics import get_month_analytics, search_items
from ai_service import get_stats_payload, generate_ai_summary
from pdf_report import generate_monthly_pdf

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# Rate Limiting
limiter = Limiter(key_func=get_remote_address)

# Configuration
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@db:5432/bonuri")
STORAGE_DIR = os.getenv("STORAGE_DIR", "/data/uploads")
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")
engine = create_engine(DATABASE_URL)

app = FastAPI(title="Expense Intelligence API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    # checkfirst=True prevents race conditions when multiple workers start
    SQLModel.metadata.create_all(engine, checkfirst=True)
    if not os.path.exists(STORAGE_DIR):
        os.makedirs(STORAGE_DIR, exist_ok=True)

@app.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}

@app.get("/reports/pdf")
def get_pdf_report(month_key: str = Query(..., regex=r"^(?:\d{4}-\d{2}|all)$")):
    with Session(engine) as session:
        analytics = get_month_analytics(session, month_key)
        if analytics['items_count'] == 0:
            raise HTTPException(status_code=404, detail="No data available for this month to generate a report.")
        
        pdf_buffer = generate_monthly_pdf(month_key, analytics)
        
        headers = {
            'Content-Disposition': f'attachment; filename="Report_{month_key}.pdf"'
        }
        return StreamingResponse(pdf_buffer, media_type="application/pdf", headers=headers)

@app.post("/uploads")
@limiter.limit("5/minute")
async def create_upload(
    request: Request,
    file: UploadFile = File(...),
    month_key: str = Form("auto"), # Default to auto-detecting
    force: bool = Form(False)
):
    # Enforce 5MB limit
    MAX_FILE_SIZE = 5 * 1024 * 1024
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Maximum size is 5MB.")
    
    checksum = compute_checksum(contents)
    
    with Session(engine) as session:
        # Check for existing checksum
        existing = session.exec(select(Upload).where(Upload.checksum == checksum)).first()
        if existing and not force:
            raise HTTPException(status_code=409, detail=f"File already uploaded (Upload ID: {existing.id})")

        # Parse CSV
        items_data, errors = parse_csv_robustly(contents)
        
        if not items_data:
            raise HTTPException(
                status_code=422, 
                detail="CSV appears to be empty or single-line concatenated. Please re-save as proper CSV or ensure auto-repair triggered correctly."
            )

        # Detect months and group rows
        grouped_items = {}
        for item in items_data:
            # Extract YYYY-MM from data_bon
            m_key = item['data_bon'].strftime("%Y-%m-%d")[:7]
            if m_key not in grouped_items:
                grouped_items[m_key] = []
            grouped_items[m_key].append(item)

        created_uploads = []
        summary = {
            "months_detected": list(grouped_items.keys()),
            "rows_per_month": {},
            "upload_ids": []
        }

        for m_key, m_items in grouped_items.items():
            # Create Upload record for each month
            upload = Upload(
                month_key=m_key,
                filename=file.filename,
                checksum=checksum if len(grouped_items) == 1 else f"{checksum}_{m_key}",
                status="success",
                row_count=len(m_items),
                errors_json={"parsing_errors": errors} if errors else None
            )
            session.add(upload)
            session.commit()
            session.refresh(upload)
            
            summary["rows_per_month"][m_key] = len(m_items)
            summary["upload_ids"].append(upload.id)
            created_uploads.append(upload)

            # Insert items
            items = [Item(**item, upload_id=upload.id) for item in m_items]
            session.add_all(items)
            session.commit()

        # Save file to storage (using first upload id as reference)
        file_path = os.path.join(STORAGE_DIR, f"{created_uploads[0].id}.csv")
        with open(file_path, "wb") as f:
            f.write(contents)

        return summary

@app.get("/uploads")
def list_uploads():
    with Session(engine) as session:
        # We need to join with Item to get the total amount
        # since SQLModel/SQLAlchemy is a bit tricky with raw selects and models,
        # we'll do a joined approach or just get the objects and map them.
        uploads = session.exec(select(Upload).order_by(desc(Upload.uploaded_at))).all()
        
        results = []
        for upload in uploads:
            # Calculate total amount for this upload
            total_stmt = select(func.sum(Item.pret_linie)).where(Item.upload_id == upload.id)
            total_amount = session.exec(total_stmt).one() or 0.0
            
            # Convert to dict and add extra field
            u_dict = upload.model_dump()
            u_dict["total_amount"] = total_amount
            results.append(u_dict)
            
        return results

@app.get("/uploads/{upload_id}")
def get_upload(upload_id: int):
    with Session(engine) as session:
        upload = session.get(Upload, upload_id)
        if not upload:
            raise HTTPException(status_code=404, detail="Upload not found")
        
        # Count items
        stmt = select(func.count(Item.id)).where(Item.upload_id == upload_id)
        item_count = session.exec(stmt).one()
        
        return {
            "upload": upload,
            "item_count": item_count
        }

@app.delete("/uploads/{upload_id}")
def delete_upload(upload_id: int):
    with Session(engine) as session:
        upload = session.get(Upload, upload_id)
        if not upload:
            raise HTTPException(status_code=404, detail="Upload not found")
        
        # 1. Delete associated items
        from sqlmodel import delete as sql_delete
        session.exec(sql_delete(Item).where(Item.upload_id == upload_id))
        
        # 2. Delete the upload record
        session.delete(upload)
        session.commit()
        
        # 3. Delete stored CSV file if it exists
        file_path = os.path.join(STORAGE_DIR, f"{upload_id}.csv")
        if os.path.exists(file_path):
            os.remove(file_path)
            
        return {"status": "success", "message": f"Upload {upload_id} and its {upload.row_count} items deleted."}

@app.get("/analytics/month")
def get_month(month_key: str = Query(..., regex=r"^(?:\d{4}-\d{2}|all)$")):
    with Session(engine) as session:
        return get_month_analytics(session, month_key)

@app.get("/analytics/compare")
def compare_months(
    month_a: str = Query(..., regex=r"^\d{4}-\d{2}$"),
    month_b: str = Query(..., regex=r"^\d{4}-\d{2}$")
):
    with Session(engine) as session:
        data_a = get_month_analytics(session, month_a)
        data_b = get_month_analytics(session, month_b)
        
        return {
            month_a: data_a,
            month_b: data_b,
            "comparison": {
                "spend_diff": data_b["total_spend"] - data_a["total_spend"],
                "spend_pct": (data_b["total_spend"] / data_a["total_spend"] - 1) * 100 if data_a["total_spend"] > 0 else 0
            }
        }


@app.get("/analytics/search")
def search(q: str = Query(...)):
    with Session(engine) as session:
        return search_items(session, q)

@app.get("/ai/summary")
def get_ai_summary(month_key: str = Query(..., regex=r"^(?:\d{4}-\d{2}|all)$"), force: bool = False):
    with Session(engine) as session:
        # Find the latest upload for this month to store/check cache
        upload = session.exec(
            select(Upload)
            .where(Upload.month_key == month_key)
            .order_by(desc(Upload.uploaded_at))
        ).first()

        if not upload:
            raise HTTPException(status_code=404, detail="No data found for this month.")

        if upload.ai_summary_json and not force:
            return upload.ai_summary_json

        # Generate new summary
        stats = get_stats_payload(session, month_key)
        summary_text = generate_ai_summary(stats)
        
        result = {
            "summary": summary_text,
            "stats": stats,
            "generated_at": datetime.utcnow().isoformat()
        }
        
        # Cache it
        upload.ai_summary_json = result
        session.add(upload)
        session.commit()
        
        return result
