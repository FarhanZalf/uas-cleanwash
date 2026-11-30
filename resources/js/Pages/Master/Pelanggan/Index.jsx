import { IconPin, IconSearch } from '@/Components/LineIcons';
import LocationMapPicker, { buildGoogleMapsUrl } from '@/Components/LocationMapPicker';
import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function PelangganIndex({ pelanggan, filters, nextKode }) {
    const [search, setSearch] = useState(filters?.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [deletingItem, setDeletingItem] = useState(null);

    // Form Tambah Pelanggan
    const createForm = useForm({
        kode_pelanggan: nextKode,
        nama: '',
        no_telepon: '',
        alamat: '',
        hak_bayar_belakangan: false,
    });

    // Form Edit Pelanggan
    const editForm = useForm({
        kode_pelanggan: '',
        nama: '',
        no_telepon: '',
        alamat: '',
        hak_bayar_belakangan: false,
    });

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(route('kasir.pelanggan.index'), { search }, { preserveState: true });
    };

    const handleResetSearch = () => {
        setSearch('');
        router.get(route('kasir.pelanggan.index'), {}, { preserveState: true });
    };

    const openCreateModal = () => {
        createForm.reset();
        createForm.setData('kode_pelanggan', nextKode);
        createForm.clearErrors();
        setIsCreateOpen(true);
    };

    const submitCreate = (e) => {
        e.preventDefault();
        createForm.post(route('kasir.pelanggan.store'), {
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        editForm.setData({
            kode_pelanggan: item.kode_pelanggan,
            nama: item.nama,
            no_telepon: item.no_telepon,
            alamat: item.alamat || '',
            hak_bayar_belakangan: Boolean(item.hak_bayar_belakangan),
        });
        editForm.clearErrors();
    };

    const submitEdit = (e) => {
        e.preventDefault();
        editForm.put(route('kasir.pelanggan.update', editingItem.id), {
            onSuccess: () => {
                setEditingItem(null);
                editForm.reset();
            },
        });
    };

    const submitDelete = () => {
        if (!deletingItem) return;
        router.delete(route('kasir.pelanggan.destroy', deletingItem.id), {
            onSuccess: () => setDeletingItem(null),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-lg font-bold text-[#134E4A]">
                        Pelanggan
                    </h1>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex min-h-[40px] items-center justify-center px-4 bg-[#0D9488] hover:bg-[#134E4A] text-white text-xs font-bold rounded-lg transition"
                    >
                        + Tambah Pelanggan
                    </button>
                </div>
            }
        >
            <Head title="Master Pelanggan" />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
                {/* Search Bar Seragam Full-Width */}
                <div className="bg-white p-4 rounded-xl border border-teal-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <form onSubmit={handleSearch} className="flex-1 w-full flex items-center gap-2">
                        <div className="relative flex-1">
                            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari berdasarkan nama, kode pelanggan, atau nomor HP/WA..."
                                className="block w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488] pl-10 pr-3.5 py-2"
                            />
                        </div>
                        <button
                            type="submit"
                            className="min-h-[38px] px-4 bg-[#0D9488] hover:bg-[#134E4A] text-white text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                            Cari
                        </button>
                        {filters?.search && (
                            <button
                                type="button"
                                onClick={handleResetSearch}
                                className="min-h-[38px] px-3.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
                            >
                                Reset
                            </button>
                        )}
                    </form>
                    <div className="text-xs font-bold text-[#134E4A] bg-[#CCFBF1]/60 px-3 py-2 rounded-lg border border-teal-200 shrink-0">
                        Total: {pelanggan?.total || 0} Pelanggan
                    </div>
                </div>

                {/* Table Data */}
                <div className="bg-white rounded-2xl border border-teal-100 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-600">
                            <thead className="bg-[#F6FBF9] text-[11px] uppercase font-bold text-[#134E4A] border-b border-teal-100">
                                <tr>
                                    <th className="px-5 py-3.5">Kode</th>
                                    <th className="px-5 py-3.5">Nama Lengkap</th>
                                    <th className="px-5 py-3.5">No. Telepon / WA</th>
                                    <th className="px-5 py-3.5">Alamat</th>
                                    <th className="px-5 py-3.5">Fasilitas Tempo</th>
                                    <th className="px-5 py-3.5 text-center">Riwayat</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-teal-50">
                                {pelanggan?.data && pelanggan.data.length > 0 ? (
                                    pelanggan.data.map((item) => (
                                        <tr key={item.id} className="hover:bg-teal-50/30 transition">
                                            <td className="px-5 py-3.5 font-mono font-bold text-teal-700">{item.kode_pelanggan}</td>
                                            <td className="px-5 py-3.5 font-bold text-slate-800">{item.nama}</td>
                                            <td className="px-5 py-3.5 font-medium text-slate-600">{item.no_telepon}</td>
                                            <td className="px-5 py-3.5 text-slate-600 max-w-xs">
                                                <div className="truncate" title={item.alamat}>
                                                    {item.alamat || '-'}
                                                </div>
                                                {item.alamat && (
                                                    <a
                                                        href={buildGoogleMapsUrl(item.alamat)}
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
                                                {item.hak_bayar_belakangan ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#CCFBF1] text-[#134E4A] border border-teal-200">
                                                        Diizinkan Tempo
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                                        Wajib Lunas
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5 text-center">
                                                <span className="text-[11px] font-semibold text-slate-600 px-2 py-0.5 rounded bg-slate-100">
                                                    {item.transaksi_laundry_count || 0} nota
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditModal(item)}
                                                    className="px-2.5 py-1 text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition"
                                                >
                                                    Ubah
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeletingItem(item)}
                                                    className="px-2.5 py-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
                                                >
                                                    Hapus
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-5 py-8 text-center text-slate-400">
                                            Tidak ada data pelanggan yang sesuai dengan pencarian.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="px-5 py-2.5 border-t border-teal-100 bg-[#F6FBF9] flex items-center justify-end">
                        {pelanggan?.links && (
                            <div className="flex flex-wrap gap-1">
                                {pelanggan.links.map((link, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        disabled={!link.url || link.active}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`px-2.5 py-1 text-xs rounded-md font-bold transition ${
                                            link.active
                                                ? 'bg-[#0D9488] text-white'
                                                : link.url
                                                  ? 'bg-white hover:bg-teal-50 text-slate-700 border border-slate-200 cursor-pointer'
                                                  : 'border border-slate-200 bg-white/60 text-slate-400 cursor-not-allowed'
                                        }`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal Tambah Pelanggan */}
            <Modal show={isCreateOpen} onClose={() => setIsCreateOpen(false)} maxWidth="lg">
                <form onSubmit={submitCreate} className="flex flex-col max-h-[88vh]">
                    <div className="flex items-center justify-between border-b border-teal-100 bg-[#F6FBF9] px-5 py-3.5 shrink-0">
                        <div>
                            <h3 className="text-base font-black text-[#134E4A]">Tambah Pelanggan Baru</h3>
                            <p className="text-[11px] text-slate-500">Lengkapi identitas dan titik lokasi pengantaran pelanggan.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsCreateOpen(false)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-white text-xs font-bold text-slate-600 hover:bg-[#CCFBF1] hover:text-[#134E4A] cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="p-5 space-y-3.5 overflow-y-auto">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                                <label className="block text-xs font-bold text-[#134E4A] mb-1">Kode Pelanggan</label>
                                <input
                                    type="text"
                                    value={createForm.data.kode_pelanggan}
                                    onChange={(e) => createForm.setData('kode_pelanggan', e.target.value)}
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488] font-mono font-bold"
                                    required
                                />
                                {createForm.errors.kode_pelanggan && (
                                    <p className="text-xs text-rose-600 mt-1">{createForm.errors.kode_pelanggan}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#134E4A] mb-1">Nama Lengkap</label>
                                <input
                                    type="text"
                                    value={createForm.data.nama}
                                    onChange={(e) => createForm.setData('nama', e.target.value)}
                                    placeholder="Nama lengkap"
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]"
                                    required
                                />
                                {createForm.errors.nama && (
                                    <p className="text-xs text-rose-600 mt-1">{createForm.errors.nama}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#134E4A] mb-1">No. Telepon / WA</label>
                                <input
                                    type="text"
                                    value={createForm.data.no_telepon}
                                    onChange={(e) => createForm.setData('no_telepon', e.target.value)}
                                    placeholder="081234567890"
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]"
                                    required
                                />
                                {createForm.errors.no_telepon && (
                                    <p className="text-xs text-rose-600 mt-1">{createForm.errors.no_telepon}</p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[#134E4A] mb-1">Alamat Lengkap & Titik Maps Kurir</label>
                            <textarea
                                value={createForm.data.alamat}
                                onChange={(e) => createForm.setData('alamat', e.target.value)}
                                rows="2"
                                placeholder="Alamat penjemputan / pengantaran cucian..."
                                className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]"
                            ></textarea>
                            {createForm.errors.alamat && (
                                <p className="text-xs text-rose-600 mt-1">{createForm.errors.alamat}</p>
                            )}
                            <LocationMapPicker
                                value={createForm.data.alamat}
                                onChange={(alamatBaru) => createForm.setData('alamat', alamatBaru)}
                            />
                        </div>

                        <div className="bg-[#F6FBF9] p-3 rounded-xl border border-teal-200/80">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={createForm.data.hak_bayar_belakangan}
                                    onChange={(e) => createForm.setData('hak_bayar_belakangan', e.target.checked)}
                                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                                />
                                <div>
                                    <span className="block text-xs font-bold text-[#134E4A]">
                                        Izin Ambil Pakaian Sebelum Lunas (Hak Tempo)
                                    </span>
                                    <span className="block text-[11px] text-slate-500">
                                        Pelanggan diizinkan menerima cucian dengan metode pembayaran tempo/tagihan bulanan.
                                    </span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-teal-100 bg-[#F6FBF9] px-5 py-3 shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsCreateOpen(false)}
                            className="min-h-[38px] px-4 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={createForm.processing}
                            className="min-h-[38px] px-5 bg-[#0D9488] hover:bg-[#134E4A] text-white text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                            {createForm.processing ? 'Menyimpan...' : 'Simpan Pelanggan'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Modal Ubah Pelanggan */}
            <Modal show={Boolean(editingItem)} onClose={() => setEditingItem(null)} maxWidth="lg">
                <form onSubmit={submitEdit} className="flex flex-col max-h-[88vh]">
                    <div className="flex items-center justify-between border-b border-teal-100 bg-[#F6FBF9] px-5 py-3.5 shrink-0">
                        <div>
                            <h3 className="text-base font-black text-[#134E4A]">Ubah Data Pelanggan</h3>
                            <p className="text-[11px] text-slate-500">Perbarui profil, titik lokasi maps, dan fasilitas tempo pelanggan.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-white text-xs font-bold text-slate-600 hover:bg-[#CCFBF1] hover:text-[#134E4A] cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>

                    <div className="p-5 space-y-3.5 overflow-y-auto">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                                <label className="block text-xs font-bold text-[#134E4A] mb-1">Kode Pelanggan</label>
                                <input
                                    type="text"
                                    value={editForm.data.kode_pelanggan}
                                    onChange={(e) => editForm.setData('kode_pelanggan', e.target.value)}
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488] font-mono font-bold"
                                    required
                                />
                                {editForm.errors.kode_pelanggan && (
                                    <p className="text-xs text-rose-600 mt-1">{editForm.errors.kode_pelanggan}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#134E4A] mb-1">Nama Lengkap</label>
                                <input
                                    type="text"
                                    value={editForm.data.nama}
                                    onChange={(e) => editForm.setData('nama', e.target.value)}
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]"
                                    required
                                />
                                {editForm.errors.nama && (
                                    <p className="text-xs text-rose-600 mt-1">{editForm.errors.nama}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-[#134E4A] mb-1">No. Telepon / WA</label>
                                <input
                                    type="text"
                                    value={editForm.data.no_telepon}
                                    onChange={(e) => editForm.setData('no_telepon', e.target.value)}
                                    className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]"
                                    required
                                />
                                {editForm.errors.no_telepon && (
                                    <p className="text-xs text-rose-600 mt-1">{editForm.errors.no_telepon}</p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-[#134E4A] mb-1">Alamat Lengkap & Titik Maps Kurir</label>
                            <textarea
                                value={editForm.data.alamat}
                                onChange={(e) => editForm.setData('alamat', e.target.value)}
                                rows="2"
                                className="w-full text-xs rounded-lg border-slate-300 focus:border-[#0D9488] focus:ring-[#0D9488]"
                            ></textarea>
                            {editForm.errors.alamat && (
                                <p className="text-xs text-rose-600 mt-1">{editForm.errors.alamat}</p>
                            )}
                            <LocationMapPicker
                                value={editForm.data.alamat}
                                onChange={(alamatBaru) => editForm.setData('alamat', alamatBaru)}
                            />
                        </div>

                        <div className="bg-[#F6FBF9] p-3 rounded-xl border border-teal-200/80">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={editForm.data.hak_bayar_belakangan}
                                    onChange={(e) => editForm.setData('hak_bayar_belakangan', e.target.checked)}
                                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                                />
                                <div>
                                    <span className="block text-xs font-bold text-[#134E4A]">
                                        Izin Ambil Pakaian Sebelum Lunas (Hak Tempo)
                                    </span>
                                    <span className="block text-[11px] text-slate-500">
                                        Pelanggan diizinkan menerima cucian dengan metode pembayaran tempo/tagihan bulanan.
                                    </span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-teal-100 bg-[#F6FBF9] px-5 py-3 shrink-0">
                        <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            className="min-h-[38px] px-4 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={editForm.processing}
                            className="min-h-[38px] px-5 bg-[#0D9488] hover:bg-[#134E4A] text-white text-xs font-bold rounded-lg transition cursor-pointer"
                        >
                            {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Modal Konfirmasi Hapus */}
            <Modal show={Boolean(deletingItem)} onClose={() => setDeletingItem(null)} maxWidth="sm">
                <div className="p-6 space-y-4 text-center">
                    <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-xl mx-auto">
                        ⚠️
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-800">Hapus Data Pelanggan?</h3>
                        <p className="text-xs text-slate-500 mt-1">
                            Anda akan menghapus data pelanggan <strong className="text-slate-700">{deletingItem?.nama}</strong> ({deletingItem?.kode_pelanggan}). Tindakan ini tidak dapat dibatalkan.
                        </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setDeletingItem(null)}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={submitDelete}
                            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition"
                        >
                            Ya, Hapus
                        </button>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
