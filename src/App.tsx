import React, { lazy, Suspense } from 'react';
import { AuthProvider, useAuthContext } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import MainLayout from './components/MainLayout';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
const StudentList = lazy(() => import('./components/StudentList'));
const StudentForm = lazy(() => import('./components/StudentForm'));
const SubjectManager = lazy(() => import('./components/SubjectManager'));
const TeacherManager = lazy(() => import('./components/TeacherManager'));
const SettingsManager = lazy(() => import('./components/SettingsManager'));
const LogViewer = lazy(() => import('./components/LogViewer'));
const UserManager = lazy(() => import('./components/UserManager'));
const MyProfile = lazy(() => import('./components/MyProfile'));
const BulkGradeEntry = lazy(() => import('./components/BulkGradeEntry'));
const RaportPrint = lazy(() => import('./components/RaportPrint'));
import {
  createStaffAccount,
  resetStaffPassword,
  deleteStaffAccount,
} from './lib/authFunctions';
import { INITIAL_CLASSES, INITIAL_TEACHERS } from './utils/initialData';
import { UserAccount } from './types';
import { Loader2 } from 'lucide-react';
import ClassList from './components/ClassList';
import AppNotice from './components/AppNotice';
import {
  buildRosterOverhaulClassSubjects,
  enrollNextTerm,
  getManagedClasses,
  inTerm,
  needsRosterOverhaul,
  planRisalatulMahidSwaps,
} from './utils/academic';
import { parseAcademicBackup } from './utils/backup';

function MainApp() {
  const {
    isLoggedIn,
    isLoadingAuth,
    currentUser,
    updateUserPassword,
    setCurrentUser,
    logout,
  } = useAuthContext();
  const {
    activeTab,
    setActiveTab,
    editingStudentId,
    setEditingStudentId,
    printStudentIds,
    setPrintStudentIds,
    isLoading,
    loadError,
    reloadData,
    students,
    saveStudent,
    saveStudentsBatch,
    deleteStudent,
    deleteStudentsBatch,
    subjects,
    saveSubject,
    deleteSubject,
    classSubjects,
    addClassSubject,
    removeClassSubject,
    saveClassSubjects,
    teachers,
    saveTeacher,
    deleteTeacher,
    settings,
    saveSettings,
    logs,
    addLog,
    clearAllLogs,
    users,
    saveUser,
    deleteUser,
    useCloudSync,
    setUseCloudSync,
    refreshUsersFromCloud,
  } = useApp();
  const [autoOpenPromo, setAutoOpenPromo] = React.useState(false);
  const [applyingOverhaul, setApplyingOverhaul] = React.useState(false);
  const [overhaulNotice, setOverhaulNotice] = React.useState('');
  const [dismissOverhaulBanner, setDismissOverhaulBanner] = React.useState(false);

  if (isLoadingAuth || (isLoggedIn && isLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-emerald-800 animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-700">
          Memuat Sistem Raport Diniyah...
        </p>
        <p className="text-xs text-slate-500 mt-1">
          PPTQ Al-Husna Bukit Raja Wali
        </p>
      </div>
    );
  }

  if (!isLoggedIn || !currentUser) {
    return (
      <Login
        users={users}
        settings={settings}
        useCloudSync={useCloudSync}
        onSaveLogo={async (logo) => {
          await saveSettings({ ...settings, logoSekolah: logo });
        }}
        onRefreshUsers={refreshUsersFromCloud}
      />
    );
  }

  if (loadError)
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="panel p-8 max-w-md text-center space-y-4">
          <h1 className="text-xl font-bold">Data belum dapat dimuat</h1>
          <p role="alert" className="text-sm text-slate-600">
            {loadError}
          </p>
          <button className="button-primary" onClick={reloadData}>
            Coba lagi
          </button>
          <button className="block mx-auto text-sm" onClick={logout}>
            Keluar akun
          </button>
        </div>
      </div>
    );

  const activeTermStudents = students.filter((student) =>
    inTerm(student, settings),
  );
  const printClass = (kelas: string) => {
    setPrintStudentIds(
      activeTermStudents.filter((s) => s.kelas === kelas).map((s) => s.id),
    );
    setActiveTab('raport-print');
  };
  const managedClasses = getManagedClasses(teachers, currentUser.fullname, currentUser.email);
  const assertCanEdit = (list: { kelas: string }[]) => {
    if (currentUser.role === 'admin') return;
    if (settings.nilaiRaportSelesai)
      throw new Error('Pengisian nilai telah dikunci oleh administrator.');
    if (list.some((s) => !managedClasses.includes(s.kelas)))
      throw new Error(
        'Anda hanya dapat mengubah santri di kelas yang Anda ampu.',
      );
  };

  // Active Print View (Full screen print mode)
  if (activeTab === 'raport-print') {
    return (
      <RaportPrint
        studentIds={printStudentIds}
        students={students}
        subjects={subjects}
        classSubjects={classSubjects}
        teachers={teachers}
        settings={settings}
        onBack={() => {
          setActiveTab('santri');
          setPrintStudentIds([]);
        }}
      />
    );
  }

  const selectedStudentToEdit = editingStudentId
    ? students.find((s) => s.id === editingStudentId) || null
    : null;
  const isAdmin = currentUser.role === 'admin';

  const handleApplyRosterOverhaul = async () => {
    for (const teacher of INITIAL_TEACHERS) {
      await saveTeacher(teacher);
    }
    if (teachers.some((t) => t.kelas === 'Kubro Awal')) {
      await deleteTeacher('Kubro Awal');
    }
    const nextMappings = buildRosterOverhaulClassSubjects(classSubjects);
    if (nextMappings.length !== classSubjects.length) {
      await saveClassSubjects(nextMappings);
    }
    await addLog(
      'PEROMBAKAN_WALI_KELAS',
      'Menerapkan perombakan 8 tingkatan kelas, wali kelas, dan email login',
      currentUser.fullname,
    );
  };

  return (
    <MainLayout>
      {isAdmin && overhaulNotice && (
        <div role="status" className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center justify-between gap-3">
          <span>{overhaulNotice}</span>
          <button
            type="button"
            onClick={() => setOverhaulNotice('')}
            className="text-xs text-emerald-700 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}
      {isAdmin && (needsRosterOverhaul(teachers) || settings.tahunAjaran !== '2026/2027') && !dismissOverhaulBanner && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
          <div className="space-y-1">
            <div className="text-sm font-extrabold text-amber-950">
              Pembaruan Tahun Ajaran 2026/2027 &amp; Perombakan Wali Kelas
            </div>
            <p className="text-xs text-amber-900">
              {settings.tahunAjaran !== '2026/2027'
                ? `Tahun ajaran aktif saat ini masih ${settings.tahunAjaran}. Aktifkan TA 2026/2027, terapkan susunan 8 wali kelas terbaru, dan naikkan kelas santri secara otomatis.`
                : 'Terapkan susunan 8 kelas & wali kelas terbaru beserta email loginnya, lalu naikkan kelas santri secara otomatis.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {needsRosterOverhaul(teachers) && (
              <button
                type="button"
                disabled={applyingOverhaul}
                onClick={async () => {
                  setApplyingOverhaul(true);
                  try {
                    await handleApplyRosterOverhaul();
                    setOverhaulNotice('Susunan 8 kelas dan wali kelas terbaru berhasil diterapkan.');
                  } finally {
                    setApplyingOverhaul(false);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {applyingOverhaul ? 'Menerapkan...' : 'Terapkan Wali Kelas Baru'}
              </button>
            )}
            {settings.tahunAjaran !== '2026/2027' && (
              <button
                type="button"
                disabled={applyingOverhaul}
                onClick={async () => {
                  setApplyingOverhaul(true);
                  try {
                    await saveSettings({
                      ...settings,
                      tahunAjaran: '2026/2027',
                      nilaiRaportSelesai: false,
                    });
                    await addLog(
                      'GANTI_TAHUN_AJARAN',
                      'Mengaktifkan Tahun Ajaran 2026/2027',
                      currentUser.fullname,
                    );
                    setOverhaulNotice('Tahun Ajaran aktif berhasil diperbarui ke 2026/2027.');
                  } finally {
                    setApplyingOverhaul(false);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Aktifkan TA 2026/2027
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setAutoOpenPromo(true);
                setActiveTab('santri');
              }}
              className="px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              Naikkan Kelas Otomatis
            </button>
            <button
              type="button"
              onClick={() => setDismissOverhaulBanner(true)}
              className="px-2.5 py-2 rounded-xl text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              Nanti
            </button>
          </div>
        </div>
      )}
      {isAdmin && (() => {
        const swapPlan = planRisalatulMahidSwaps(subjects, classSubjects);
        if (!swapPlan.needsApply) return null;
        const targetLabel =
          swapPlan.swaps.length > 0
            ? swapPlan.swaps.map((sw) => sw.kelas).join(' & ')
            : 'Sughro Awal Putri & Sughro Tsani Putri';
        return (
          <div className="mb-6 p-4 rounded-2xl bg-teal-50 border border-teal-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
            <div className="space-y-1">
              <div className="text-sm font-extrabold text-teal-950">
                Ralat Mapel Kelas {targetLabel}: Ganti Tarikh → Risalatul Mahid (رِسَالَةُ الْمَحِيْضِ)
              </div>
              <p className="text-xs text-teal-900">
                Menambahkan mapel <strong>Risalatul Mahid (رِسَالَةُ الْمَحِيْضِ)</strong> dan menggantikan <strong>Tarikh</strong> khusus pada kelas <strong>{targetLabel}</strong> (mapel <strong>Fiqih</strong> tetap ada sehingga menjadi 2 mapel Fiqih). Kelas lain tidak berubah.
              </p>
            </div>
            <button
              type="button"
              disabled={applyingOverhaul}
              onClick={async () => {
                setApplyingOverhaul(true);
                try {
                  if (swapPlan.subjectToCreate) {
                    await saveSubject(swapPlan.subjectToCreate);
                  }
                  for (const sw of swapPlan.swaps) {
                    if (sw.removedTarikhId !== null) {
                      await removeClassSubject(sw.kelas, sw.removedTarikhId);
                    }
                    if (sw.addRisalatul) {
                      await addClassSubject(sw.kelas, swapPlan.targetSubject.id);
                    }
                  }
                  await addLog(
                    'UBAH_MAPEL_KELAS',
                    `Mengganti mapel Tarikh menjadi Risalatul Mahid (رِسَالَةُ الْمَحِيْضِ) untuk kelas ${targetLabel}`,
                    currentUser.fullname,
                  );
                  setOverhaulNotice(
                    `Mapel ${targetLabel} berhasil diperbarui: Tarikh diganti Risalatul Mahid (رِسَالَةُ الْمَحِيْضِ).`,
                  );
                } finally {
                  setApplyingOverhaul(false);
                }
              }}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {applyingOverhaul ? 'Menerapkan...' : 'Terapkan Mapel Risalatul Mahid'}
            </button>
          </div>
        );
      })()}
      {activeTab === 'kelas' && <ClassList onPrintClass={printClass} />}
      {activeTab === 'dashboard' && (
        <Dashboard
          students={students}
          subjects={subjects}
          logs={logs}
          settings={settings}
          classSubjects={classSubjects}
          userName={currentUser.fullname}
          userRole={currentUser.role}
          onNavigate={(tab) => {
            setActiveTab(tab);
            setEditingStudentId(null);
          }}
          onSelectStudent={(id) => {
            setEditingStudentId(id);
            setActiveTab('raport-print');
            setPrintStudentIds([id]);
          }}
        />
      )}

      {(activeTab === 'santri' || activeTab === 'students') && (
        <StudentList
          students={students}
          teachers={teachers}
          subjects={subjects}
          classSubjects={classSubjects}
          settings={settings}
          userRole={currentUser.role}
          currentUser={currentUser}
          activeSemester={settings.semester}
          activeTahunAjaran={settings.tahunAjaran}
          onNavigate={(tab) => {
            setEditingStudentId(null);
            setActiveTab(tab);
          }}
          onEditStudent={(id) => {
            setEditingStudentId(id);
            setActiveTab('add-student');
          }}
          onDeleteStudent={async (id) => {
            const target = students.find((s) => s.id === id);
            if (currentUser.role !== 'admin')
              throw new Error(
                'Hanya administrator yang dapat menghapus santri.',
              );
            if (
              !target ||
              !confirm(
                `Hapus data rapor ${target.nama} pada ${target.tahunAjaran} (${target.semester})?`,
              )
            )
              return;
            await deleteStudent(id);
            if (target) {
              await addLog(
                'HAPUS_SANTRI',
                `Menghapus santri ${target.nama} (${target.kelas})`,
                currentUser.fullname,
              );
            }
          }}
          onViewRaport={(id) => {
            setEditingStudentId(id);
            setPrintStudentIds([id]);
            setActiveTab('raport-print');
          }}
          onPrintClass={printClass}
          onBulkSaveStudents={async (list) => {
            assertCanEdit(list);
            await saveStudentsBatch(list);
            await addLog(
              'IMPORT_SANTRI',
              `Mengimpor / memperbarui ${list.length} santri`,
              currentUser.fullname,
            );
          }}
          onPrintMultipleStudents={(ids) => {
            setPrintStudentIds(ids);
            setActiveTab('raport-print');
          }}
          onSaveSubject={saveSubject}
          onAddClassSubject={addClassSubject}
          onRemoveClassSubject={removeClassSubject}
          onDeleteClassStudents={async (kelas) => {
            if (currentUser.role !== 'admin')
              throw new Error(
                'Hanya administrator yang dapat menghapus santri.',
              );
            const classStudentIds = activeTermStudents
              .filter((s) => s.kelas === kelas)
              .map((s) => s.id);
            if (
              !confirm(
                `Hapus ${classStudentIds.length} rapor kelas ${kelas} pada periode aktif? Riwayat periode lain tetap tersimpan.`,
              )
            )
              return;
            await deleteStudentsBatch(classStudentIds);
            await addLog(
              'HAPUS_KELAS_SANTRI',
              `Menghapus ${classStudentIds.length} santri di kelas ${kelas}`,
              currentUser.fullname,
            );
          }}
          onUpdateSettings={async (nextSettings) => {
            await saveSettings(nextSettings);
            await addLog(
              'GANTI_SEMESTER',
              `Mengaktifkan periode ${nextSettings.semester} ${nextSettings.tahunAjaran} setelah kenaikan kelas`,
              currentUser.fullname,
            );
          }}
          autoOpenPromo={autoOpenPromo}
          onPromoModalOpened={() => setAutoOpenPromo(false)}
        />
      )}

      {activeTab === 'bulk-grades' && (
        <BulkGradeEntry
          students={students}
          subjects={subjects}
          classSubjects={classSubjects}
          teachers={teachers}
          currentUser={currentUser}
          userRole={currentUser.role}
          activeSemester={settings.semester}
          activeTahunAjaran={settings.tahunAjaran}
          locked={!!settings.nilaiRaportSelesai && !isAdmin}
          onBulkSaveStudents={async (list) => {
            assertCanEdit(list);
            await saveStudentsBatch(list);
            await addLog(
              'INPUT_NILAI_MASSAL',
              `Input nilai massal untuk ${list.length} santri`,
              currentUser.fullname,
            );
          }}
          onNavigate={(tab) => {
            setEditingStudentId(null);
            setActiveTab(tab);
          }}
        />
      )}

      {activeTab === 'add-student' && (
        <StudentForm
          key={editingStudentId || 'new'}
          student={selectedStudentToEdit}
          subjects={subjects}
          classSubjects={classSubjects}
          availableClasses={
            isAdmin
              ? [
                  ...new Set([
                    ...INITIAL_CLASSES,
                    ...teachers.map((t) => t.kelas),
                    ...students.map((s) => s.kelas),
                  ]),
                ]
              : managedClasses
          }
          currentTahunAjaran={settings.tahunAjaran}
          currentSemester={settings.semester}
          onSave={async (st) => {
            assertCanEdit([
              st,
              ...(selectedStudentToEdit ? [selectedStudentToEdit] : []),
            ]);
            if (
              students.some(
                (s) =>
                  s.id !== st.id &&
                  s.nis.trim() === st.nis.trim() &&
                  inTerm(s, st),
              )
            )
              throw new Error(
                'NIS ini sudah terdaftar pada semester dan tahun ajaran yang sama.',
              );
            await saveStudent({
              ...st,
              id: st.id || crypto.randomUUID(),
              createdBy: st.createdBy || currentUser.username,
            });
            await addLog(
              'SIMPAN_SANTRI',
              `Menyimpan data santri ${st.nama} (${st.kelas})`,
              currentUser.fullname,
            );
            setActiveTab('santri');
            setEditingStudentId(null);
          }}
          onCancel={() => {
            setActiveTab('santri');
            setEditingStudentId(null);
          }}
        />
      )}

      {(activeTab === 'mapel' || activeTab === 'subjects') && isAdmin && (
        <SubjectManager
          subjects={subjects}
          classSubjects={classSubjects}
          allClasses={INITIAL_CLASSES}
          userRole={currentUser.role}
          currentUser={currentUser}
          teachers={teachers}
          onAddGlobalSubject={async (nameId, nameAr, kkm, category) => {
            const newSub = {
              id: Date.now(),
              nameId,
              nameAr,
              kkm,
              category,
            };
            await saveSubject(newSub);
            await addLog(
              'TAMBAH_MAPEL',
              `Menambah mata pelajaran ${nameId}`,
              currentUser.fullname,
            );
          }}
          onDeleteGlobalSubject={async (id) => {
            await deleteSubject(id);
            await addLog(
              'HAPUS_MAPEL',
              `Menghapus mata pelajaran ID ${id}`,
              currentUser.fullname,
            );
          }}
          onAddSubjectToClass={async (kelas, subjectId) => {
            await addClassSubject(kelas, subjectId);
          }}
          onRemoveSubjectFromClass={async (kelas, subjectId) => {
            await removeClassSubject(kelas, subjectId);
          }}
          onClearClassSubjects={async (kelas) => {
            const next = classSubjects.filter((cs) => cs.kelas !== kelas);
            await saveClassSubjects(next);
          }}
          onClearGlobalSubjects={async () => {
            for (const s of subjects) {
              await deleteSubject(s.id);
            }
          }}
        />
      )}

      {(activeTab === 'guru' || activeTab === 'teachers') && isAdmin && (
        <TeacherManager
          teachers={teachers}
          allClasses={INITIAL_CLASSES}
          onAddTeacher={async (kelas, waliKelas, email) => {
            await saveTeacher({ kelas, waliKelas, email });
            await addLog(
              'TAMBAH_WALI_KELAS',
              `Menetapkan ${waliKelas} sebagai wali kelas ${kelas}`,
              currentUser.fullname,
            );
          }}
          onUpdateTeacher={async (kelas, waliKelas, email) => {
            await saveTeacher({ kelas, waliKelas, email });
            await addLog(
              'UPDATE_WALI_KELAS',
              `Memperbarui wali kelas ${kelas}`,
              currentUser.fullname,
            );
          }}
          onDeleteTeacher={async (kelas) => {
            await deleteTeacher(kelas);
            await addLog(
              'HAPUS_WALI_KELAS',
              `Menghapus wali kelas ${kelas}`,
              currentUser.fullname,
            );
          }}
          onApplyRosterOverhaul={handleApplyRosterOverhaul}
        />
      )}

      {(activeTab === 'pengaturan' || activeTab === 'settings') && isAdmin && (
        <SettingsManager
          settings={settings}
          onSaveSettings={async (s) => {
            await saveSettings(s);
            await addLog(
              'UPDATE_PENGATURAN',
              `Memperbarui pengaturan sistem`,
              currentUser.fullname,
            );
          }}
          students={students}
          subjects={subjects}
          classSubjects={classSubjects}
          teachers={teachers}
          users={users}
          logs={logs}
          onRestoreData={async (backup) => {
            const { students: restoredStudents, subjects: restoredSubjects, classSubjects: restoredMappings, teachers: restoredTeachers, settings: restoredSettings } = parseAcademicBackup(backup);
            await saveStudentsBatch(restoredStudents);
            for (const subject of restoredSubjects) await saveSubject(subject);
            await saveClassSubjects(restoredMappings);
            for (const teacher of restoredTeachers) await saveTeacher(teacher);
            await saveSettings(restoredSettings);
            await addLog(
              'RESTORE_DATA',
              'Memulihkan data akademik dari cadangan',
              currentUser.fullname,
            );
          }}
          onToggleLock={async () => {
            const nextVal = !settings.nilaiRaportSelesai;
            await saveSettings({ ...settings, nilaiRaportSelesai: nextVal });
            await addLog(
              'KUNCI_NILAI',
              `${nextVal ? 'Mengunci' : 'Membuka kunci'} penginputan nilai`,
              currentUser.fullname,
            );
          }}
          onAdvanceSemester={async (nextSettings, enrollStudents) => {
            if (enrollStudents)
              await saveStudentsBatch(
                enrollNextTerm(students, settings, nextSettings),
              );
            await saveSettings(nextSettings);
            await addLog(
              'GANTI_SEMESTER',
              `Mengubah periode aktif menjadi ${nextSettings.semester} ${nextSettings.tahunAjaran}`,
              currentUser.fullname,
            );
          }}
          useCloudSync={useCloudSync}
          onToggleCloudSync={(val) => setUseCloudSync(val)}
          onClearAllStudents={async () => {
            const ids = students.map((s) => s.id);
            await deleteStudentsBatch(ids);
            await addLog(
              'HAPUS_SEMUA_SANTRI',
              `Menghapus seluruh data santri`,
              currentUser.fullname,
            );
          }}
        />
      )}

      {(activeTab === 'log' || activeTab === 'logs') && isAdmin && (
        <LogViewer
          logs={logs}
          onClearLogs={async () => {
            await clearAllLogs();
          }}
        />
      )}

      {(activeTab === 'pengguna' || activeTab === 'users') && isAdmin && (
        <UserManager
          users={users}
          currentUser={currentUser}
          onAddUser={async (fullname, username, role, password, email) => {
            try {
              const newUser = await createStaffAccount(
                fullname,
                username,
                role,
                password,
                email,
              );
              await saveUser(newUser);
              await addLog(
                'TAMBAH_PENGGUNA',
                `Menambah akun pengguna ${username}`,
                currentUser.fullname,
              );
            } catch (err: any) {
              throw err;
            }
          }}
          onDeleteUser={async (id) => {
            try {
              if (id === currentUser.id)
                throw new Error(
                  'Akun yang sedang digunakan tidak dapat dihapus.',
                );
              if (!confirm('Hapus akun pengguna ini dari sistem?')) return;
              await deleteStaffAccount(id);
              await deleteUser(id);
              await addLog(
                'HAPUS_PENGGUNA',
                `Menghapus akun pengguna ID ${id}`,
                currentUser.fullname,
              );
            } catch (err: any) {
              throw err;
            }
          }}
          onUpdatePassword={async (id, newPass) => {
            try {
              await resetStaffPassword(id, newPass);
              await addLog(
                'RESET_PASSWORD',
                `Mereset password pengguna ID ${id}`,
                currentUser.fullname,
              );
              alert('Password pengguna berhasil direset!');
            } catch (err: any) {
              throw err;
            }
          }}
          onUpdateEmail={async (id, email) => {
            const user = users.find((u) => u.id === id);
            if (user) {
              await saveUser({ ...user, email });
            }
          }}
          onUpdateRole={async (id, role) => {
            const user = users.find((u) => u.id === id);
            if (user) {
              await saveUser({ ...user, role });
              await addLog(
                'UBAH_HAK_AKSES',
                `Mengubah hak akses ${user.fullname} menjadi ${role === 'admin' ? 'Administrator' : 'Ustadz / Wali'}`,
                currentUser.fullname,
              );
            }
          }}
          useCloudSync={useCloudSync}
          onSyncAllUsersToCloud={async () => {
            for (const u of users) {
              await saveUser(u);
            }
          }}
        />
      )}

      {activeTab === 'profile' && (
        <MyProfile
          currentUser={currentUser}
          teachers={teachers}
          students={students}
          onUpdateProfile={async (updated) => {
            await saveUser(updated);
            setCurrentUser(updated);
            await addLog(
              'UPDATE_PROFIL',
              `Memperbarui data profil ${updated.fullname}`,
              currentUser.fullname,
            );
          }}
          onUpdatePassword={async (id, newPass, oldPass) => {
            await updateUserPassword(newPass, oldPass);
            await addLog(
              'UPDATE_PASSWORD_PROFIL',
              `Memperbarui password akun`,
              currentUser.fullname,
            );
          }}
        />
      )}
    </MainLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AppNotice />
        <Suspense
          fallback={
            <div
              className="min-h-screen flex items-center justify-center text-sm text-emerald-800"
              role="status"
            >
              Memuat halaman...
            </div>
          }
        >
          <MainApp />
        </Suspense>
      </AppProvider>
    </AuthProvider>
  );
}
