<?php

namespace App\Http\Controllers\Kasir;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kasir\PengantaranRequest;
use App\Models\DetailPengantaran;
use App\Models\Pengantaran;
use App\Models\Petugas;
use App\Models\TransaksiLaundry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PengantaranController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));

        // Pastikan seluruh cucian yang sudah Selesai dan memilih DiantarKurir otomatis masuk ke daftar pengantaran
        TransaksiLaundry::query()
            ->where('metode_pengambilan', 'DiantarKurir')
            ->where('status_proses_terkini', 'Selesai')
            ->where('status_transaksi', 'Aktif')
            ->get()
            ->each
            ->pastikanTugasPengantaranKurir();

        $daftarPengantaran = DetailPengantaran::query()
            ->with([
                'pengantaran.petugas:id,kode_petugas,nama_petugas,email',
                'transaksiLaundry.pelanggan',
                'transaksiLaundry.detailPakaian.jenisLayanan',
            ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->whereHas('transaksiLaundry', function ($t) use ($search) {
                        $t->where('no_nota', 'like', "%{$search}%")
                            ->orWhereHas('pelanggan', function ($p) use ($search) {
                                $p->where('nama', 'like', "%{$search}%")
                                    ->orWhere('alamat', 'like', "%{$search}%")
                                    ->orWhere('no_telepon', 'like', "%{$search}%");
                            });
                    })->orWhereHas('pengantaran.petugas', function ($ptg) use ($search) {
                        $ptg->where('nama_petugas', 'like', "%{$search}%");
                    });
                });
            })
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        $stats = [
            'total' => DetailPengantaran::count(),
            'menunggu' => DetailPengantaran::where('status_antar', 'Menunggu')->count(),
            'diproses' => DetailPengantaran::whereIn('status_antar', ['Diambil', 'DalamPerjalanan'])->count(),
            'diterima' => DetailPengantaran::where('status_antar', 'Diterima')->count(),
            'gagal' => DetailPengantaran::where('status_antar', 'Gagal')->count(),
        ];

        return Inertia::render('Kasir/Pengantaran/Index', [
            'daftarPengantaran' => $daftarPengantaran,
            'stats' => $stats,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(PengantaranRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $pengantaran = DB::transaction(function () use ($data) {
            $kode = $this->kodePengantaranBerikutnya();

            $kloter = Pengantaran::create([
                'kode_pengantaran' => $kode,
                'petugas_id' => $data['petugas_id'],
                'tanggal_antar' => $data['tanggal_antar'],
            ]);

            foreach ($data['transaksi_ids'] as $transaksiId) {
                DetailPengantaran::create([
                    'pengantaran_id' => $kloter->id,
                    'transaksi_laundry_id' => $transaksiId,
                    'status_antar' => 'Menunggu',
                ]);
            }

            return $kloter;
        });

        return redirect()->route('kasir.pengantaran.show', $pengantaran)
            ->with('success', "Kloter pengantaran {$pengantaran->kode_pengantaran} berhasil dijadwalkan.");
    }

    public function show(Pengantaran $pengantaran): Response
    {
        $pengantaran->load([
            'petugas:id,kode_petugas,nama_petugas,email',
            'detailPengantaran.transaksiLaundry.pelanggan',
            'detailPengantaran.transaksiLaundry.detailPakaian.jenisLayanan',
        ]);

        return Inertia::render('Kasir/Pengantaran/Show', [
            'pengantaran' => $pengantaran,
        ]);
    }

    private function kodePengantaranBerikutnya(): string
    {
        $prefix = 'ANT-' . now()->format('Ymd') . '-';

        $terakhir = Pengantaran::where('kode_pengantaran', 'like', $prefix . '%')
            ->lockForUpdate()
            ->orderByDesc('kode_pengantaran')
            ->value('kode_pengantaran');

        $urut = $terakhir ? ((int) substr($terakhir, -2)) + 1 : 1;

        return $prefix . str_pad((string) $urut, 2, '0', STR_PAD_LEFT);
    }
}
