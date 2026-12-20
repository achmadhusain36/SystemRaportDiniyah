import { describe, expect, it } from 'vitest';
import {
  buildRosterOverhaulClassSubjects,
  calculateClassRankings,
  enrollNextTerm,
  formatScore,
  formatStudentName,
  formatStudentNameLive,
  getManagedClasses,
  getNextAcademicYear,
  getNextClassLevel,
  gradeSummary,
  inTerm,
  isWaliKelasMatch,
  needsRosterOverhaul,
  normalizeStudentName,
  normalizeTeacherName,
  PENDING_DEMOTION_REQUESTS,
  planBiodataFixes,
  planStudentClassTransfers,
  promoteAllStudents,
  stripListPrefix,
  subjectsForClass,
  sanitizeScoreInput,
  truncateDecimals,
  truncateGrade,
} from '../src/utils/academic';
import { terbilangArab, terbilangIndo } from '../src/utils/terbilang';
import { validateStudent } from '../src/utils/validators';
import { INITIAL_TEACHERS } from '../src/utils/initialData';
import {
  planSughroAwalPutraImport,
  SUGHRO_AWAL_PUTRA_BIODATA,
} from '../src/utils/presetSughroAwalPutra';
import {
  planSughroAwalPutriImport,
  SUGHRO_AWAL_PUTRI_BIODATA,
} from '../src/utils/presetSughroAwalPutri';
import { settings, student, subjects, mappings } from './fixtures';
describe('academic periods', () => {
  it('excludes past semesters and years', () => {
    expect(inTerm(student, settings)).toBe(true);
    expect(inTerm({ ...student, semester: 'Ganjil' }, settings)).toBe(false);
    expect(inTerm({ ...student, tahunAjaran: '2024/2025' }, settings)).toBe(
      false,
    );
  });
  it('keeps zero scores distinct from missing grades and ignores removed subjects', () => {
    expect(
      gradeSummary({ ...student, grades: { 1: 0 } }, subjects),
    ).toMatchObject({ entered: 1, complete: false, average: 0 });
    expect(
      gradeSummary({ ...student, grades: { 1: 80, 2: 90, 99: 100 } }, subjects),
    ).toMatchObject({ entered: 2, complete: true, average: 85 });
    expect(subjectsForClass('Unknown', subjects, mappings)).toEqual([]);
  });
  it('copies identities into a new term without overwriting history or duplicate NIS', () => {
    const next = {
      ...settings,
      tahunAjaran: '2026/2027',
      semester: 'Ganjil' as const,
    };
    const enrolled = enrollNextTerm([student], settings, next);
    expect(enrolled[0]).toMatchObject({
      nis: student.nis,
      grades: {},
      semester: 'Ganjil',
      sakit: 0,
    });
    expect(enrolled[0].id).not.toBe(student.id);
    expect(student.grades).toEqual({ 1: 80 });
    expect(enrollNextTerm([student, ...enrolled], settings, next)).toEqual([]);
    expect(
      enrollNextTerm(
        [student, { ...student, id: 'duplicate' }],
        settings,
        next,
      ),
    ).toHaveLength(1);
  });
});

describe('relaxed wali kelas matching', () => {
  it('strips academic and religious titles when normalizing teacher names', () => {
    expect(normalizeTeacherName('Ustadz H. Abdul Halim, Lc.')).toBe(
      'abdul halim',
    );
    expect(normalizeTeacherName('Ustadzah Siti Aminah, S.Pd.I')).toBe(
      'siti aminah',
    );
    expect(normalizeTeacherName('Dr. Rahmat Hidayat, M.Pd.')).toBe(
      'rahmat hidayat',
    );
    expect(normalizeTeacherName('Amalia Ragita, S.Pd. Al-Hafizhah')).toBe(
      'amalia ragita',
    );
  });

  it('matches names across title changes and safe partial forms without false positives', () => {
    expect(
      isWaliKelasMatch('Ustadz H. Abdul Halim, Lc.', 'Abdul Halim'),
    ).toBe(true);
    expect(
      isWaliKelasMatch('Ustadz M. Farhan, S.Pd.', 'Muhammad Farhan'),
    ).toBe(true);
    expect(isWaliKelasMatch('Ustadz M. Farhan, S.Pd.', 'Farhan')).toBe(true);
    expect(isWaliKelasMatch('Ustadz Ahmad Fauzi, S.Pd.', 'Ahmad Rifai')).toBe(
      false,
    );
    expect(isWaliKelasMatch('Halim', 'Ali')).toBe(false);
  });

  it('returns managed classes for a teacher regardless of titles or via email match', () => {
    const teachers = [
      { kelas: 'Kubro Awal Putra', waliKelas: 'Amalia Ragita, S.Pd. Al-Hafizhah', email: 'amaliaregita127@gmail.com' },
      { kelas: 'Sughro Tsani Putri', waliKelas: 'Devi Purwati', email: 'devipurwati177@gmail.com' },
    ];
    expect(getManagedClasses(teachers, 'Amalia Ragita')).toEqual([
      'Kubro Awal Putra',
    ]);
    expect(getManagedClasses(teachers, 'Akun Google Lain', 'DEVIPURWATI177@gmail.com')).toEqual([
      'Sughro Tsani Putri',
    ]);
  });
});

describe('8-level class progression and automatic promotion', () => {
  it('maps each class level to its official next class', () => {
    expect(getNextClassLevel('Sughro Awal Putra')).toBe('Sughro Tsani Putra');
    expect(getNextClassLevel('Sughro Awal Putri')).toBe('Sughro Tsani Putri');
    expect(getNextClassLevel('Sughro Tsani Putra')).toBe('Kubro Awal Putra');
    expect(getNextClassLevel('Sughro Tsani Putri')).toBe('Kubro Awal Putri');
    expect(getNextClassLevel('Kubro Awal')).toBe('Kubro Tsani');
    expect(getNextClassLevel('Kubro Awal Putra')).toBe('Kubro Tsani');
    expect(getNextClassLevel('Kubro Awal Putri')).toBe('Kubro Tsani');
    expect(getNextClassLevel('Kubro Tsani')).toBe("Ma'had Aly");
    expect(getNextClassLevel("Ma'had Aly")).toBe('');
    expect(getNextAcademicYear('2025/2026')).toBe('2026/2027');
  });

  it('promotes active-term students and keeps Ma\'had Aly students in Ma\'had Aly without alumni status', () => {
    const roster = [
      { ...student, id: 's1', nis: '001', kelas: 'Sughro Awal Putra', grades: { 1: 90 }, sakit: 2 },
      { ...student, id: 's2', nis: '002', kelas: 'Sughro Tsani Putri', grades: { 1: 88 } },
      { ...student, id: 's3', nis: '003', kelas: 'Kubro Awal Putra', grades: { 1: 85 } },
      { ...student, id: 's4', nis: '004', kelas: "Ma'had Aly", grades: { 1: 95 } },
    ];

    const newTermPromoted = promoteAllStudents(roster, settings, {
      mode: 'new-term',
      targetYear: '2026/2027',
      targetSemester: 'Ganjil',
    });
    expect(newTermPromoted).toHaveLength(4);
    expect(newTermPromoted.map((s) => s.kelas)).toEqual([
      'Sughro Tsani Putra',
      'Kubro Awal Putri',
      'Kubro Tsani',
      "Ma'had Aly",
    ]);
    expect(newTermPromoted[0].grades).toEqual({});
    expect(newTermPromoted[0].sakit).toBe(0);
    expect(newTermPromoted[0].tahunAjaran).toBe('2026/2027');
    expect(newTermPromoted[0].semester).toBe('Ganjil');
    expect(newTermPromoted[3].grades).toEqual({});
    expect(newTermPromoted[3].tahunAjaran).toBe('2026/2027');

    // Skips duplicates if already promoted
    expect(
      promoteAllStudents([...roster, ...newTermPromoted], settings, {
        mode: 'new-term',
        targetYear: '2026/2027',
        targetSemester: 'Ganjil',
      }),
    ).toEqual([]);

    // In-place promotion preserves IDs, updates lower classes, and leaves Ma'had Aly untouched
    const inPlacePromoted = promoteAllStudents(roster, settings, {
      mode: 'in-place',
      resetGrades: true,
    });
    expect(inPlacePromoted).toHaveLength(3);
    expect(inPlacePromoted.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
    expect(inPlacePromoted[0]).toMatchObject({
      id: 's1',
      kelas: 'Sughro Tsani Putra',
      grades: {},
    });
  });

  it('copies Kubro Awal subject mappings to split Putra/Putri classes and detects outdated roster', () => {
    const nextMappings = buildRosterOverhaulClassSubjects([
      { kelas: 'Kubro Awal', subjectId: 1 },
      { kelas: 'Kubro Awal', subjectId: 2 },
    ]);
    expect(nextMappings).toContainEqual({ kelas: 'Kubro Awal Putra', subjectId: 1 });
    expect(nextMappings).toContainEqual({ kelas: 'Kubro Awal Putri', subjectId: 2 });

    expect(needsRosterOverhaul(INITIAL_TEACHERS)).toBe(false);
    expect(
      needsRosterOverhaul([
        ...INITIAL_TEACHERS,
        { kelas: 'Kubro Awal', waliKelas: 'Lama' },
      ]),
    ).toBe(true);
  });
});

describe('student class transfer / demotion matching', () => {
  it('normalizes apostrophes, dots, casing, and numbered list prefixes', () => {
    expect(normalizeStudentName("Arsil Faiz Rifa'i")).toBe('arsil faiz rifai');
    expect(normalizeStudentName('A. Daffa Al Muzaen')).toBe('a daffa al muzaen');
    expect(stripListPrefix('1. Azril ghifari meka')).toBe('Azril ghifari meka');
    expect(stripListPrefix('8) Najwa dwi annisa')).toBe('Najwa dwi annisa');
  });

  it('plans demotions accurately including abbreviated initials and already-moved detection', () => {
    const pool = [
      { ...student, id: 'p1', nis: '101', nama: 'Azril Ghifari Meka', kelas: 'Kubro Awal Putra' },
      { ...student, id: 'p2', nis: '102', nama: 'Arsil Faiz Rifai', kelas: 'Sughro Tsani Putra' },
      { ...student, id: 'k1', nis: '201', nama: 'Ahmad Daffa Al Muzaen', kelas: "Ma'had Aly" },
      { ...student, id: 'k2', nis: '202', nama: 'Dian Permata Sari', kelas: "Ma'had Aly" },
      { ...student, id: 'k3', nis: '203', nama: 'Dianayu Ramadhani', kelas: "Ma'had Aly" },
    ];

    const plan = planStudentClassTransfers(pool, PENDING_DEMOTION_REQUESTS);
    expect(plan).toHaveLength(10);

    const byQuery = Object.fromEntries(plan.map((p) => [p.queryName, p]));
    expect(byQuery['Azril Ghifari Meka']).toMatchObject({
      status: 'to-move',
      targetClass: 'Sughro Tsani Putra',
      student: { id: 'p1' },
    });
    expect(byQuery["Arsil Faiz Rifa'i"]).toMatchObject({
      status: 'already-in-target',
      targetClass: 'Sughro Tsani Putra',
      student: { id: 'p2' },
    });
    expect(byQuery['A. Daffa Al Muzaen']).toMatchObject({
      status: 'to-move',
      targetClass: 'Kubro Tsani',
      student: { id: 'k1' },
    });
    expect(byQuery['Dian Permata Sari'].student?.id).toBe('k2');
    expect(byQuery['Dianayu Ramadhani'].student?.id).toBe('k3');
    expect(byQuery['Afra Afifah'].status).toBe('not-found');
  });

  it('flags ambiguous matches when two students share the same name', () => {
    const pool = [
      { ...student, id: 'a1', nis: '1', nama: 'Najwa Dwi', kelas: "Ma'had Aly" },
      { ...student, id: 'a2', nis: '2', nama: 'Najwa Dwi', kelas: 'Kubro Awal Putri' },
    ];
    const plan = planStudentClassTransfers(pool, [
      { queryName: 'Najwa Dwi', targetClass: 'Kubro Tsani' },
    ]);
    expect(plan[0].status).toBe('ambiguous');
    expect(plan[0].student).toBeNull();
  });
});

describe('class ranking calculation', () => {
  it('uses only active class subjects and handles tied totals with competition ranking (1, 1, 3)', () => {
    const classStudents = [
      { ...student, id: 'r1', nis: '1', nama: 'Budi', grades: { 1: 90, 2: 80, 999: 100 } },
      { ...student, id: 'r2', nis: '2', nama: 'Ali', grades: { 1: 85, 2: 85 } },
      { ...student, id: 'r3', nis: '3', nama: 'Citra', grades: { 1: 70, 2: 80 } },
      { ...student, id: 'r4', nis: '4', nama: 'Dedi', grades: {} },
    ];
    const ranks = calculateClassRankings(classStudents, subjects);

    expect(ranks.r1).toMatchObject({ rank: 1, total: 170, average: 85, entered: 2, complete: true, totalStudents: 4 });
    expect(ranks.r2).toMatchObject({ rank: 1, total: 170, average: 85, entered: 2, complete: true, totalStudents: 4 });
    expect(ranks.r3).toMatchObject({ rank: 3, total: 150, average: 75, entered: 2, complete: true, totalStudents: 4 });
    expect(ranks.r4).toMatchObject({ rank: 4, total: 0, average: 0, entered: 0, complete: false, totalStudents: 4 });
  });
});

describe('student name auto-capitalization', () => {
  it('formats names to Title Case while preserving apostrophe suffixes and hyphens', () => {
    expect(formatStudentName('azril ghifari meka')).toBe('Azril Ghifari Meka');
    expect(formatStudentName('NAJWA DWI ANNISA')).toBe('Najwa Dwi Annisa');
    expect(formatStudentName("arsil faiz rifa'i")).toBe("Arsil Faiz Rifa'i");
    expect(formatStudentName('  a.   daffa al-muzaen  ')).toBe('A. Daffa Al-Muzaen');
    expect(formatStudentNameLive('muhammad ')).toBe('Muhammad ');
  });
});

describe('preset biodata fixes', () => {
  it('plans biodata updates for Yusuf Arifin, Angga Saputra, and Azril Ghifari Meka by NIS or name', () => {
    const pool = [
      { ...student, id: 'b1', nis: '786190352', nama: 'Yusuf Arifin' },
      { ...student, id: 'b2', nis: '786190310', nama: 'Angga Saputra' },
      { ...student, id: 'b3', nis: '786190179', nama: 'Azril Ghifari Meka' },
    ];
    const updates = planBiodataFixes(pool);
    expect(updates).toHaveLength(3);
    expect(updates[0]).toMatchObject({
      id: 'b1',
      tempatLahir: 'Gisting',
      tanggalLahir: '2013-03-04',
      anakKe: '1',
      namaAyah: 'Poniran',
      namaIbu: 'Lia Apriniliani',
      pekerjaanAyah: 'Wiraswasta',
      pekerjaanIbu: 'Guru',
    });
    expect(updates[1]).toMatchObject({
      id: 'b2',
      tempatLahir: 'Tanggerang',
      tanggalLahir: '2012-09-09',
      anakKe: '5',
      pekerjaanIbu: 'IRT',
    });
    expect(updates[2]).toMatchObject({
      id: 'b3',
      tempatLahir: 'Krui',
      tanggalLahir: '2011-06-05',
      pekerjaanAyah: 'Petani',
    });
    expect(planBiodataFixes(updates)).toEqual([]);
  });
});

describe('Sughro Awal Putra PDF biodata preset', () => {
  it('contains 49 unique students with unique NIS values', () => {
    expect(SUGHRO_AWAL_PUTRA_BIODATA).toHaveLength(49);
    const nisSet = new Set(SUGHRO_AWAL_PUTRA_BIODATA.map((s) => s.nis));
    expect(nisSet.size).toBe(49);

    const novan = SUGHRO_AWAL_PUTRA_BIODATA.find((s) => s.nama === 'Novan Hansen Defansyah');
    const khoirul = SUGHRO_AWAL_PUTRA_BIODATA.find((s) => s.nama === 'Khoirul Rahman');
    const rifqi = SUGHRO_AWAL_PUTRA_BIODATA.find((s) => s.nama === 'Rifqi Ardiansyah');
    expect(novan?.nis).toBe('786190416');
    expect(khoirul?.nis).toBe('786190486');
    expect(rifqi?.pekerjaanAyah).toBe('Wiraswasta');
  });

  it('creates missing students, preserves grades on existing matches, and is idempotent', () => {
    const emptyPlan = planSughroAwalPutraImport([], settings, 'admin');
    expect(emptyPlan.createCount).toBe(49);
    expect(emptyPlan.updateCount).toBe(0);
    expect(emptyPlan.toSave).toHaveLength(49);
    expect(emptyPlan.toSave.every((s) => s.kelas === 'Sughro Awal Putra' && s.gender === 'L')).toBe(true);

    const existing = {
      ...student,
      id: 'existing-rofiq',
      nis: '786190407',
      nama: 'Rofiq Al Nizar',
      kelas: 'Sughro Awal Putra',
      grades: { 1: 92, 2: 88 },
      sakit: 1,
      izin: 2,
      catatan: 'Rajin belajar',
    };
    const mixedPlan = planSughroAwalPutraImport([existing], settings, 'admin');
    expect(mixedPlan.createCount).toBe(48);
    expect(mixedPlan.updateCount).toBe(1);
    const updatedRofiq = mixedPlan.toSave.find((s) => s.id === 'existing-rofiq');
    expect(updatedRofiq).toMatchObject({
      namaAyah: 'Supomo',
      namaIbu: 'Srijayatun',
      tempatLahir: 'Suoh',
      tanggalLahir: '2013-07-01',
      grades: { 1: 92, 2: 88 },
      sakit: 1,
      izin: 2,
      catatan: 'Rajin belajar',
    });

    const mergedRoster = [
      ...mixedPlan.toSave,
    ];
    const secondPlan = planSughroAwalPutraImport(mergedRoster, settings, 'admin');
    expect(secondPlan.toSave).toEqual([]);
    expect(secondPlan.createCount).toBe(0);
    expect(secondPlan.updateCount).toBe(0);
  });
});

describe('Sughro Awal Putri PDF biodata preset', () => {
  it('contains 41 students with no NIS overlap with Sughro Awal Putra and cleaned typos', () => {
    expect(SUGHRO_AWAL_PUTRI_BIODATA).toHaveLength(41);
    const putraNis = new Set(SUGHRO_AWAL_PUTRA_BIODATA.map((s) => s.nis));
    for (const entry of SUGHRO_AWAL_PUTRI_BIODATA) {
      expect(putraNis.has(entry.nis)).toBe(false);
    }

    const futhia = SUGHRO_AWAL_PUTRI_BIODATA.find((s) => s.nama === 'Futhia Azzahra');
    const alHisya = SUGHRO_AWAL_PUTRI_BIODATA.find((s) => s.nama === 'Al-Hisya Maula Zidni');
    const eva = SUGHRO_AWAL_PUTRI_BIODATA.find((s) => s.nama === 'Eva Rohmatillah');
    expect(futhia?.tanggalLahir).toBe('2013-09-19');
    expect(alHisya?.tanggalLahir).toBe('2014-12-30');
    expect(eva?.agama).toBe('Islam');
  });

  it('keeps duplicate-NIS students (Kayyisa & Alika) distinct, preserves grades, and is idempotent', () => {
    const emptyPlan = planSughroAwalPutriImport([], settings, 'admin');
    expect(emptyPlan.createCount).toBe(41);
    expect(emptyPlan.updateCount).toBe(0);
    const ids = new Set(emptyPlan.toSave.map((s) => s.id));
    expect(ids.size).toBe(41);
    expect(emptyPlan.toSave.every((s) => s.kelas === 'Sughro Awal Putri' && s.gender === 'P')).toBe(true);

    const existingKayyisa = {
      ...student,
      id: 'existing-kayyisa',
      nis: '786190408',
      nama: 'Kayyisa Elma Mazea',
      kelas: 'Sughro Awal Putri',
      gender: 'P' as const,
      grades: { 1: 95 },
      catatan: 'Hafalan lancar',
    };
    const mixedPlan = planSughroAwalPutriImport([existingKayyisa], settings, 'admin');
    expect(mixedPlan.createCount).toBe(40);
    expect(mixedPlan.updateCount).toBe(1);
    const updatedKayyisa = mixedPlan.toSave.find((s) => s.id === 'existing-kayyisa');
    const createdAlika = mixedPlan.toSave.find((s) => s.nama === 'Alika Tusabila');
    expect(updatedKayyisa).toMatchObject({
      namaAyah: 'Yusuf Setiawan',
      grades: { 1: 95 },
      catatan: 'Hafalan lancar',
    });
    expect(createdAlika).toBeDefined();
    expect(createdAlika?.id).not.toBe('existing-kayyisa');

    const secondPlan = planSughroAwalPutriImport(mixedPlan.toSave, settings, 'admin');
    expect(secondPlan.toSave).toEqual([]);
    expect(secondPlan.createCount).toBe(0);
    expect(secondPlan.updateCount).toBe(0);

    const fixedNisRoster = mixedPlan.toSave.map((s) =>
      s.nama === 'Alika Tusabila' ? { ...s, nis: '786190999' } : s,
    );
    expect(planSughroAwalPutriImport(fixedNisRoster, settings, 'admin').toSave).toEqual([]);
  });
});

describe('grade decimal truncation (max 2 digits after decimal)', () => {
  it('drops digits beyond 2 decimal places without rounding up', () => {
    expect(truncateDecimals(85.12999)).toBe(85.12);
    expect(truncateDecimals(85.5)).toBe(85.5);
    expect(truncateDecimals(85)).toBe(85);
    expect(truncateDecimals(0.29)).toBe(0.29);
    expect(truncateGrade(99.999)).toBe(99.99);
    expect(truncateGrade(120.555)).toBe(100);
    expect(formatScore(85.6666666)).toBe('85.66');
    expect(formatScore(85.5)).toBe('85.5');
    expect(formatScore(85.0)).toBe('85');
    expect(sanitizeScoreInput('85,1299')).toBe('85.12');
    expect(sanitizeScoreInput('85.1.23')).toBe('85.12');
    expect(sanitizeScoreInput('85.')).toBe('85.');
  });

  it('truncates grades in gradeSummary, validateStudent, and terbilang helpers', () => {
    const decStudent = { ...student, grades: { 1: 85.678, 2: 90.129 } };
    const summary = gradeSummary(decStudent, subjects);
    expect(summary.total).toBe(175.79);
    expect(summary.average).toBe(87.89);

    const validated = validateStudent({
      ...student,
      grades: { 1: 85.678, 2: '90.129' },
    });
    expect(validated.grades).toEqual({ 1: 85.67, 2: 90.12 });

    expect(terbilangIndo(85.129)).toBe('Delapan Puluh Lima Koma Satu Dua');
    expect(terbilangArab(85.129)).toBe('خمسة و ثمانون فاصلة واحد اثنان');
    expect(terbilangIndo(90)).toBe('Sembilan Puluh');
  });
});
