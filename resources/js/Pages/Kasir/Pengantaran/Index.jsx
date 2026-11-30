import { IconClose, IconPhone, IconPin, IconSearch, IconTruck } from '@/Components/LineIcons';
import { buildGoogleMapsUrl } from '@/Components/LocationMapPicker';
import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatJumlah, formatRupiah, formatTanggal, formatTanggalWaktu } from '@/utils/format';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

const STATUS_BADGE_CLASS = {
    Menunggu: 'bg-slate-100 text-slate-700 border-slate-200',
    Diambil: 'bg-[#CCFBF1] text-[#134E4A] border-teal-200',
    DalamPerjalanan: 'bg-amber-100 text-amber-800 border-amber-200',
    Diterima: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Gagal: 'bg-rose-100 text-rose-800 border-rose-200',
};

const STATUS_LABEL = {
    Menunggu: 'Menunggu Diantar',
    Diambil: 'Diambil Kurir',
    DalamPerjalanan: 'Dalam Perjalanan',
    Diterima: 'Diterima Pelanggan',
    Gagal: 'Gagal Antar',
};

export default function PengantaranIndex({ daftarPengantaran, stats, filters }) {
    const [selectedItemId, setSelectedItemId] = useState(null);
    const [search, setSearch] = useState(filters?.search || '');

    const daftar = daftarPengantaran?.data || [];
    const selectedItem = daftar.find((item) => item.id === selectedItemId) || null;

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(
            route('kasir.pengantaran.index'),
            { search: search || undefined },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleResetSearch = () => {
        setSearch('');
        router.get(route('kasir.pengantaran.index'), {}, { preserveState: true, preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-3">
                    <h1 className="text-lg font-bold text-[#134E4A]">
                        Pengantaran Kurir
                    </h1>
                </div>
            }
        >
            <Head title="Pengantaran Kurir" />

            <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
                {/* 4 Kartu Ringkasan Status Pengantaran */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-xl border border-teal-200/80 bg-white p-4">
                        <span className="text-xs font-bold text-slate-500">Total Pengantaran</span>
                        <div className="mt-1 text-2xl font-black tabular-nums text-[#134E4A]">
                            {stats?.total || 0}
                        </div>
                    </div>
                    <div className="rounded-xl border border-teal-200/80 bg-[#F6FBF9] p-4">
                        <span className="text-xs font-bold text-[#134E4A]">Menunggu / Proses Antar</span>
                        <div className="mt-1 text-2xl font-black tabular-nums text-[#0D9488]">
                            {(Number(stats?.menunggu) || 0) + (Number(stats?.diproses) || 0)}
                        </div>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                        <span className="text-xs font-bold text-emerald-800">Sudah Diterima</span>
                        <div className="mt-1 text-2xl font-black tabular-nums text-emerald-700">
                            {stats?.diterima || 0}
                        </div>
                    </div>
                    <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4">
                        <span className="text-xs font-bold text-rose-800">Gagal Antar</span>
                        <div className="mt-1 text-2xl font-black tabular-nums text-rose-700">
                            {stats?.gagal || 0}
                        </div>
                    </div>
                </div>

                {/* Bar Pencarian Seragam Full-Width */}
                <div className="rounded-xl border border-teal-200/80 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <form onSubmit={handleSearch} className="flex-1 w-full flex items-center gap-2">
                        <div className="relative flex-1">
                            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nomor nota (CW-...), nama pelanggan, alamat, atau kurir..."
                                className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3.5 text-xs font-medium text-slate-800 focus:border-[#0D9488] focus:outline-none focus:ring-1 focus:ring-[#0D9488]"
                            />
                        </div>
                        <button
                            type="submit"
                            className="min-h-[38px] rounded-lg bg-[#0D9488] px-4 text-xs font-bold text-white hover:bg-[#134E4A] transition cursor-pointer"
                        >
                            Cari
                        </button>
                        {filters?.search && (
                            <button
                                type="button"
                                onClick={handleResetSearch}
                                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                            >
                                Reset
                            </button>
                        )}
                    </form>
                </div>

                {/* Tabel Daftar Paket Pengantaran Otomatis (Pagination Maksimal 10 Data) */}
                <div className="overflow-hidden rounded-xl border border-teal-200/80 bg-white">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-100 text-xs">
                            <thead className="bg-[#F6FBF9] font-bold text-[#134E4A]">
                                <tr>
                                    <th className="px-5 py-3.5 text-left">No. Nota</th>
                                    <th className="px-5 py-3.5 text-left">Pelanggan & Alamat</th>
                                    <th className="px-5 py-3.5 text-left">Kurir</th>
                                    <th className="px-5 py-3.5 text-center">Tagihan</th>
                                    <th className="px-5 py-3.5 text-center">Status Pengantaran</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-teal-100/70 text-slate-800">
                                {daftar.length > 0 ? (
                                    daftar.map((item) => {
                                        const nota = item.transaksi_laundry;
                                        const plg = nota?.pelanggan;
                                        const kurir = item.pengantaran?.petugas;

                                        return (
                                            <tr key={item.id} className="hover:bg-[#F6FBF9] transition">
                                                <td className="px-5 py-3.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedItemId(item.id)}
                                                        className="font-mono font-bold text-[#134E4A] hover:text-[#0D9488] hover:underline cursor-pointer"
                                                    >
                                                        {nota?.no_nota}
                                                    </button>
                                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                                        {formatTanggal(item.pengantaran?.tanggal_antar || nota?.tanggal_terima)}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 max-w-xs">
                                                    <div className="font-bold text-slate-900">{plg?.nama}</div>
                                                    <div className="truncate text-slate-600" title={plg?.alamat}>
                                                        {plg?.alamat || 'Alamat belum tercatat'}
                                                    </div>
                                                    {plg?.alamat && (
                                                        <a
                                                            href={buildGoogleMapsUrl(plg.alamat)}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#0D9488] hover:underline"
                                                        >
                                                            <IconPin className="h-3 w-3" />
                                                            <span>Lihat Titik Maps</span>
                                                        </a>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <div className="font-bold text-slate-900">
                                                        {kurir?.nama_petugas || 'Kurir'}
                                                    </div>
                                                    <span className="text-[11px] text-slate-500">
                                                        {plg?.no_telepon || '-'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span
                                                        className={`inline-block rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                                                            nota?.status_bayar === 'Lunas'
                                                                ? 'bg-[#CCFBF1] text-[#134E4A]'
                                                                : 'bg-amber-100 text-amber-900'
                                                        }`}
                                                    >
                                                        {nota?.status_bayar === 'Lunas'
                                                            ? 'Lunas'
                                                            : `${nota?.status_bayar} (${formatRupiah(nota?.sisa_tagihan)})`}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-center">
                                                    <span
                                                        className={`inline-block rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                                                            STATUS_BADGE_CLASS[item.status_antar] || ''
                                                        }`}
                                                    >
                                                        {STATUS_LABEL[item.status_antar] || item.status_antar}
                                                    </span>
                                                    {item.status_antar === 'Gagal' && item.alasan_gagal && (
                                                        <div className="mt-1 text-[10px] font-semibold text-rose-700">
                                                            {item.alasan_gagal}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedItemId(item.id)}
                                                        className="inline-flex min-h-[34px] items-center rounded-lg border border-teal-200 bg-[#F6FBF9] px-3 text-xs font-bold text-[#0D9488] hover:bg-[#CCFBF1] hover:text-[#134E4A] transition cursor-pointer"
                                                    >
                                                        Lihat Rincian
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="p-8 text-center text-slate-400">
                                            Belum ada cucian selesai dengan metode Diantar Kurir.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer Pagination */}
                    <div className="border-t border-teal-100 bg-[#F6FBF9] px-5 py-2.5 flex items-center justify-end">
                        {daftarPengantaran?.links && (
                            <div className="flex flex-wrap gap-1">
                                {daftarPengantaran.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                                            link.active
                                                ? 'bg-[#0D9488] text-white'
                                                : link.url
                                                  ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                                  : 'border border-slate-200 bg-white/60 text-slate-400 cursor-not-allowed'
                                        }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* POP-UP MODAL: LIHAT RINCIAN PENGANTARAN KURIR */}
            <Modal show={Boolean(selectedItem)} onClose={() => setSelectedItemId(null)} maxWidth="lg">
                {selectedItem && (() => {
                    const nota = selectedItem.transaksi_laundry;
                    const plg = nota?.pelanggan;
                    const kurir = selectedItem.pengantaran?.petugas;
                    const itemsPakaian = nota?.detail_pakaian || [];
                    const phoneClean = plg?.no_telepon ? plg.no_telepon.replace(/\D/g, '').replace(/^0/, '62') : '';
                    const waLink = `https://wa.me/${phoneClean}`;

                    return (
                        <div className="flex flex-col max-h-[88vh]">
                            <div className="flex items-center justify-between border-b border-teal-100 bg-[#F6FBF9] px-5 py-4 shrink-0">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200 bg-[#CCFBF1] text-[#134E4A]">
                                        <IconTruck className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h2 className="font-mono text-base font-black text-[#134E4A]">
                                                {nota?.no_nota}
                                            </h2>
                                            <span
                                                className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                                                    STATUS_BADGE_CLASS[selectedItem.status_antar] || ''
                                                }`}
                                            >
                                                {STATUS_LABEL[selectedItem.status_antar] || selectedItem.status_antar}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600 mt-0.5">
                                            Kurir Bertugas: <strong className="text-[#134E4A]">{kurir?.nama_petugas || 'Kurir'}</strong> · Tanggal: {formatTanggal(selectedItem.pengantaran?.tanggal_antar || nota?.tanggal_terima)}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedItemId(null)}
                                    aria-label="Tutup rincian pengantaran"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-white text-slate-600 hover:bg-[#CCFBF1] hover:text-[#134E4A] cursor-pointer"
                                >
                                    <IconClose className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="p-5 space-y-4 overflow-y-auto text-xs">
                                {/* Informasi Pelanggan & Alamat Tujuan */}
                                <div className="rounded-xl border border-teal-100 bg-white p-4 space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="text-[11px] font-bold text-slate-500">Penerima / Pelanggan</div>
                                            <div className="text-sm font-bold text-[#134E4A] mt-0.5">{plg?.nama}</div>
                                            <div className="text-slate-600">{plg?.no_telepon}</div>
                                        </div>
                                        <span
                                            className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                                                nota?.status_bayar === 'Lunas'
                                                    ? 'bg-[#CCFBF1] text-[#134E4A]'
                                                    : 'bg-amber-100 text-amber-900'
                                            }`}
                                        >
                                            {nota?.status_bayar === 'Lunas'
                                                ? 'Tagihan Lunas'
                                                : `Sisa Tagihan: ${formatRupiah(nota?.sisa_tagihan)}`}
                                        </span>
                                    </div>

                                    <div className="flex items-start gap-2 rounded-lg border border-teal-100 bg-[#F6FBF9] p-3 text-slate-700">
                                        <IconPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                                        <span>{plg?.alamat || 'Alamat belum tercatat'}</span>
                                    </div>

                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {plg?.no_telepon && (
                                            <a
                                                href={waLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 text-xs font-bold text-white hover:bg-[#134E4A]"
                                            >
                                                <IconPhone className="h-3.5 w-3.5" />
                                                <span>Hubungi WhatsApp</span>
                                            </a>
                                        )}
                                        {plg?.alamat && (
                                            <a
                                                href={buildGoogleMapsUrl(plg.alamat)}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-teal-200 bg-white px-3 text-xs font-bold text-[#134E4A] hover:bg-[#CCFBF1]"
                                            >
                                                <IconPin className="h-3.5 w-3.5 text-[#0D9488]" />
                                                <span>Buka Titik Maps</span>
                                            </a>
                                        )}
                                    </div>
                                </div>

                                {/* Rincian Item Cucian */}
                                <div className="rounded-xl border border-teal-100 bg-white overflow-hidden">
                                    <div className="border-b border-teal-100 bg-[#F6FBF9] px-4 py-2.5 font-bold text-[#134E4A]">
                                        Rincian Paket Cucian
                                    </div>
                                    <ul className="divide-y divide-slate-100 p-3.5 space-y-2">
                                        {itemsPakaian.map((it) => (
                                            <li key={it.id} className="flex items-center justify-between pt-2 first:pt-0">
                                                <div>
                                                    <div className="font-bold text-[#134E4A]">
                                                        {it.jenis_layanan?.nama_layanan}
                                                    </div>
                                                    <div className="text-[11px] text-slate-600">
                                                        {it.daftar_pakaian || '-'}
                                                    </div>
                                                </div>
                                                <span className="rounded bg-[#CCFBF1] px-2 py-0.5 font-extrabold tabular-nums text-[#134E4A]">
                                                    {formatJumlah(it.berat_atau_jumlah, it.jenis_layanan?.satuan_hitung)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {selectedItem.status_antar === 'Gagal' && selectedItem.alasan_gagal && (
                                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900">
                                        <div className="font-bold">Laporan Gagal Antar: {selectedItem.alasan_gagal}</div>
                                        {selectedItem.jadwal_ulang && (
                                            <div className="text-[11px] font-semibold text-rose-700 mt-1">
                                                Jadwal Antar Ulang: {formatTanggal(selectedItem.jadwal_ulang)}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end border-t border-teal-100 bg-[#F6FBF9] px-5 py-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setSelectedItemId(null)}
                                    className="min-h-[38px] rounded-lg bg-[#134E4A] px-5 text-xs font-bold text-white hover:bg-[#0D9488] transition cursor-pointer"
                                >
                                    Tutup Rincian
                                </button>
                            </div>
                        </div>
                    );
                })()}
            </Modal>
        </AuthenticatedLayout>
    );
}
