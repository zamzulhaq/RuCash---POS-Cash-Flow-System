import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { formatNumber, formatRupiah } from './format'

const BLACK = rgb(0, 0, 0)
const MUTED = rgb(0.25, 0.25, 0.25)
const HEADER_FILL = rgb(0.94, 0.94, 0.94)

const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN_X = 36
const CONTENT_W = PAGE_W - MARGIN_X * 2

const SALES_COLS = [36, 60, 192, 294, 342, 412, 490, 559.28]
const CF_COLS = [36, 62, 339, 449, 559.28]
const RES_COLS = [36, 62, 399, 559.28]

const MAX_ROWS_PAGE_1 = 9

function sanitizeWinAnsi(text) {
  return String(text ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\s+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim()
}

function fitText(text, font, size, maxWidth) {
  const clean = sanitizeWinAnsi(text)
  if (!clean) return ''
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean

  const ellipsis = '...'
  let end = clean.length
  while (
    end > 0 &&
    font.widthOfTextAtSize(clean.slice(0, end) + ellipsis, size) > maxWidth
  ) {
    end -= 1
  }
  return end > 0 ? `${clean.slice(0, end)}${ellipsis}` : ''
}

function drawLeft(page, text, x, y, font, size, maxWidth, color = BLACK) {
  const fitted = fitText(text, font, size, maxWidth)
  if (!fitted) return
  page.drawText(fitted, { x, y, size, font, color })
}

function drawRight(page, text, xRight, y, font, size, maxWidth, color = BLACK) {
  const fitted = fitText(text, font, size, maxWidth)
  if (!fitted) return
  const w = font.widthOfTextAtSize(fitted, size)
  page.drawText(fitted, { x: xRight - w, y, size, font, color })
}

function drawCentered(
  page,
  text,
  xStart,
  xEnd,
  y,
  font,
  size,
  color = BLACK,
) {
  const maxWidth = xEnd - xStart - 4
  const fitted = fitText(text, font, size, maxWidth)
  if (!fitted) return
  const w = font.widthOfTextAtSize(fitted, size)
  page.drawText(fitted, {
    x: xStart + (xEnd - xStart - w) / 2,
    y,
    size,
    font,
    color,
  })
}

function formatRupiahPlain(amount) {
  return sanitizeWinAnsi(formatRupiah(amount))
}

function sanitizeFileSegment(raw) {
  const cleaned = sanitizeWinAnsi(raw)
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
  return cleaned || 'RuCash'
}

function drawSalesRow(page, row, y, fontRegular, fontBold) {
  const size = 7.8
  drawCentered(
    page,
    String(row.no),
    SALES_COLS[0],
    SALES_COLS[1],
    y,
    fontRegular,
    size,
  )
  drawLeft(
    page,
    row.name,
    SALES_COLS[1] + 4,
    y,
    fontRegular,
    size,
    SALES_COLS[2] - SALES_COLS[1] - 8,
  )
  const ownerDisplay =
    row.ownershipType === 'consignment'
      ? `${row.ownerName} (Titipan)`
      : row.ownerName
  drawLeft(
    page,
    ownerDisplay,
    SALES_COLS[2] + 4,
    y,
    fontRegular,
    size,
    SALES_COLS[3] - SALES_COLS[2] - 8,
  )
  drawCentered(
    page,
    formatNumber(row.initialStock),
    SALES_COLS[3],
    SALES_COLS[4],
    y,
    fontRegular,
    size,
  )
  drawRight(
    page,
    formatRupiahPlain(row.sellPrice),
    SALES_COLS[5] - 4,
    y,
    fontRegular,
    size,
    SALES_COLS[5] - SALES_COLS[4] - 8,
  )
  drawRight(
    page,
    formatRupiahPlain(row.totalSales),
    SALES_COLS[6] - 4,
    y,
    fontBold,
    size,
    SALES_COLS[6] - SALES_COLS[5] - 8,
  )
  const soldText =
    row.remainingStock > 0
      ? `${formatNumber(row.soldQty)} (Sisa ${formatNumber(row.remainingStock)})`
      : `${formatNumber(row.soldQty)} (Habis)`
  drawCentered(
    page,
    soldText,
    SALES_COLS[6],
    SALES_COLS[7],
    y,
    fontRegular,
    7.4,
  )
}

function addContinuationPage(pdfDoc, extraRows, standName, fontRegular, fontBold) {
  const page = pdfDoc.addPage([PAGE_W, PAGE_H])
  drawLeft(
    page,
    `Lampiran Rekapitulasi Penjualan - ${standName || 'RuCash'}`,
    MARGIN_X,
    PAGE_H - 46,
    fontBold,
    10.5,
    CONTENT_W,
  )

  const yTop = PAGE_H - 64
  const rowH = 18
  const headerH = 22
  const totalH = headerH + extraRows.length * rowH

  page.drawRectangle({
    x: SALES_COLS[0],
    y: yTop - headerH,
    width: CONTENT_W,
    height: headerH,
    color: HEADER_FILL,
  })

  // Horizontal lines
  let yLine = yTop
  page.drawLine({
    start: { x: SALES_COLS[0], y: yLine },
    end: { x: SALES_COLS[SALES_COLS.length - 1], y: yLine },
    thickness: 0.75,
    color: BLACK,
  })
  yLine -= headerH
  page.drawLine({
    start: { x: SALES_COLS[0], y: yLine },
    end: { x: SALES_COLS[SALES_COLS.length - 1], y: yLine },
    thickness: 0.75,
    color: BLACK,
  })
  for (let i = 0; i < extraRows.length; i += 1) {
    yLine -= rowH
    page.drawLine({
      start: { x: SALES_COLS[0], y: yLine },
      end: { x: SALES_COLS[SALES_COLS.length - 1], y: yLine },
      thickness: 0.75,
      color: BLACK,
    })
  }

  // Vertical lines
  for (const x of SALES_COLS) {
    page.drawLine({
      start: { x, y: yTop },
      end: { x, y: yTop - totalH },
      thickness: 0.75,
      color: BLACK,
    })
  }

  const headers = [
    'No',
    'Nama Produk',
    'Pemilik/Penitip',
    'Stok Awal',
    'Harga Jual',
    'Total Uang',
    'Terjual / Sisa',
  ]
  headers.forEach((label, idx) => {
    drawCentered(
      page,
      label,
      SALES_COLS[idx],
      SALES_COLS[idx + 1],
      yTop - 14,
      fontBold,
      7.8,
    )
  })

  extraRows.forEach((row, idx) => {
    const y = yTop - headerH - (idx + 1) * rowH + 5.5
    drawSalesRow(page, row, y, fontRegular, fontBold)
  })
}

export async function generateFilledReportPdf({ standProfile, report }) {
  const response = await fetch('/template-laporan.pdf')
  if (!response.ok) {
    throw new Error(
      'File /template-laporan.pdf tidak ditemukan. Pastikan aset PWA sudah ter-cache.',
    )
  }

  const templateBytes = await response.arrayBuffer()
  const pdfDoc = await PDFDocument.load(templateBytes)
  const page = pdfDoc.getPages()[0]

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const { salesRows, salesTotals, cashFlow, summary, unsoldByOwner } = report

  // 1. Identitas Stand
  const identityValues = [
    standProfile.standName || '-',
    standProfile.className || '-',
    standProfile.pjName || '-',
    standProfile.cashierName || '-',
  ]
  identityValues.forEach((val, idx) => {
    const y = 684 - idx * 14
    drawLeft(page, val, MARGIN_X + 124, y, fontBold, 9, 240)
  })

  const todayText = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  drawRight(
    page,
    `Tanggal: ${todayText}`,
    PAGE_W - MARGIN_X,
    684,
    fontRegular,
    8.2,
    170,
    MUTED,
  )

  // 2. Tabel Rekapitulasi Penjualan (9 baris pada halaman 1)
  const firstPageRows = salesRows.slice(0, MAX_ROWS_PAGE_1)
  firstPageRows.forEach((row, idx) => {
    const y = 592 - (idx + 1) * 16 + 4.8
    drawSalesRow(page, row, y, fontRegular, fontBold)
  })

  // Baris TOTAL (y: 432..448 -> baseline 436.5)
  drawCentered(
    page,
    formatNumber(salesTotals.initialStock),
    SALES_COLS[3],
    SALES_COLS[4],
    436.5,
    fontBold,
    7.8,
  )
  drawRight(
    page,
    formatRupiahPlain(salesTotals.totalSales),
    SALES_COLS[6] - 4,
    436.5,
    fontBold,
    7.8,
    SALES_COLS[6] - SALES_COLS[5] - 8,
  )
  drawCentered(
    page,
    `${formatNumber(salesTotals.soldQty)} (Sisa ${formatNumber(salesTotals.remainingStock)})`,
    SALES_COLS[6],
    SALES_COLS[7],
    436.5,
    fontBold,
    7.3,
  )

  // 3. Rekapitulasi Cash Flow (6 baris, yTop header 408, header 17 -> data starts 391)
  const cfData = [
    { pemasukan: formatRupiahPlain(cashFlow.pendapatanKeseluruhan), pengeluaran: '-' },
    { pemasukan: '-', pengeluaran: formatRupiahPlain(cashFlow.modalDekorasi) },
    { pemasukan: '-', pengeluaran: formatRupiahPlain(cashFlow.modalJualan) },
    {
      pemasukan: '-',
      pengeluaran: formatRupiahPlain(cashFlow.pembayaranBarangTitipan),
    },
    {
      pemasukan: '-',
      pengeluaran: `${formatRupiahPlain(cashFlow.pembagianKeuntungan)} *`,
    },
    {
      pemasukan: formatRupiahPlain(summary.totalPemasukan),
      pengeluaran: formatRupiahPlain(summary.totalPengeluaran),
      isBold: true,
    },
  ]

  cfData.forEach((row, idx) => {
    const y = 391 - (idx + 1) * 15.5 + 4.5
    const font = row.isBold ? fontBold : fontRegular
    drawRight(
      page,
      row.pemasukan,
      CF_COLS[3] - 6,
      y,
      font,
      8.2,
      CF_COLS[3] - CF_COLS[2] - 12,
    )
    drawRight(
      page,
      row.pengeluaran,
      CF_COLS[4] - 6,
      y,
      font,
      8.2,
      CF_COLS[4] - CF_COLS[3] - 12,
    )
  })

  // 4. Hasil Akhir Keuangan (4 baris, data starts 257)
  const resValues = [
    { val: formatRupiahPlain(summary.totalPemasukan), isBold: false },
    { val: formatRupiahPlain(summary.totalPengeluaran), isBold: false },
    { val: formatRupiahPlain(summary.saldoAkhirKas), isBold: true },
    { val: formatRupiahPlain(summary.keuntunganBersih), isBold: true },
  ]
  resValues.forEach((row, idx) => {
    const y = 257 - (idx + 1) * 15.5 + 4.5
    drawRight(
      page,
      row.val,
      RES_COLS[3] - 8,
      y,
      row.isBold ? fontBold : fontRegular,
      8.5,
      RES_COLS[3] - RES_COLS[2] - 16,
    )
  })

  // 5. Catatan dan Evaluasi
  const unsoldText =
    unsoldByOwner.length === 0
      ? 'Tidak ada (seluruh barang terjual habis)'
      : unsoldByOwner
          .map(
            (group) =>
              `${group.ownerName}: ${group.items
                .map((i) => `${i.name} (${i.remainingStock} pcs)`)
                .join(', ')}`,
          )
          .join(' | ')

  const evalMaxW = PAGE_W - MARGIN_X - (MARGIN_X + 116)
  drawLeft(page, unsoldText, MARGIN_X + 116, 163, fontRegular, 8, evalMaxW)
  drawLeft(
    page,
    standProfile.issuesNote || '-',
    MARGIN_X + 116,
    149.5,
    fontRegular,
    8,
    evalMaxW,
  )
  drawLeft(
    page,
    standProfile.otherNotes || '-',
    MARGIN_X + 116,
    136,
    fontRegular,
    8,
    evalMaxW,
  )

  // 6. Pengesahan (nama terang di bawah garis tanda tangan)
  const sigColW = CONTENT_W / 3
  const sigNames = [
    standProfile.cashierName || '( Petugas Kasir )',
    standProfile.pjName || '( Penanggung Jawab )',
    "( Mu'allimah )",
  ]
  sigNames.forEach((name, idx) => {
    const x1 = MARGIN_X + idx * sigColW
    const x2 = x1 + sigColW
    drawCentered(page, name, x1, x2, 53.5, fontBold, 8.2)
  })

  // Lampiran halaman tambahan jika jumlah produk > 9
  if (salesRows.length > MAX_ROWS_PAGE_1) {
    addContinuationPage(
      pdfDoc,
      salesRows.slice(MAX_ROWS_PAGE_1),
      standProfile.standName,
      fontRegular,
      fontBold,
    )
  }

  const pdfBytes = await pdfDoc.save()
  const standSegment = sanitizeFileSegment(standProfile.standName)
  const filename = `Laporan_CashFlow_${standSegment}.pdf`

  return { bytes: pdfBytes, filename }
}

export async function downloadFilledReportPdf({ standProfile, report }) {
  const { bytes, filename } = await generateFilledReportPdf({
    standProfile,
    report,
  })
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  return filename
}
