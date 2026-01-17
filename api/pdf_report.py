from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from datetime import datetime
import io

def generate_monthly_pdf(month_key, analytics):
    """Generate a clean, professional PDF report for the month."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=50, leftMargin=50, topMargin=50, bottomMargin=50)
    styles = getSampleStyleSheet()
    
    elements = []
    
    # Title
    title_style = ParagraphStyle(
        'MainTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.hexColor("#7c3aed"), # Purple-600
        spaceAfter=30
    )
    elements.append(Paragraph(f"Financial Report: {month_key}", title_style))
    
    # KPI Section
    elements.append(Paragraph("Executive Summary", styles['Heading2']))
    kpi_data = [
        ["Total Spend", f"{analytics['total_spend']:.2f} RON"],
        ["Daily Average", f"{analytics['avg_per_day']:.2f} RON"],
        ["Processed Items", str(analytics['items_count'])],
        ["Total Receipts", str(analytics['receipts_count'])]
    ]
    t_kpi = Table(kpi_data, colWidths=[150, 150])
    t_kpi.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.hexColor("#f3f4f6")),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.white)
    ]))
    elements.append(t_kpi)
    elements.append(Spacer(1, 20))
    
    # Top Products
    elements.append(Paragraph("Top 5 Products by Spend", styles['Heading2']))
    prod_data = [["Product", "Total Spend (RON)"]]
    for prod in analytics['top_products_by_spend'][:5]:
        prod_data.append([prod['name'], f"{prod['value']:.2f}"])
    
    t_prod = Table(prod_data, colWidths=[300, 100])
    t_prod.setStyle(TableStyle([
        ('HEADER', (0, 0), (-1, 0), colors.hexColor("#7c3aed")),
        ('HEADER_TEXT_COLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (1, 0), (-1, -1), 'RIGHT'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.hexColor("#f9fafb")])
    ]))
    elements.append(t_prod)
    elements.append(Spacer(1, 20))
    
    # Fees Breakdown
    elements.append(Paragraph("Non-product Fees", styles['Heading2']))
    fees = analytics['fees']
    fees_data = [["Category", "Amount (RON)"]]
    for k, v in fees.items():
        if v > 0:
            fees_data.append([k.capitalize(), f"{v:.2f}"])
    
    if len(fees_data) > 1:
        t_fees = Table(fees_data, colWidths=[300, 100])
        t_fees.setStyle(TableStyle([
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ALIGN', (1, 0), (-1, -1), 'RIGHT')
        ]))
        elements.append(t_fees)
    else:
        elements.append(Paragraph("No significant fees detected.", styles['Normal']))
        
    # Footer
    elements.append(Spacer(1, 50))
    footer_text = f"Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} • Expense Intelligence"
    elements.append(Paragraph(footer_text, ParagraphStyle('Footer', parent=styles['Normal'], fontSize=8, textColor=colors.grey, alignment=1)))
    
    doc.build(elements)
    buffer.seek(0)
    return buffer
