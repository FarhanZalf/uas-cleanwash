import {
    IconCheck,
    IconClock,
    IconReport,
    IconSearch,
    IconUsers,
    IconWasher,
} from '@/Components/LineIcons';
import NotaDetailModal from '@/Components/NotaDetailModal';
import { StatusBayar, StatusProses } from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatRupiah, formatTanggalWaktu } from '@/utils/format';
import { Head, Link, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';

const PILIHAN_PERIODE = [
    { key: 'harian_7', label: '7 Hari', statKey: 'pendapatan7Hari' },
    { key: 'harian_30', label: '30 Hari', statKey: 'pendapatan30Hari' },
    { key: 'bulanan_12', label: '12 Bulan', statKey: 'pendapatan12Bulan' },
];

function formatSkalaRupiah(nilai) {
    const num = Number(nilai) || 0;
    if (num === 0) return 'Rp 0';
    if (num >= 1000000) {
        const jt = num / 1000000;
        return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1)}jt`;
    }
    if (num >= 1000) {
        return `Rp ${Math.round(num / 1000)}rb`;
    }
    return `Rp ${Math.round(num)}`;
}

export default function KasirDashboard({ stats, trenPendapatan, transaksiTerbaru, filters }) {
    const [selectedNotaId, setSelectedNotaId] = useState(null);
    const [search, setSearch] = useState(filters?.search || '');
    const [periode, setPeriode] = useState('harian_7');
    const [hoverIndex, setHoverIndex] = useState(null);

    const daftar = Array.isArray(transaksiTerbaru)
        ? transaksiTerbaru
        : transaksiTerbaru?.data || [];
    const links = !Array.isArray(transaksiTerbaru) ? transaksiTerbaru?.links || [] : [];
    const selectedNota = daftar.find((t) => t.id === selectedNotaId) || null;

    // Ambil dataset sesuai periode yang dipilih (7 Hari, 30 Hari, atau 12 Bulan)
    const dataTren = useMemo(() => {
        if (Array.isArray(trenPendapatan)) {
            return trenPendapatan.map((d) => ({
                key: d.tanggal,
                xLabel: d.hari,
                subLabel: d.label,
                fullLabel: `${d.hari}, ${d.label}`,
                nominal: Number(d.nominal) || 0,
            }));
        }
        return trenPendapatan?.[periode] || [];
    }, [trenPendapatan, periode]);

    const totalPeriodeIni = useMemo(() => {
        const conf = PILIHAN_PERIODE.find((p) => p.key === periode);
        if (conf && stats?.[conf.statKey] !== undefined) {
            return stats[conf.statKey];
        }
        return dataTren.reduce((acc, item) => acc + (Number(item.nominal) || 0), 0);
    }, [periode, stats, dataTren]);

    // Hitung skala Sumbu Y (dibulatkan ke kelipatan 20.000 / 50.000 terdekat agar rapi)
    const maxRaw = Math.max(...dataTren.map((d) => Number(d.nominal) || 0), 0);
    const stepY = maxRaw > 200000 ? 50000 : maxRaw > 80000 ? 25000 : 20000;
    const maxY = Math.max(Math.ceil((maxRaw || 60000) / stepY) * stepY, 60000);
    const yTicks = [maxY, Math.round(maxY * 0.75), Math.round(maxY * 0.5), Math.round(maxY * 0.25), 0];

    // Geometri SVG Grafik Sumbu X & Y
    const svgWidth = 640;
    const svgHeight = 220;
    const padLeft = 64;
    const padRight = 20;
    const padTop = 18;
    const padBottom = 38;
    const plotWidth = svgWidth - padLeft - padRight;
    const plotHeight = svgHeight - padTop - padBottom;

    const points = dataTren.map((item, idx) => {
        const count = Math.max(dataTren.length - 1, 1);
        const x = padLeft + (idx / count) * plotWidth;
        const val = Number(item.nominal) || 0;
        const y = padTop + plotHeight - (Math.min(val, maxY) / maxY) * plotHeight;
        return { ...item, idx, x, y, val };
    });

    const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath =
        points.length > 0
            ? `M ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} ` +
              points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
              ` L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
            : '';

    const activePoint =
        hoverIndex !== null && points[hoverIndex]
            ? points[hoverIndex]
            : points.slice().reverse().find((p) => p.val > 0) || points[points.length - 1] || null;

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(
            route('kasir.dashboard'),
            { search: search || undefined },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleResetSearch = () => {
        setSearch('');
        router.get(route('kasir.dashboard'), {}, { preserveState: true, preserveScroll: true });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-lg font-bold text-[#134E4A]">Dashboard</h1>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
                {/* 4 Kartu Ringkasan Operasional */}
                <section aria-label="Ringkasan metrik operasional" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white p-3.5 rounded-xl border border-teal-200/80 flex items-center justify-between">
                        <div>
                            <span className="text-xs font-bold text-slate-500">Total Pelanggan</span>
                            <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#134E4A]">
                                {stats?.totalPelanggan || 0}
                            </div>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-teal-200 bg-[#CCFBF1] text-[#134E4A]">
                            <IconUsers className="h-4 w-4" />
                        </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-teal-200/80 flex items-center justify-between">
                        <div>
                            <span className="text-xs font-bold text-slate-500">Transaksi Aktif</span>
                            <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#134E4A]">
                                {stats?.transaksiAktif || 0}
                            </div>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-800">
                            <IconWasher className="h-4 w-4" />
                        </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-teal-200/80 flex items-center justify-between">
                        <div>
                            <span className="text-xs font-bold text-slate-500">Tagihan Tempo</span>
                            <div className="mt-1 text-2xl font-extrabold tabular-nums text-rose-700">
                                {stats?.transaksiTempo || 0}
                            </div>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-800">
                            <IconClock className="h-4 w-4" />
                        </span>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-teal-200/80 flex items-center justify-between">
                        <div>
                            <span className="text-xs font-bold text-slate-500">Transaksi Selesai</span>
                            <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#0D9488]">
                                {stats?.transaksiSelesai || 0}
                            </div>
                        </div>
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-teal-200 bg-[#CCFBF1] text-[#134E4A]">
                            <IconCheck className="h-4 w-4" />
                        </span>
                    </div>
                </section>

                {/* Grafik Tren Pendapatan (Sumbu X & Y) + Ringkasan Keuangan Proporsional */}
                <section
                    aria-labelledby="heading-tren-pendapatan"
                    className="grid grid-cols-1 gap-4 lg:grid-cols-12"
                >
                    {/* Panel Kiri (7 Kolom): Grafik Garis Tren Pendapatan Bersumbu X dan Y */}
                    <div className="lg:col-span-7 rounded-xl border border-teal-200/80 bg-white overflow-hidden flex flex-col justify-between">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-100 bg-[#F6FBF9] px-4 py-2.5">
                            <div className="flex items-center gap-2">
                                <IconReport className="h-4 w-4 text-[#0D9488]" />
                                <h2 id="heading-tren-pendapatan" className="text-xs font-bold text-[#134E4A]">
                                    Grafik Tren Pendapatan Masuk
                                </h2>
                            </div>

                            {/* Pilihan Rentang Waktu: 7 Hari, 30 Hari, 12 Bulan */}
                            <div className="inline-flex rounded-lg border border-teal-200 bg-white p-0.5">
                                {PILIHAN_PERIODE.map((p) => {
                                    const aktif = periode === p.key;
                                    return (
                                        <button
                                            key={p.key}
                                            type="button"
                                            onClick={() => {
                                                setPeriode(p.key);
                                                setHoverIndex(null);
                                            }}
                                            className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                                                aktif
                                                    ? 'bg-[#0D9488] text-white'
                                                    : 'text-slate-600 hover:bg-[#F6FBF9] hover:text-[#134E4A]'
                                            }`}
                                        >
                                            {p.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-4">
                            {/* Info Titik Koordinat (X, Y) Aktif & Total Periode */}
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                                    {activePoint ? (
                                        <span className="text-slate-600">
                                            Waktu (X): <strong className="text-[#134E4A]">{activePoint.fullLabel}</strong> · Pendapatan (Y):{' '}
                                            <strong className="tabular-nums text-[#0D9488]">{formatRupiah(activePoint.val)}</strong>
                                        </span>
                                    ) : (
                                        <span className="text-slate-500">Arahkan kursor ke titik grafik</span>
                                    )}
                                </div>
                                <span className="font-extrabold tabular-nums text-[#134E4A]">
                                    Total ({PILIHAN_PERIODE.find((p) => p.key === periode)?.label}): {formatRupiah(totalPeriodeIni)}
                                </span>
                            </div>

                            {/* Kanvas SVG Grafik Garis dengan Sumbu Y (Rupiah) & Sumbu X (Waktu) */}
                            <div className="w-full overflow-x-auto">
                                <svg
                                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                                    className="w-full h-48 select-none"
                                    role="img"
                                    aria-label="Grafik garis tren pendapatan dengan sumbu X waktu dan sumbu Y nominal rupiah"
                                >
                                    <defs>
                                        <linearGradient id="cleanwashAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#0D9488" stopOpacity="0.28" />
                                            <stop offset="100%" stopColor="#CCFBF1" stopOpacity="0.05" />
                                        </linearGradient>
                                    </defs>

                                    {/* Garis Bantu Horizontal & Label Skala Sumbu Y (Vertikal) */}
                                    {yTicks.map((tickVal, i) => {
                                        const yPos = padTop + (i / (yTicks.length - 1)) * plotHeight;
                                        return (
                                            <g key={i}>
                                                <line
                                                    x1={padLeft}
                                                    y1={yPos}
                                                    x2={svgWidth - padRight}
                                                    y2={yPos}
                                                    stroke={i === yTicks.length - 1 ? '#0D9488' : '#E2E8F0'}
                                                    strokeWidth={i === yTicks.length - 1 ? '1.5' : '1'}
                                                    strokeDasharray={i === yTicks.length - 1 ? undefined : '4 4'}
                                                />
                                                <text
                                                    x={padLeft - 8}
                                                    y={yPos + 4}
                                                    textAnchor="end"
                                                    className="fill-slate-500 text-[10px] font-bold"
                                                >
                                                    {formatSkalaRupiah(tickVal)}
                                                </text>
                                            </g>
                                        );
                                    })}

                                    {/* Garis Sumbu Y Vertikal Kiri */}
                                    <line
                                        x1={padLeft}
                                        y1={padTop}
                                        x2={padLeft}
                                        y2={padTop + plotHeight}
                                        stroke="#0D9488"
                                        strokeWidth="1.5"
                                    />

                                    {/* Area Arsiran di Bawah Kurva */}
                                    {areaPath && <path d={areaPath} fill="url(#cleanwashAreaGrad)" />}

                                    {/* Garis Kurva Tren (Line Chart) */}
                                    {points.length > 1 && (
                                        <polyline
                                            fill="none"
                                            stroke="#0D9488"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            points={polylinePoints}
                                        />
                                    )}

                                    {/* Titik Koordinat (X, Y) & Label Sumbu X (Horizontal) */}
                                    {points.map((pt, idx) => {
                                        const showXLabel =
                                            periode !== 'harian_30' ||
                                            idx % 5 === 0 ||
                                            idx === points.length - 1;
                                        const isHovered = activePoint?.idx === idx;

                                        return (
                                            <g
                                                key={pt.key || idx}
                                                onMouseEnter={() => setHoverIndex(idx)}
                                                className="cursor-pointer"
                                            >
                                                {/* Garis Vertikal Bantu Saat Titik Disorot */}
                                                {isHovered && (
                                                    <line
                                                        x1={pt.x}
                                                        y1={padTop}
                                                        x2={pt.x}
                                                        y2={padTop + plotHeight}
                                                        stroke="#0D9488"
                                                        strokeWidth="1"
                                                        strokeDasharray="2 2"
                                                    />
                                                )}

                                                {/* Titik Data (X, Y) */}
                                                <circle
                                                    cx={pt.x}
                                                    cy={pt.y}
                                                    r={isHovered ? 5.5 : periode === 'harian_30' ? 3 : 4}
                                                    fill={pt.val > 0 || isHovered ? '#0D9488' : '#FFFFFF'}
                                                    stroke="#134E4A"
                                                    strokeWidth={isHovered ? '2' : '1.5'}
                                                />

                                                {/* Label Nominal di Atas Titik yang Bernilai > 0 */}
                                                {pt.val > 0 && (periode !== 'harian_30' || isHovered) && (
                                                    <text
                                                        x={pt.x}
                                                        y={Math.max(pt.y - 8, 11)}
                                                        textAnchor="middle"
                                                        className="fill-[#134E4A] text-[10px] font-extrabold"
                                                    >
                                                        {formatSkalaRupiah(pt.val).replace('Rp ', '')}
                                                    </text>
                                                )}

                                                {/* Label Sumbu X di Bawah */}
                                                {showXLabel && (
                                                    <>
                                                        <line
                                                            x1={pt.x}
                                                            y1={padTop + plotHeight}
                                                            x2={pt.x}
                                                            y2={padTop + plotHeight + 4}
                                                            stroke="#0D9488"
                                                            strokeWidth="1.2"
                                                        />
                                                        <text
                                                            x={pt.x}
                                                            y={padTop + plotHeight + 16}
                                                            textAnchor="middle"
                                                            className="fill-[#134E4A] text-[10px] font-bold"
                                                        >
                                                            {pt.xLabel}
                                                        </text>
                                                        {periode === 'harian_7' && (
                                                            <text
                                                                x={pt.x}
                                                                y={padTop + plotHeight + 28}
                                                                textAnchor="middle"
                                                                className="fill-slate-400 text-[9px] font-medium"
                                                            >
                                                                {pt.subLabel}
                                                            </text>
                                                        )}
                                                    </>
                                                )}

                                                {/* Area Sentuh Transparan */}
                                                <rect
                                                    x={pt.x - plotWidth / Math.max(points.length * 2, 2)}
                                                    y={padTop}
                                                    width={plotWidth / Math.max(points.length, 1)}
                                                    height={plotHeight + padBottom}
                                                    fill="transparent"
                                                />
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>
                        </div>
                    </div>

                    {/* Panel Kanan (5 Kolom): Ringkasan Keuangan Seimbang */}
                    <div className="lg:col-span-5 rounded-xl border border-teal-200/80 bg-white overflow-hidden flex flex-col justify-between">
                        <div className="flex items-center justify-between border-b border-teal-100 bg-[#F6FBF9] px-4 py-2.5">
                            <h2 className="text-xs font-bold text-[#134E4A]">Ringkasan Keuangan</h2>
                            <Link
                                href={route('kasir.laporan.index')}
                                className="text-[11px] font-bold text-[#0D9488] hover:underline"
                            >
                                Buka Laporan Keuangan →
                            </Link>
                        </div>

                        <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-center">
                            <div className="flex items-center justify-between rounded-xl border border-teal-100 bg-white px-4 py-3">
                                <div>
                                    <span className="block text-xs font-bold text-slate-600">
                                        Total Tagihan Transaksi
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                        Nilai seluruh nota aktif & selesai
                                    </span>
                                </div>
                                <div className="text-lg font-black tabular-nums text-[#134E4A]">
                                    {formatRupiah(stats?.totalOmzet || 0)}
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-[#F6FBF9] px-4 py-3">
                                <div>
                                    <span className="block text-xs font-bold text-[#134E4A]">
                                        Pendapatan Masuk Hari Ini
                                    </span>
                                    <span className="text-[11px] text-slate-500">
                                        Uang diterima kasir hari ini
                                    </span>
                                </div>
                                <div className="text-lg font-black tabular-nums text-[#0D9488]">
                                    {formatRupiah(stats?.pendapatanHariIni || 0)}
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-3">
                                <div>
                                    <span className="block text-xs font-bold text-rose-800">
                                        Sisa Belum Dibayar (Piutang)
                                    </span>
                                    <span className="text-[11px] text-rose-700/80">
                                        Tagihan DP & Tempo belum lunas
                                    </span>
                                </div>
                                <div className="text-lg font-black tabular-nums text-rose-700">
                                    {formatRupiah(stats?.totalPiutang || 0)}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Bar Pencarian Full-Width */}
                <div className="rounded-xl border border-teal-200/80 bg-white p-3.5">
                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nomor nota (CW-...) atau nama pelanggan..."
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

                {/* Tabel Daftar Transaksi */}
                <section aria-labelledby="heading-transaksi-terbaru" className="bg-white rounded-xl border border-teal-200/80 overflow-hidden">
                    <div className="px-5 py-3 border-b border-teal-100 bg-[#F6FBF9] flex items-center justify-between">
                        <h2 id="heading-transaksi-terbaru" className="text-xs font-bold text-[#134E4A]">
                            Daftar Transaksi Terbaru
                        </h2>
                        <Link
                            href={route('kasir.transaksi.index')}
                            className="text-xs font-bold text-[#0D9488] hover:underline"
                        >
                            Kelola Transaksi →
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-700">
                            <thead className="bg-white font-bold text-[#134E4A] border-b border-teal-100">
                                <tr>
                                    <th scope="col" className="px-5 py-3">No. Nota</th>
                                    <th scope="col" className="px-5 py-3">Pelanggan</th>
                                    <th scope="col" className="px-5 py-3">Waktu Terima</th>
                                    <th scope="col" className="px-5 py-3">Tahap</th>
                                    <th scope="col" className="px-5 py-3">Pembayaran</th>
                                    <th scope="col" className="px-5 py-3 text-right">Sisa Tagihan</th>
                                    <th scope="col" className="px-5 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-teal-100/70">
                                {daftar.length > 0 ? (
                                    daftar.map((t) => (
                                        <tr key={t.id} className="hover:bg-[#F6FBF9] transition">
                                            <td className="px-5 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedNotaId(t.id)}
                                                    className="font-mono font-bold text-[#134E4A] hover:text-[#0D9488] underline-offset-4 hover:underline cursor-pointer"
                                                >
                                                    {t.no_nota}
                                                </button>
                                            </td>
                                            <td className="px-5 py-3 font-bold text-slate-800">
                                                {t.pelanggan?.nama}
                                            </td>
                                            <td className="px-5 py-3 text-slate-600">
                                                {formatTanggalWaktu(t.tanggal_terima)}
                                            </td>
                                            <td className="px-5 py-3">
                                                <StatusProses status={t.status_proses_terkini} />
                                            </td>
                                            <td className="px-5 py-3">
                                                <StatusBayar status={t.status_bayar} />
                                            </td>
                                            <td className="px-5 py-3 text-right font-bold tabular-nums text-[#134E4A]">
                                                {formatRupiah(t.sisa_tagihan)}
                                            </td>
                                            <td className="px-5 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedNotaId(t.id)}
                                                    className="inline-flex min-h-[32px] items-center rounded-lg border border-teal-200 bg-[#F6FBF9] px-3 text-xs font-bold text-[#0D9488] hover:bg-[#CCFBF1] hover:text-[#134E4A] transition cursor-pointer"
                                                >
                                                    Lihat Nota
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-5 py-8 text-center text-xs text-slate-500">
                                            Belum ada transaksi.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {links.length > 0 && (
                        <div className="border-t border-teal-100 bg-[#F6FBF9] px-5 py-2.5 flex items-center justify-end">
                            <div className="flex flex-wrap gap-1">
                                {links.map((link, idx) =>
                                    link.url ? (
                                        <Link
                                            key={idx}
                                            href={link.url}
                                            preserveState
                                            preserveScroll
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                            className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                                                link.active
                                                    ? 'bg-[#0D9488] text-white'
                                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                            }`}
                                        />
                                    ) : (
                                        <span
                                            key={idx}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                            className="rounded-md border border-slate-200 bg-white/60 px-2.5 py-1 text-xs font-bold text-slate-400"
                                        />
                                    ),
                                )}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <NotaDetailModal
                show={Boolean(selectedNota)}
                transaksi={selectedNota}
                onClose={() => setSelectedNotaId(null)}
            />
        </AuthenticatedLayout>
    );
}
