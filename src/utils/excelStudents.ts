import * as XLSX from 'xlsx';
import { ClassSubject, Student, Subject } from '../types';
import { INITIAL_CLASSES } from './initialData';
import { formatStudentName, truncateGrade } from './academic';

export interface ExcelWorkbookOptions {
  students: Student[];
  subjects: Subject[];
  classSubjects?: ClassSubject[];
  selectedClass?: string;
  activeSemester: 'Ganjil' | 'Genap';
  activeTahunAjaran: string;
  isTemplate?: boolean;
}

export interface ParseStudentsExcelOptions {
  existingStudents: Student[];
  subjects: Subject[];
  activeSemester: 'Ganjil' | 'Genap';
  activeTahunAjaran: string;
  selectedClassFilter?: string;
  restrictToClass?: boolean;
  userRole?: string;
  managedClasses?: string[];
  createdBy?: string;
}

export interface ParseStudentsExcelResult {
  parsedCount: number;
  updatedCount: number;
  newCount: number;
  skippedCount: number;
  details: string[];
  studentsToSave: Student[];
}

export interface NewStudentFormOptions {
  targetClasses: string[];
  subjects: Subject[];
  classSubjects?: ClassSubject[];
  activeSemester: 'Ganjil' | 'Genap';
  activeTahunAjaran: string;
  rowsPerClass?: number;
}

function getValidSubjects(
  subjects: Subject[],
  classSubjects: ClassSubject[] = [],
  selectedClasses?: string | string[],
): Subject[] {
  const valid = subjects
    .filter(
      (subj) =>
        subj &&
        typeof subj.nameId === 'string' &&
        subj.nameId.trim() !== '' &&
        subj.nameId !== 'undefined' &&
        subj.nameId.toLowerCase() !== 'nan',
    )
    .sort((a, b) => a.id - b.id);

  const targetList = Array.isArray(selectedClasses)
    ? selectedClasses.filter((c) => c && c !== 'ALL')
    : selectedClasses && selectedClasses !== 'ALL'
      ? [selectedClasses]
      : [];

  if (targetList.length > 0) {
    const targetSet = new Set(targetList);
    const mappedIds = new Set(
      classSubjects.filter((cs) => targetSet.has(cs.kelas)).map((cs) => cs.subjectId),
    );
    const filtered = valid.filter((s) => mappedIds.has(s.id));
    if (filtered.length > 0) return filtered;
  }
  return valid;
}

function inferGenderFromClass(kelas: string): 'L' | 'P' | '' {
  const lower = kelas.toLowerCase();
  if (lower.includes('putra')) return 'L';
  if (lower.includes('putri')) return 'P';
  return '';
}

function createWorkbookFromRows(
  sourceStudents: Partial<Student>[],
  sortedSubjects: Subject[],
  defaultClass: string,
  activeSemester: 'Ganjil' | 'Genap',
  activeTahunAjaran: string,
  extraGuideRows: { Bagian: string; Keterangan: string }[] = [],
): XLSX.WorkBook {
  // Sheet 1: Nilai_Santri (identitas santri + mapel langsung di depan agar mudah input nilai)
  const nilaiRows = sourceStudents.map((st) => {
    const row: Record<string, string | number> = {
      NIS: st.nis || '',
      'Nama Lengkap': st.nama || '',
      Kelas: st.kelas || defaultClass,
    };
    for (const subj of sortedSubjects) {
      const score = st.grades?.[subj.id];
      row[`Nilai: ${subj.nameId}`] = score !== undefined ? truncateGrade(score) : '';
    }
    row.Sakit = typeof st.sakit === 'number' ? st.sakit : '';
    row.Izin = typeof st.izin === 'number' ? st.izin : '';
    row.Alpa = typeof st.alpa === 'number' ? st.alpa : '';
    row.Akhlaq = st.akhlaq || '';
    row.Kerajinan = st.kerajinan || '';
    row.Kedisiplinan = st.kedisiplinan || '';
    row.Kerapihan = st.kerapihan || '';
    row.Catatan = st.catatan || '';
    row.Semester = st.semester || activeSemester;
    row['Tahun Ajaran'] = st.tahunAjaran || activeTahunAjaran;
    return row;
  });

  // Sheet 2: Biodata_Santri
  const biodataRows = sourceStudents.map((st) => ({
    NIS: st.nis || '',
    'Nama Lengkap': st.nama || '',
    'Nama Arab': st.namaArab || '',
    Kelas: st.kelas || defaultClass,
    Semester: st.semester || activeSemester,
    'Tahun Ajaran': st.tahunAjaran || activeTahunAjaran,
    'Jenis Kelamin (L/P)': st.gender || '',
    'Tempat Lahir': st.tempatLahir || '',
    'Tanggal Lahir (YYYY-MM-DD)': st.tanggalLahir || '',
    Agama: st.agama || '',
    'Status dalam Keluarga': st.statusKeluarga || '',
    'Anak Ke-': st.anakKe || '',
    Alamat: st.alamat || '',
    'Sekolah Asal': st.sekolahAsal || '',
    'Alamat Sekolah Asal': st.alamatSekolahAsal || '',
    'Nama Ayah': st.namaAyah || '',
    'Nama Ibu': st.namaIbu || '',
    'Pekerjaan Ayah': st.pekerjaanAyah || '',
    'Pekerjaan Ibu': st.pekerjaanIbu || '',
    'No HP Orang Tua': st.noHpOrangTua || '',
    'Tanggal Masuk (YYYY-MM-DD)': st.tanggalMasuk || '',
  }));

  // Sheet 3: Panduan
  const guideRows = [
    ...extraGuideRows,
    {
      Bagian: 'Kunci Identitas',
      Keterangan: 'NIS dan Nama Lengkap wajib diisi. Jika NIS sudah terdaftar pada Semester & Tahun Ajaran yang sama, data akan diperbarui otomatis.',
    },
    {
      Bagian: 'Sheet Nilai_Santri',
      Keterangan: 'Berisi daftar santri beserta kolom nilai tiap mata pelajaran (0 - 100), absensi (Sakit, Izin, Alpa), kepribadian (A/B/C/D), dan catatan wali kelas.',
    },
    {
      Bagian: 'Sheet Biodata_Santri',
      Keterangan: 'Berisi Nama Arab, Jenis Kelamin (L atau P), TTL, Alamat, Nama Orang Tua, No HP WhatsApp (628xxx), dan Tanggal Masuk.',
    },
    {
      Bagian: 'Contoh Pengisian',
      Keterangan: 'NIS: 2026001 | Nama Lengkap: Ahmad Fauzi | Nama Arab: أحمد فوزي | Jenis Kelamin: L | Tanggal Lahir: 2012-05-14 | No HP: 6281234567890 | Nilai: 85.',
    },
    {
      Bagian: 'Format Tanggal',
      Keterangan: 'Gunakan format YYYY-MM-DD (contoh: 2012-05-14).',
    },
    {
      Bagian: 'Semester',
      Keterangan: 'Isi dengan "Ganjil" atau "Genap".',
    },
    {
      Bagian: 'Daftar Kelas Resmi',
      Keterangan: INITIAL_CLASSES.join(' | '),
    },
  ];

  const nilaiSheet = XLSX.utils.json_to_sheet(nilaiRows);
  nilaiSheet['!cols'] = [
    { wch: 14 }, // NIS
    { wch: 26 }, // Nama Lengkap
    { wch: 20 }, // Kelas
    ...sortedSubjects.map((s) => ({ wch: Math.max(14, s.nameId.length + 8) })),
    { wch: 8 },  // Sakit
    { wch: 8 },  // Izin
    { wch: 8 },  // Alpa
    { wch: 9 },  // Akhlaq
    { wch: 11 }, // Kerajinan
    { wch: 13 }, // Kedisiplinan
    { wch: 11 }, // Kerapihan
    { wch: 34 }, // Catatan
    { wch: 11 }, // Semester
    { wch: 14 }, // Tahun Ajaran
  ];

  const biodataSheet = XLSX.utils.json_to_sheet(biodataRows);
  biodataSheet['!cols'] = [
    { wch: 14 }, // NIS
    { wch: 26 }, // Nama Lengkap
    { wch: 24 }, // Nama Arab
    { wch: 20 }, // Kelas
    { wch: 11 }, // Semester
    { wch: 14 }, // Tahun Ajaran
    { wch: 19 }, // Gender
    { wch: 18 }, // Tempat Lahir
    { wch: 24 }, // Tanggal Lahir
    { wch: 12 }, // Agama
    { wch: 22 }, // Status dalam Keluarga
    { wch: 10 }, // Anak Ke-
    { wch: 34 }, // Alamat
    { wch: 24 }, // Sekolah Asal
    { wch: 26 }, // Alamat Sekolah Asal
    { wch: 22 }, // Nama Ayah
    { wch: 22 }, // Nama Ibu
    { wch: 18 }, // Pekerjaan Ayah
    { wch: 18 }, // Pekerjaan Ibu
    { wch: 18 }, // No HP
    { wch: 24 }, // Tanggal Masuk
  ];

  const guideSheet = XLSX.utils.json_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 24 }, { wch: 95 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, nilaiSheet, 'Nilai_Santri');
  XLSX.utils.book_append_sheet(workbook, biodataSheet, 'Biodata_Santri');
  XLSX.utils.book_append_sheet(workbook, guideSheet, 'Panduan');

  return workbook;
}

export function buildStudentsWorkbook({
  students,
  subjects,
  classSubjects = [],
  selectedClass = 'ALL',
  activeSemester,
  activeTahunAjaran,
  isTemplate = false,
}: ExcelWorkbookOptions): XLSX.WorkBook {
  const sortedSubjects = getValidSubjects(subjects, classSubjects, selectedClass);
  const defaultClass =
    selectedClass && selectedClass !== 'ALL' ? selectedClass : INITIAL_CLASSES[0];

  const sourceStudents: Partial<Student>[] = isTemplate
    ? [
        {
          nis: '1001',
          nama: 'Ahmad Fauzi',
          namaArab: 'أحمد فوزي',
          kelas: defaultClass,
          semester: activeSemester,
          tahunAjaran: activeTahunAjaran,
          gender: inferGenderFromClass(defaultClass) || 'L',
          tempatLahir: 'Pringsewu',
          tanggalLahir: '2012-05-14',
          alamat: 'Jl. Pesantren No. 12, Pringsewu',
          namaAyah: 'Bapak Hasan',
          namaIbu: 'Ibu Siti',
          noHpOrangTua: '6281234567890',
          tanggalMasuk: '2024-07-15',
          sakit: 0,
          izin: 1,
          alpa: 0,
          akhlaq: 'A',
          kerajinan: 'B',
          kedisiplinan: 'A',
          kerapihan: 'B',
          catatan: 'Sangat aktif dalam kegiatan pengajian dan sopan.',
          grades: Object.fromEntries(sortedSubjects.map((s) => [s.id, 85])),
        },
        {
          nis: '1002',
          nama: 'Zainab Al-Adawiyah',
          namaArab: 'زينب العدوية',
          kelas: defaultClass,
          semester: activeSemester,
          tahunAjaran: activeTahunAjaran,
          gender: inferGenderFromClass(defaultClass) || 'P',
          tempatLahir: 'Lampung Tengah',
          tanggalLahir: '2012-09-21',
          alamat: 'Komplek Al-Husna Blok B',
          namaAyah: 'Bapak Mahmud',
          namaIbu: 'Ibu Aminah',
          noHpOrangTua: '6289876543210',
          tanggalMasuk: '2024-07-15',
          sakit: 1,
          izin: 0,
          alpa: 0,
          akhlaq: 'A',
          kerajinan: 'A',
          kedisiplinan: 'B',
          kerapihan: 'A',
          catatan: 'Pertahankan prestasimu di bidang tajwid.',
          grades: Object.fromEntries(sortedSubjects.map((s) => [s.id, 88])),
        },
      ]
    : students.length > 0
      ? students.map((st) => ({
          ...st,
          sakit: typeof st.sakit === 'number' ? st.sakit : 0,
          izin: typeof st.izin === 'number' ? st.izin : 0,
          alpa: typeof st.alpa === 'number' ? st.alpa : 0,
        }))
      : [
          {
            nis: '12345',
            nama: 'Fulan bin Fulan',
            namaArab: '',
            kelas: defaultClass,
            semester: activeSemester,
            tahunAjaran: activeTahunAjaran,
            gender: inferGenderFromClass(defaultClass) || 'L',
            tempatLahir: '',
            tanggalLahir: '',
            alamat: '',
            namaAyah: '',
            namaIbu: '',
            noHpOrangTua: '',
            tanggalMasuk: '',
            sakit: 0,
            izin: 0,
            alpa: 0,
            akhlaq: 'B',
            kerajinan: 'B',
            kedisiplinan: 'B',
            kerapihan: 'B',
            catatan: '',
            grades: Object.fromEntries(sortedSubjects.map((s) => [s.id, 80])),
          },
        ];

  return createWorkbookFromRows(
    sourceStudents,
    sortedSubjects,
    defaultClass,
    activeSemester,
    activeTahunAjaran,
  );
}

export function buildNewStudentsFormWorkbook({
  targetClasses,
  subjects,
  classSubjects = [],
  activeSemester,
  activeTahunAjaran,
  rowsPerClass = 25,
}: NewStudentFormOptions): XLSX.WorkBook {
  const classes =
    targetClasses.length > 0 ? targetClasses : [INITIAL_CLASSES[0]];
  const sortedSubjects = getValidSubjects(subjects, classSubjects, classes);

  const blankRows: Partial<Student>[] = [];
  for (const kelas of classes) {
    const inferredGender = inferGenderFromClass(kelas);
    for (let i = 0; i < rowsPerClass; i++) {
      blankRows.push({
        nis: '',
        nama: '',
        namaArab: '',
        kelas,
        semester: activeSemester,
        tahunAjaran: activeTahunAjaran,
        gender: inferredGender,
        tempatLahir: '',
        tanggalLahir: '',
        alamat: '',
        namaAyah: '',
        namaIbu: '',
        noHpOrangTua: '',
        tanggalMasuk: '',
        catatan: '',
        grades: {},
      });
    }
  }

  return createWorkbookFromRows(
    blankRows,
    sortedSubjects,
    classes[0],
    activeSemester,
    activeTahunAjaran,
    [
      {
        Bagian: 'Cara Mengisi Form Santri Baru',
        Keterangan: `Form ini disiapkan khusus untuk santri baru di kelas ${classes.join(' & ')}. Isi NIS dan Nama Lengkap beserta nilai/biodata pada baris kosong yang tersedia; baris yang dibiarkan kosong akan dilewati otomatis saat diimpor.`,
      },
    ],
  );
}

export function downloadNewStudentsFormExcel(
  options: NewStudentFormOptions,
  filename?: string,
): void {
  const workbook = buildNewStudentsFormWorkbook(options);
  const classTag =
    options.targetClasses.length > 0
      ? options.targetClasses
          .map((c) => c.replace(/[^a-zA-Z0-9]+/g, '_'))
          .join('_dan_')
      : 'Santri_Baru';
  const defaultName = `Form_Input_Santri_Baru_${classTag}.xlsx`;
  XLSX.writeFile(workbook, filename || defaultName);
}

export function downloadStudentsExcel(
  options: ExcelWorkbookOptions,
  filename?: string,
): void {
  const workbook = buildStudentsWorkbook(options);
  const classTag =
    options.selectedClass && options.selectedClass !== 'ALL'
      ? options.selectedClass.replace(/[^a-zA-Z0-9]+/g, '_')
      : 'Semua_Kelas';
  const dateTag = new Date().toISOString().split('T')[0];
  const defaultName = options.isTemplate
    ? `Template_Nilai_dan_Biodata_Santri_${classTag}.xlsx`
    : `Data_Nilai_dan_Biodata_Santri_${classTag}_${dateTag}.xlsx`;

  XLSX.writeFile(workbook, filename || defaultName);
}

function normalizeHeaderKey(header: string): string {
  return header
    .replace(/\u00a0/g, ' ')
    .replace(/[’‘`]/g, "'")
    .trim()
    .toLowerCase()
    .replace(/\s*:\s*/g, ': ')
    .replace(/\s+/g, ' ');
}

function compactSubjectKey(raw: string): string {
  return normalizeHeaderKey(raw)
    .replace(/^nilai\s*:\s*/i, '')
    .replace(/^nilai\s+/i, '')
    .replace(/[^a-z0-9]/g, '');
}

const EXCEL_SUBJECT_ALIAS_GROUPS: string[][] = [
  ['alquranbilghoib', 'quranbilghoib', 'bilghoib'],
  ['alquranbinnadzor', 'alquranbinadzor', 'quranbinnadzor', 'quranbinadzor', 'binnadzor', 'binadzor'],
  ['imla', 'metodeimla'],
  ['tajwid', 'tajwidtertulis'],
  ['tajwidbinnadzor', 'tajwidbinadzor', 'tajwidpraktek', 'tajwidpraktik'],
  ['tartil', 'tartilulquran'],
  ['tauhid', 'aqidah', 'akidah'],
  ['hadist', 'hadits', 'hadis'],
  ['fiqih', 'fikih'],
  ['akhlak', 'akhlaq'],
  ['tarikh', 'tarikhislam'],
  ['risalatulmahid', 'risalatulmahidh'],
];

function findColumnEntry(
  row: Record<string, any>,
  keys: string[],
): { found: boolean; value: any } {
  const normalizedKeys = keys.map(normalizeHeaderKey);
  const rowKeys = Object.keys(row);
  for (const k of rowKeys) {
    const normalizedCol = normalizeHeaderKey(k);
    if (normalizedKeys.includes(normalizedCol)) {
      return { found: true, value: row[k] };
    }
  }
  return { found: false, value: undefined };
}

function findSubjectGradeEntry(
  row: Record<string, any>,
  subj: Subject,
): { found: boolean; value: any } {
  const direct = findColumnEntry(row, [
    `Nilai: ${subj.nameId}`,
    subj.nameId,
    `Nilai ${subj.nameId}`,
  ]);
  if (direct.found) return direct;

  const targetCompact = compactSubjectKey(subj.nameId);
  const aliasGroup = EXCEL_SUBJECT_ALIAS_GROUPS.find((g) =>
    g.includes(targetCompact),
  );
  const accepted = new Set(aliasGroup || [targetCompact]);

  for (const k of Object.keys(row)) {
    const norm = normalizeHeaderKey(k);
    // Avoid mistaking identity/note columns (e.g. "Akhlaq" personality) for subject grades when both exist:
    // accept "Nilai: ..." directly, or bare column names only if not a personality header.
    const isPrefixed = norm.startsWith('nilai:') || norm.startsWith('nilai ');
    if (!isPrefixed && ['akhlaq', 'akhlak'].includes(norm)) continue;
    if (accepted.has(compactSubjectKey(k))) {
      return { found: true, value: row[k] };
    }
  }
  return { found: false, value: undefined };
}

function parseExcelScore(raw: any): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  const cleaned = String(raw)
    .replace(/\u00a0/g, '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.');
  if (!cleaned) return null;
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeExcelDate(raw: any): string {
  if (raw === undefined || raw === null || String(raw).trim() === '') return '';
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const mm = String(parsed.m).padStart(2, '0');
      const dd = String(parsed.d).padStart(2, '0');
      return `${parsed.y}-${mm}-${dd}`;
    }
  }
  const str = String(raw).trim();
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  const months: Record<string, string> = {
    jan: '01', januari: '01', january: '01',
    feb: '02', februari: '02', february: '02',
    mar: '03', maret: '03', march: '03',
    apr: '04', april: '04',
    mei: '05', may: '05',
    jun: '06', juni: '06', june: '06',
    jul: '07', juli: '07', july: '07',
    agu: '08', ags: '08', aug: '08', agustus: '08', august: '08',
    sep: '09', sept: '09', september: '09',
    okt: '10', oct: '10', oktober: '10', october: '10',
    nov: '11', november: '11',
    des: '12', dec: '12', desember: '12', december: '12',
  };
  const namedMatch = str.match(/^(\d{1,2})[\s\-/]+([a-zA-Z]+)[\s\-/]+(\d{2}|\d{4})$/);
  if (namedMatch) {
    const mm = months[namedMatch[2].toLowerCase()];
    if (mm) {
      const yrRaw = namedMatch[3];
      const yyyy = yrRaw.length === 2 ? (Number(yrRaw) >= 50 ? `19${yrRaw}` : `20${yrRaw}`) : yrRaw;
      return `${yyyy}-${mm}-${namedMatch[1].padStart(2, '0')}`;
    }
  }
  return str;
}

function parseGender(raw: any): 'L' | 'P' | '' {
  if (raw === undefined || raw === null) return '';
  const val = String(raw).trim().toLowerCase();
  if (!val) return '';
  if (['l', 'laki-laki', 'laki laki', 'putra', 'lk', 'm', 'male'].includes(val)) {
    return 'L';
  }
  if (['p', 'perempuan', 'putri', 'pr', 'f', 'female'].includes(val)) {
    return 'P';
  }
  return '';
}

function parseKepribadian(raw: any): 'A' | 'B' | 'C' | 'D' | '' {
  if (raw === undefined || raw === null || String(raw).trim() === '') return '';
  const normalized = String(raw).trim().toUpperCase();
  if (['A', 'B', 'C', 'D'].includes(normalized)) {
    return normalized as 'A' | 'B' | 'C' | 'D';
  }
  return '';
}

function cleanString(val: string) {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function cleanNis(val: string) {
  return val.trim().replace(/^0+/, '');
}

export function parseStudentsExcel(
  input: ArrayBuffer | Uint8Array | XLSX.WorkBook,
  options: ParseStudentsExcelOptions,
): ParseStudentsExcelResult {
  const workbook =
    input instanceof ArrayBuffer || input instanceof Uint8Array
      ? XLSX.read(input, { type: 'array' })
      : input;

  const dataSheetNames = workbook.SheetNames.filter(
    (name) => name.trim().toLowerCase() !== 'panduan',
  );

  if (dataSheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki lembar data yang dapat dibaca.');
  }

  const workingList = [...options.existingStudents];
  const touchedIds = new Set<string>();
  const updatedIds = new Set<string>();
  const createdIds = new Set<string>();
  const details: string[] = [];
  let parsedCount = 0;
  let skippedCount = 0;

  const targetClass =
    options.selectedClassFilter && options.selectedClassFilter !== 'ALL'
      ? options.selectedClassFilter
      : '';

  const fallbackClass = targetClass || INITIAL_CLASSES[0];

  const knownClasses = Array.from(
    new Set([
      ...INITIAL_CLASSES,
      ...(options.managedClasses || []),
      ...(targetClass ? [targetClass] : []),
    ]),
  );

  const resolveClassName = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return fallbackClass;
    const normalized = cleanString(trimmed);
    const matched = knownClasses.find((cls) => cleanString(cls) === normalized);
    return matched || trimmed;
  };

  for (const sheetName of dataSheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);
    if (rawRows.length === 0) continue;

    rawRows.forEach((row, idx) => {
      const nisCol = findColumnEntry(row, ['NIS', 'nomor induk', 'nomor induk santri']);
      const namaCol = findColumnEntry(row, ['Nama Lengkap', 'Nama', 'nama santri']);
      const kelasCol = findColumnEntry(row, ['Kelas']);
      const semCol = findColumnEntry(row, ['Semester']);
      const taCol = findColumnEntry(row, ['Tahun Ajaran', 'tahunajaran', 'th ajaran']);

      const nis = nisCol.value !== undefined && nisCol.value !== null ? String(nisCol.value).trim() : '';
      const nama = namaCol.value !== undefined && namaCol.value !== null ? formatStudentName(String(namaCol.value)) : '';
      const rawKelas = kelasCol.value !== undefined && kelasCol.value !== null ? String(kelasCol.value).trim() : '';
      const rawSem = semCol.value !== undefined && semCol.value !== null ? String(semCol.value).trim() : '';
      const rawTa = taCol.value !== undefined && taCol.value !== null ? String(taCol.value).trim() : '';

      const templateDefaultCols = new Set([
        'kelas',
        'semester',
        'tahun ajaran',
        'tahunajaran',
        'th ajaran',
        'jenis kelamin (l/p)',
        'jenis kelamin',
        'gender',
        'l/p',
        'jk',
      ]);
      const hasAnyTypedContent = Object.entries(row).some(([colKey, colVal]) => {
        if (templateDefaultCols.has(colKey.trim().toLowerCase())) return false;
        return colVal !== undefined && colVal !== null && String(colVal).trim() !== '';
      });

      if (!nis && !nama && !hasAnyTypedContent) {
        return;
      }

      parsedCount += 1;

      const kelas = resolveClassName(rawKelas);
      const semester: 'Ganjil' | 'Genap' =
        rawSem === 'Genap' || rawSem === 'Ganjil' ? rawSem : options.activeSemester;
      const tahunAjaran = rawTa || options.activeTahunAjaran;

      if (!nis || !nama) {
        skippedCount += 1;
        details.push(`[${sheetName}] Baris ${idx + 2}: Dilewati (NIS atau Nama kosong)`);
        return;
      }

      if (
        options.restrictToClass &&
        targetClass &&
        rawKelas &&
        cleanString(kelas) !== cleanString(targetClass)
      ) {
        skippedCount += 1;
        details.push(
          `[${sheetName}] Baris ${idx + 2}: Dilewati (Kelas "${rawKelas}" bukan kelas target "${targetClass}")`,
        );
        return;
      }

      if (
        options.userRole === 'teacher' &&
        options.managedClasses &&
        !options.managedClasses.includes(kelas)
      ) {
        skippedCount += 1;
        details.push(`[${sheetName}] Baris ${idx + 2}: Dilewati (Bukan kelas asuhan Anda: "${kelas}")`);
        return;
      }

      // Attendance, personality & notes
      const sakitCol = findColumnEntry(row, ['Sakit']);
      const izinCol = findColumnEntry(row, ['Izin', 'Ijin']);
      const alpaCol = findColumnEntry(row, ['Alpa', 'Absen']);
      const catatanCol = findColumnEntry(row, ['Catatan', 'Catatan Wali Kelas']);
      const akhlaqCol = findColumnEntry(row, ['Akhlaq', 'Akhlak']);
      const kerajinanCol = findColumnEntry(row, ['Kerajinan']);
      const kedisiplinanCol = findColumnEntry(row, ['Kedisiplinan']);
      const kerapihanCol = findColumnEntry(row, ['Kerapihan', 'Kerapian']);

      // Biodata fields
      const namaArabCol = findColumnEntry(row, ['Nama Arab', 'Nama Lengkap Arab']);
      const genderCol = findColumnEntry(row, ['Jenis Kelamin (L/P)', 'Jenis Kelamin', 'Gender', 'L/P', 'JK']);
      const tempatLahirCol = findColumnEntry(row, ['Tempat Lahir']);
      const tanggalLahirCol = findColumnEntry(row, ['Tanggal Lahir (YYYY-MM-DD)', 'Tanggal Lahir', 'Tgl Lahir']);
      const agamaCol = findColumnEntry(row, ['Agama']);
      const statusKeluargaCol = findColumnEntry(row, ['Status dalam Keluarga', 'Status Keluarga', 'Status']);
      const anakKeCol = findColumnEntry(row, ['Anak Ke-', 'Anak Ke']);
      const alamatCol = findColumnEntry(row, ['Alamat', 'Alamat Lengkap', 'Alamat Orang Tua']);
      const sekolahAsalCol = findColumnEntry(row, ['Sekolah Asal', 'Madrasah/Sekolah Asal', 'Asal Sekolah']);
      const alamatSekolahAsalCol = findColumnEntry(row, ['Alamat Sekolah Asal', 'Alamat Sekolah']);
      const namaAyahCol = findColumnEntry(row, ['Nama Ayah', 'Ayah']);
      const namaIbuCol = findColumnEntry(row, ['Nama Ibu', 'Ibu']);
      const pekerjaanAyahCol = findColumnEntry(row, ['Pekerjaan Ayah']);
      const pekerjaanIbuCol = findColumnEntry(row, ['Pekerjaan Ibu']);
      const noHpCol = findColumnEntry(row, ['No HP Orang Tua', 'No HP', 'No WA', 'WhatsApp', 'No. HP / WhatsApp Wali']);
      const tanggalMasukCol = findColumnEntry(row, ['Tanggal Masuk (YYYY-MM-DD)', 'Tanggal Masuk', 'Tgl Masuk']);

      // Subject grades
      const parsedGrades: Record<number, number> = {};
      for (const subj of options.subjects) {
        const gradeCol = findSubjectGradeEntry(row, subj);
        if (gradeCol.found && gradeCol.value !== undefined && gradeCol.value !== '') {
          const parsedScore = parseExcelScore(gradeCol.value);
          if (parsedScore !== null) {
            parsedGrades[subj.id] = truncateGrade(parsedScore);
          }
        }
      }

      const existingIdx = workingList.findIndex((s) => {
        const sameTerm = s.semester === semester && s.tahunAjaran === tahunAjaran;
        if (!sameTerm) return false;
        const isSameNis =
          cleanNis(s.nis) !== '' && cleanNis(s.nis) === cleanNis(nis);
        const isSameNameAndClass =
          cleanString(s.nama) === cleanString(nama) && s.kelas === kelas;
        return isSameNis || isSameNameAndClass;
      });

      if (existingIdx !== -1) {
        const existing = workingList[existingIdx];
        const nextStudent: Student = {
          ...existing,
          nis,
          nama,
          kelas: rawKelas || existing.kelas,
          semester,
          tahunAjaran,
          sakit:
            sakitCol.found && sakitCol.value !== '' && !Number.isNaN(Number(sakitCol.value))
              ? Number(sakitCol.value)
              : existing.sakit,
          izin:
            izinCol.found && izinCol.value !== '' && !Number.isNaN(Number(izinCol.value))
              ? Number(izinCol.value)
              : existing.izin,
          alpa:
            alpaCol.found && alpaCol.value !== '' && !Number.isNaN(Number(alpaCol.value))
              ? Number(alpaCol.value)
              : existing.alpa,
          catatan: catatanCol.found
            ? String(catatanCol.value ?? '').trim()
            : existing.catatan,
          akhlaq: akhlaqCol.found
            ? parseKepribadian(akhlaqCol.value) || existing.akhlaq || ''
            : existing.akhlaq || '',
          kerajinan: kerajinanCol.found
            ? parseKepribadian(kerajinanCol.value) || existing.kerajinan || ''
            : existing.kerajinan || '',
          kedisiplinan: kedisiplinanCol.found
            ? parseKepribadian(kedisiplinanCol.value) || existing.kedisiplinan || ''
            : existing.kedisiplinan || '',
          kerapihan: kerapihanCol.found
            ? parseKepribadian(kerapihanCol.value) || existing.kerapihan || ''
            : existing.kerapihan || '',
          namaArab: namaArabCol.found
            ? String(namaArabCol.value ?? '').trim()
            : existing.namaArab,
          gender: genderCol.found
            ? parseGender(genderCol.value) || existing.gender || ''
            : existing.gender,
          tempatLahir: tempatLahirCol.found
            ? String(tempatLahirCol.value ?? '').trim()
            : existing.tempatLahir,
          tanggalLahir: tanggalLahirCol.found
            ? normalizeExcelDate(tanggalLahirCol.value)
            : existing.tanggalLahir,
          agama: agamaCol.found
            ? String(agamaCol.value ?? '').trim()
            : existing.agama,
          statusKeluarga: statusKeluargaCol.found
            ? String(statusKeluargaCol.value ?? '').trim()
            : existing.statusKeluarga,
          anakKe: anakKeCol.found
            ? String(anakKeCol.value ?? '').trim()
            : existing.anakKe,
          alamat: alamatCol.found
            ? String(alamatCol.value ?? '').trim()
            : existing.alamat,
          sekolahAsal: sekolahAsalCol.found
            ? String(sekolahAsalCol.value ?? '').trim()
            : existing.sekolahAsal,
          alamatSekolahAsal: alamatSekolahAsalCol.found
            ? String(alamatSekolahAsalCol.value ?? '').trim()
            : existing.alamatSekolahAsal,
          namaAyah: namaAyahCol.found
            ? String(namaAyahCol.value ?? '').trim()
            : existing.namaAyah,
          namaIbu: namaIbuCol.found
            ? String(namaIbuCol.value ?? '').trim()
            : existing.namaIbu,
          pekerjaanAyah: pekerjaanAyahCol.found
            ? String(pekerjaanAyahCol.value ?? '').trim()
            : existing.pekerjaanAyah,
          pekerjaanIbu: pekerjaanIbuCol.found
            ? String(pekerjaanIbuCol.value ?? '').trim()
            : existing.pekerjaanIbu,
          noHpOrangTua: noHpCol.found
            ? String(noHpCol.value ?? '').trim()
            : existing.noHpOrangTua,
          tanggalMasuk: tanggalMasukCol.found
            ? normalizeExcelDate(tanggalMasukCol.value)
            : existing.tanggalMasuk,
          grades: {
            ...existing.grades,
            ...parsedGrades,
          },
        };
        workingList[existingIdx] = nextStudent;
        touchedIds.add(existing.id);
        if (!createdIds.has(existing.id)) {
          updatedIds.add(existing.id);
          details.push(`[${sheetName}] NIS ${nis} (${nama}): Data diperbarui`);
        } else {
          details.push(`[${sheetName}] NIS ${nis} (${nama}): Data biodata/nilai digabungkan`);
        }
      } else {
        const newId = `stud-imported-${Date.now()}-${Math.floor(Math.random() * 1000)}-${idx}`;
        const newStudent: Student = {
          id: newId,
          nis,
          nama,
          kelas,
          semester,
          tahunAjaran,
          sakit:
            sakitCol.found && !Number.isNaN(Number(sakitCol.value))
              ? Number(sakitCol.value)
              : 0,
          izin:
            izinCol.found && !Number.isNaN(Number(izinCol.value))
              ? Number(izinCol.value)
              : 0,
          alpa:
            alpaCol.found && !Number.isNaN(Number(alpaCol.value))
              ? Number(alpaCol.value)
              : 0,
          catatan: catatanCol.found ? String(catatanCol.value ?? '').trim() : '',
          akhlaq: parseKepribadian(akhlaqCol.value),
          kerajinan: parseKepribadian(kerajinanCol.value),
          kedisiplinan: parseKepribadian(kedisiplinanCol.value),
          kerapihan: parseKepribadian(kerapihanCol.value),
          namaArab: namaArabCol.found ? String(namaArabCol.value ?? '').trim() : undefined,
          gender: genderCol.found ? parseGender(genderCol.value) : '',
          tempatLahir: tempatLahirCol.found ? String(tempatLahirCol.value ?? '').trim() : undefined,
          tanggalLahir: tanggalLahirCol.found ? normalizeExcelDate(tanggalLahirCol.value) : undefined,
          agama: agamaCol.found ? String(agamaCol.value ?? '').trim() : undefined,
          statusKeluarga: statusKeluargaCol.found ? String(statusKeluargaCol.value ?? '').trim() : undefined,
          anakKe: anakKeCol.found ? String(anakKeCol.value ?? '').trim() : undefined,
          alamat: alamatCol.found ? String(alamatCol.value ?? '').trim() : undefined,
          sekolahAsal: sekolahAsalCol.found ? String(sekolahAsalCol.value ?? '').trim() : undefined,
          alamatSekolahAsal: alamatSekolahAsalCol.found ? String(alamatSekolahAsalCol.value ?? '').trim() : undefined,
          namaAyah: namaAyahCol.found ? String(namaAyahCol.value ?? '').trim() : undefined,
          namaIbu: namaIbuCol.found ? String(namaIbuCol.value ?? '').trim() : undefined,
          pekerjaanAyah: pekerjaanAyahCol.found ? String(pekerjaanAyahCol.value ?? '').trim() : undefined,
          pekerjaanIbu: pekerjaanIbuCol.found ? String(pekerjaanIbuCol.value ?? '').trim() : undefined,
          noHpOrangTua: noHpCol.found ? String(noHpCol.value ?? '').trim() : undefined,
          tanggalMasuk: tanggalMasukCol.found ? normalizeExcelDate(tanggalMasukCol.value) : undefined,
          grades: parsedGrades,
          createdBy: options.createdBy || 'system',
        };
        workingList.push(newStudent);
        touchedIds.add(newId);
        createdIds.add(newId);
        details.push(`[${sheetName}] NIS ${nis} (${nama}): Ditambahkan sebagai santri baru`);
      }
    });
  }

  if (parsedCount === 0) {
    throw new Error('File Excel kosong atau tidak memiliki data baris yang valid.');
  }

  const studentsToSave = workingList.filter((s) => touchedIds.has(s.id));

  return {
    parsedCount,
    updatedCount: updatedIds.size,
    newCount: createdIds.size,
    skippedCount,
    details,
    studentsToSave,
  };
}
