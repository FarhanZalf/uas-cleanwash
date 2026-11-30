<?php

namespace App\Http\Controllers;

use App\Models\DetailPengantaran;
use App\Models\Pelanggan;
use App\Models\Pembayaran;
use App\Models\Pengantaran;
use App\Models\TransaksiLaundry;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Dispatcher utama: arahkan user sesuai peran masing-masing.
     */
    public function index(Request $request): RedirectResponse
    {
        $user = $request->user();

        return match ($user->peran) {
            'Kasir' => redirect()->route('kasir.dashboard'),
            'Produksi' => redirect()->route('produksi.dashboard'),
            'Antar' => redirect()->route('antar.dashboard'),
            default => abort(403, 'Peran petugas tidak dikenali.'),
        };
    }

    /**
     * Dashboard untuk Role Kasir (Merangkap Admin).
     */
    public function kasir(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));

        $totalPelanggan = Pelanggan::count();
        $transaksiAktif = TransaksiLaundry::where('status_transaksi', 'Aktif')->count();
        $transaksiSelesai = TransaksiLaundry::where('status_transaksi', 'Selesai')->count();
        $transaksiTempo = TransaksiLaundry::where('status_bayar', 'Tempo')
            ->where('status_transaksi', '!=', 'Batal')
            ->where('sisa_tagihan', '>', 0)
            ->count();

        $transaksiTerbaru = TransaksiLaundry::with([
            'pelanggan',
            'petugas:id,kode_petugas,nama_petugas',
            'voucher',
            'detailPakaian.jenisLayanan:id,kode_layanan,nama_layanan,satuan_hitung,kecepatan',
            'detailPakaian.laporanKerusakan.petugas:id,nama_petugas',
            'detailPengantaran.pengantaran.petugas:id,nama_petugas',
            'pembayaran.petugas:id,nama_petugas',
            'riwayatStatusProses.petugas:id,nama_petugas',
        ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('no_nota', 'like', "%{$search}%")
                        ->orWhereHas('pelanggan', function ($p) use ($search) {
                            $p->where('nama', 'like', "%{$search}%")
                                ->orWhere('no_telepon', 'like', "%{$search}%");
                        });
                });
            })
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        // Tren Pendapatan: 7 Hari, 30 Hari, dan 12 Bulan
        $namaHari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        $namaBulan = [1 => 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

        // 1. Data 7 Hari Terakhir
        $tren7Hari = [];
        $pendapatan7Hari = 0.0;
        for ($i = 6; $i >= 0; $i--) {
            $tgl = Carbon::today()->subDays($i);
            $nominal = (float) Pembayaran::whereDate('tanggal_bayar', $tgl->toDateString())->sum('nominal');
            $pendapatan7Hari += $nominal;
            $tren7Hari[] = [
                'key' => $tgl->toDateString(),
                'xLabel' => $namaHari[$tgl->dayOfWeek],
                'subLabel' => $tgl->format('d M'),
                'fullLabel' => $namaHari[$tgl->dayOfWeek] . ', ' . $tgl->format('d M Y'),
                'nominal' => $nominal,
            ];
        }

        // 2. Data 30 Hari Terakhir
        $tren30Hari = [];
        $pendapatan30Hari = 0.0;
        for ($i = 29; $i >= 0; $i--) {
            $tgl = Carbon::today()->subDays($i);
            $nominal = (float) Pembayaran::whereDate('tanggal_bayar', $tgl->toDateString())->sum('nominal');
            $pendapatan30Hari += $nominal;
            $tren30Hari[] = [
                'key' => $tgl->toDateString(),
                'xLabel' => $tgl->format('d/m'),
                'subLabel' => $tgl->format('d M'),
                'fullLabel' => $tgl->format('d M Y'),
                'nominal' => $nominal,
            ];
        }

        // 3. Data 12 Bulan Terakhir
        $tren12Bulan = [];
        $pendapatan12Bulan = 0.0;
        for ($i = 11; $i >= 0; $i--) {
            $bln = Carbon::today()->startOfMonth()->subMonths($i);
            $nominal = (float) Pembayaran::whereYear('tanggal_bayar', $bln->year)
                ->whereMonth('tanggal_bayar', $bln->month)
                ->sum('nominal');
            $pendapatan12Bulan += $nominal;
            $labelBln = $namaBulan[(int) $bln->month];
            $tren12Bulan[] = [
                'key' => $bln->format('Y-m'),
                'xLabel' => $labelBln,
                'subLabel' => $bln->format('Y'),
                'fullLabel' => $labelBln . ' ' . $bln->format('Y'),
                'nominal' => $nominal,
            ];
        }

        $pendapatanHariIni = (float) Pembayaran::whereDate('tanggal_bayar', Carbon::today()->toDateString())->sum('nominal');
        $totalPiutang = (float) TransaksiLaundry::where('status_transaksi', '!=', 'Batal')
            ->where('sisa_tagihan', '>', 0)
            ->sum('sisa_tagihan');
        $totalOmzet = (float) TransaksiLaundry::where('status_transaksi', '!=', 'Batal')->sum('total_harga');

        return Inertia::render('Kasir/Dashboard', [
            'stats' => [
                'totalPelanggan' => $totalPelanggan,
                'transaksiAktif' => $transaksiAktif,
                'transaksiSelesai' => $transaksiSelesai,
                'transaksiTempo' => $transaksiTempo,
                'pendapatanHariIni' => $pendapatanHariIni,
                'pendapatan7Hari' => $pendapatan7Hari,
                'pendapatan30Hari' => $pendapatan30Hari,
                'pendapatan12Bulan' => $pendapatan12Bulan,
                'totalPiutang' => $totalPiutang,
                'totalOmzet' => $totalOmzet,
            ],
            'trenPendapatan' => [
                'harian_7' => $tren7Hari,
                'harian_30' => $tren30Hari,
                'bulanan_12' => $tren12Bulan,
            ],
            'transaksiTerbaru' => $transaksiTerbaru,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    /**
     * Dashboard untuk Role Produksi.
     */
    public function produksi(): Response
    {
        $antreanCucian = TransaksiLaundry::with(['pelanggan', 'detailPakaian.jenisLayanan'])
            ->where('status_transaksi', 'Aktif')
            ->whereIn('status_proses_terkini', ['Diterima', 'Dicuci', 'Dikeringkan', 'Disetrika'])
            ->orderBy('tanggal_terima', 'asc')
            ->get();

        $countPerTahap = [
            'Diterima' => TransaksiLaundry::where('status_transaksi', 'Aktif')->where('status_proses_terkini', 'Diterima')->count(),
            'Dicuci' => TransaksiLaundry::where('status_transaksi', 'Aktif')->where('status_proses_terkini', 'Dicuci')->count(),
            'Dikeringkan' => TransaksiLaundry::where('status_transaksi', 'Aktif')->where('status_proses_terkini', 'Dikeringkan')->count(),
            'Disetrika' => TransaksiLaundry::where('status_transaksi', 'Aktif')->where('status_proses_terkini', 'Disetrika')->count(),
            'Selesai' => TransaksiLaundry::where('status_transaksi', 'Aktif')->where('status_proses_terkini', 'Selesai')->count(),
        ];

        return Inertia::render('Produksi/Dashboard', [
            'antreanCucian' => $antreanCucian,
            'countPerTahap' => $countPerTahap,
        ]);
    }

    /**
     * Dashboard untuk Role Antar (Kurir Mobile-Optimized).
     */
    public function antar(Request $request): Response
    {
        $petugas = $request->user();

        // Ambil kloter pengantaran aktif kurir yang sedang login
        $jadwalAktif = Pengantaran::with(['detailPengantaran.transaksiLaundry.pelanggan'])
            ->where('petugas_id', $petugas->id)
            ->latest('tanggal_antar')
            ->get();

        $tugasHariIni = DetailPengantaran::whereHas('pengantaran', function ($q) use ($petugas) {
            $q->where('petugas_id', $petugas->id);
        })
        ->with(['transaksiLaundry.pelanggan', 'pengantaran'])
        ->whereIn('status_antar', ['Menunggu', 'Diambil', 'DalamPerjalanan'])
        ->get();

        return Inertia::render('Antar/Dashboard', [
            'jadwalAktif' => $jadwalAktif,
            'tugasHariIni' => $tugasHariIni,
        ]);
    }
}
