import React, { useState } from 'react';
import { Users, UserPlus, Trash2, Edit2, CheckCircle, Sparkles, Mail, AlertCircle } from 'lucide-react';
import { ClassTeacher } from '../types';
import { INITIAL_TEACHERS } from '../utils/initialData';
import { needsRosterOverhaul } from '../utils/academic';

interface TeacherManagerProps {
  teachers: ClassTeacher[];
  allClasses: string[];
  onAddTeacher: (kelas: string, waliKelas: string, email?: string) => Promise<void>;
  onUpdateTeacher: (kelas: string, waliKelas: string, email?: string) => Promise<void>;
  onDeleteTeacher: (kelas: string) => Promise<void>;
  onApplyRosterOverhaul?: () => Promise<void>;
}

export default function TeacherManager({
  teachers,
  allClasses,
  onAddTeacher,
  onUpdateTeacher,
  onDeleteTeacher,
  onApplyRosterOverhaul,
}: TeacherManagerProps) {
  const [newKelas, setNewKelas] = useState('');
  const [newWali, setNewWali] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [editingKelas, setEditingKelas] = useState<string | null>(null);
  const [editingWali, setEditingWali] = useState('');
  const [editingEmail, setEditingEmail] = useState('');
  const [confirmOverhaul, setConfirmOverhaul] = useState(false);
  const [applyingOverhaul, setApplyingOverhaul] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showOverhaulCard = !!onApplyRosterOverhaul && needsRosterOverhaul(teachers);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!newKelas.trim() || !newWali.trim()) {
      setFeedback({ type: 'error', message: 'Harap lengkapi nama kelas dan nama wali kelas!' });
      return;
    }
    try {
      await onAddTeacher(newKelas.trim(), newWali.trim(), newEmail.trim() || undefined);
      setNewKelas('');
      setNewWali('');
      setNewEmail('');
      setFeedback({ type: 'success', message: 'Wali kelas berhasil didaftarkan.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal mendaftarkan wali kelas.',
      });
    }
  };

  const startEdit = (item: ClassTeacher) => {
    setEditingKelas(item.kelas);
    setEditingWali(item.waliKelas);
    setEditingEmail(item.email || '');
  };

  const handleUpdate = async (kelasName: string) => {
    setFeedback(null);
    if (!editingWali.trim()) {
      setFeedback({ type: 'error', message: 'Nama wali kelas tidak boleh kosong!' });
      return;
    }
    try {
      await onUpdateTeacher(kelasName, editingWali.trim(), editingEmail.trim() || undefined);
      setEditingKelas(null);
      setEditingWali('');
      setEditingEmail('');
      setFeedback({ type: 'success', message: `Data wali kelas ${kelasName} berhasil diperbarui.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal memperbarui data wali kelas.',
      });
    }
  };

  const handleApplyOverhaul = async () => {
    if (!onApplyRosterOverhaul || applyingOverhaul) return;
    setApplyingOverhaul(true);
    setFeedback(null);
    try {
      await onApplyRosterOverhaul();
      setConfirmOverhaul(false);
      setFeedback({
        type: 'success',
        message: 'Perombakan 8 tingkatan kelas, wali kelas, dan email login berhasil diterapkan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menerapkan perombakan wali kelas.',
      });
    } finally {
      setApplyingOverhaul(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
          <span className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">👩‍🏫</span>
          Manajemen Wali Kelas per Jenjang
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Daftarkan guru / ustadzah penanggung jawab beserta email akunnya untuk akses otomatis dan tanda tangan raport.
        </p>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`p-4 rounded-xl border text-sm font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      {showOverhaulCard && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
                <Sparkles size={17} className="text-amber-700" />
                <span>Perombakan Susunan 8 Kelas & Wali Kelas Baru Tersedia</span>
              </div>
              <p className="text-xs text-amber-900/90 leading-relaxed max-w-3xl">
                Memperbarui daftar kelas menjadi 8 tingkatan (termasuk pemisahan <strong>Kubro Awal Putra</strong> &amp; <strong>Kubro Awal Putri</strong>), menyalin mata pelajaran Kubro Awal ke kedua kelas baru, dan mengaitkan email Google masing-masing wali kelas.
              </p>
            </div>
            {!confirmOverhaul ? (
              <button
                type="button"
                onClick={() => setConfirmOverhaul(true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition shrink-0 cursor-pointer"
              >
                Terapkan Susunan Baru
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={applyingOverhaul}
                  onClick={handleApplyOverhaul}
                  className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs transition disabled:opacity-50 cursor-pointer"
                >
                  {applyingOverhaul ? 'Menerapkan...' : 'Ya, Terapkan Sekarang'}
                </button>
                <button
                  type="button"
                  disabled={applyingOverhaul}
                  onClick={() => setConfirmOverhaul(false)}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            {INITIAL_TEACHERS.map((t) => (
              <div key={t.kelas} className="bg-white/90 border border-amber-100 rounded-xl p-2.5">
                <div className="font-extrabold text-emerald-950">{t.kelas}</div>
                <div className="font-semibold text-slate-700 mt-0.5">{t.waliKelas}</div>
                {t.email && <div className="text-[11px] text-indigo-700 truncate">{t.email}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Table of Teachers */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-100 font-bold text-gray-800 text-sm flex items-center gap-2">
            <Users size={16} />
            <h3>Daftar Tanggung Jawab Kelas</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50/20 border-b border-slate-100 text-slate-600">
                <tr>
                  <th className="p-4 font-bold text-center w-12">No</th>
                  <th className="p-4 font-bold w-44">Kelas</th>
                  <th className="p-4 font-bold">Wali Kelas &amp; Email Akun</th>
                  <th className="p-4 font-bold text-center w-36">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((item, index) => {
                  const isEditing = editingKelas === item.kelas;

                  return (
                    <tr key={item.kelas} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 text-center text-slate-400">{index + 1}</td>
                      <td className="p-4 font-bold text-emerald-950">{item.kelas}</td>
                      <td className="p-4">
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              aria-label={`Nama wali kelas ${item.kelas}`}
                              value={editingWali}
                              onChange={(e) => setEditingWali(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-emerald-500"
                              placeholder="Nama lengkap & gelar"
                            />
                            <input
                              type="email"
                              aria-label={`Email wali kelas ${item.kelas}`}
                              value={editingEmail}
                              onChange={(e) => setEditingEmail(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500"
                              placeholder="Email login (opsional, misal: guru@gmail.com)"
                            />
                          </div>
                        ) : (
                          <div>
                            <div className="font-semibold text-slate-700">{item.waliKelas}</div>
                            {item.email && (
                              <div className="text-xs text-indigo-700 flex items-center gap-1 mt-0.5">
                                <Mail size={11} />
                                <span>{item.email}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdate(item.kelas)}
                              className="text-emerald-700 hover:text-emerald-800 font-bold text-xs bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-100 transition cursor-pointer"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKelas(null)}
                              className="text-slate-500 hover:text-slate-600 font-bold text-xs bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200 transition cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="text-blue-600 hover:text-blue-800 font-bold text-xs flex items-center gap-1 hover:underline cursor-pointer"
                            >
                              <Edit2 size={12} />
                              <span>Ubah</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTeacher(item.kelas)}
                              className="text-red-600 hover:text-red-800 font-bold text-xs flex items-center gap-1 hover:underline cursor-pointer"
                            >
                              <Trash2 size={12} />
                              <span>Hapus</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Create Form */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-4 h-fit">
          <h3 className="font-extrabold text-sm text-emerald-950 uppercase tracking-wider flex items-center gap-2 pb-2 border-b">
            <UserPlus size={16} />
            Tambah Hubungan Baru
          </h3>

          <form onSubmit={handleAdd} className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 block">Nama Kelas</label>
              <input
                type="text"
                required
                list="teacher-class-suggestions"
                value={newKelas}
                onChange={(e) => setNewKelas(e.target.value)}
                placeholder="Pilih atau ketik nama kelas"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-gray-800 outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <datalist id="teacher-class-suggestions">
                {allClasses.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 block">Nama Lengkap Wali Kelas &amp; Gelar</label>
              <input
                type="text"
                required
                value={newWali}
                onChange={(e) => setNewWali(e.target.value)}
                placeholder="Contoh: Ustadzah Zahra, S.Pd.I"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-gray-800 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 block">Email Login Wali Kelas (Opsional)</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="contoh@gmail.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-gray-800 outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="text-[10px] text-slate-400 leading-tight">
                *Membantu wali kelas langsung terhubung ke kelasnya saat login menggunakan email atau akun Google.
              </p>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-lg shadow-sm transition cursor-pointer"
            >
              Daftarkan Wali Kelas
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
