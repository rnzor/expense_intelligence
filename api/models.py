from datetime import date, datetime
from typing import Optional, List, Dict, Any
from sqlmodel import SQLModel, Field, Relationship, Column, JSON

class Upload(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    month_key: str = Field(index=True) # YYYY-MM
    filename: str
    checksum: str = Field(index=True, unique=True)
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    status: str = Field(default="pending") # pending, success, failed
    row_count: int = Field(default=0)
    errors_json: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))
    ai_summary_json: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSON))

    items: List["Item"] = Relationship(back_populates="upload")

# Note: For JSON columns in SQLite/Postgres with SQLModel, we sometimes need more specific types
# but for now Dict[str, Any] works with most backends.

class Item(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    upload_id: int = Field(foreign_key="upload.id")
    data_bon: date = Field(index=True)
    merchant: str = Field(index=True)
    nume_produs: str = Field(index=True)
    bucati: Optional[float] = None
    cantitate: Optional[float] = None
    unitate: Optional[str] = None
    pret_unitar: float
    pret_linie: float
    currency: str
    raw_line: str
    source_title: str

    upload: Upload = Relationship(back_populates="items")
