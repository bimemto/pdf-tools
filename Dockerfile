FROM node:22-bookworm-slim AS engines
RUN apt-get update && apt-get install -y --no-install-recommends \
    libreoffice-writer libreoffice-calc libreoffice-impress libreoffice-draw \
    ghostscript qpdf poppler-utils ocrmypdf \
    $(printf 'tesseract-ocr-%s ' eng ara ces deu ell spa fra heb hrv hun ind ita jpn kor nld pol por ron slk tha tur ukr vie chi-sim chi-tra) \
    imagemagick libheif1 librsvg2-bin djvulibre-bin libgxps-utils ffmpeg calibre weasyprint \
    img2pdf zip python3-pip fonts-dejavu fonts-liberation fonts-noto-core \
 && pip install --break-system-packages --no-cache-dir pdf2docx pdfplumber openpyxl \
 && rm -rf /var/lib/apt/lists/*

FROM engines
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV HOST=0.0.0.0 HOME=/tmp
USER node
EXPOSE 3000
CMD ["node", "server.js"]
