import pandas as pd
from typing import Dict, Any, List
from sqlmodel import Session, select, func, col
from models import Item, Upload
from datetime import date, timedelta

def get_month_analytics(session: Session, month_key: str) -> Dict[str, Any]:
    """Calculate comprehensive analytics for a specific month key or all time."""
    # Get all items for the month (via associated uploads)
    if month_key == "all":
        statement = select(Item)
    else:
        statement = select(Item).join(Upload).where(Upload.month_key == month_key)
    
    items = session.exec(statement).all()
    
    if not items:
        return {
            "total_spend": 0, "avg_per_day": 0, "items_count": 0, "receipts_count": 0,
            "spend_by_day": [], "top_products_by_spend": [], "top_products_by_freq": [],
            "top_merchants": [], "fees": {"taxa": 0, "livrare": 0, "sacosa": 0, "garantie": 0},
            "anomalies": {"price_spikes": [], "unusual_prices": []}
        }

    df = pd.DataFrame([i.dict() for i in items])
    df['data_bon'] = pd.to_datetime(df['data_bon'])
    
    total_spend = float(df['pret_linie'].sum())
    items_count = len(df)
    receipts_count = df['source_title'].nunique()
    
    # Avg per day (based on days in month or days with records)
    days_in_month = df['data_bon'].dt.day.nunique()
    avg_per_day = total_spend / days_in_month if days_in_month > 0 else 0
    
    # Spend by day series
    spend_by_day = df.groupby(df['data_bon'].dt.strftime('%Y-%m-%d'))['pret_linie'].sum().reset_index()
    spend_by_day.columns = ['date', 'amount']
    spend_by_day_list = spend_by_day.to_dict('records')
    
    # Top products by spend
    top_spend = df.groupby('nume_produs')['pret_linie'].sum().sort_values(ascending=False).head(10).reset_index()
    top_spend.columns = ['name', 'total']
    
    # Top products by frequency
    top_freq = df.groupby('nume_produs').size().sort_values(ascending=False).head(10).reset_index()
    top_freq.columns = ['name', 'count']
    
    # Top merchants
    top_merchants = df.groupby('merchant')['pret_linie'].sum().sort_values(ascending=False).head(5).reset_index()
    top_merchants.columns = ['name', 'total']
    
    # Fees breakdown
    fees = {
        "taxa": float(df[df['nume_produs'].str.contains('TAXA', case=False, na=False)]['pret_linie'].sum()),
        "livrare": float(df[df['nume_produs'].str.contains('LIVRARE', case=False, na=False)]['pret_linie'].sum()),
        "sacosa": float(df[df['nume_produs'].str.contains('SACOSA', case=False, na=False)]['pret_linie'].sum()),
        "garantie": float(df[df['nume_produs'].str.contains('GARANTIE', case=False, na=False)]['pret_linie'].sum())
    }
    
    # Anomalies
    # Unusual unit prices (Top 10 outliers compared to mean for same product)
    # For now, let's just do top 10 highest unit prices for simplicity as a heuristic
    unusual_prices = df.sort_values('pret_unitar', ascending=False).head(10)[['nume_produs', 'pret_unitar', 'data_bon']].to_dict('records')
    
    # Day spikes (Days where spend > 2x average)
    avg_amount = spend_by_day['amount'].mean()
    price_spikes = spend_by_day[spend_by_day['amount'] > 2 * avg_amount].to_dict('records')

    return {
        "total_spend": round(total_spend, 2),
        "avg_per_day": round(avg_per_day, 2),
        "items_count": items_count,
        "receipts_count": receipts_count,
        "spend_by_day": spend_by_day_list,
        "top_products_by_spend": top_spend.to_dict('records'),
        "top_products_by_freq": top_freq.to_dict('records'),
        "top_merchants": top_merchants.to_dict('records'),
        "fees": fees,
        "anomalies": {
            "price_spikes": price_spikes,
            "unusual_prices": unusual_prices
        }
    }

def search_items(session: Session, query: str) -> List[Dict[str, Any]]:
    """Search for items by product name or merchant."""
    statement = select(Item).where(
        (col(Item.nume_produs).ilike(f"%{query}%")) | 
        (col(Item.merchant).ilike(f"%{query}%"))
    ).order_by(Item.data_bon.desc()).limit(100)
    
    items = session.exec(statement).all()
    return [i.dict() for i in items]
