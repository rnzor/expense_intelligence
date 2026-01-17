import re
import hashlib
import pandas as pd
from datetime import datetime
from typing import List, Tuple, Dict, Any, Optional
from io import BytesIO
from models import Item, Upload

def compute_checksum(file_bytes: bytes) -> str:
    """Compute SHA256 checksum of file bytes."""
    return hashlib.sha256(file_bytes).hexdigest()

def normalize_decimal(val: Any) -> float:
    """Robustly convert string to float handling both comma and dot decimals."""
    if val is None:
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    
    s = str(val).strip()
    if not s:
        return 0.0
    
    # Replace comma with dot if it's used as decimal separator
    # This regex looks for digits followed by a comma then digits
    # It avoids replacing commas used as thousands separators if there's a dot elsewhere
    if ',' in s and '.' not in s:
        s = s.replace(',', '.')
    elif ',' in s and '.' in s:
        # Complex case: 1,234.56 or 1.234,56
        # If dot is after comma, comma is thousand separator
        if s.find(',') < s.find('.'):
            s = s.replace(',', '')
        else:
            s = s.replace('.', '').replace(',', '.')
    
    try:
        # Remove any remaining currency symbols or whitespace
        s = re.sub(r'[^\d.-]', '', s)
        return float(s)
    except ValueError:
        return 0.0

def normalize_product_name(name: str) -> str:
    """Trim and collapse multiple spaces in product names."""
    if not name:
        return ""
    return re.sub(r'\s+', ' ', str(name)).strip()

def normalize_unit(unit: Any) -> Optional[str]:
    """Normalize unit to lowercase."""
    if pd.isna(unit) or not unit:
        return None
    return str(unit).lower().strip()

def repair_concatenated_csv(file_bytes: bytes) -> bytes:
    """Detect and repair CSVs where rows are concatenated into a single line."""
    try:
        text = file_bytes.decode('utf-8')
    except UnicodeDecodeError:
        try:
            text = file_bytes.decode('latin-1')
        except:
            return file_bytes

    # Detect: few newlines but many product PDF references (typical in the corrupted format)
    newline_count = text.count('\n')
    pdf_pattern = r' \d{8}\.pdf'
    pdf_matches = re.findall(pdf_pattern, text)
    
    # If it's effectively one giant line with many receipts lumped together
    if newline_count < 3 and len(pdf_matches) > 5:
        # Split into header and the rest
        parts = re.split(f'(?={pdf_pattern})', text)
        
        if len(parts) > 1:
            repaired = "\n".join(parts).strip()
            return repaired.encode('utf-8')
            
    return file_bytes

def sanitize_weird_csv_format(file_bytes: bytes) -> bytes:
    """Detect and fix CSVs where entire rows are wrapped in quotes and fields have unquoted commas."""
    try:
        text = file_bytes.decode('utf-8')
    except UnicodeDecodeError:
        try:
            text = file_bytes.decode('latin-1')
        except:
            return file_bytes
    
    lines = text.strip().split('\n')
    if not lines:
        return file_bytes

    # Check first line (header)
    header = lines[0].strip()
    is_wrapped = header.startswith('"') and header.endswith('"')
    
    if is_wrapped:
        fixed_lines = []
        for line in lines:
            line = line.strip()
            if line.startswith('"') and line.endswith('"'):
                line = line[1:-1]
            
            # The format has 12 columns. We split by comma but only for the first 11.
            # This handles unquoted commas in the last field (raw_line).
            parts = line.split(',', 11)
            if len(parts) == 12:
                # Re-quote all parts to be absolutely safe for the csv parser
                quoted_parts = [f'"{p}"' if '"' not in p else p for p in parts]
                fixed_lines.append(','.join(quoted_parts))
            else:
                # If it doesn't have 12 parts, it might be a genuinely malformed line
                # or a different format. Keep as is but stripped of outer quotes.
                fixed_lines.append(line)
        return '\n'.join(fixed_lines).encode('utf-8')
            
    return file_bytes

def parse_csv_robustly(file_bytes: bytes) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Parse CSV bytes and return a list of item dictionaries and any errors."""
    items = []
    errors = []
    
    # Auto-repair if necessary
    file_bytes = sanitize_weird_csv_format(file_bytes)
    file_bytes = repair_concatenated_csv(file_bytes)
    
    try:
        # Load CSV with pandas
        # Use low_memory=False to avoid DtypeWarning
        df = pd.read_csv(BytesIO(file_bytes))
        
        if df.empty:
            return [], ["CSV is empty or could not be parsed into rows."]
        
        required_cols = ['data_bon', 'nume_produs', 'pret_linie']
        for col in required_cols:
            if col not in df.columns:
                return [], [f"Missing required column: {col}"]

        for index, row in df.iterrows():
            try:
                # Validation
                if pd.isna(row['data_bon']) or pd.isna(row['nume_produs']) or pd.isna(row['pret_linie']):
                    errors.append(f"Row {index+2}: Missing required field (data_bon, nume_produs, or pret_linie)")
                    continue

                # Normalization
                item_data = {
                    "data_bon": pd.to_datetime(row['data_bon']).date(),
                    "merchant": str(row.get('merchant', 'Unknown')).strip(),
                    "nume_produs": normalize_product_name(row['nume_produs']),
                    "bucati": normalize_decimal(row.get('bucati')),
                    "cantitate": normalize_decimal(row.get('cantitate')),
                    "unitate": normalize_unit(row.get('unitate')),
                    "pret_unitar": normalize_decimal(row.get('pret_unitar')),
                    "pret_linie": normalize_decimal(row['pret_linie']),
                    "currency": str(row.get('currency', 'RON')).strip(),
                    "raw_line": str(row.get('raw_line', '')).strip(),
                    "source_title": str(row.get('source_title', 'Unknown')).strip()
                }
                items.append(item_data)
            except Exception as e:
                errors.append(f"Row {index+2}: Error processing - {str(e)}")
                
    except Exception as e:
        return [], [f"Failed to parse CSV: {str(e)}"]
        
    return items, errors
