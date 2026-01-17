import pandas as pd
import random
from datetime import datetime, timedelta
import os

def generate_demo_csv(filename="demo.csv"):
    merchants = ["Mega Image", "Lidl", "Kaufland", "Carrefour", "Auchan"]
    products = [
        ("Lapte 1.5% 1L", 6.50),
        ("Paine Neagra 500g", 4.20),
        ("Oua 10 buc", 12.00),
        ("Iaurt Grecesc", 5.50),
        ("Mere Ionatan 1kg", 4.50),
        ("Banana 1kg", 6.99),
        ("Apa Minerala 2L", 3.20),
        ("Detergent Vase", 14.50),
        ("Hartie Igienica", 18.00),
        ("Cafea 250g", 22.00),
        ("Ulei Floarea Soarelui", 9.50),
        ("Zahar 1kg", 5.50),
        ("Faina Tip 000", 4.80),
        ("Carne Pui 1kg", 28.00),
        ("Saculet Cartofi 5kg", 15.00)
    ]
    
    data = []
    start_date = datetime(2025, 1, 1)
    
    for i in range(50):
        date_bon = (start_date + timedelta(days=random.randint(0, 30))).strftime("%Y-%m-%d")
        merchant = random.choice(merchants)
        prod_name, base_price = random.choice(products)
        
        # Add some variance to price
        price = round(base_price * random.uniform(0.9, 1.1), 2)
        
        data.append({
            "source_title": f"receipt_{i}.pdf",
            "data_bon": date_bon,
            "index_zi": i % 3 + 1,
            "merchant": merchant,
            "nume_produs": prod_name,
            "bucati": 1,
            "cantitate": 1.0,
            "unitate": "buc",
            "pret_unitar": price,
            "pret_linie": price,
            "currency": "RON",
            "raw_line": f"DEMO LINE {i}"
        })
    
    # Add some fees
    data.append({
        "source_title": "fees.pdf",
        "data_bon": "2025-01-15",
        "index_zi": 1,
        "merchant": "Mega Image",
        "nume_produs": "SACOSA BIO",
        "bucati": 1,
        "cantitate": 1.0,
        "unitate": "buc",
        "pret_unitar": 0.50,
        "pret_linie": 0.50,
        "currency": "RON",
        "raw_line": "SACOSA"
    })
    
    df = pd.DataFrame(data)
    os.makedirs("scripts", exist_ok=True)
    df.to_csv(filename, index=False)
    print(f"Generated {filename} with {len(df)} rows.")

if __name__ == "__main__":
    generate_demo_csv()
