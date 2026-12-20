import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Search, Printer, Edit2, Trash2, FileText, Plus, UserCheck, ChevronDown, ChevronUp, Download, Upload, GraduationCap, History, FileSpreadsheet, ArrowRightLeft } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, Legend, ResponsiveContainer } from 'recharts';
import { Student, ClassTeacher, Subject, UserAccount, ClassSubject, SystemSettings } from '../types';
import {
  calculateClassRankings,
  formatScore,
  getManagedClasses,
  getNextAcademicYear,
  getNextClassLevel,
  GRADUATED_CLASS,
  isMahadAlyClass,
  PENDING_DEMOTION_REQUESTS,
  planBiodataFixes,
  planExpandMuhammadNames,
  planStudentClassTransfers,
  promoteAllStudents,
  stripListPrefix,
  subjectsForClass,
  truncateDecimals,
} from '../utils/academic';
import { capturePagesToPdf, isEmbeddedPreview } from '../utils/printPdf';
import { INITIAL_CLASSES } from '../utils/initialData';
import {
  downloadNewStudentsFormExcel,
  downloadStudentsExcel,
  parseStudentsExcel,
} from '../utils/excelStudents';
import {
  planSughroAwalPutraImport,
  SUGHRO_AWAL_PUTRA_BIODATA,
} from '../utils/presetSughroAwalPutra';
import {
  planSughroAwalPutriImport,
  SUGHRO_AWAL_PUTRI_BIODATA,
} from '../utils/presetSughroAwalPutri';
import {
  MAHAD_ALY_NEW_BIODATA,
  planMahadAlyImport,
} from '../utils/presetMahadAly';
import {
  KUBRO_AWAL_PUTRA_NEW_BIODATA,
  planKubroAwalPutraImport,
} from '../utils/presetKubroAwalPutra';
import {
  MAHAD_ALY_GRADES_DATA,
  planMahadAlyGradesImport,
} from '../utils/presetMahadAlyGrades';
import { MAHAD_ALY_CLASS } from '../utils/presetMahadAly';
import {
  KUBRO_AWAL_PUTRI_NEW_BIODATA,
  planKubroAwalPutriImport,
} from '../utils/presetKubroAwalPutri';
import {
  planSughroAwalPutraSpecialGradesImport,
  SUGHRO_AWAL_PUTRA_SPECIAL_GRADES,
} from '../utils/presetSughroAwalPutraGrades';
import {
  planSughroTsaniPutriGradesImport,
  SUGHRO_TSANI_PUTRI_CLASS,
  SUGHRO_TSANI_PUTRI_GRADES_DATA,
} from '../utils/presetSughroTsaniPutriGrades';
const defaultLogo = "/logo.svg";

interface StudentListProps {
  students: Student[];
  teachers: ClassTeacher[];
  subjects?: Subject[];
  classSubjects?: ClassSubject[];
  settings?: SystemSettings;
  userRole?: string;
  currentUser?: UserAccount | null;
  activeSemester?: 'Ganjil' | 'Genap';
  activeTahunAjaran?: string;
  onNavigate: (tab: string) => void;
  onEditStudent: (id: string) => void;
  onDeleteStudent: (id: string) => void;
  onViewRaport: (id: string) => void;
  onPrintClass: (kelas: string) => void;
  onBulkSaveStudents?: (updatedStudentsList: Student[]) => Promise<void>;
  onPrintMultipleStudents?: (studentIds: string[]) => void;
  onDeleteClassStudents?: (kelas: string) => void;
  onUpdateSettings?: (nextSettings: SystemSettings) => Promise<void>;
  onSaveSubject?: (subject: Subject) => Promise<void>;
  onAddClassSubject?: (kelas: string, subjectId: number) => Promise<void>;
  onRemoveClassSubject?: (kelas: string, subjectId: number) => Promise<void>;
  autoOpenPromo?: boolean;
  onPromoModalOpened?: () => void;
}

export default function StudentList({
  students,
  teachers,
  subjects = [],
  classSubjects = [],
  settings,
  userRole = 'teacher',
  currentUser = null,
  activeSemester = 'Ganjil',
  activeTahunAjaran = '2026/2027',
  onNavigate,
  onEditStudent,
  onDeleteStudent,
  onViewRaport,
  onPrintClass,
  onBulkSaveStudents,
  onPrintMultipleStudents,
  onDeleteClassStudents,
  onUpdateSettings,
  onSaveSubject,
  onAddClassSubject,
  onRemoveClassSubject,
  autoOpenPromo = false,
  onPromoModalOpened,
}: StudentListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'nama-asc' | 'nama-desc' | 'nis-asc' | 'nis-desc'>('nama-asc');
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Record<string, boolean>>({});
  const [importStatus, setImportStatus] = useState<{
    success: boolean;
    message: string;
    parsedCount: number;
    updatedCount: number;
    newCount: number;
    skippedCount?: number;
    details: string[];
    studentsToSave?: Student[];
  } | null>(null);
  const [isSavingImport, setIsSavingImport] = useState(false);
  const [importSaveError, setImportSaveError] = useState('');
  const [excelTargetClass, setExcelTargetClass] = useState<string>('ALL');
  const [restrictImportToClass, setRestrictImportToClass] = useState<boolean>(true);

  // Promotion & Class Transfer Modal States
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoTab, setPromoTab] = useState<'auto' | 'manual' | 'transfer'>('auto');
  const [autoPromoMode, setAutoPromoMode] = useState<'new-term' | 'in-place'>('new-term');
  const [activateNewTerm, setActivateNewTerm] = useState(true);
  const [resetInPlaceGrades, setResetInPlaceGrades] = useState(true);
  const [promoSourceYear, setPromoSourceYear] = useState(activeTahunAjaran);
  const [promoSourceSemester, setPromoSourceSemester] = useState<'Ganjil' | 'Genap'>(activeSemester);
  const [promoSourceClass, setPromoSourceClass] = useState('');
  const [promoDestClass, setPromoDestClass] = useState('');
  const [promoTargetYear, setPromoTargetYear] = useState(() => getNextAcademicYear(activeTahunAjaran));
  const [promoTargetSemester, setPromoTargetSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [isPromoting, setIsPromoting] = useState(false);
  const [confirmDuplicateManual, setConfirmDuplicateManual] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [bannerError, setBannerError] = useState('');
  const [transferTermKey, setTransferTermKey] = useState(`${activeTahunAjaran}__${activeSemester}`);
  const [transferKeepGrades, setTransferKeepGrades] = useState(true);
  const [transferPasteText, setTransferPasteText] = useState('');
  const [transferTargetClass, setTransferTargetClass] = useState<string>('Sughro Tsani Putra');
  const [isMovingStudents, setIsMovingStudents] = useState(false);
  const [bulkMoveTargetClass, setBulkMoveTargetClass] = useState<string>('Sughro Tsani Putra');

  const availableStudentTerms = Array.from(
    students
      .reduce((map, st) => {
        const key = `${st.tahunAjaran}__${st.semester}`;
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, {
            tahunAjaran: st.tahunAjaran,
            semester: st.semester,
            count: 1,
          });
        }
        return map;
      }, new Map<string, { tahunAjaran: string; semester: 'Ganjil' | 'Genap'; count: number }>())
      .values(),
  ).sort((a, b) => {
    const yearCmp = b.tahunAjaran.localeCompare(a.tahunAjaran);
    if (yearCmp !== 0) return yearCmp;
    return a.semester === 'Genap' ? -1 : 1;
  });

  const openPromoModal = (initialTab: 'auto' | 'manual' | 'transfer' = 'auto') => {
    const activeHasStudents = students.some(
      (st) => st.semester === activeSemester && st.tahunAjaran === activeTahunAjaran,
    );
    const defaultSource = activeHasStudents
      ? { tahunAjaran: activeTahunAjaran, semester: activeSemester }
      : availableStudentTerms[0] || { tahunAjaran: activeTahunAjaran, semester: activeSemester };

    setPromoSourceYear(defaultSource.tahunAjaran);
    setPromoSourceSemester(defaultSource.semester);
    setTransferTermKey(`${defaultSource.tahunAjaran}__${defaultSource.semester}`);
    setPromoTab(initialTab);
    if (defaultSource.tahunAjaran !== activeTahunAjaran) {
      setAutoPromoMode('new-term');
      setPromoTargetYear(activeTahunAjaran);
      setPromoTargetSemester(activeSemester);
    } else {
      setPromoTargetYear(getNextAcademicYear(defaultSource.tahunAjaran));
      setPromoTargetSemester('Ganjil');
    }
    setPromoSourceClass(allClasses[0] || '');
    setPromoDestClass(getNextClassLevel(allClasses[0] || '') || allClasses[1] || allClasses[0] || '');
    setPromoFeedback(null);
    setConfirmDuplicateManual(false);
    setShowPromoModal(true);
  };

  useEffect(() => {
    if (autoOpenPromo && userRole === 'admin') {
      openPromoModal();
      onPromoModalOpened?.();
    }
  }, [autoOpenPromo, userRole, onPromoModalOpened]);

  // History Modal States
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Print Leger & Biodata states
  const [printLegerClass, setPrintLegerClass] = useState<string | null>(null);
  const [printBiodataStudentId, setPrintBiodataStudentId] = useState<string | null>(null);
  const [printBiodataClass, setPrintBiodataClass] = useState<string | null>(null);
  const [isExportingSubPdf, setIsExportingSubPdf] = useState(false);
  const [subPrintNotice, setSubPrintNotice] = useState('');
  const legerPrintRef = useRef<HTMLDivElement>(null);
  const biodataPrintRef = useRef<HTMLDivElement>(null);

  // Customizable print location and date
  const [printLocation, setPrintLocation] = useState('Kabupaten Pringsewu');
  const [printDate, setPrintDate] = useState(() => {
    return new Date().toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'});
  });

  const managedClasses = getManagedClasses(teachers, currentUser?.fullname, currentUser?.email);

  const hasManagedClasses = userRole === 'admin' || managedClasses.length > 0;

  const canModifyStudent = (st: Student) => {
    if (settings?.nilaiRaportSelesai) {
      if (userRole === 'admin') return true;
      return false;
    }
    if (userRole === 'admin') return true;
    return managedClasses.includes(st.kelas);
  };

  const canModifyClass = (className: string) => {
    if (settings?.nilaiRaportSelesai) {
      if (userRole === 'admin') return true;
      return false;
    }
    if (userRole === 'admin') return true;
    return managedClasses.includes(className);
  };

  // Filter students based on active semester and year
  const activeTermStudents = students.filter(st => 
    st.semester === activeSemester && st.tahunAjaran === activeTahunAjaran
  );

  const MASTER_CLASSES = INITIAL_CLASSES;

  const getSuggestedPromoClass = (sourceClass: string): string => {
    return getNextClassLevel(sourceClass);
  };

  // Get list of unique classes present in students
  const studentClasses = Array.from(new Set(activeTermStudents.map(s => s.kelas)));
  const allClasses = Array.from(new Set([...studentClasses, ...MASTER_CLASSES]));

  // Filter students based on search and selected class filter
  const filteredStudents = activeTermStudents.filter(st => {
    const matchesSearch = st.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          st.nis.includes(searchTerm);
    const matchesClass = selectedClassFilter === 'ALL' || st.kelas === selectedClassFilter;
    return matchesSearch && matchesClass;
  });

  // Sort filtered students based on Name or NIS
  const sortedFilteredStudents = [...filteredStudents].sort((a, b) => {
    if (sortBy === 'nama-asc') {
      return a.nama.localeCompare(b.nama, 'id');
    }
    if (sortBy === 'nama-desc') {
      return b.nama.localeCompare(a.nama, 'id');
    }
    if (sortBy === 'nis-asc') {
      const nisA = parseInt(a.nis) || 0;
      const nisB = parseInt(b.nis) || 0;
      if (nisA !== nisB) return nisA - nisB;
      return a.nis.localeCompare(b.nis);
    }
    if (sortBy === 'nis-desc') {
      const nisA = parseInt(a.nis) || 0;
      const nisB = parseInt(b.nis) || 0;
      if (nisA !== nisB) return nisB - nisA;
      return b.nis.localeCompare(a.nis);
    }
    return 0;
  });

  // Export to CSV function
  const handleExportCSV = () => {
    // 1. Prepare base headers including Kepribadian (Akhlaq, Kerajinan, Kedisiplinan, Kerapihan)
    const baseHeaders = ['NIS', 'Nama Lengkap', 'Kelas', 'Semester', 'Tahun Ajaran', 'Sakit', 'Izin', 'Alpa', 'Catatan', 'Akhlaq', 'Kerajinan', 'Kedisiplinan', 'Kerapihan'];
    
    // Sort subjects by ID or name to keep order consistent, filtering out any invalid/undefined subjects
    const sortedSubjects = [...subjects]
      .filter(subj => subj && subj.nameId && subj.nameId.trim() !== '' && subj.nameId !== 'undefined')
      .sort((a, b) => a.id - b.id);
    const subjectHeaders = sortedSubjects.map(subj => `Nilai: ${subj.nameId}`);
    const headers = [...baseHeaders, ...subjectHeaders];

    // 2. Prepare rows
    const rows = sortedFilteredStudents.map(st => {
      const baseData = [
        st.nis,
        st.nama,
        st.kelas,
        st.semester,
        st.tahunAjaran,
        st.sakit,
        st.izin,
        st.alpa,
        st.catatan || '',
        st.akhlaq || '',
        st.kerajinan || '',
        st.kedisiplinan || '',
        st.kerapihan || ''
      ];
      
      const subjectData = sortedSubjects.map(subj => {
        const score = st.grades[subj.id];
        return score !== undefined ? truncateDecimals(score, 2) : '';
      });

      return [...baseData, ...subjectData];
    });

    // 3. Convert to CSV string, escape double quotes, wrap in quotes
    const escapeCSV = (val: string | number) => {
      const str = String(val === null || val === undefined ? '' : val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    // 4. Trigger download with UTF-8 BOM so Excel opens it with correct encoding
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Backup_Santri_${selectedClassFilter !== 'ALL' ? selectedClassFilter.replace(/\s+/g, '_') : 'Semua_Kelas'}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const excelTargetClasses =
    userRole === 'admin'
      ? allClasses
      : Array.from(new Set(managedClasses));

  const getSortedStudentsForClass = (targetClass: string): Student[] => {
    const source =
      targetClass === 'ALL'
        ? sortedFilteredStudents
        : activeTermStudents.filter((st) => st.kelas === targetClass);
    return [...source].sort((a, b) => {
      if (sortBy === 'nama-asc') return a.nama.localeCompare(b.nama, 'id');
      if (sortBy === 'nama-desc') return b.nama.localeCompare(a.nama, 'id');
      if (sortBy === 'nis-asc') {
        const nisA = parseInt(a.nis) || 0;
        const nisB = parseInt(b.nis) || 0;
        if (nisA !== nisB) return nisA - nisB;
        return a.nis.localeCompare(b.nis);
      }
      if (sortBy === 'nis-desc') {
        const nisA = parseInt(a.nis) || 0;
        const nisB = parseInt(b.nis) || 0;
        if (nisA !== nisB) return nisB - nisA;
        return b.nis.localeCompare(a.nis);
      }
      return 0;
    });
  };

  const openExcelModalForClass = (targetClass?: string) => {
    if (settings?.nilaiRaportSelesai && userRole !== 'admin') {
      setBannerError('Penginputan nilai semester ini telah ditutup/dikunci oleh Administrator.');
      return;
    }
    if (!hasManagedClasses) {
      setBannerError(
        'Anda tidak terdaftar sebagai Wali Kelas di kelas manapun. Harap hubungi Admin untuk mengatur kelas Anda agar bisa mengimpor data santri.',
      );
      return;
    }
    const resolvedTarget =
      targetClass ||
      (selectedClassFilter !== 'ALL'
        ? selectedClassFilter
        : userRole !== 'admin' && managedClasses.length === 1
          ? managedClasses[0]
          : 'ALL');
    setExcelTargetClass(resolvedTarget);
    setRestrictImportToClass(true);
    setImportStatus(null);
    setImportSaveError('');
    setBannerError('');
    setShowImportModal(true);
  };

  // Export Nilai & Biodata to Excel (.xlsx) using real students in the selected class
  // Falls back to blank new-student form when the target class has 0 students
  const handleExportExcel = (targetClass: string = selectedClassFilter) => {
    const classStudents = getSortedStudentsForClass(targetClass);
    if (classStudents.length === 0) {
      const targetList =
        targetClass !== 'ALL' ? [targetClass] : [INITIAL_CLASSES[0]];
      downloadNewStudentsFormExcel({
        targetClasses: targetList,
        subjects,
        classSubjects,
        activeSemester,
        activeTahunAjaran,
        rowsPerClass: 25,
      });
      return;
    }
    downloadStudentsExcel({
      students: classStudents,
      subjects,
      classSubjects,
      selectedClass: targetClass,
      activeSemester,
      activeTahunAjaran,
      isTemplate: false,
    });
  };

  // Download clean blank Excel form for new/unregistered students (Biodata + Nilai)
  const handleDownloadNewStudentsForm = (classes: string[]) => {
    const validClasses = classes.filter((c) => c && c !== 'ALL');
    const resolvedClasses =
      validClasses.length > 0 ? validClasses : [INITIAL_CLASSES[0]];
    downloadNewStudentsFormExcel({
      targetClasses: resolvedClasses,
      subjects,
      classSubjects,
      activeSemester,
      activeTahunAjaran,
      rowsPerClass: 25,
    });
  };

  // Download blank Excel form for the target class (Nilai + Biodata + Panduan)
  const handleDownloadTemplate = (targetClass: string = selectedClassFilter) => {
    const resolved =
      targetClass && targetClass !== 'ALL' ? [targetClass] : [INITIAL_CLASSES[0]];
    handleDownloadNewStudentsForm(resolved);
  };

  // Import Nilai & Biodata from Excel file
  const handleImportExcel = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportSaveError('');

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        if (!(data instanceof ArrayBuffer)) {
          throw new Error('Data file tidak valid.');
        }

        const result = parseStudentsExcel(new Uint8Array(data), {
          existingStudents: students,
          subjects,
          activeSemester,
          activeTahunAjaran,
          selectedClassFilter: excelTargetClass,
          restrictToClass: excelTargetClass !== 'ALL' && restrictImportToClass,
          userRole,
          managedClasses,
          createdBy: currentUser?.username,
        });

        setImportStatus({
          success: true,
          message:
            result.studentsToSave.length > 0
              ? 'Berkas Excel berhasil diurai. Tinjau rangkuman nilai & biodata di bawah ini sebelum menyimpan.'
              : 'Berkas terbaca, tetapi tidak ada baris yang sesuai dengan kelas target, izin kelas, atau format wajib (NIS & Nama).',
          parsedCount: result.parsedCount,
          updatedCount: result.updatedCount,
          newCount: result.newCount,
          skippedCount: result.skippedCount,
          details: result.details,
          studentsToSave: result.studentsToSave,
        });
      } catch (error) {
        console.error(error);
        setImportStatus({
          success: false,
          message: `Gagal membaca file: ${error instanceof Error ? error.message : 'Format tidak sesuai'}`,
          parsedCount: 0,
          updatedCount: 0,
          newCount: 0,
          skippedCount: 0,
          details: [],
        });
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleSaveImportedData = async () => {
    if (!importStatus?.studentsToSave || !onBulkSaveStudents) return;
    setIsSavingImport(true);
    setImportSaveError('');
    try {
      await onBulkSaveStudents(importStatus.studentsToSave);
      const { newCount, updatedCount } = importStatus;
      setShowImportModal(false);
      setImportStatus(null);
      setBannerError('');
      setBannerSuccess(
        `Berhasil mengimpor data Excel! ${newCount} santri baru ditambahkan, ${updatedCount} santri diperbarui.`,
      );
    } catch (error) {
      setImportSaveError(
        error instanceof Error
          ? error.message
          : 'Gagal menyimpan data impor. Periksa izin kelas dan koneksi Anda.',
      );
    } finally {
      setIsSavingImport(false);
    }
  };

  const promoSourceStudents = students.filter(
    (st) => st.semester === promoSourceSemester && st.tahunAjaran === promoSourceYear,
  );

  const autoPromoPreview = (() => {
    const groups = new Map<string, { source: string; dest: string; count: number; stay: boolean }>();
    for (const st of promoSourceStudents) {
      const next = getNextClassLevel(st.kelas);
      const isMahad = isMahadAlyClass(st.kelas);
      if (!next && !isMahad) continue;
      const dest = next || st.kelas;
      const stay = !next && isMahad;
      if (stay && autoPromoMode === 'in-place') continue;
      const key = `${st.kelas}__${dest}`;
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, { source: st.kelas, dest, count: 1, stay });
      }
    }
    return Array.from(groups.values());
  })();

  const handleExecuteAutoPromotion = async () => {
    setPromoFeedback(null);
    if (!onBulkSaveStudents) {
      setPromoFeedback({ type: 'error', message: 'Fungsi simpan massal tidak tersedia.' });
      return;
    }
    if (autoPromoMode === 'new-term' && !promoTargetYear.trim()) {
      setPromoFeedback({ type: 'error', message: 'Harap isi Tahun Ajaran tujuan terlebih dahulu.' });
      return;
    }
    if (
      autoPromoMode === 'new-term' &&
      promoTargetYear.trim() === promoSourceYear &&
      promoTargetSemester === promoSourceSemester
    ) {
      setPromoFeedback({
        type: 'error',
        message: 'Periode tujuan sama dengan periode sumber. Ubah Tahun Ajaran/Semester tujuan atau pilih mode "Ubah Kelas Langsung di Periode Sumber".',
      });
      return;
    }

    const promoted = promoteAllStudents(
      students,
      { semester: promoSourceSemester, tahunAjaran: promoSourceYear },
      {
        mode: autoPromoMode,
        targetYear: promoTargetYear.trim(),
        targetSemester: promoTargetSemester,
        resetGrades: autoPromoMode === 'new-term' ? true : resetInPlaceGrades,
        createdBy: currentUser?.username || 'system',
      },
    );

    if (promoted.length === 0) {
      setPromoFeedback({
        type: 'error',
        message: 'Tidak ada santri baru yang dapat dinaikkan (pastikan ada santri pada periode sumber atau belum pernah dinaikkan ke periode tujuan).',
      });
      return;
    }

    setIsPromoting(true);
    try {
      await onBulkSaveStudents(promoted);
      if (autoPromoMode === 'new-term' && activateNewTerm && onUpdateSettings && settings) {
        await onUpdateSettings({
          ...settings,
          tahunAjaran: promoTargetYear.trim(),
          semester: promoTargetSemester,
          nilaiRaportSelesai: false,
        });
      }
      setBannerSuccess(
        autoPromoMode === 'new-term'
          ? `${promoted.length} santri berhasil dinaikkan kelas ke ${promoTargetYear.trim()} (${promoTargetSemester}).`
          : `${promoted.length} santri berhasil dinaikkan kelasnya pada periode ${promoSourceYear} (${promoSourceSemester}).`,
      );
      setShowPromoModal(false);
    } catch (err) {
      setPromoFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menaikkan kelas santri secara otomatis.',
      });
    } finally {
      setIsPromoting(false);
    }
  };

  const handleExecutePromotion = async () => {
    setPromoFeedback(null);
    if (!promoSourceClass || !promoDestClass || !promoTargetYear.trim()) {
      setPromoFeedback({ type: 'error', message: 'Harap lengkapi seluruh formulir promosi kenaikan kelas!' });
      return;
    }

    if (promoSourceClass === promoDestClass && promoTargetYear.trim() === activeTahunAjaran && promoTargetSemester === activeSemester) {
      setPromoFeedback({ type: 'error', message: 'Kelas tujuan dan tahun ajaran/semester tidak boleh sama persis dengan asal!' });
      return;
    }

    const sourceStudents = activeTermStudents.filter(s => s.kelas === promoSourceClass);
    if (sourceStudents.length === 0) {
      setPromoFeedback({
        type: 'error',
        message: `Tidak ada santri yang terdaftar di kelas ${promoSourceClass} pada semester ${activeSemester} tahun ajaran ${activeTahunAjaran}!`,
      });
      return;
    }

    const duplicateCheck = students.some(s => 
      s.kelas === promoDestClass && 
      s.tahunAjaran === promoTargetYear.trim() && 
      s.semester === promoTargetSemester &&
      sourceStudents.map(ss => ss.nis).includes(s.nis)
    );

    if (duplicateCheck && !confirmDuplicateManual) {
      setConfirmDuplicateManual(true);
      return;
    }

    if (!onBulkSaveStudents) {
      setPromoFeedback({ type: 'error', message: 'Gagal melakukan promosi massal karena fungsi simpan tidak tersedia.' });
      return;
    }

    setIsPromoting(true);
    try {
      const promotedStudents: Student[] = sourceStudents.map(st => ({
        ...st,
        id: `stud-${Date.now()}-${Math.floor(Math.random() * 1000)}-${st.nis}`,
        kelas: promoDestClass,
        tahunAjaran: promoTargetYear.trim(),
        semester: promoTargetSemester,
        sakit: 0,
        izin: 0,
        alpa: 0,
        catatan: '',
        grades: {},
        akhlaq: '',
        kerajinan: '',
        kedisiplinan: '',
        kerapihan: '',
        nama: st.nama,
        nis: st.nis,
        noHpOrangTua: st.noHpOrangTua || '',
        createdBy: currentUser?.username || 'system'
      }));

      await onBulkSaveStudents(promotedStudents);
      setConfirmDuplicateManual(false);
      setBannerSuccess(
        `${promotedStudents.length} santri dari kelas "${promoSourceClass}" berhasil dipromosikan ke "${promoDestClass}" (${promoTargetYear.trim()} - ${promoTargetSemester}).`,
      );
      setShowPromoModal(false);
    } catch (err) {
      setPromoFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal menyimpan data promosi santri.',
      });
    } finally {
      setIsPromoting(false);
    }
  };

  // Group students by class
  const groupedStudents: Record<string, Student[]> = {};
  sortedFilteredStudents.forEach(st => {
    if (!groupedStudents[st.kelas]) {
      groupedStudents[st.kelas] = [];
    }
    groupedStudents[st.kelas].push(st);
  });

  const toggleClassExpand = (className: string) => {
    setExpandedClasses(prev => ({
      ...prev,
      [className]: prev[className] === false ? true : false // default is expanded (true) if undefined
    }));
  };

  const getWaliKelas = (className: string) => {
    const teach = teachers.find(t => t.kelas === className);
    return teach ? teach.waliKelas : "Belum ditentukan";
  };

  const isAllClassSelected = (className: string) => {
    const classStudents = groupedStudents[className] || [];
    if (classStudents.length === 0) return false;
    return classStudents.every(st => selectedStudentIds[st.id]);
  };

  const toggleSelectAllClass = (className: string, classStudents: Student[]) => {
    const allSelected = isAllClassSelected(className);
    const newSelected = { ...selectedStudentIds };
    classStudents.forEach(st => {
      if (allSelected) {
        delete newSelected[st.id];
      } else {
        newSelected[st.id] = true;
      }
    });
    setSelectedStudentIds(newSelected);
  };

  const handleSelectStudentToggle = (studentId: string) => {
    setSelectedStudentIds(prev => {
      const copy = { ...prev };
      if (copy[studentId]) {
        delete copy[studentId];
      } else {
        copy[studentId] = true;
      }
      return copy;
    });
  };

  const triggerSubPrint = () => {
    if (isEmbeddedPreview()) {
      setSubPrintNotice(
        'Tampilan pratinjau/iframe sering memblokir dialog cetak browser. Silakan klik tombol "Unduh PDF" atau buka aplikasi di tab browser baru lalu tekan Ctrl+P.',
      );
    } else {
      setSubPrintNotice('');
    }
    try {
      window.print();
    } catch {
      setSubPrintNotice('Dialog cetak diblokir browser. Gunakan tombol "Unduh PDF".');
    }
  };

  // Render Leger Print View
  if (printLegerClass) {
    const studentsInClass = activeTermStudents.filter(s => s.kelas === printLegerClass);
    const activeClassSubjects = subjectsForClass(printLegerClass, subjects, classSubjects);
    const classRanks = calculateClassRankings(studentsInClass, activeClassSubjects);
    const waliKelas = getWaliKelas(printLegerClass);

    const handleDownloadLegerPdf = async () => {
      setIsExportingSubPdf(true);
      setSubPrintNotice('');
      try {
        await capturePagesToPdf(
          legerPrintRef.current,
          '[data-pdf-page="true"]',
          `Leger-Kelas-${printLegerClass}-${activeTahunAjaran.replace('/', '-')}`,
          'landscape',
        );
      } catch (err) {
        setSubPrintNotice(
          err instanceof Error
            ? `Gagal membuat PDF: ${err.message}`
            : 'Gagal membuat file PDF leger.',
        );
      } finally {
        setIsExportingSubPdf(false);
      }
    };

    return (
      <div className="bg-slate-100 min-h-screen pb-12 print:bg-white print:pb-0">
        {/* Top Control Bar - Hidden when printing */}
        <div className="sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setPrintLegerClass(null);
                setSubPrintNotice('');
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 px-3 py-2 rounded-lg transition cursor-pointer"
            >
              <span className="text-sm">←</span>
              <span>Kembali</span>
            </button>
            <div>
              <span className="bg-indigo-100 text-indigo-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">
                Mode Cetak Leger Kelas
              </span>
              <h1 className="text-sm font-bold text-slate-800 mt-1">
                Leger Nilai Kelas {printLegerClass} - {activeSemester} {activeTahunAjaran}
              </h1>
            </div>
          </div>

          {/* Settings Group */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
            <div className="flex items-center gap-1.5">
              <span>📍 Tempat:</span>
              <input 
                type="text" 
                value={printLocation} 
                onChange={(e) => setPrintLocation(e.target.value)}
                className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 font-semibold outline-none focus:border-indigo-500 w-44" 
                placeholder="Tempat tanda tangan..."
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span>📅 Tanggal:</span>
              <input 
                type="text" 
                value={printDate} 
                onChange={(e) => setPrintDate(e.target.value)}
                className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 font-semibold outline-none focus:border-indigo-500 w-48" 
                placeholder="Tanggal tanda tangan..."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              disabled={isExportingSubPdf}
              onClick={handleDownloadLegerPdf}
              className="flex items-center gap-2 bg-indigo-700 hover:bg-indigo-600 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow transition active:scale-95 cursor-pointer"
            >
              <Download size={14} />
              <span>{isExportingSubPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
            </button>
            <button
              type="button"
              onClick={triggerSubPrint}
              className="flex items-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow transition active:scale-95 cursor-pointer"
            >
              <Printer size={14} />
              <span>Cetak Leger (PDF / Kertas)</span>
            </button>
          </div>
        </div>

        {subPrintNotice && (
          <div className="max-w-[1100px] mx-auto mt-4 px-4 sm:px-0 print:hidden">
            <div role="status" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold">
              {subPrintNotice}
            </div>
          </div>
        )}

        {/* Print Content Sheet */}
        <div ref={legerPrintRef}>
          <div data-pdf-page="true" className="max-w-[1100px] mx-auto my-6 bg-white p-8 border border-slate-200 shadow-sm print:shadow-none print:border-none print:my-0 print:p-0">
          {/* Header (Sama dengan Kop Raport) */}
          <div className="text-center space-y-2 mb-6">
            {settings?.kopSurat ? (
              <div className="w-full mb-3">
                <img src={settings.kopSurat} alt="Kop Surat" className="w-full h-auto object-contain" />
              </div>
            ) : (
              <div className="flex items-center justify-center gap-6 pb-2 text-center">
                <img src={settings?.logoSekolah || defaultLogo} alt="Logo" className="h-16 w-16 object-contain" />
                <div className="text-center">
                  <h2 className="text-xs font-extrabold tracking-wider uppercase text-slate-500">Yayasan Pondok Pesantren Tahfidzul Qur'an</h2>
                  <h1 className="text-xl font-extrabold text-emerald-900 tracking-tight uppercase leading-tight">Madrasah Diniyah Al-Husna</h1>
                  <h3 className="text-xs font-bold tracking-widest text-amber-700 uppercase">PPTQ Al-Husna Bukit Raja Wali</h3>
                  <p className="text-[10px] text-gray-400 font-sans mt-0.5">Alamat: Komplek Pesantren Al-Husna, Bukit Raja Wali, Lampung, Indonesia</p>
                </div>
              </div>
            )}
            
            {/* Traditional Double Line Divider */}
            <div className="border-b-[3px] border-double border-black w-full my-2" />
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs font-bold text-slate-700 mb-6 bg-slate-50 p-4 rounded-lg border border-slate-250 print:bg-transparent print:border-none print:p-0">
            <div>
              <p>Kelas: <span className="text-slate-950 font-black">{printLegerClass}</span></p>
              <p>Wali Kelas: <span className="text-emerald-900 font-black">{waliKelas}</span></p>
            </div>
            <div className="text-right">
              <p>Semester: <span className="text-slate-950 font-black">{activeSemester}</span></p>
              <p>Tahun Ajaran: <span className="text-slate-950 font-black">{activeTahunAjaran}</span></p>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[10px] border border-slate-800">
              <thead>
                <tr className="bg-slate-100 text-slate-800 border-b border-slate-800">
                  <th className="p-1 border border-slate-800 text-center font-bold w-6">No</th>
                  <th className="p-1 border border-slate-800 font-bold w-16">NIS</th>
                  <th className="p-1 border border-slate-800 font-bold w-36">Nama Santri</th>
                  {activeClassSubjects.map(sub => (
                    <th key={sub.id} className="p-1 border border-slate-800 text-center font-bold w-12" title={sub.nameAr}>
                      <span className="block text-[8px] leading-tight text-slate-600 font-medium">{sub.nameAr}</span>
                      <span className="block truncate">{sub.nameId}</span>
                    </th>
                  ))}
                  <th className="p-1 border border-slate-800 text-center font-bold w-12">Total</th>
                  <th className="p-1 border border-slate-800 text-center font-bold w-12">Rata2</th>
                  <th className="p-1 border border-slate-800 text-center font-bold w-10">Rank</th>
                  <th className="p-1 border border-slate-800 text-center font-bold w-16">Absen (S/I/A)</th>
                </tr>
              </thead>
              <tbody>
                {studentsInClass.map((st, i) => {
                  const rankEntry = classRanks[st.id];
                  const sTotals = rankEntry ? formatScore(rankEntry.total) : '0';
                  const sAverage = activeClassSubjects.length > 0 && rankEntry ? formatScore(rankEntry.average) : '0';
                  const rank = rankEntry ? rankEntry.rank : '-';
                  return (
                    <tr key={st.id} className="border-b border-slate-800 hover:bg-slate-50">
                      <td className="p-1 border border-slate-800 text-center">{i + 1}</td>
                      <td className="p-1 border border-slate-800 font-mono">{st.nis}</td>
                      <td className="p-1 border border-slate-800 font-bold">{st.nama}</td>
                      {activeClassSubjects.map(sub => (
                        <td key={sub.id} className="p-1 border border-slate-800 text-center font-mono font-semibold">
                          {st.grades[sub.id] !== undefined ? formatScore(st.grades[sub.id]) : '-'}
                        </td>
                      ))}
                      <td className="p-1 border border-slate-800 text-center font-bold font-mono text-indigo-900">{sTotals}</td>
                      <td className="p-1 border border-slate-800 text-center font-bold font-mono">{sAverage}</td>
                      <td className="p-1 border border-slate-800 text-center font-black text-rose-700">{rank}</td>
                      <td className="p-1 border border-slate-800 text-center font-semibold text-slate-600 font-mono">
                        {st.sakit}/{st.izin}/{st.alpa}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Signatures */}
          <div className="grid grid-cols-2 gap-12 mt-12 text-xs font-bold text-center">
            <div>
              <p className="mb-16">Mengetahui,<br />Kepala Madrasah Diniyah</p>
              <p className="underline uppercase">{settings?.namaKepala || "Ustadz H. Ahmad Hambali"}</p>
            </div>
            <div>
              <p className="mb-16">{printLocation}, {printDate}<br />Wali Kelas {printLegerClass}</p>
              <p className="underline uppercase">{waliKelas}</p>
            </div>
          </div>
          </div>
        </div>
      </div>
    );
  }

  // Handle Biodata Students selection
  let biodataStudentsToPrint: Student[] = [];
  let printTitle = "";

  if (printBiodataStudentId) {
    const s = students.find(x => x.id === printBiodataStudentId);
    if (s) {
      biodataStudentsToPrint = [s];
      printTitle = `Biodata Santri - ${s.nama}`;
    }
  } else if (printBiodataClass) {
    biodataStudentsToPrint = activeTermStudents.filter(s => s.kelas === printBiodataClass);
    printTitle = `Biodata Kelas ${printBiodataClass}`;
  }

  // Render Biodata Print View
  if (biodataStudentsToPrint.length > 0) {
    const handleDownloadBiodataPdf = async () => {
      setIsExportingSubPdf(true);
      setSubPrintNotice('');
      try {
        await capturePagesToPdf(
          biodataPrintRef.current,
          '[data-pdf-page="true"]',
          printTitle || 'Biodata-Santri',
          'portrait',
        );
      } catch (err) {
        setSubPrintNotice(
          err instanceof Error
            ? `Gagal membuat PDF: ${err.message}`
            : 'Gagal membuat file PDF biodata.',
        );
      } finally {
        setIsExportingSubPdf(false);
      }
    };

    return (
      <div className="bg-slate-100 min-h-screen pb-12 print:bg-white print:pb-0">
        {/* Top Control Bar */}
        <div className="sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md print:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setPrintBiodataStudentId(null);
                setPrintBiodataClass(null);
                setSubPrintNotice('');
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 px-3 py-2 rounded-lg transition cursor-pointer"
            >
              <span className="text-sm">←</span>
              <span>Kembali</span>
            </button>
            <div>
              <span className="bg-teal-100 text-teal-800 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">
                Buku Induk & Biodata Santri
              </span>
              <h1 className="text-sm font-bold text-slate-800 mt-1">
                {printTitle}
              </h1>
            </div>
          </div>

          {/* Settings Group */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
            <div className="flex items-center gap-1.5">
              <span>📍 Tempat:</span>
              <input 
                type="text" 
                value={printLocation} 
                onChange={(e) => setPrintLocation(e.target.value)}
                className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 font-semibold outline-none focus:border-indigo-500 w-44" 
                placeholder="Tempat tanda tangan..."
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span>📅 Tanggal:</span>
              <input 
                type="text" 
                value={printDate} 
                onChange={(e) => setPrintDate(e.target.value)}
                className="bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 font-semibold outline-none focus:border-indigo-500 w-48" 
                placeholder="Tanggal tanda tangan..."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              disabled={isExportingSubPdf}
              onClick={handleDownloadBiodataPdf}
              className="flex items-center gap-2 bg-indigo-700 hover:bg-indigo-600 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow transition active:scale-95 cursor-pointer"
            >
              <Download size={14} />
              <span>{isExportingSubPdf ? 'Membuat PDF...' : 'Unduh PDF'}</span>
            </button>
            <button
              type="button"
              onClick={triggerSubPrint}
              className="flex items-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow transition active:scale-95 cursor-pointer"
            >
              <Printer size={14} />
              <span>Cetak Biodata (PDF / Kertas)</span>
            </button>
          </div>
        </div>

        {subPrintNotice && (
          <div className="max-w-[800px] mx-auto mt-4 px-4 sm:px-0 print:hidden">
            <div role="status" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold">
              {subPrintNotice}
            </div>
          </div>
        )}

        {/* Print Pages */}
        <div ref={biodataPrintRef} className="space-y-8 print:space-y-0">
          {biodataStudentsToPrint.map((st) => {
            let isRed = false;
            if (st.tanggalLahir) {
              const year = parseInt(st.tanggalLahir.split('-')[0]);
              isRed = !isNaN(year) && year % 2 !== 0; // Odd year = Red, Even year = Blue
            }
            const bgHex = isRed ? '#d92626' : '#2652d9';
            const bgLabel = isRed ? 'Merah (Lahir Ganjil)' : 'Biru (Lahir Genap)';
            const formattedDob = st.tanggalLahir 
              ? new Date(st.tanggalLahir).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})
              : '-';
            const formattedEntry = st.tanggalMasuk
              ? new Date(st.tanggalMasuk).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})
              : '-';

            return (
              <div 
                key={st.id} 
                data-pdf-page="true"
                data-pdf-fullpage="true"
                className="max-w-[800px] mx-auto my-6 bg-white p-12 border border-slate-200 shadow-sm print:shadow-none print:border-none print:my-0 print:p-0 print:break-after-page min-h-[1050px] flex flex-col justify-between"
              >
                <div>
                  {/* Document Title (No Kop Surat as requested) */}
                  <div className="text-center space-y-1 mb-10 mt-6">
                    <h1 className="text-lg font-black tracking-wider text-slate-900 uppercase">LEMBAR BIODATA SANTRI (BUKU INDUK)</h1>
                    <p className="text-[11px] font-bold text-slate-500 tracking-widest">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</p>
                  </div>

                  {/* Biodata List */}
                  <div className="space-y-4 text-sm text-slate-800">
                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Nomor Induk Santri (NIS)</span>
                      <span className="col-span-8 font-black text-slate-900 font-mono">{st.nis}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Nama Lengkap (Latin)</span>
                      <span className="col-span-8 font-black text-slate-900 uppercase">{st.nama}</span>
                    </div>

                    {st.namaArab && (
                      <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                        <span className="col-span-4 font-bold text-slate-500">Nama Arab</span>
                        <span className="col-span-8 font-black text-emerald-950 font-serif text-lg text-right" dir="rtl">{st.namaArab}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Jenis Kelamin</span>
                      <span className="col-span-8 font-extrabold text-slate-950">
                        {st.gender === 'L' ? 'Laki-laki (Ikhwan)' : st.gender === 'P' ? 'Perempuan (Akhwat)' : '-'}
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Tempat, Tanggal Lahir</span>
                      <span className="col-span-8 font-extrabold text-slate-950">
                        {st.tempatLahir ? `${st.tempatLahir}, ` : ''}{formattedDob}
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Agama</span>
                      <span className="col-span-8 font-extrabold text-slate-950">{st.agama || 'Islam'}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Status / Anak Ke-</span>
                      <span className="col-span-8 font-extrabold text-slate-950">
                        {st.statusKeluarga || 'Anak Kandung'}{st.anakKe ? ` (Anak ke-${st.anakKe})` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Nama Ayah Kandung</span>
                      <span className="col-span-8 font-extrabold text-slate-950">
                        {st.namaAyah || '-'}{st.pekerjaanAyah ? ` (${st.pekerjaanAyah})` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Nama Ibu Kandung</span>
                      <span className="col-span-8 font-extrabold text-slate-950">
                        {st.namaIbu || '-'}{st.pekerjaanIbu ? ` (${st.pekerjaanIbu})` : ''}
                      </span>
                    </div>

                    {(st.sekolahAsal || st.alamatSekolahAsal) && (
                      <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                        <span className="col-span-4 font-bold text-slate-500">Sekolah Asal</span>
                        <span className="col-span-8 font-semibold text-slate-800">
                          {st.sekolahAsal || '-'}{st.alamatSekolahAsal ? ` (${st.alamatSekolahAsal})` : ''}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Alamat Tinggal</span>
                      <span className="col-span-8 font-semibold text-slate-800 leading-relaxed">{st.alamat || '-'}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Tanggal Masuk Madrasah</span>
                      <span className="col-span-8 font-extrabold text-slate-950">{formattedEntry}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Kelas Saat Ini</span>
                      <span className="col-span-8 font-extrabold text-slate-950">{st.kelas}</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                      <span className="col-span-4 font-bold text-slate-500">Semester & Tahun Ajaran</span>
                      <span className="col-span-8 font-extrabold text-slate-950">{st.semester} - {st.tahunAjaran}</span>
                    </div>

                    {st.noHpOrangTua && (
                      <div className="grid grid-cols-12 gap-2 py-1.5 border-b border-dashed border-slate-200">
                        <span className="col-span-4 font-bold text-slate-500">No. HP / WhatsApp Wali</span>
                        <span className="col-span-8 font-bold font-mono text-emerald-800 font-bold">+{st.noHpOrangTua}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Section: Photo Box and Signatures */}
                <div className="grid grid-cols-12 gap-4 items-end mt-16 pt-8 border-t border-slate-200">
                  <div className="col-span-5 flex flex-col items-center">
                    <div 
                      className="relative w-[113px] h-[151px] rounded-lg shadow-md border-4 border-white flex items-center justify-center overflow-hidden transition duration-300"
                      style={{ backgroundColor: bgHex }}
                    >
                      {st.foto ? (
                        <img 
                          src={st.foto} 
                          alt="Pas Foto" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="text-white/80 text-center p-2 flex flex-col items-center">
                          <span className="text-xl mb-1">👤</span>
                          <span className="text-[8px] font-black uppercase tracking-wider">Pas Foto 3x4</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] text-slate-400 font-extrabold mt-1 uppercase tracking-wide">
                      Background: {bgLabel}
                    </span>
                  </div>

                  <div className="col-span-7 grid grid-cols-2 gap-4 text-center text-xs font-bold text-slate-700">
                    <div className="flex flex-col justify-between h-36">
                      <p>Mengetahui,<br />Kepala Madrasah</p>
                      <div>
                        <p className="underline uppercase font-extrabold text-slate-950">{settings?.namaKepala || "Ustadz H. Ahmad Hambali"}</p>
                        <p className="text-[9px] text-slate-400 font-medium">NIP. MDT-2019-01</p>
                      </div>
                    </div>
                    <div className="flex flex-col justify-between h-36">
                      <p>{printLocation}, {printDate}<br />Wali Kelas {st.kelas}</p>
                      <div>
                        <p className="underline uppercase font-extrabold text-slate-950">{getWaliKelas(st.kelas)}</p>
                        <p className="text-[9px] text-slate-400 font-medium">Ustadz / Ustadzah</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <span className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">📋</span>
            Data Santri & Pengisian Nilai
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Kelola data santri, input skor KKM mata pelajaran, dan cetak laporan hasil belajar (Raport) per kelas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {userRole === 'admin' && (
            <button
              onClick={() => openPromoModal('auto')}
              className="flex items-center gap-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold px-4 py-2.5 border border-indigo-250 shadow-sm transition-all active:scale-95 text-xs w-full sm:w-auto justify-center cursor-pointer"
            >
              <GraduationCap size={16} />
              <span>Naik / Pindah Kelas</span>
            </button>
          )}

          <button
            onClick={() => openExcelModalForClass()}
            className={`flex items-center gap-2 rounded-xl font-bold px-4 py-2.5 border shadow-sm transition-all text-xs w-full sm:w-auto justify-center cursor-pointer ${
              hasManagedClasses
                ? 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200 active:scale-95'
                : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
            }`}
            title={hasManagedClasses ? 'Impor nilai & biodata santri dari Excel' : 'Anda tidak memiliki kelas asuhan'}
          >
            <Upload size={16} />
            <span>Impor Excel (.xlsx)</span>
          </button>

          <button
            onClick={() => openExcelModalForClass()}
            className="flex items-center gap-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-900 font-bold px-4 py-2.5 border border-cyan-200 shadow-sm transition-all active:scale-95 text-xs w-full sm:w-auto justify-center cursor-pointer"
            title="Unduh form kosong Excel untuk input biodata & nilai santri baru yang belum masuk"
          >
            <FileSpreadsheet size={16} />
            <span>Form Santri Baru (.xlsx)</span>
          </button>

          <button
            onClick={() => handleExportExcel(selectedClassFilter)}
            className="flex items-center gap-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold px-4 py-2.5 border border-amber-200 shadow-sm transition-all active:scale-95 text-xs w-full sm:w-auto justify-center cursor-pointer"
            title="Unduh lembar Excel berisi data santri & kolom mapel agar tinggal isi nilai"
          >
            <FileSpreadsheet size={16} />
            <span>
              {selectedClassFilter !== 'ALL'
                ? `Unduh Excel ${selectedClassFilter}`
                : 'Unduh Excel (.xlsx)'}
            </span>
          </button>

          <button
            onClick={() => {
              if (settings?.nilaiRaportSelesai && userRole !== 'admin') {
                setBannerError('Penginputan nilai semester ini telah ditutup/dikunci oleh Administrator.');
                return;
              }
              if (!hasManagedClasses) {
                setBannerError('Anda tidak terdaftar sebagai Wali Kelas di kelas manapun. Harap hubungi Admin untuk mengatur kelas Anda agar bisa menambah data santri.');
                return;
              }
              setBannerError('');
              onNavigate('add-student');
            }}
            className={`flex items-center gap-2 rounded-xl font-bold px-5 py-2.5 shadow-md transition-all text-xs w-full sm:w-auto justify-center cursor-pointer ${
              hasManagedClasses
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white active:scale-95'
                : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
            }`}
            title={hasManagedClasses ? 'Tambahkan santri baru' : 'Anda tidak memiliki kelas asuhan'}
          >
            <Plus size={16} />
            <span>Tambah Santri</span>
          </button>
        </div>
      </div>

      {bannerError && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-900 text-sm font-bold flex items-center justify-between gap-3">
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError('')}
            className="text-xs text-red-700 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {bannerSuccess && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-sm font-bold flex items-center justify-between gap-3">
          <span>{bannerSuccess}</span>
          <button
            type="button"
            onClick={() => setBannerSuccess('')}
            className="text-xs text-emerald-700 hover:underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {userRole === 'admin' && (() => {
        const biodataFixesToApply = planBiodataFixes(activeTermStudents);
        if (biodataFixesToApply.length === 0 || !onBulkSaveStudents) return null;
        return (
          <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-sky-950 space-y-0.5">
              <p className="font-extrabold">
                Perbaikan biodata siap diterapkan untuk {biodataFixesToApply.length} data santri
              </p>
              <p className="text-sky-800">
                Melengkapi TTL, Agama, Status Keluarga, Anak Ke-, Nama &amp; Pekerjaan Orang Tua, serta Alamat untuk <strong>Yusuf Arifin</strong>, <strong>Angga Saputra</strong>, dan <strong>Azril Ghifari Meka</strong> sesuai data terbaru.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(biodataFixesToApply);
                  setBannerSuccess(
                    `Biodata ${biodataFixesToApply.length} data santri berhasil diperbarui.`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memperbarui biodata santri.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Terapkan Perbaikan Biodata'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const expandedUpdates = planExpandMuhammadNames(students, {
          tahunAjaran: activeTahunAjaran,
          semester: activeSemester,
        });
        if (expandedUpdates.length === 0) return null;
        return (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-950 space-y-0.5">
              <p className="font-extrabold">
                Ditemukan {expandedUpdates.length} nama santri dengan singkatan &ldquo;M.&rdquo; / &ldquo;M&rdquo;
              </p>
              <p className="text-amber-800">
                Ubah otomatis awalan <strong>M.</strong> menjadi <strong>Muhammad</strong> (contoh: {expandedUpdates.slice(0, 3).map((s) => s.nama).join(', ')}{expandedUpdates.length > 3 ? ', dll.' : ''}) tanpa mengubah nilai, biodata, atau foto.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(expandedUpdates);
                  setBannerSuccess(
                    `${expandedUpdates.length} nama santri berhasil diperbarui menjadi Muhammad.`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memperbarui singkatan nama santri.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Ubah M. → Muhammad'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const sapPlan = planSughroAwalPutraImport(
          students,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        if (sapPlan.toSave.length === 0) return null;
        const parts: string[] = [];
        if (sapPlan.createCount > 0) parts.push(`${sapPlan.createCount} santri baru`);
        if (sapPlan.updateCount > 0) parts.push(`${sapPlan.updateCount} pembaruan biodata`);
        return (
          <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-indigo-950 space-y-0.5">
              <p className="font-extrabold">
                Data PDF Sughro Awal Putra siap dimasukkan ({parts.join(' & ')})
              </p>
              <p className="text-indigo-800">
                Memasukkan dan melengkapi biodata {SUGHRO_AWAL_PUTRA_BIODATA.length} santri unik kelas <strong>Sughro Awal Putra</strong> untuk periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Nilai, kehadiran, catatan, dan foto santri yang sudah ada tetap aman.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(sapPlan.toSave);
                  setBannerSuccess(
                    `Data Sughro Awal Putra berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memasukkan data Sughro Awal Putra.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Masukkan Data Sughro Awal Putra'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const saputriPlan = planSughroAwalPutriImport(
          students,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        if (saputriPlan.toSave.length === 0) return null;
        const parts: string[] = [];
        if (saputriPlan.createCount > 0) parts.push(`${saputriPlan.createCount} santri baru`);
        if (saputriPlan.updateCount > 0) parts.push(`${saputriPlan.updateCount} pembaruan biodata`);
        return (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-rose-950 space-y-0.5">
              <p className="font-extrabold">
                Data PDF Sughro Awal Putri siap dimasukkan ({parts.join(' & ')})
              </p>
              <p className="text-rose-800">
                Memasukkan dan melengkapi biodata {SUGHRO_AWAL_PUTRI_BIODATA.length} santri kelas <strong>Sughro Awal Putri</strong> untuk periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Nilai, kehadiran, catatan, dan foto santri yang sudah ada tetap aman.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(saputriPlan.toSave);
                  setBannerSuccess(
                    `Data Sughro Awal Putri berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memasukkan data Sughro Awal Putri.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Masukkan Data Sughro Awal Putri'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const maPlan = planMahadAlyImport(
          students,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        if (maPlan.toSave.length === 0) return null;
        const parts: string[] = [];
        if (maPlan.createCount > 0) parts.push(`${maPlan.createCount} santri baru`);
        if (maPlan.updateCount > 0) parts.push(`${maPlan.updateCount} pembaruan biodata`);
        return (
          <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-teal-950 space-y-0.5">
              <p className="font-extrabold">
                Tambahan santri baru Ma&apos;had Aly siap dimasukkan ({parts.join(' & ')})
              </p>
              <p className="text-teal-800">
                Memasukkan dan melengkapi biodata {MAHAD_ALY_NEW_BIODATA.length} santri baru kelas <strong>Ma&apos;had Aly</strong> (hal. 1–8 PDF) untuk periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Halaman 9–100 (46 data Sughro Awal Putra) dilewati agar tidak duplikat. Nilai, kehadiran, catatan, dan foto santri yang sudah ada tetap aman.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(maPlan.toSave);
                  setBannerSuccess(
                    `Data tambahan Ma'had Aly berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : "Gagal memasukkan data tambahan Ma'had Aly.",
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : "Masukkan Santri Baru Ma'had Aly"}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const kapPlan = planKubroAwalPutraImport(
          students,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        if (kapPlan.toSave.length === 0) return null;
        const parts: string[] = [];
        if (kapPlan.createCount > 0) parts.push(`${kapPlan.createCount} santri baru`);
        if (kapPlan.updateCount > 0) parts.push(`${kapPlan.updateCount} pembaruan biodata`);
        return (
          <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-sky-950 space-y-0.5">
              <p className="font-extrabold">
                Tambahan data Kubro Awal Putra siap dimasukkan ({parts.join(' & ')})
              </p>
              <p className="text-sky-800">
                Memasukkan dan melengkapi biodata {KUBRO_AWAL_PUTRA_NEW_BIODATA.length} santri kelas <strong>Kubro Awal Putra</strong> untuk periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Nilai, kehadiran, catatan, dan foto santri yang sudah ada tetap aman.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(kapPlan.toSave);
                  setBannerSuccess(
                    `Data tambahan Kubro Awal Putra berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memasukkan data tambahan Kubro Awal Putra.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Masukkan Data Kubro Awal Putra'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const kapuPlan = planKubroAwalPutriImport(
          students,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        if (kapuPlan.toSave.length === 0) return null;
        const parts: string[] = [];
        if (kapuPlan.createCount > 0) parts.push(`${kapuPlan.createCount} santri baru`);
        if (kapuPlan.updateCount > 0) parts.push(`${kapuPlan.updateCount} pembaruan biodata`);
        return (
          <div className="p-4 bg-fuchsia-50 border border-fuchsia-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-fuchsia-950 space-y-0.5">
              <p className="font-extrabold">
                Tambahan data Kubro Awal Putri siap dimasukkan ({parts.join(' & ')})
              </p>
              <p className="text-fuchsia-800">
                Memasukkan dan melengkapi biodata {KUBRO_AWAL_PUTRI_NEW_BIODATA.length} santri kelas <strong>Kubro Awal Putri</strong> untuk periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Nilai, kehadiran, catatan, dan foto santri yang sudah ada tetap aman.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(kapuPlan.toSave);
                  setBannerSuccess(
                    `Data tambahan Kubro Awal Putri berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memasukkan data tambahan Kubro Awal Putri.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-fuchsia-700 hover:bg-fuchsia-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Masukkan Data Kubro Awal Putri'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const maGradesPlan = planMahadAlyGradesImport(
          students,
          subjects,
          classSubjects,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        const needsSubjectSetup =
          maGradesPlan.subjectsToCreate.length > 0 ||
          maGradesPlan.mappingsToAdd.length > 0;
        if (maGradesPlan.toSave.length === 0 && !needsSubjectSetup) return null;
        const parts: string[] = [];
        if (maGradesPlan.subjectsToCreate.length > 0) {
          parts.push(`${maGradesPlan.subjectsToCreate.length} mapel baru`);
        }
        if (maGradesPlan.mappingsToAdd.length > 0) {
          parts.push(`${maGradesPlan.mappingsToAdd.length} pemetaan mapel`);
        }
        if (maGradesPlan.createCount > 0) {
          parts.push(`${maGradesPlan.createCount} santri baru`);
        }
        if (maGradesPlan.updateCount > 0) {
          parts.push(`${maGradesPlan.updateCount} pembaruan nilai`);
        }
        return (
          <div className="p-4 bg-violet-50 border border-violet-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-violet-950 space-y-0.5">
              <p className="font-extrabold">
                Mapel &amp; nilai Ma&apos;had Aly siap diterapkan ({parts.join(' & ')})
              </p>
              <p className="text-violet-800">
                Melengkapi 8 mapel wajib kelas <strong>Ma&apos;had Aly</strong> (Aqidah, Hadist, Fiqih, Al-Qur&apos;an Bil Ghoib, Al-Qur&apos;an Bin Nadzor, Tartil, Tajwid Bin Nadzor, Imla&apos;) beserta nilai, absensi, kepribadian, dan catatan untuk {MAHAD_ALY_GRADES_DATA.length} santri periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Biodata dan foto santri yang sudah ada tetap aman.
              </p>
              {maGradesPlan.subjectsToCreate.length > 0 && (
                <p className="text-violet-900 font-semibold">
                  Akan ditambahkan otomatis ke Data Mapel: {maGradesPlan.subjectsToCreate.map((s) => s.nameId).join(', ')}.
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  if (onSaveSubject) {
                    for (const subj of maGradesPlan.subjectsToCreate) {
                      await onSaveSubject(subj);
                    }
                  }
                  if (onAddClassSubject) {
                    for (const subjectId of maGradesPlan.mappingsToAdd) {
                      await onAddClassSubject(MAHAD_ALY_CLASS, subjectId);
                    }
                  }
                  if (maGradesPlan.toSave.length > 0) {
                    await onBulkSaveStudents(maGradesPlan.toSave);
                  }
                  setBannerSuccess(
                    `Mapel dan nilai Ma'had Aly berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : "Gagal menyimpan mapel dan nilai Ma'had Aly.",
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : "Terapkan Mapel & Nilai Ma'had Aly"}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const sapSpecialPlan = planSughroAwalPutraSpecialGradesImport(
          students,
          subjects,
          classSubjects,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        if (sapSpecialPlan.toSave.length === 0) return null;
        const parts: string[] = [];
        if (sapSpecialPlan.createCount > 0) {
          parts.push(`${sapSpecialPlan.createCount} santri baru`);
        }
        if (sapSpecialPlan.updateCount > 0) {
          parts.push(`${sapSpecialPlan.updateCount} pembaruan nilai`);
        }
        return (
          <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-orange-950 space-y-0.5">
              <p className="font-extrabold">
                Tambahan nilai khusus Sughro Awal Putra siap diterapkan ({parts.join(' & ')})
              </p>
              <p className="text-orange-800">
                Memasukkan 11 nilai mapel, absensi, dan kepribadian periode <strong>{activeTahunAjaran} ({activeSemester})</strong> untuk{' '}
                <strong>{SUGHRO_AWAL_PUTRA_SPECIAL_GRADES.map((r) => r.nama).join(', ')}</strong> dengan koreksi NIS resmi agar tidak bentrok dengan santri lain. Biodata, foto, dan catatan yang sudah ada tetap aman.
              </p>
              {sapSpecialPlan.missingSubjects.length > 0 && (
                <p className="text-orange-900 font-semibold">
                  Catatan: mapel belum ditemukan ({sapSpecialPlan.missingSubjects.join(', ')}).
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(sapSpecialPlan.toSave);
                  setBannerSuccess(
                    `Nilai khusus 3 santri Sughro Awal Putra berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal menyimpan nilai khusus Sughro Awal Putra.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-orange-700 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Terapkan Nilai 3 Santri'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        if (!onBulkSaveStudents) return null;
        const stpPlan = planSughroTsaniPutriGradesImport(
          students,
          subjects,
          classSubjects,
          { tahunAjaran: activeTahunAjaran, semester: activeSemester },
          currentUser?.username || 'admin',
        );
        const needsSubjectSetup =
          stpPlan.subjectsToCreate.length > 0 ||
          stpPlan.mappingsToAdd.length > 0 ||
          stpPlan.tarikhIdsToRemove.length > 0;
        if (stpPlan.toSave.length === 0 && !needsSubjectSetup) return null;
        const parts: string[] = [];
        if (stpPlan.subjectsToCreate.length > 0) {
          parts.push(`${stpPlan.subjectsToCreate.length} mapel baru`);
        }
        if (stpPlan.mappingsToAdd.length > 0) {
          parts.push(`${stpPlan.mappingsToAdd.length} pemetaan mapel`);
        }
        if (stpPlan.tarikhIdsToRemove.length > 0) {
          parts.push('ganti Tarikh → Risalatul Mahid');
        }
        if (stpPlan.createCount > 0) {
          parts.push(`${stpPlan.createCount} santri baru`);
        }
        if (stpPlan.updateCount > 0) {
          parts.push(`${stpPlan.updateCount} pembaruan nilai`);
        }
        return (
          <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-cyan-950 space-y-0.5">
              <p className="font-extrabold">
                Mapel &amp; nilai Sughro Tsani Putri siap diterapkan ({parts.join(' & ')})
              </p>
              <p className="text-cyan-800">
                Melengkapi 11 mapel kelas <strong>Sughro Tsani Putri</strong> (termasuk mengganti Tarikh menjadi <strong>Risalatul Mahid</strong>) serta memasukkan nilai, absensi, dan kepribadian untuk {SUGHRO_TSANI_PUTRI_GRADES_DATA.length} santri periode <strong>{activeTahunAjaran} ({activeSemester})</strong>. Biodata, foto, dan catatan yang sudah ada tetap aman.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  if (onSaveSubject) {
                    for (const subj of stpPlan.subjectsToCreate) {
                      await onSaveSubject(subj);
                    }
                  }
                  if (onRemoveClassSubject) {
                    for (const tarikhId of stpPlan.tarikhIdsToRemove) {
                      await onRemoveClassSubject(SUGHRO_TSANI_PUTRI_CLASS, tarikhId);
                    }
                  }
                  if (onAddClassSubject) {
                    for (const subjectId of stpPlan.mappingsToAdd) {
                      await onAddClassSubject(SUGHRO_TSANI_PUTRI_CLASS, subjectId);
                    }
                  }
                  if (stpPlan.toSave.length > 0) {
                    await onBulkSaveStudents(stpPlan.toSave);
                  }
                  setBannerSuccess(
                    `Mapel dan nilai Sughro Tsani Putri berhasil disimpan (${parts.join(' & ')}).`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : 'Gagal menyimpan mapel dan nilai Sughro Tsani Putri.',
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Menyimpan...' : 'Terapkan Nilai Sughro Tsani Putri'}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        const alumniInActive = activeTermStudents.filter(
          (st) => st.kelas === GRADUATED_CLASS,
        );
        if (alumniInActive.length === 0 || !onBulkSaveStudents) return null;
        return (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950 space-y-0.5">
              <p className="font-extrabold">
                Ditemukan {alumniInActive.length} santri berstatus {GRADUATED_CLASS}
              </p>
              <p className="text-emerald-800">
                Karena kelas <strong>Ma&apos;had Aly</strong> tidak ada alumni/kelulusan, Anda dapat mengembalikan mereka ke kelas <strong>Ma&apos;had Aly</strong> dalam satu klik.
              </p>
            </div>
            <button
              type="button"
              disabled={isMovingStudents}
              onClick={async () => {
                setIsMovingStudents(true);
                setBannerError('');
                try {
                  await onBulkSaveStudents(
                    alumniInActive.map((st) => ({ ...st, kelas: "Ma'had Aly" })),
                  );
                  setBannerSuccess(
                    `${alumniInActive.length} santri berhasil dikembalikan ke kelas Ma'had Aly.`,
                  );
                } catch (err) {
                  setBannerError(
                    err instanceof Error
                      ? err.message
                      : "Gagal mengembalikan santri ke Ma'had Aly.",
                  );
                } finally {
                  setIsMovingStudents(false);
                }
              }}
              className="shrink-0 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isMovingStudents ? 'Memproses...' : "Kembalikan ke Ma'had Aly"}
            </button>
          </div>
        );
      })()}

      {userRole === 'admin' && (() => {
        const activePool = activeTermStudents.length > 0 ? activeTermStudents : students;
        const pendingMoves = planStudentClassTransfers(
          activePool,
          PENDING_DEMOTION_REQUESTS,
        ).filter((m) => m.status === 'to-move');
        if (pendingMoves.length === 0) return null;
        return (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-950 space-y-0.5">
              <p className="font-extrabold flex items-center gap-1.5">
                <ArrowRightLeft size={14} className="text-amber-700" />
                <span>Daftar Penurunan Kelas Siap Diterapkan ({pendingMoves.length} santri perlu dipindahkan)</span>
              </p>
              <p className="text-amber-800">
                2 santri ke <strong>Sughro Tsani Putra</strong> dan 8 santri ke <strong>Kubro Tsani</strong>. Klik untuk tinjau dan simpan sekaligus tanpa mengubah nilai &amp; biodata.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPromoModal('transfer')}
              className="shrink-0 flex items-center justify-center gap-1.5 bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer"
            >
              <ArrowRightLeft size={14} />
              <span>Tinjau &amp; Turunkan Kelas</span>
            </button>
          </div>
        );
      })()}

      {/* Filter and Search Box */}
      <div className="bg-white rounded-xl p-4 border border-emerald-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari nama santri atau NIS..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-gray-800 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all placeholder:text-gray-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 hidden sm:inline">Kelas:</span>
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">Semua Kelas</option>
              {allClasses.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400 hidden sm:inline">Urutan:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-gray-700 outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="nama-asc">Nama (A - Z)</option>
              <option value="nama-desc">Nama (Z - A)</option>
              <option value="nis-asc">NIS (Terkecil - Terbesar)</option>
              <option value="nis-desc">NIS (Terbesar - Terkecil)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grouped Students Accordion */}
      <div className="space-y-6">
        {Object.keys(groupedStudents).length === 0 ? (
          <div className="bg-white rounded-2xl p-16 text-center border border-dashed border-slate-200 shadow-sm text-slate-400 flex flex-col items-center justify-center gap-3">
            <span className="text-4xl">📭</span>
            <div className="space-y-1">
              <p className="font-bold text-slate-600 text-lg">Tidak ada data santri</p>
              <p className="text-sm">Silakan buat data santri baru dengan mengeklik tombol "Tambah Santri".</p>
            </div>
          </div>
        ) : (
          Object.entries(groupedStudents).map(([className, list]) => {
            const isCollapsed = expandedClasses[className] === false;
            const waliKelas = getWaliKelas(className);
            const fullClassRoster = activeTermStudents.filter(s => s.kelas === className);
            const activeClassSubs = subjectsForClass(className, subjects, classSubjects);
            const classRanks = calculateClassRankings(fullClassRoster, activeClassSubs);

            return (
              <div key={className} className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
                {/* Accordion Header */}
                <div className="p-4 sm:px-6 bg-slate-50/70 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between">
                  <button 
                    onClick={() => toggleClassExpand(className)}
                    className="flex items-center gap-3 text-left focus:outline-none"
                  >
                    {isCollapsed ? <ChevronUp size={18} className="text-slate-500" /> : <ChevronDown size={18} className="text-slate-500" />}
                    <div>
                      <span className="inline-block bg-emerald-800 text-white text-xs font-extrabold px-3 py-1 rounded-full shadow-sm">
                        {className}
                      </span>
                      <span className="ml-2 text-xs font-medium text-slate-500">
                        ({list.length} Santri)
                      </span>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs bg-teal-50 border border-teal-200 text-teal-800 px-3 py-1 rounded-full font-bold shadow-sm flex items-center gap-1.5 mr-2">
                      <UserCheck size={12} />
                      Wali Kelas: {waliKelas}
                    </span>

                    <button
                      disabled={fullClassRoster.length === 0}
                      onClick={() => onPrintClass(className)}
                      className="flex items-center gap-1.5 text-xs font-bold text-amber-750 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 px-2.5 py-1.5 rounded-lg border border-amber-200 transition active:scale-95 cursor-pointer"
                      title="Cetak Rapor Massal untuk seluruh santri di kelas ini"
                    >
                      <Printer size={13} />
                      <span>Rapor Kelas</span>
                    </button>

                    <button
                      onClick={() => setPrintLegerClass(className)}
                      className="flex items-center gap-1.5 text-xs font-bold text-indigo-750 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg border border-indigo-200 transition active:scale-95 cursor-pointer"
                      title="Cetak lembar rekapitulasi nilai Leger Kelas"
                    >
                      <span>📋</span>
                      <span>Leger Kelas</span>
                    </button>

                    <button
                      onClick={() => setPrintBiodataClass(className)}
                      className="flex items-center gap-1.5 text-xs font-bold text-teal-750 bg-teal-50 hover:bg-teal-100 px-2.5 py-1.5 rounded-lg border border-teal-200 transition active:scale-95 cursor-pointer"
                      title="Cetak buku induk biodata seluruh santri di kelas ini"
                    >
                      <span>👤</span>
                      <span>Biodata Kelas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportExcel(className)}
                      className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-200 transition active:scale-95 cursor-pointer"
                      title={`Unduh Excel berisi daftar ${list.length} santri & mapel kelas ${className} untuk isi nilai`}
                    >
                      <FileSpreadsheet size={13} />
                      <span>Unduh Excel Kelas</span>
                    </button>

                    {canModifyClass(className) && (
                      <button
                        type="button"
                        onClick={() => openExcelModalForClass(className)}
                        className="flex items-center gap-1.5 text-xs font-bold text-cyan-900 bg-cyan-50 hover:bg-cyan-100 px-2.5 py-1.5 rounded-lg border border-cyan-200 transition active:scale-95 cursor-pointer"
                        title={`Impor Excel khusus kelas ${className}`}
                      >
                        <Upload size={13} />
                        <span>Impor Excel</span>
                      </button>
                    )}

                    {userRole === 'admin' && list.length > 0 && onDeleteClassStudents && (
                      <button
                        onClick={() => onDeleteClassStudents(className)}
                        className="flex items-center gap-1.5 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg border border-red-200 transition active:scale-95 cursor-pointer"
                        title="Hapus massal seluruh data santri di kelas ini"
                      >
                        <Trash2 size={13} />
                        <span>Hapus Massal Santri</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Table - Toggle Collapse */}
                {!isCollapsed && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead className="bg-slate-50/30 border-b border-slate-100 text-slate-600">
                        <tr>
                          <th className="p-4 font-bold text-center w-12">
                            <input
                              type="checkbox"
                              checked={isAllClassSelected(className)}
                              onChange={() => toggleSelectAllClass(className, list)}
                              className="rounded border-slate-300 text-emerald-800 focus:ring-emerald-500 h-4 w-4"
                            />
                          </th>
                          <th className="p-4 font-bold text-center w-12">No</th>
                          <th className="p-4 font-bold w-32">NIS</th>
                          <th className="p-4 font-bold">Nama Lengkap</th>
                          <th className="p-4 font-bold w-24 text-center">Semester</th>
                          <th className="p-4 font-bold text-center w-56">Tindakan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {list.map((st, index) => (
                          <tr key={st.id} className="hover:bg-emerald-50/30 transition-colors">
                            <td className="p-4 text-center">
                              <input
                                type="checkbox"
                                checked={!!selectedStudentIds[st.id]}
                                onChange={() => handleSelectStudentToggle(st.id)}
                                className="rounded border-slate-300 text-emerald-800 focus:ring-emerald-500 h-4 w-4"
                              />
                            </td>
                            <td className="p-4 text-center text-slate-500 font-medium">{index + 1}</td>
                            <td className="p-4 font-semibold text-slate-700">{st.nis}</td>
                            <td className="p-4 font-bold text-slate-900">
                              <div>{st.nama}</div>
                              {classRanks[st.id] && classRanks[st.id].entered > 0 && (
                                <div className="text-[10px] text-emerald-800 font-extrabold flex items-center gap-1 mt-0.5">
                                  <span>🏆</span>
                                  <span>Peringkat {classRanks[st.id].rank} dari {classRanks[st.id].totalStudents}</span>
                                </div>
                              )}
                            </td>
                            <td className="p-4 text-center text-slate-600">
                              <span className="bg-slate-100 text-slate-800 text-xs px-2.5 py-1 rounded-md font-bold">
                                {st.semester}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => onViewRaport(st.id)}
                                  className="flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg border border-emerald-100 transition"
                                >
                                  <FileText size={13} />
                                  <span>Raport</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedStudent(st);
                                    setShowHistoryModal(true);
                                  }}
                                  className="flex items-center gap-1 text-xs font-bold text-indigo-850 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg border border-indigo-200 transition"
                                  title="Lihat riwayat nilai antar semester"
                                >
                                  <History size={13} />
                                  <span>Riwayat</span>
                                </button>
                                <button
                                  onClick={() => setPrintBiodataStudentId(st.id)}
                                  className="flex items-center gap-1 text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 px-2.5 py-1.5 rounded-lg border border-teal-100 transition cursor-pointer"
                                  title="Cetak lembar biodata / buku induk santri ini"
                                >
                                  <span>👤</span>
                                  <span>Biodata</span>
                                </button>
                                {canModifyStudent(st) ? (
                                  <>
                                    <button
                                      onClick={() => onEditStudent(st.id)}
                                      className="flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg border border-blue-100 transition animate-fade-in"
                                      title="Edit data dan nilai santri"
                                    >
                                      <Edit2 size={13} />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      disabled={userRole !== 'admin'}
                                      onClick={() => onDeleteStudent(st.id)}
                                      className="flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg border border-red-100 transition animate-fade-in"
                                      title="Hapus data santri"
                                    >
                                      <Trash2 size={13} />
                                      <span>Hapus</span>
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      disabled
                                      className="flex items-center gap-1 text-xs font-bold text-slate-400 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 cursor-not-allowed opacity-60"
                                      title="Hanya admin atau guru yang menambahkan santri ini yang dapat mengubah"
                                    >
                                      <Edit2 size={13} />
                                      <span>Edit</span>
                                    </button>
                                    <button
                                      disabled
                                      className="flex items-center gap-1 text-xs font-bold text-slate-400 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 cursor-not-allowed opacity-60"
                                      title="Hanya admin atau guru yang menambahkan santri ini yang dapat menghapus"
                                    >
                                      <Trash2 size={13} />
                                      <span>Hapus</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating Bulk Action Bar */}
      {Object.values(selectedStudentIds).filter(Boolean).length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-center gap-3 sm:gap-4 animate-slide-up max-w-[95vw]">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-black">
              {Object.values(selectedStudentIds).filter(Boolean).length}
            </span>
            <span className="text-xs font-bold text-slate-200">Santri Terpilih</span>
          </div>

          <div className="h-6 w-[1px] bg-slate-800 hidden sm:block" />

          <div className="flex flex-wrap items-center justify-center gap-2">
            {userRole === 'admin' && onBulkSaveStudents && (
              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700">
                <select
                  aria-label="Kelas tujuan pindah massal"
                  value={bulkMoveTargetClass}
                  onChange={(e) => setBulkMoveTargetClass(e.target.value)}
                  className="bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-700 outline-none focus:border-amber-400"
                >
                  {allClasses.map((cls) => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isMovingStudents}
                  onClick={async () => {
                    const selectedIds = new Set(
                      Object.entries(selectedStudentIds)
                        .filter(([_, checked]) => checked)
                        .map(([id]) => id),
                    );
                    const toUpdate = students
                      .filter((st) => selectedIds.has(st.id) && st.kelas !== bulkMoveTargetClass)
                      .map((st) => ({ ...st, kelas: bulkMoveTargetClass }));
                    if (toUpdate.length === 0) {
                      setBannerSuccess(`Semua santri terpilih sudah berada di kelas ${bulkMoveTargetClass}.`);
                      setSelectedStudentIds({});
                      return;
                    }
                    setIsMovingStudents(true);
                    setBannerError('');
                    try {
                      await onBulkSaveStudents(toUpdate);
                      setBannerSuccess(
                        `${toUpdate.length} santri berhasil dipindahkan ke kelas ${bulkMoveTargetClass}.`,
                      );
                      setSelectedStudentIds({});
                    } catch (err) {
                      setBannerError(
                        err instanceof Error
                          ? err.message
                          : 'Gagal memindahkan kelas santri terpilih.',
                      );
                    } finally {
                      setIsMovingStudents(false);
                    }
                  }}
                  className="flex items-center gap-1 bg-amber-600 hover:bg-amber-500 active:scale-95 text-xs font-black px-3 py-1.5 rounded-lg transition cursor-pointer disabled:opacity-50"
                >
                  <ArrowRightLeft size={13} />
                  <span>{isMovingStudents ? 'Menyimpan...' : 'Pindah Kelas'}</span>
                </button>
              </div>
            )}

            <button
              onClick={() => {
                const selectedIds = Object.entries(selectedStudentIds)
                  .filter(([_, checked]) => checked)
                  .map(([id]) => id);
                if (onPrintMultipleStudents) {
                  onPrintMultipleStudents(selectedIds);
                } else {
                  setBannerError('Fitur Cetak Massal tidak tersedia.');
                }
              }}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 active:scale-95 text-xs font-black px-4 py-2 rounded-xl transition cursor-pointer"
            >
              <Printer size={13} />
              <span>Cetak Rapor Massal</span>
            </button>

            <button
              onClick={() => {
                setSelectedStudentIds({});
              }}
              className="text-xs font-bold text-slate-400 hover:text-white hover:bg-white/10 px-3 py-2 rounded-xl transition cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Excel Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                  <span className="p-1.5 bg-teal-100 text-teal-800 rounded-lg">📥</span>
                  Ekspor & Impor Nilai + Biodata Santri (.xlsx)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Unduh lembar Excel berisi nilai dan biodata lengkap santri, lalu unggah kembali untuk memperbarui atau menambah santri massal.
                </p>
              </div>
              <button 
                onClick={() => { setShowImportModal(false); setImportStatus(null); setImportSaveError(''); }}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold bg-slate-100 hover:bg-slate-200 p-1.5 rounded-lg transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Target Class Selector (Per-Class Export / Import) */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label htmlFor="excel-target-class" className="block font-bold text-xs text-slate-800">
                      Pilih Kelas Target Ekspor &amp; Impor
                    </label>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Pilih kelas tertentu agar mata pelajaran dan data santri sesuai kelas tersebut.
                    </p>
                  </div>
                  <select
                    id="excel-target-class"
                    value={excelTargetClass}
                    onChange={(e) => {
                      setExcelTargetClass(e.target.value);
                      setImportStatus(null);
                      setImportSaveError('');
                    }}
                    className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500 sm:w-56"
                  >
                    {(userRole === 'admin' || excelTargetClasses.length > 1) && (
                      <option value="ALL">Semua Kelas</option>
                    )}
                    {excelTargetClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                {excelTargetClass !== 'ALL' && (
                  <label className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer pt-1 border-t border-slate-200">
                    <input
                      type="checkbox"
                      checked={restrictImportToClass}
                      onChange={(e) => {
                        setRestrictImportToClass(e.target.checked);
                        setImportStatus(null);
                      }}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 h-4 w-4"
                    />
                    <span>
                      Batasi impor hanya untuk santri kelas <strong>{excelTargetClass}</strong>
                    </span>
                  </label>
                )}
              </div>

              {/* Dedicated Form Input Santri Baru Card (Biodata & Nilai) */}
              {(() => {
                const canSughroPutra =
                  userRole === 'admin' || managedClasses.includes('Sughro Awal Putra');
                const canSughroPutri =
                  userRole === 'admin' || managedClasses.includes('Sughro Awal Putri');
                const putraCount = getSortedStudentsForClass('Sughro Awal Putra').length;
                const putriCount = getSortedStudentsForClass('Sughro Awal Putri').length;
                const isOtherClass =
                  excelTargetClass !== 'ALL' &&
                  excelTargetClass !== 'Sughro Awal Putra' &&
                  excelTargetClass !== 'Sughro Awal Putri';

                return (
                  <div className="bg-cyan-50 border border-cyan-200 rounded-xl p-4 space-y-3 shadow-sm">
                    <div className="space-y-1">
                      <p className="font-bold text-xs text-cyan-950 flex items-center gap-1.5">
                        <span>📝</span> Form Excel Input Santri Baru (Belum Masuk Sistem) — Biodata &amp; Nilai
                      </p>
                      <p className="text-[11px] text-cyan-900/80 leading-relaxed">
                        Unduh lembar kosong siap isi (25 baris/kelas) untuk mendaftarkan santri baru beserta biodata dan nilainya sekaligus. Baris yang tidak diisi akan otomatis dilewati saat diimpor.
                      </p>
                      {(canSughroPutra || canSughroPutri) && (
                        <p className="text-[11px] text-cyan-900 font-semibold">
                          Terdaftar saat ini:{' '}
                          {canSughroPutra && `Sughro Awal Putra (${putraCount} santri)`}
                          {canSughroPutra && canSughroPutri && ' · '}
                          {canSughroPutri && `Sughro Awal Putri (${putriCount} santri)`}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {canSughroPutra && (
                        <button
                          type="button"
                          onClick={() => {
                            setExcelTargetClass('Sughro Awal Putra');
                            setRestrictImportToClass(true);
                            handleDownloadNewStudentsForm(['Sughro Awal Putra']);
                          }}
                          className="flex items-center justify-center gap-1.5 bg-cyan-800 hover:bg-cyan-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                        >
                          <FileSpreadsheet size={14} />
                          <span>Form Sughro Awal Putra (.xlsx)</span>
                        </button>
                      )}
                      {canSughroPutri && (
                        <button
                          type="button"
                          onClick={() => {
                            setExcelTargetClass('Sughro Awal Putri');
                            setRestrictImportToClass(true);
                            handleDownloadNewStudentsForm(['Sughro Awal Putri']);
                          }}
                          className="flex items-center justify-center gap-1.5 bg-cyan-800 hover:bg-cyan-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                        >
                          <FileSpreadsheet size={14} />
                          <span>Form Sughro Awal Putri (.xlsx)</span>
                        </button>
                      )}
                      {canSughroPutra && canSughroPutri && (
                        <button
                          type="button"
                          onClick={() => {
                            setExcelTargetClass('ALL');
                            handleDownloadNewStudentsForm([
                              'Sughro Awal Putra',
                              'Sughro Awal Putri',
                            ]);
                          }}
                          className="flex items-center justify-center gap-1.5 bg-white hover:bg-cyan-100/70 text-cyan-900 border border-cyan-300 text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                        >
                          <Download size={14} />
                          <span>Gabungan Putra &amp; Putri (.xlsx)</span>
                        </button>
                      )}
                      {isOtherClass && (
                        <button
                          type="button"
                          onClick={() => handleDownloadNewStudentsForm([excelTargetClass])}
                          className="flex items-center justify-center gap-1.5 bg-cyan-800 hover:bg-cyan-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                        >
                          <FileSpreadsheet size={14} />
                          <span>Form {excelTargetClass} (.xlsx)</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Class Students Excel Download Card */}
              {(() => {
                const targetCount = getSortedStudentsForClass(excelTargetClass).length;
                return (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3 shadow-sm">
                    <div className="space-y-1">
                      <p className="font-bold text-xs text-emerald-950 flex items-center gap-1.5">
                        <span>📋</span>{' '}
                        {excelTargetClass !== 'ALL'
                          ? `Unduh Lembar Excel Kelas ${excelTargetClass} (.xlsx)`
                          : 'Unduh Lembar Excel Semua Kelas (.xlsx)'}
                      </p>
                      <p className="text-[11px] text-emerald-800/80 leading-relaxed">
                        {targetCount > 0
                          ? `Berisi ${targetCount} santri yang ada di ${excelTargetClass !== 'ALL' ? `kelas ${excelTargetClass}` : 'semua kelas'} beserta kolom mata pelajarannya. Tinggal input nilai sesuai nama santri & mapel, lalu unggah kembali.`
                          : 'Belum ada santri di kelas ini pada periode aktif. Gunakan form kosong untuk mulai mendaftarkan santri baru.'}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportExcel(excelTargetClass)}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                      >
                        <Download size={14} />
                        <span>
                          {targetCount > 0
                            ? `Unduh Excel ${excelTargetClass === 'ALL' ? 'Semua Kelas' : excelTargetClass} (${targetCount} Santri)`
                            : `Unduh Form Kosong ${excelTargetClass === 'ALL' ? '' : excelTargetClass} (.xlsx)`}
                        </span>
                      </button>
                      {targetCount > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadTemplate(excelTargetClass)}
                          className="flex items-center justify-center gap-1.5 bg-white hover:bg-emerald-100/60 text-emerald-900 border border-emerald-300 text-xs font-bold px-3.5 py-2.5 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                          title="Unduh form kosong berisi 25 baris siap isi hanya untuk santri baru"
                        >
                          <FileSpreadsheet size={14} />
                          <span>Form Santri Baru Kosong</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Info alert */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 leading-relaxed space-y-1">
                <p className="font-bold">⚠️ Panduan Agar Impor Excel Berjalan Lancar:</p>
                <ul className="list-disc list-inside space-y-1 pl-1">
                  <li>Anda dapat mengisi <strong>Nilai_Santri</strong> dan <strong>Biodata_Santri</strong> sekaligus dalam satu berkas, atau cukup salah satu lembar saja (kolom yang tidak ada pada file tidak akan menghapus data lama).</li>
                  <li>Sistem mencocokkan santri berdasarkan <strong>NIS</strong> pada <strong>Semester &amp; Tahun Ajaran</strong> yang sama.</li>
                  <li>Format tanggal pada kolom biodata dianjurkan <code>YYYY-MM-DD</code> (contoh: <code>2012-05-14</code>), Jenis Kelamin isi <code>L</code> atau <code>P</code>.</li>
                  <li>Jangan ubah judul kolom utama (<code>NIS</code>, <code>Nama Lengkap</code>, <code>Kelas</code>, dst.) atau nama mata pelajaran.</li>
                </ul>
              </div>

              {/* Drag Drop or File Select */}
              <div className="border-2 border-dashed border-emerald-200 rounded-2xl p-8 text-center bg-emerald-50/10 hover:bg-emerald-50/20 transition flex flex-col items-center justify-center gap-3">
                <span className="text-4xl">📊</span>
                <div className="space-y-1">
                  <p className="font-bold text-slate-700 text-sm">Pilih berkas Excel (.xlsx) Anda</p>
                  <p className="text-xs text-slate-400">Mendukung lembar Nilai_Santri &amp; Biodata_Santri secara bersamaan.</p>
                </div>
                <input 
                  type="file" 
                  accept=".xlsx, .xls" 
                  onChange={handleImportExcel}
                  className="hidden" 
                  id="excel-file-input" 
                />
                <label 
                  htmlFor="excel-file-input"
                  className="cursor-pointer bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md transition active:scale-95 inline-block"
                >
                  Pilih File Excel
                </label>
              </div>

              {/* Status / Preview */}
              {importStatus && (
                <div className={`p-5 rounded-2xl border ${importStatus.success ? 'bg-slate-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                  <p className={`font-bold text-sm flex items-center gap-2 ${importStatus.success ? 'text-emerald-950' : 'text-red-950'}`}>
                    <span>{importStatus.success ? '✓ Berhasil Mengurai Berkas' : '✕ Gagal Mengurai Berkas'}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {importStatus.message}
                  </p>

                  {importStatus.success && (
                    <div className="mt-4 space-y-3">
                      {/* Breakdown Stats */}
                      <div className={`grid gap-3 ${importStatus.skippedCount ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
                        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-sm">
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Baris</p>
                          <p className="text-lg font-extrabold text-slate-700 mt-0.5">{importStatus.parsedCount}</p>
                        </div>
                        <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 text-center shadow-sm">
                          <p className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider">Santri Baru</p>
                          <p className="text-lg font-extrabold text-emerald-800 mt-0.5">+{importStatus.newCount}</p>
                        </div>
                        <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 text-center shadow-sm">
                          <p className="text-[10px] text-blue-800 font-bold uppercase tracking-wider">Diperbarui</p>
                          <p className="text-lg font-extrabold text-blue-800 mt-0.5">{importStatus.updatedCount}</p>
                        </div>
                        {!!importStatus.skippedCount && (
                          <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 text-center shadow-sm">
                            <p className="text-[10px] text-amber-800 font-bold uppercase tracking-wider">Dilewati</p>
                            <p className="text-lg font-extrabold text-amber-800 mt-0.5">{importStatus.skippedCount}</p>
                          </div>
                        )}
                      </div>

                      {/* Log Details list */}
                      <p className="text-xs text-slate-500 font-bold">Rincian Perubahan:</p>
                      <div className="bg-white rounded-xl border border-slate-200 max-h-[150px] overflow-y-auto p-3 text-[11px] text-slate-600 font-mono space-y-1.5 divide-y divide-slate-100">
                        {importStatus.details.map((log, lidx) => (
                          <div key={lidx} className="pt-1.5 first:pt-0">
                            {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {importSaveError && (
                <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 font-bold">
                  {importSaveError}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={isSavingImport}
                onClick={() => { setShowImportModal(false); setImportStatus(null); setImportSaveError(''); }}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold text-xs transition active:scale-95 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              {importStatus?.success && (importStatus.studentsToSave?.length || 0) > 0 && (
                <button
                  type="button"
                  disabled={isSavingImport}
                  onClick={handleSaveImportedData}
                  className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isSavingImport ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Naik Kelas Massal & Otomatis */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 bg-indigo-50 flex justify-between items-center shrink-0">
              <div>
                <h3 className="font-extrabold text-indigo-950 text-base flex items-center gap-2">
                  <span className="p-1.5 bg-indigo-200 text-indigo-800 rounded-lg">🎓</span>
                  Kenaikan Kelas Otomatis &amp; Massal
                </h3>
                <p className="text-xs text-indigo-800/80 mt-1">
                  Naikkan seluruh santri secara otomatis sesuai urutan 8 tingkatan kelas atau per kelas manual.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="text-indigo-900 hover:bg-indigo-100 p-1.5 rounded-lg transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="px-5 pt-4 flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPromoTab('auto');
                  setPromoFeedback(null);
                }}
                className={`px-3.5 py-2 text-xs font-extrabold rounded-t-xl border-b-2 transition cursor-pointer ${
                  promoTab === 'auto'
                    ? 'border-indigo-700 text-indigo-900 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Naikkan Semua Kelas
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromoTab('manual');
                  setPromoFeedback(null);
                  setConfirmDuplicateManual(false);
                }}
                className={`px-3.5 py-2 text-xs font-extrabold rounded-t-xl border-b-2 transition cursor-pointer ${
                  promoTab === 'manual'
                    ? 'border-indigo-700 text-indigo-900 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Per Kelas (Manual)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPromoTab('transfer');
                  setPromoFeedback(null);
                }}
                className={`px-3.5 py-2 text-xs font-extrabold rounded-t-xl border-b-2 transition cursor-pointer ${
                  promoTab === 'transfer'
                    ? 'border-amber-600 text-amber-900 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                Turun / Pindah Kelas
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {promoFeedback && (
                <div
                  role="alert"
                  className={`p-3 rounded-xl border text-xs font-bold ${
                    promoFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {promoFeedback.message}
                </div>
              )}

              {promoTab === 'auto' ? (
                <div className="space-y-4 text-xs">
                  {availableStudentTerms.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="block text-slate-700 font-bold">1. Periode Asal Santri:</label>
                      <select
                        aria-label="Periode asal santri"
                        value={`${promoSourceYear}__${promoSourceSemester}`}
                        onChange={(e) => {
                          const [yr, sem] = e.target.value.split('__');
                          setPromoSourceYear(yr);
                          setPromoSourceSemester(sem === 'Genap' ? 'Genap' : 'Ganjil');
                          setPromoTargetYear(yr !== activeTahunAjaran ? activeTahunAjaran : getNextAcademicYear(yr));
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {availableStudentTerms.map((term) => (
                          <option key={`${term.tahunAjaran}__${term.semester}`} value={`${term.tahunAjaran}__${term.semester}`}>
                            TA {term.tahunAjaran} · Semester {term.semester} ({term.count} santri)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="block text-slate-700 font-bold">2. Cara Kenaikan Kelas:</label>
                    <div className="grid grid-cols-1 gap-2">
                      <label className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${autoPromoMode === 'new-term' ? 'bg-indigo-50/70 border-indigo-300' : 'bg-slate-50 border-slate-200'}`}>
                        <input
                          type="radio"
                          name="autoPromoMode"
                          checked={autoPromoMode === 'new-term'}
                          onChange={() => setAutoPromoMode('new-term')}
                          className="mt-0.5 text-indigo-700"
                        />
                        <div>
                          <div className="font-bold text-slate-800">Salin ke Tahun Ajaran / Semester Baru (Disarankan)</div>
                          <div className="text-[11px] text-slate-600">Menyimpan riwayat rapor periode lama ({promoSourceYear} · {promoSourceSemester}), mereset nilai/absensi untuk periode baru.</div>
                        </div>
                      </label>
                      <label className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${autoPromoMode === 'in-place' ? 'bg-indigo-50/70 border-indigo-300' : 'bg-slate-50 border-slate-200'}`}>
                        <input
                          type="radio"
                          name="autoPromoMode"
                          checked={autoPromoMode === 'in-place'}
                          onChange={() => setAutoPromoMode('in-place')}
                          className="mt-0.5 text-indigo-700"
                        />
                        <div>
                          <div className="font-bold text-slate-800">Ubah Kelas Langsung di Periode {promoSourceYear} ({promoSourceSemester})</div>
                          <div className="text-[11px] text-slate-600">Cocok jika santri sudah berada di TA 2026/2027 dan langsung dinaikkan kelasnya sekarang.</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {autoPromoMode === 'new-term' ? (
                    <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Tahun Ajaran Baru:</label>
                          <input
                            type="text"
                            value={promoTargetYear}
                            onChange={(e) => setPromoTargetYear(e.target.value)}
                            placeholder="2026/2027"
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 font-bold mb-1">Semester Baru:</label>
                          <select
                            value={promoTargetSemester}
                            onChange={(e) => setPromoTargetSemester(e.target.value as 'Ganjil' | 'Genap')}
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="Ganjil">Ganjil</option>
                            <option value="Genap">Genap</option>
                          </select>
                        </div>
                      </div>
                      {onUpdateSettings && (
                        <label className="flex items-center gap-2 text-slate-700 font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activateNewTerm}
                            onChange={(e) => setActivateNewTerm(e.target.checked)}
                            className="rounded text-indigo-700"
                          />
                          <span>Aktifkan periode baru ini di Pengaturan Sistem setelah kenaikan selesai</span>
                        </label>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      <label className="flex items-center gap-2 text-slate-700 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={resetInPlaceGrades}
                          onChange={(e) => setResetInPlaceGrades(e.target.checked)}
                          className="rounded text-indigo-700"
                        />
                        <span>Kosongkan nilai, absensi, dan catatan lama setelah naik kelas</span>
                      </label>
                    </div>
                  )}

                  <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 space-y-2">
                    <div className="font-extrabold text-indigo-950 uppercase tracking-wide text-[10px]">
                      Pratinjau Kenaikan Otomatis ({promoSourceStudents.length} santri dari {promoSourceYear} · {promoSourceSemester}):
                    </div>
                    {autoPromoPreview.length === 0 ? (
                      <p className="text-[11px] text-slate-500 italic">
                        Belum ada santri pada periode {promoSourceYear} ({promoSourceSemester}) yang memiliki pemetaan kenaikan kelas.
                      </p>
                    ) : (
                      <div className="space-y-1 bg-white p-2.5 rounded-lg border border-indigo-100 font-semibold">
                        {autoPromoPreview.map((row) => (
                          <div key={`${row.source}-${row.dest}`} className="flex justify-between items-center border-b last:border-b-0 border-dashed border-slate-100 py-1">
                            <span>{row.source} ({row.count} santri)</span>
                            <span className={row.stay ? 'text-emerald-700 font-bold' : 'text-indigo-700'}>
                              {row.stay ? `Tetap di ${row.dest}` : `➔ ${row.dest}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-slate-500">
                      Catatan: Santri kelas <strong>Ma&apos;had Aly</strong> tidak naik kelas atau menjadi alumni — tetap berada di Ma&apos;had Aly.
                    </p>
                  </div>
                </div>
              ) : promoTab === 'manual' ? (
                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">1. Pilih Kelas Asal:</label>
                    <select
                      value={promoSourceClass}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPromoSourceClass(val);
                        setConfirmDuplicateManual(false);
                        const suggested = getSuggestedPromoClass(val);
                        if (suggested) {
                          setPromoDestClass(suggested);
                        }
                      }}
                      className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Pilih Kelas Asal --</option>
                      {allClasses.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">2. Pilih Kelas Tujuan (Baru):</label>
                    <select
                      value={promoDestClass}
                      onChange={(e) => {
                        setPromoDestClass(e.target.value);
                        setConfirmDuplicateManual(false);
                      }}
                      className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Pilih Kelas Tujuan --</option>
                      {allClasses.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Visual Map Helper */}
                  <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-3 text-[10px] text-slate-600 space-y-2">
                    <div className="font-extrabold text-indigo-950 uppercase tracking-wide text-[9px] flex items-center gap-1">
                      <span>🗺️</span> Urutan Kenaikan Kelas Resmi:
                    </div>
                    <div className="grid grid-cols-1 gap-1 bg-white p-2.5 rounded-lg border border-indigo-50 font-semibold leading-relaxed">
                      <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                        <span>1. Sughro Awal Putra</span>
                        <span className="text-indigo-600">➔ Sughro Tsani Putra</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                        <span>2. Sughro Awal Putri</span>
                        <span className="text-indigo-600">➔ Sughro Tsani Putri</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                        <span>3. Sughro Tsani Putra</span>
                        <span className="text-indigo-600">➔ Kubro Awal Putra</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                        <span>4. Sughro Tsani Putri</span>
                        <span className="text-indigo-600">➔ Kubro Awal Putri</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                        <span>5. Kubro Awal Putra / Putri</span>
                        <span className="text-indigo-600">➔ Kubro Tsani</span>
                      </div>
                      <div className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                        <span>6. Kubro Tsani</span>
                        <span className="text-indigo-600">➔ Ma&apos;had Aly</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>7. Ma&apos;had Aly</span>
                        <span className="text-emerald-700 font-bold">Tetap di Ma&apos;had Aly (tanpa alumni)</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1.5">3. Tahun Ajaran:</label>
                      <input
                        type="text"
                        placeholder="Contoh: 2026/2027"
                        value={promoTargetYear}
                        onChange={(e) => {
                          setPromoTargetYear(e.target.value);
                          setConfirmDuplicateManual(false);
                        }}
                        className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3.5 py-2.5 font-semibold text-slate-850 outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-bold mb-1.5">4. Semester:</label>
                      <select
                        value={promoTargetSemester}
                        onChange={(e) => {
                          setPromoTargetSemester(e.target.value as 'Ganjil' | 'Genap');
                          setConfirmDuplicateManual(false);
                        }}
                        className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3.5 py-2.5 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>
                  </div>

                  {confirmDuplicateManual && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                      Beberapa santri dari kelas ini sudah ada di kelas &amp; periode tujuan. Klik tombol eksekusi sekali lagi jika Anda tetap ingin menduplikasi data.
                    </div>
                  )}
                </div>
              ) : (() => {
                const [tYear, tSem] = transferTermKey.split('__');
                const transferPool =
                  transferTermKey === 'ALL'
                    ? students
                    : students.filter((st) => st.tahunAjaran === tYear && st.semester === tSem);
                const presetMatches = planStudentClassTransfers(
                  transferPool,
                  PENDING_DEMOTION_REQUESTS,
                );
                const presetToMove = presetMatches.filter((m) => m.status === 'to-move');

                const pastedNames = transferPasteText
                  .split('\n')
                  .map(stripListPrefix)
                  .filter(Boolean);
                const customMatches =
                  pastedNames.length > 0
                    ? planStudentClassTransfers(
                        transferPool,
                        pastedNames.map((queryName) => ({
                          queryName,
                          targetClass: transferTargetClass,
                        })),
                      )
                    : [];
                const customToMove = customMatches.filter((m) => m.status === 'to-move');

                const applyTransfers = async (
                  matches: typeof presetMatches,
                  successPrefix: string,
                ) => {
                  if (!onBulkSaveStudents) {
                    setPromoFeedback({
                      type: 'error',
                      message: 'Fungsi simpan massal tidak tersedia.',
                    });
                    return;
                  }
                  const updatedById = new Map<string, Student>();
                  for (const m of matches) {
                    if (m.status !== 'to-move' || !m.student) continue;
                    updatedById.set(m.student.id, {
                      ...m.student,
                      kelas: m.targetClass,
                      ...(transferKeepGrades
                        ? {}
                        : {
                            grades: {},
                            sakit: 0,
                            izin: 0,
                            alpa: 0,
                            catatan: '',
                            akhlaq: '' as const,
                            kerajinan: '' as const,
                            kedisiplinan: '' as const,
                            kerapihan: '' as const,
                          }),
                    });
                  }
                  const listToSave = Array.from(updatedById.values());
                  if (listToSave.length === 0) {
                    setPromoFeedback({
                      type: 'error',
                      message: 'Tidak ada santri yang perlu dipindahkan pada periode yang dipilih.',
                    });
                    return;
                  }
                  setIsMovingStudents(true);
                  setPromoFeedback(null);
                  try {
                    await onBulkSaveStudents(listToSave);
                    const notFound = matches.filter((m) => m.status === 'not-found').length;
                    const suffix =
                      notFound > 0
                        ? ` (${notFound} nama belum ditemukan di periode ini.)`
                        : '';
                    setPromoFeedback({
                      type: 'success',
                      message: `${successPrefix} ${listToSave.length} santri berhasil dipindahkan.${suffix}`,
                    });
                    setBannerSuccess(
                      `${successPrefix} ${listToSave.length} santri berhasil dipindahkan.${suffix}`,
                    );
                    if (successPrefix.includes('Daftar nama')) {
                      setTransferPasteText('');
                    }
                  } catch (err) {
                    setPromoFeedback({
                      type: 'error',
                      message:
                        err instanceof Error
                          ? err.message
                          : 'Gagal menyimpan perpindahan kelas santri.',
                    });
                  } finally {
                    setIsMovingStudents(false);
                  }
                };

                return (
                  <div className="space-y-4 text-xs">
                    {availableStudentTerms.length > 0 && (
                      <div className="space-y-1">
                        <label className="block text-slate-700 font-bold">
                          Periode Data Santri:
                        </label>
                        <select
                          aria-label="Periode data santri untuk turun kelas"
                          value={transferTermKey}
                          onChange={(e) => {
                            setTransferTermKey(e.target.value);
                            setPromoFeedback(null);
                          }}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {availableStudentTerms.map((term) => (
                            <option
                              key={`${term.tahunAjaran}__${term.semester}`}
                              value={`${term.tahunAjaran}__${term.semester}`}
                            >
                              TA {term.tahunAjaran} · Semester {term.semester} ({term.count} santri)
                            </option>
                          ))}
                          <option value="ALL">Semua Periode</option>
                        </select>
                      </div>
                    )}

                    <label className="flex items-center gap-2 text-slate-700 font-semibold cursor-pointer bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                      <input
                        type="checkbox"
                        checked={transferKeepGrades}
                        onChange={(e) => setTransferKeepGrades(e.target.checked)}
                        className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 h-4 w-4"
                      />
                      <span>Pertahankan nilai, absensi, catatan &amp; biodata santri</span>
                    </label>

                    {/* Preset: 10 requested students */}
                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-amber-950 text-[11px] uppercase tracking-wide">
                          Daftar Penurunan Kelas (10 Santri)
                        </p>
                        <span className="text-[11px] font-bold text-amber-800">
                          {presetToMove.length} siap dipindah
                        </span>
                      </div>
                      <div className="bg-white border border-amber-100 rounded-lg divide-y divide-slate-100 max-h-56 overflow-y-auto">
                        {presetMatches.map((m) => (
                          <div
                            key={`${m.targetClass}__${m.queryName}`}
                            className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-800 truncate">
                                {m.student ? m.student.nama : m.queryName}
                              </div>
                              <div className="text-slate-500">
                                {m.student
                                  ? `${m.student.kelas} → ${m.targetClass}`
                                  : `Target: ${m.targetClass}`}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md font-bold text-[10px] ${
                                m.status === 'to-move'
                                  ? 'bg-amber-100 text-amber-900'
                                  : m.status === 'already-in-target'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {m.status === 'to-move'
                                ? 'Akan Dipindah'
                                : m.status === 'already-in-target'
                                  ? 'Sudah Sesuai'
                                  : m.status === 'ambiguous'
                                    ? 'Nama Ganda'
                                    : 'Belum Ditemukan'}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={isMovingStudents || presetToMove.length === 0}
                        onClick={() =>
                          applyTransfers(presetToMove, 'Penurunan kelas selesai:')
                        }
                        className="w-full flex items-center justify-center gap-1.5 bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
                      >
                        <ArrowRightLeft size={14} />
                        <span>
                          {isMovingStudents
                            ? 'Memindahkan...'
                            : `Terapkan Penurunan Kelas (${presetToMove.length} Santri)`}
                        </span>
                      </button>
                    </div>

                    {/* General reusable paste-names transfer tool */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                      <p className="font-extrabold text-slate-800 text-[11px] uppercase tracking-wide">
                        Pindah / Turunkan Santri Lain (Tempel Daftar Nama)
                      </p>
                      <select
                        aria-label="Kelas tujuan daftar nama"
                        value={transferTargetClass}
                        onChange={(e) => setTransferTargetClass(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {allClasses.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <textarea
                        rows={3}
                        value={transferPasteText}
                        onChange={(e) => setTransferPasteText(e.target.value)}
                        placeholder={'Contoh:\n1. Nama Santri A\n2. Nama Santri B'}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      {customMatches.length > 0 && (
                        <div className="text-[11px] text-slate-600 font-semibold">
                          Cocok &amp; siap dipindah: <strong>{customToMove.length}</strong> dari {customMatches.length} baris.
                        </div>
                      )}
                      {customToMove.length > 0 && (
                        <button
                          type="button"
                          disabled={isMovingStudents}
                          onClick={() =>
                            applyTransfers(customMatches, 'Daftar nama:')
                          }
                          className="w-full bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
                        >
                          {isMovingStudents
                            ? 'Memindahkan...'
                            : `Pindahkan ${customToMove.length} Santri ke ${transferTargetClass}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold text-xs transition active:scale-95 cursor-pointer"
              >
                {promoTab === 'transfer' ? 'Tutup' : 'Batal'}
              </button>
              {promoTab === 'auto' ? (
                <button
                  type="button"
                  disabled={isPromoting || autoPromoPreview.length === 0}
                  onClick={handleExecuteAutoPromotion}
                  className="px-5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isPromoting ? 'Memproses...' : 'Naikkan Semua Kelas Sekarang'}
                </button>
              ) : promoTab === 'manual' ? (
                <button
                  type="button"
                  disabled={isPromoting}
                  onClick={handleExecutePromotion}
                  className="px-5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isPromoting ? 'Memproses...' : confirmDuplicateManual ? 'Ya, Tetap Eksekusi' : 'Eksekusi Naik Kelas Massal'}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Riwayat Perkembangan Nilai Santri */}
      {showHistoryModal && selectedStudent && (() => {
        // Compute history entries
        const studentHistory = students
          .filter(s => s.nis === selectedStudent.nis)
          .sort((a, b) => {
            const yearDiff = a.tahunAjaran.localeCompare(b.tahunAjaran);
            if (yearDiff !== 0) return yearDiff;
            return a.semester === 'Ganjil' && b.semester === 'Genap' ? -1 : 1;
          });

        const historyChartData = studentHistory.map(termData => {
          const termLabel = `${termData.tahunAjaran}\n(${termData.semester === 'Ganjil' ? 'Ganjil' : 'Genap'})`;
          const termGrades: Record<string, any> = {
            term: termLabel,
            termData: termData
          };
          
          let totalScore = 0;
          let count = 0;
          
          subjects.forEach(sub => {
            const score = termData.grades[sub.id];
            if (score !== undefined) {
              const cleanedScore = truncateDecimals(score, 2);
              termGrades[sub.nameId] = cleanedScore;
              totalScore += cleanedScore;
              count++;
            }
          });
          
          termGrades['Rata-rata'] = count > 0 ? truncateDecimals(totalScore / count, 2) : 0;
          return termGrades;
        });

        const distinctSubjectNames = Array.from(new Set(
          studentHistory.flatMap(h => Object.keys(h.grades).map(idStr => {
            const sub = subjects.find(s => s.id === parseInt(idStr));
            return sub ? sub.nameId : '';
          }))
        )).filter(Boolean);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl border border-slate-250 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[90vh]">
              {/* Header */}
              <div className="p-6 border-b border-slate-100 bg-emerald-50 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-emerald-800 text-white flex items-center justify-center text-xl shadow-md">
                    🕌
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">
                      Riwayat & Perkembangan Nilai: {selectedStudent.nama}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      NIS: <span className="font-bold">{selectedStudent.nis}</span> • No. HP Orang Tua: <span className="font-bold">{selectedStudent.noHpOrangTua || '-'}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => { setShowHistoryModal(false); setSelectedStudent(null); }}
                  className="text-slate-500 hover:bg-emerald-150/60 p-2 rounded-lg transition text-sm font-bold"
                >
                  ✕ Tutup
                </button>
              </div>

              {/* Modal Body (Scrollable) */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">
                
                {/* 1. CHART VIEW */}
                <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1">
                      📈 Grafik Perkembangan Rapor Santri (Antar Semester)
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">Menampilkan tren Rata-rata & Nilai per Mapel</span>
                  </div>

                  {historyChartData.length <= 1 ? (
                    <div className="py-12 text-center text-xs text-slate-400 font-medium">
                      Belum ada histori semester lain yang tercatat untuk santri ini. Lakukan <strong className="font-bold">Promosi Kenaikan Kelas</strong> untuk meregistrasikan santri ke semester mendatang.
                    </div>
                  ) : (
                    <div className="h-[250px] w-full mt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={historyChartData} margin={{ top: 10, right: 20, bottom: 5, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="term" tick={{ fontSize: 10, fontWeight: 600, fill: '#64748b' }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
                          <ChartTooltip />
                          <Legend wrapperStyle={{ fontSize: 10, fontWeight: 500 }} />
                          
                          {/* Average line */}
                          <Line
                            type="monotone"
                            dataKey="Rata-rata"
                            stroke="#047857"
                            strokeWidth={4.5}
                            activeDot={{ r: 8 }}
                            name="Rata-rata Nilai"
                          />
                          
                          {/* Subject lines */}
                          {distinctSubjectNames.slice(0, 4).map((name, i) => {
                            const colors = ['#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];
                            return (
                              <Line
                                key={name}
                                type="monotone"
                                dataKey={name}
                                stroke={colors[i % colors.length]}
                                strokeWidth={1.5}
                                strokeDasharray="4 4"
                                name={name}
                              />
                            );
                          })}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* 2. COMPARISON TABLE */}
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1">
                      📊 Matriks Perbandingan Nilai & Absensi Antar Semester
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200">
                          <th className="p-3">Mata Pelajaran</th>
                          {studentHistory.map(h => (
                            <th key={h.id} className="p-3 text-center border-l border-slate-200">
                              <div className="font-bold text-slate-800">{h.kelas}</div>
                              <div className="text-[10px] text-slate-500 font-medium">TA {h.tahunAjaran} ({h.semester})</div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                        {subjects.map(sub => {
                          // Check if student ever took this subject in any term
                          const hasTaken = studentHistory.some(h => h.grades[sub.id] !== undefined);
                          if (!hasTaken) return null;

                          return (
                            <tr key={sub.id} className="hover:bg-slate-50">
                              <td className="p-3 font-semibold text-slate-800">
                                {sub.nameId} <span className="text-[9px] text-slate-400 block font-normal">{sub.nameAr}</span>
                              </td>
                              {studentHistory.map(h => {
                                const val = h.grades[sub.id];
                                return (
                                  <td key={h.id} className="p-3 text-center border-l border-slate-150 font-bold">
                                    {val !== undefined ? (
                                      <span className={val >= sub.kkm ? "text-emerald-700" : "text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded font-black"}>
                                        {formatScore(val)}
                                      </span>
                                    ) : (
                                      <span className="text-slate-300">-</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}

                        {/* Row Rata-rata */}
                        <tr className="bg-emerald-50/20 font-bold border-t-2 border-slate-200">
                          <td className="p-3 text-emerald-900 font-black">RATA-RATA RAPOR</td>
                          {studentHistory.map(h => {
                            let total = 0;
                            let count = 0;
                            subjects.forEach(sub => {
                              if (h.grades[sub.id] !== undefined) {
                                total += truncateDecimals(h.grades[sub.id], 2);
                                count++;
                              }
                            });
                            const avg = count > 0 ? formatScore(total / count) : '-';
                            return (
                              <td key={h.id} className="p-3 text-center border-l border-emerald-100 text-emerald-800 font-black text-xs">
                                {avg}
                              </td>
                            );
                          })}
                        </tr>

                        {/* Row Absensi Sakit */}
                        <tr className="bg-slate-50/30 text-slate-500 text-[11px] border-t border-slate-100">
                          <td className="p-2.5 pl-3">Sakit (Hari)</td>
                          {studentHistory.map(h => (
                            <td key={h.id} className="p-2.5 text-center border-l border-slate-150">{h.sakit}</td>
                          ))}
                        </tr>

                        {/* Row Absensi Izin */}
                        <tr className="bg-slate-50/30 text-slate-500 text-[11px]">
                          <td className="p-2.5 pl-3">Izin (Hari)</td>
                          {studentHistory.map(h => (
                            <td key={h.id} className="p-2.5 text-center border-l border-slate-150">{h.izin}</td>
                          ))}
                        </tr>

                        {/* Row Absensi Alpa */}
                        <tr className="bg-slate-50/30 text-slate-500 text-[11px]">
                          <td className="p-2.5 pl-3">Alpa (Hari)</td>
                          {studentHistory.map(h => (
                            <td key={h.id} className="p-2.5 text-center border-l border-slate-150">
                              <span className={h.alpa > 0 ? "text-red-600 font-bold" : ""}>{h.alpa}</span>
                            </td>
                          ))}
                        </tr>

                        {/* Row Catatan Wali Kelas */}
                        <tr className="bg-slate-50/50 text-slate-600 text-[11px] border-t border-slate-150">
                          <td className="p-3 pl-3 font-semibold text-slate-700">Catatan Wali Kelas</td>
                          {studentHistory.map(h => (
                            <td key={h.id} className="p-3 border-l border-slate-150 leading-relaxed italic text-slate-500 max-w-xs">
                              {h.catatan ? `"${h.catatan}"` : <span className="text-slate-300">Tidak ada catatan</span>}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
