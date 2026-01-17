import os
import json
from google import genai
from openai import OpenAI
import anthropic
from typing import Dict, Any
from sqlmodel import Session
from models import Item, Upload
from analytics import get_month_analytics

def get_stats_payload(session: Session, month_key: str) -> Dict[str, Any]:
    """Compute deterministic stats payload for LLM."""
    current_data = get_month_analytics(session, month_key)
    
    # Get previous month key
    year, month = map(int, month_key.split('-'))
    if month == 1:
        prev_month_key = f"{year - 1}-12"
    else:
        prev_month_key = f"{year}-{str(month - 1).zfill(2)}"
    
    prev_data = get_month_analytics(session, prev_month_key)
    
    # Calculate differentials
    spend_diff = current_data['total_spend'] - prev_data['total_spend']
    spend_pct = (spend_diff / prev_data['total_spend'] * 100) if prev_data['total_spend'] > 0 else 0
    
    payload = {
        "month": month_key,
        "total_spend_ron": current_data['total_spend'],
        "avg_per_day_ron": current_data['avg_per_day'],
        "items_count": current_data['items_count'],
        "receipts_count": current_data['receipts_count'],
        "top_5_products": current_data['top_products_by_spend'][:5],
        "top_3_merchants": current_data['top_merchants'][:3],
        "fees": current_data['fees'],
        "anomalies": current_data['anomalies'],
        "vs_previous_month": {
            "diff_ron": round(spend_diff, 2),
            "pct_change": round(spend_pct, 1)
        }
    }
    return payload

def generate_ai_summary(stats: Dict[str, Any]) -> str:
    """Generate Romanian summary using available LLM providers."""
    prompt = f"""
Ești un analist financiar personal extrem de competent și puțin ironic. 
Analizează următoarele date financiare pentru luna {stats['month']} și generează un raport în limba română.

DATE STATISTICE:
{json.dumps(stats, indent=2)}

CERINȚE FORMAT:
1. Un paragraf scurt (2-3 propoziții) care să rezume starea financiară generală a lunii.
2. 6 bullet points cu "insight-uri" concrete și surprinzătoare extrase din date (menționează sume în RON și comercianți).
3. 3 acțiuni practice și directe pentru a îmbunătăți situația luna viitoare.

STIL:
- Limba Română.
- Ton: direct, practic, inteligent, ușor sarcastic dar util.
- FĂRĂ emoji-uri.
- Menționează întotdeauna valuta ca "RON".
- Nu inventa date care nu sunt în statistici.
"""

    # 1. Try Gemini (using new google.genai SDK)
    google_api_key = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    if google_api_key:
        try:
            client = genai.Client(api_key=google_api_key)
            response = client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt
            )
            return response.text.strip()
        except Exception as e:
            print(f"Gemini error: {e}")

    # 2. Try OpenAI
    openai_api_key = os.getenv("OPENAI_API_KEY")
    if openai_api_key:
        try:
            client = OpenAI(api_key=openai_api_key)
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[{"role": "user", "content": prompt}]
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"OpenAI error: {e}")

    # 3. Try Anthropic
    anthropic_api_key = os.getenv("ANTHROPIC_API_KEY")
    if anthropic_api_key:
        try:
            client = anthropic.Anthropic(api_key=anthropic_api_key)
            message = client.messages.create(
                model="claude-3-5-sonnet-20240620",
                max_tokens=1024,
                messages=[{"role": "user", "content": prompt}]
            )
            return message.content[0].text.strip()
        except Exception as e:
            print(f"Anthropic error: {e}")

    return "Eroare: Nu s-a putut contacta niciun serviciu AI. Verifică cheile API."
