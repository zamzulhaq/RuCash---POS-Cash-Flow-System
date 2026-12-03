import { formatNumber, formatRupiah } from '../../lib/format'

export default function PrintableCashFlowReport({ standProfile, report }) {
  const { salesRows, salesTotals, cashFlow, summary, unsoldByOwner } = report

  const todayDateText = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="print-only text-[#000000]">
      {/* Kop Judul Resmi */}
      <div className="mb-4 border-b-2 border-[#000000] pb-3 text-center">
        <h1 className="text-[14pt] font-bold tracking-wide uppercase">
          FORMAT LAPORAN CASH FLOW MARKET DAY
        </h1>
        <p className="mt-0.5 text-[12pt] font-bold uppercase">
          MUSLIMAHPRENEUR DAY – SMP &amp; SMA BANAT TAKWIN HUFFAZH
        </p>
        <p className="mt-0.5 text-[10.5pt] italic">
          Tema: BERKAH (Berwirausaha, Kreatif, Amanah, dan Halal)
        </p>
      </div>

      {/* Bagian 1: Identitas Stand */}
      <section className="mb-4">
        <h2 className="mb-1.5 text-[11pt] font-bold uppercase">
          1. Identitas Stand
        </h2>
        <table className="w-full border-collapse text-[10.5pt]">
          <tbody>
            <tr>
              <td className="w-44 py-0.5 font-semibold">Nama Stand</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5">{standProfile.standName || '-'}</td>
              <td className="w-36 py-0.5 font-semibold">Tanggal Laporan</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5">{todayDateText}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold">Kelas</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{standProfile.className || '-'}</td>
              <td className="py-0.5 font-semibold">Penanggung Jawab</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{standProfile.pjName || '-'}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-semibold">Petugas Kasir</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5" colSpan={4}>
                {standProfile.cashierName || '-'}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Bagian 2: Tabel Rekapitulasi Penjualan */}
      <section className="mb-4">
        <h2 className="mb-1.5 text-[11pt] font-bold uppercase">
          2. Rekapitulasi Penjualan
        </h2>
        <table className="print-table text-[9.5pt]">
          <thead>
            <tr>
              <th className="w-8 text-center">No</th>
              <th className="text-left">Nama Produk</th>
              <th className="text-left">Pemilik/Penitip</th>
              <th className="w-16 text-center">Stok Awal</th>
              <th className="w-16 text-center">Terjual</th>
              <th className="w-14 text-center">Sisa</th>
              <th className="w-24 text-right">Harga Jual/pcs</th>
              <th className="w-28 text-right">Total Uang</th>
            </tr>
          </thead>
          <tbody>
            {salesRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-3 text-center italic">
                  Belum ada data produk atau penjualan.
                </td>
              </tr>
            ) : (
              salesRows.map((row) => (
                <tr key={row.id}>
                  <td className="text-center tabular-nums">{row.no}</td>
                  <td>{row.name}</td>
                  <td>
                    {row.ownerName}
                    {row.ownershipType === 'consignment' ? ' (Titipan)' : ''}
                  </td>
                  <td className="text-center tabular-nums">
                    {formatNumber(row.initialStock)}
                  </td>
                  <td className="text-center tabular-nums">
                    {formatNumber(row.soldQty)}
                  </td>
                  <td className="text-center tabular-nums">
                    {formatNumber(row.remainingStock)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatRupiah(row.sellPrice)}
                  </td>
                  <td className="text-right tabular-nums">
                    {formatRupiah(row.totalSales)}
                  </td>
                </tr>
              ))
            )}
            <tr>
              <td colSpan={3} className="text-right font-bold">
                TOTAL
              </td>
              <td className="text-center font-bold tabular-nums">
                {formatNumber(salesTotals.initialStock)}
              </td>
              <td className="text-center font-bold tabular-nums">
                {formatNumber(salesTotals.soldQty)}
              </td>
              <td className="text-center font-bold tabular-nums">
                {formatNumber(salesTotals.remainingStock)}
              </td>
              <td className="text-right">-</td>
              <td className="text-right font-bold tabular-nums">
                {formatRupiah(salesTotals.totalSales)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Bagian 3: Tabel Rekapitulasi Cash Flow */}
      <section className="print-avoid-break mb-4">
        <h2 className="mb-1.5 text-[11pt] font-bold uppercase">
          3. Rekapitulasi Cash Flow
        </h2>
        <table className="print-table text-[10pt]">
          <thead>
            <tr>
              <th className="w-10 text-center">No</th>
              <th className="text-left">Uraian Arus Kas</th>
              <th className="w-36 text-right">Pemasukan (Rp)</th>
              <th className="w-36 text-right">Pengeluaran (Rp)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="text-center">1</td>
              <td>Pendapatan Keseluruhan (Penjualan Tunai)</td>
              <td className="text-right tabular-nums">
                {formatRupiah(cashFlow.pendapatanKeseluruhan)}
              </td>
              <td className="text-right">-</td>
            </tr>
            <tr>
              <td className="text-center">2</td>
              <td>Modal Dekorasi</td>
              <td className="text-right">-</td>
              <td className="text-right tabular-nums">
                {formatRupiah(cashFlow.modalDekorasi)}
              </td>
            </tr>
            <tr>
              <td className="text-center">3</td>
              <td>Modal Jualan</td>
              <td className="text-right">-</td>
              <td className="text-right tabular-nums">
                {formatRupiah(cashFlow.modalJualan)}
              </td>
            </tr>
            <tr>
              <td className="text-center">4</td>
              <td>Pembayaran Modal Barang Titipan (Setor Penitip)</td>
              <td className="text-right">-</td>
              <td className="text-right tabular-nums">
                {formatRupiah(cashFlow.pembayaranBarangTitipan)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="text-right font-bold">
                TOTAL
              </td>
              <td className="text-right font-bold tabular-nums">
                {formatRupiah(summary.totalPemasukan)}
              </td>
              <td className="text-right font-bold tabular-nums">
                {formatRupiah(summary.totalPengeluaran)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="italic">
                Catatan Pembagian Keuntungan (tidak mengurangi Keuntungan
                Bersih)
              </td>
              <td colSpan={2} className="text-right font-semibold tabular-nums">
                {formatRupiah(cashFlow.pembagianKeuntungan)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Bagian 4: Hasil Akhir Keuangan */}
      <section className="print-avoid-break mb-4">
        <h2 className="mb-1.5 text-[11pt] font-bold uppercase">
          4. Hasil Akhir Keuangan
        </h2>
        <table className="print-table text-[10pt]">
          <tbody>
            <tr>
              <td className="w-2/3 font-semibold">Total Pemasukan</td>
              <td className="text-right font-semibold tabular-nums">
                {formatRupiah(summary.totalPemasukan)}
              </td>
            </tr>
            <tr>
              <td className="font-semibold">Total Pengeluaran</td>
              <td className="text-right font-semibold tabular-nums">
                {formatRupiah(summary.totalPengeluaran)}
              </td>
            </tr>
            <tr>
              <td className="font-semibold">
                Saldo Akhir Kas (Uang Fisik di Laci)
              </td>
              <td className="text-right font-bold tabular-nums">
                {formatRupiah(summary.saldoAkhirKas)}
              </td>
            </tr>
            <tr>
              <td className="font-bold">Keuntungan Bersih</td>
              <td className="text-right font-bold tabular-nums">
                {formatRupiah(summary.keuntunganBersih)}
              </td>
            </tr>
          </tbody>
        </table>
        <p className="mt-1.5 text-[9pt] italic">
          * Catatan pembukuan: Modal Kembalian Awal sebesar{' '}
          <strong>{formatRupiah(cashFlow.modalKembalianAwal)}</strong> hanya
          menambah Saldo Akhir Kas (uang fisik di laci) dan TIDAK dihitung
          sebagai Pendapatan maupun Keuntungan Bersih. Pembagian Keuntungan
          dicatat sebagai catatan distribusi akhir tanpa mengurangi nilai
          Keuntungan Bersih.
        </p>
      </section>

      {/* Bagian 5: Catatan dan Evaluasi */}
      <section className="print-avoid-break mb-6">
        <h2 className="mb-1.5 text-[11pt] font-bold uppercase">
          5. Catatan dan Evaluasi
        </h2>
        <div className="space-y-2 border border-[#000000] p-3 text-[10pt]">
          <div>
            <p className="font-bold">A. Barang Tidak Terjual (Sisa):</p>
            {unsoldByOwner.length === 0 ? (
              <p className="ml-4 italic">
                Seluruh barang terjual habis (tidak ada sisa barang).
              </p>
            ) : (
              <ul className="ml-5 list-disc space-y-0.5">
                {unsoldByOwner.map((group) => (
                  <li key={`${group.ownershipType}-${group.ownerName}`}>
                    <strong>
                      {group.ownerName}
                      {group.ownershipType === 'consignment'
                        ? ' (Titipan)'
                        : ' (Stand)'}
                      :
                    </strong>{' '}
                    {group.items
                      .map(
                        (item) =>
                          `${item.name} (${formatNumber(item.remainingStock)} pcs)`,
                      )
                      .join(', ')}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="font-bold">B. Kendala Selama Berjualan:</p>
            <p className="ml-4 whitespace-pre-wrap">
              {standProfile.issuesNote || '-'}
            </p>
          </div>

          <div>
            <p className="font-bold">C. Catatan Lainnya:</p>
            <p className="ml-4 whitespace-pre-wrap">
              {standProfile.otherNotes || '-'}
            </p>
          </div>
        </div>
      </section>

      {/* Bagian 6: Kolom Pengesahan 3 Tanda Tangan */}
      <section className="print-avoid-break mt-6">
        <p className="mb-3 text-right text-[10pt]">
          Disahkan pada tanggal: {todayDateText}
        </p>
        <div className="grid grid-cols-3 gap-6 text-center text-[10pt]">
          <div>
            <p className="font-semibold">Petugas Kasir</p>
            <div className="h-16" />
            <p className="border-t border-[#000000] pt-1 font-semibold">
              {standProfile.cashierName || '( ________________________ )'}
            </p>
          </div>

          <div>
            <p className="font-semibold">Penanggung Jawab Stand</p>
            <div className="h-16" />
            <p className="border-t border-[#000000] pt-1 font-semibold">
              {standProfile.pjName || '( ________________________ )'}
            </p>
          </div>

          <div>
            <p className="font-semibold">Mu&apos;allimah</p>
            <div className="h-16" />
            <p className="border-t border-[#000000] pt-1 font-semibold">
              ( ________________________ )
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
