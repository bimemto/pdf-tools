"""Conversions that only have good Python libraries. Usage: helpers.py <docx|xlsx|html> IN OUT"""
import sys
op, src, out = sys.argv[1:]
if op == 'docx':
    from pdf2docx import Converter
    c = Converter(src); c.convert(out); c.close()
elif op == 'xlsx':
    import pdfplumber
    from openpyxl import Workbook
    wb = Workbook(); wb.remove(wb.active)
    with pdfplumber.open(src) as pdf:
        for n, page in enumerate(pdf.pages, 1):
            ws = wb.create_sheet(f'Page {n}')
            # No ruled table on the page: keep its text, one line per row.
            rows = [r for t in page.extract_tables() for r in t + [[]]] or [[l] for l in (page.extract_text() or '').splitlines()]
            for r in rows:
                ws.append([c or '' for c in r])
                for cell in ws[ws.max_row]:
                    if cell.data_type == 'f': cell.data_type = 's'  # PDF text is never a formula
    wb.save(out)
elif op == 'html':
    from weasyprint import HTML, default_url_fetcher
    def fetch(url, *a, **k):  # uploaded HTML must not read local files or reach the network
        if not url.startswith('data:'): raise ValueError('blocked')
        return default_url_fetcher(url, *a, **k)
    HTML(filename=src, url_fetcher=fetch).write_pdf(out)
