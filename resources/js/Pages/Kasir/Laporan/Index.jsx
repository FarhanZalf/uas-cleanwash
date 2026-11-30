import { IconPrinter, IconSearch } from '@/Components/LineIcons';
import NotaDetailModal from '@/Components/NotaDetailModal';
import { StatusBayar } from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatRupiah, formatTanggal, formatTanggalWaktu } from '@/utils/format';
import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';

const PER_PAGE = 10;

export default function LaporanIndex({ daftarTransaksi = [], bukuPiutang }) {
    const [search, setSearch] = useState('');
    const [tanggal, setTanggal] = useState('');
    const [filterBayar, setFilterBayar] = useState('');
    const [page, setPage] = useState(1);
    const [selectedNotaId, setSelectedNotaId] = useState(null);

    const sumberData = daftarTransaksi.length > 0 ? daftarTransaksi : bukuPiutang?.daftar || [];

    // Filter data berdasarkan Search, 1 Pilihan Tanggal, dan Status Bayar
    const transaksiTerfilter = useMemo(() => {
        const q = search.trim().toLowerCase();
        return sumberData.filter((nota) => {
            if (q) {
                const matchNota = nota.no_nota?.toLowerCase().includes(q);
                const matchNama = nota.pelanggan?.nama?.toLowerCase().includes(q);
                const matchTelp = nota.pelanggan?.no_telepon?.toLowerCase().includes(q);
                if (!matchNota && !matchNama && !matchTelp) return false;
            }

            if (tanggal) {
                const tglNota = String(nota.tanggal_terima || '').slice(0, 10);
                if (tglNota !== tanggal) return false;
            }

            if (filterBayar === 'Lunas') {
                if (nota.status_bayar !== 'Lunas' && Number(nota.sisa_tagihan) > 0) return false;
            } else if (filterBayar === 'BelumLunas') {
                if (Number(nota.sisa_tagihan) <= 0) return false;
            }

            return true;
        });
    }, [sumberData, search, tanggal, filterBayar]);

    // Hitung 3 Kartu Inti langsung dari baris tabel yang sedang tampil agar 100% sinkron
    const ringkasanTabel = useMemo(() => {
        let totalTagihan = 0;
        let totalSudahDibayar = 0;
        let totalSisaPiutang = 0;

        transaksiTerfilter.forEach((nota) => {
            const hargaKotor = Number(nota.total_harga) || 0;
            const potongan = nota.voucher
                ? Math.min(Number(nota.voucher.nilai_potongan) || 0, hargaKotor)
                : 0;
            const kompensasi = Number(nota.total_kompensasi) || 0;
            const tagihanBersih = Math.max(hargaKotor - potongan - kompensasi, 0);
            const sisa = Number(nota.sisa_tagihan) || 0;
            const sudahBayar = Math.max(tagihanBersih - sisa, 0);

            totalTagihan += tagihanBersih;
            totalSudahDibayar += sudahBayar;
            totalSisaPiutang += sisa;
        });

        return {
            totalTagihan,
            totalSudahDibayar,
            totalSisaPiutang,
        };
    }, [transaksiTerfilter]);

    const totalPages = Math.max(Math.ceil(transaksiTerfilter.length / PER_PAGE), 1);
    const currentPage = Math.min(page, totalPages);
    const daftarPaginated = transaksiTerfilter.slice(
        (currentPage - 1) * PER_PAGE,
        currentPage * PER_PAGE,
    );

    const selectedNota = sumberData.find((n) => n.id === selectedNotaId) || null;
    const sedangMemfilter = Boolean(search || tanggal || filterBayar);

    const resetFilter = () => {
        setSearch('');
        setTanggal('');
        setFilterBayar('');
        setPage(1);
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-3 print:hidden">
                    <h1 className="text-lg font-bold text-[#134E4A]">
                        Laporan Keuangan
                    </h1>

                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-teal-200 bg-white px-3.5 text-xs font-bold text-[#134E4A] hover:bg-[#CCFBF1] transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                    >
                        <IconPrinter className="h-4 w-4 text-[#0D9488]" />
                        <span>Cetak PDF</span>
                    </button>
                </div>
            }
        >
            <Head title="Laporan Keuangan" />

            {/* Print Header */}
            <div className="hidden print:block mb-6 border-b border-slate-300 pb-4 text-center">
                <h1 className="text-2xl font-black text-slate-900">CLEANWASH SMART LAUNDRY</h1>
                <p className="text-xs text-slate-600 mt-1">
                    Laporan Rekapitulasi Keuangan & Rincian Tagihan Nota
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                    {tanggal ? `Tanggal: ${formatTanggal(tanggal)}` : 'Semua Tanggal'} · Dicetak pada: {formatTanggalWaktu(new Date())}
                </p>
            </div>

            <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
                {/* 3 Kartu Inti Laporan Keuangan (100% Sinkron dengan Tabel di Bawah) */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-teal-200/80 bg-white p-4">
                        <div className="text-xs font-bold text-slate-600">
                            Total Tagihan Transaksi
                        </div>
                        <div className="mt-1.5 text-2xl font-black text-[#134E4A] tabular-nums">
                            {formatRupiah(ringkasanTabel.totalTagihan)}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                            Jumlah seluruh kolom Total Tagihan ({transaksiTerfilter.length} nota)
                        </div>
                    </div>

                    <div className="rounded-xl border border-teal-200 bg-[#F6FBF9] p-4">
                        <div className="text-xs font-bold text-[#134E4A]">
                            Uang Sudah Masuk (Diterima)
                        </div>
                        <div className="mt-1.5 text-2xl font-black text-[#0D9488] tabular-nums">
                            {formatRupiah(ringkasanTabel.totalSudahDibayar)}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-600">
                            Jumlah seluruh kolom Sudah Dibayar yang telah diterima kasir
                        </div>
                    </div>

                    <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                        <div className="text-xs font-bold text-rose-800">
                            Sisa Belum Dibayar (Piutang)
                        </div>
                        <div className="mt-1.5 text-2xl font-black text-rose-700 tabular-nums">
                            {formatRupiah(ringkasanTabel.totalSisaPiutang)}
                        </div>
                        <div className="mt-1 text-[11px] text-rose-700/80">
                            Jumlah seluruh kolom Sisa Belum Dibayar (DP & Tempo)
                        </div>
                    </div>
                </div>

                {/* Bar Pencarian Full-Width + 1 Pilihan Tanggal + Filter Status Bayar */}
                <div className="rounded-xl border border-teal-200/80 bg-white p-4 flex flex-col md:flex-row md:items-center gap-3 print:hidden">
                    <div className="relative flex-1">
                        <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari nomor nota (CW-...) atau nama pelanggan..."
                            className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3.5 text-xs font-medium text-slate-800 focus:border-[#0D9488] focus:outline-none focus:ring-1 focus:ring-[#0D9488]"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="date"
                            aria-label="Filter tanggal transaksi"
                            value={tanggal}
                            onChange={(e) => {
                                setTanggal(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#134E4A] focus:border-[#0D9488] focus:ring-1 focus:ring-[#0D9488]"
                        />

                        <select
                            aria-label="Filter status pembayaran"
                            value={filterBayar}
                            onChange={(e) => {
                                setFilterBayar(e.target.value);
                                setPage(1);
                            }}
                            className="min-w-[165px] rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-8 text-xs font-bold text-[#134E4A] focus:border-[#0D9488] focus:ring-1 focus:ring-[#0D9488]"
                        >
                            <option value="">Semua Status Bayar</option>
                            <option value="Lunas">Sudah Lunas</option>
                            <option value="BelumLunas">Belum Lunas (DP / Tempo)</option>
                        </select>

                        {sedangMemfilter && (
                            <button
                                type="button"
                                onClick={resetFilter}
                                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                            >
                                Reset
                            </button>
                        )}
                    </div>
                </div>

                {/* Tabel Rincian Keuangan Semua Transaksi */}
                <div className="overflow-hidden rounded-xl border border-teal-200/80 bg-white">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 text-xs">
                            <thead className="bg-[#F6FBF9] font-bold text-[#134E4A] border-b border-teal-100">
                                <tr>
                                    <th className="px-5 py-3.5 text-left">No. Nota</th>
                                    <th className="px-5 py-3.5 text-left">Tanggal</th>
                                    <th className="px-5 py-3.5 text-left">Pelanggan</th>
                                    <th className="px-5 py-3.5 text-center">Status Bayar</th>
                                    <th className="px-5 py-3.5 text-right">Total Tagihan</th>
                                    <th className="px-5 py-3.5 text-right">Sudah Dibayar</th>
                                    <th className="px-5 py-3.5 text-right">Sisa Belum Dibayar</th>
                                    <th className="px-5 py-3.5 text-right print:hidden">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-teal-100/70 text-slate-800">
                                {daftarPaginated.length > 0 ? (
                                    daftarPaginated.map((nota) => {
                                        const hargaKotor = Number(nota.total_harga) || 0;
                                        const potongan = nota.voucher
                                            ? Math.min(Number(nota.voucher.nilai_potongan) || 0, hargaKotor)
                                            : 0;
                                        const kompensasi = Number(nota.total_kompensasi) || 0;
                                        const totalNota = Math.max(hargaKotor - potongan - kompensasi, 0);
                                        const sisaNota = Number(nota.sisa_tagihan) || 0;
                                        const sudahDibayar = Math.max(totalNota - sisaNota, 0);

                                        return (
                                            <tr key={nota.id} className="hover:bg-[#F6FBF9] transition">
                                                <td className="px-5 py-3.5 font-mono font-bold text-[#134E4A]">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedNotaId(nota.id)}
                                                        className="hover:text-[#0D9488] hover:underline cursor-pointer"
                                                    >
                                                        {nota.no_nota}
                                                    </button>
                                                </td>
                                                <td className="px-5 py-3.5 text-slate-600">
                                                    {formatTanggal(nota.tanggal_terima)}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <div className="font-bold text-slate-900">{nota.pelanggan?.nama}</div>
                                                    <div className="text-slate-500 text-[11px]">{nota.pelanggan?.no_telepon}</div>
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <StatusBayar status={nota.status_bayar} />
                                                </td>
                                                <td className="px-5 py-3.5 text-right tabular-nums font-bold text-[#134E4A]">
                                                    {formatRupiah(totalNota)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right tabular-nums font-bold text-[#0D9488]">
                                                    {formatRupiah(sudahDibayar)}
                                                </td>
                                                <td className={`px-5 py-3.5 text-right tabular-nums font-black ${sisaNota > 0 ? 'text-rose-700' : 'text-slate-400'}`}>
                                                    {formatRupiah(sisaNota)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right print:hidden">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedNotaId(nota.id)}
                                                        className="inline-flex min-h-[34px] items-center rounded-lg border border-teal-200 bg-[#F6FBF9] px-3 text-xs font-bold text-[#0D9488] hover:bg-[#CCFBF1] hover:text-[#134E4A] transition cursor-pointer"
                                                    >
                                                        {sisaNota > 0 ? 'Lihat & Pelunasan' : 'Lihat Nota'}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="8" className="p-8 text-center text-slate-400">
                                            Tidak ada data transaksi yang sesuai dengan filter.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Tombol Halaman Pagination */}
                    <div className="px-5 py-2.5 border-t border-teal-100 bg-[#F6FBF9] flex items-center justify-end print:hidden">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="px-2.5 py-1 text-xs rounded-md font-bold border border-slate-200 bg-white text-slate-700 disabled:text-slate-400 disabled:bg-white/60 disabled:cursor-not-allowed"
                            >
                                &laquo; Sebelumnya
                            </button>
                            <span className="px-2.5 py-1 text-xs rounded-md font-bold bg-[#0D9488] text-white">
                                {currentPage}
                            </span>
                            <button
                                type="button"
                                disabled={currentPage >= totalPages}
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                className="px-2.5 py-1 text-xs rounded-md font-bold border border-slate-200 bg-white text-slate-700 disabled:text-slate-400 disabled:bg-white/60 disabled:cursor-not-allowed"
                            >
                                Berikutnya &raquo;
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <NotaDetailModal
                show={Boolean(selectedNota)}
                transaksi={selectedNota}
                onClose={() => setSelectedNotaId(null)}
            />
        </AuthenticatedLayout>
    );
}
