import pytest
from ingestion import normalize_decimal, normalize_product_name, parse_csv_robustly

def test_normalize_decimal():
    assert normalize_decimal("12,99") == 12.99
    assert normalize_decimal("1.234,56") == 1234.56
    assert normalize_decimal("1,234.56") == 1234.56
    assert normalize_decimal("12.99") == 12.99
    assert normalize_decimal("12") == 12.0
    assert normalize_decimal(12.5) == 12.5
    assert normalize_decimal("  RON 45,67  ") == 45.67
    assert normalize_decimal("") == 0.0
    assert normalize_decimal(None) == 0.0

def test_normalize_product_name():
    assert normalize_product_name("  ROSIE   MICA  ") == "ROSIE MICA"
    assert normalize_product_name("paine vatra") == "paine vatra"
    assert normalize_product_name("") == ""

def test_parse_csv_robustly():
    csv_content = (
        "source_title,data_bon,merchant,nume_produs,pret_linie,pret_unitar,currency\n"
        "receipt1.pdf,2025-01-01,Mega Image,Lapte,10.50,5.25,RON\n"
        'receipt1.pdf,2025-01-01,Mega Image,Paine,"3,50",3.50,RON\n' # Quoted comma
    ).encode('utf-8')
    
    items, errors = parse_csv_robustly(csv_content)
    
    assert len(items) == 2
    assert len(errors) == 0
    assert items[0]['nume_produs'] == "Lapte"
    assert items[0]['pret_linie'] == 10.50
    # Note: "3,50" in CSV is tricky if it's not quoted, but pandas might handle it if it's in a single column
    # If it's 3,50 as a single field, our normalize_decimal handles it.
    
def test_missing_required_fields():
    csv_content = (
        "source_title,data_bon,merchant,nume_produs,pret_linie\n"
        "receipt1.pdf,,Mega Image,Lapte,10.50\n" # Missing date
    ).encode('utf-8')
    
    items, errors = parse_csv_robustly(csv_content)
    assert len(items) == 0
    assert len(errors) > 0
    assert "Missing required field" in errors[0]

def test_repair_concatenated_csv():
    # Simulate a single-line concatenated CSV
    # header...row1_data row2_data row3_data...
    # The pattern is ' \d{8}.pdf'
    concatenated = (
        "source_title,data_bon,merchant,nume_produs,pret_linie"
        " 20240101.pdf,2024-01-01,Mega,Product1,10.0"
        " 20240102.pdf,2024-01-02,Mega,Product2,20.0"
        " 20240103.pdf,2024-01-03,Mega,Product3,30.0"
        " 20240104.pdf,2024-01-04,Mega,Product4,40.0"
        " 20240105.pdf,2024-01-05,Mega,Product5,50.0"
        " 20240106.pdf,2024-01-06,Mega,Product6,60.0"
    ).encode('utf-8')
    
    items, errors = parse_csv_robustly(concatenated)
    
    # It should have repaired it and found 6 items (plus potentially a messy first one depending on split)
    # Actually with split (?= pattern), 
    # part 0: source_title,data_bon,merchant,nume_produs,pret_linie
    # part 1: 20240101.pdf,2024-01-01,Mega,Product1,10.0
    # ...
    # Total 6 data parts + 1 header part
    assert len(items) == 6
    assert items[0]['nume_produs'] == "Product1"
    assert items[5]['nume_produs'] == "Product6"
