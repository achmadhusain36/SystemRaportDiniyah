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
  planExpandMuhammadNames,
  planRisalatulMahidSwaps,
  planStudentClassTransfers,
  planSughroAwalPutriRisalatulMahid,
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
  planSughroAwalPutraSpecialGradesImport,
  SUGHRO_AWAL_PUTRA_SPECIAL_GRADES,
} from '../src/utils/presetSughroAwalPutraGrades';
import {
  planSughroTsaniPutriGradesImport,
  SUGHRO_TSANI_PUTRI_CLASS,
  SUGHRO_TSANI_PUTRI_GRADES_DATA,
} from '../src/utils/presetSughroTsaniPutriGrades';
import {
  planSughroAwalPutriImport,
  SUGHRO_AWAL_PUTRI_BIODATA,
} from '../src/utils/presetSughroAwalPutri';
import {
  MAHAD_ALY_CLASS,
  MAHAD_ALY_NEW_BIODATA,
  planMahadAlyImport,
} from '../src/utils/presetMahadAly';
import {
  KUBRO_AWAL_PUTRA_CLASS,
  KUBRO_AWAL_PUTRA_NEW_BIODATA,
  planKubroAwalPutraImport,
} from '../src/utils/presetKubroAwalPutra';
import {
  MAHAD_ALY_GRADES_DATA,
  planMahadAlyGradesImport,
} from '../src/utils/presetMahadAlyGrades';
import {
  KUBRO_AWAL_PUTRI_CLASS,
  KUBRO_AWAL_PUTRI_NEW_BIODATA,
  planKubroAwalPutriImport,
} from '../src/utils/presetKubroAwalPutri';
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

describe('Sughro Awal Putri Risalatul Mahid subject replacement', () => {
  it('replaces Tarikh with Risalatul Mahid only in Sughro Awal Putri and keeps Fiqih intact', () => {
    const baseSubjects = [
      { id: 1, nameId: 'Fiqih', nameAr: 'المبدي الفقهية', kkm: 70, category: 'A' as const },
      { id: 6, nameId: 'Tarikh', nameAr: 'خلاصة نور اليقين', kkm: 70, category: 'A' as const },
    ];
    const baseMappings = [
      { kelas: 'Sughro Awal Putri', subjectId: 1 },
      { kelas: 'Sughro Awal Putri', subjectId: 6 },
      { kelas: 'Sughro Awal Putra', subjectId: 6 },
    ];

    const plan = planSughroAwalPutriRisalatulMahid(baseSubjects, baseMappings);
    expect(plan.needsApply).toBe(true);
    expect(plan.subjectToCreate).toMatchObject({
      nameId: 'Risalatul Mahid',
      nameAr: 'رِسَالَةُ الْمَحِيْضِ',
      category: 'A',
    });
    expect(plan.removedTarikhId).toBe(6);
    expect(plan.nextClassSubjects).toContainEqual({ kelas: 'Sughro Awal Putri', subjectId: 1 });
    expect(plan.nextClassSubjects).toContainEqual({ kelas: 'Sughro Awal Putri', subjectId: plan.targetSubject.id });
    expect(plan.nextClassSubjects).not.toContainEqual({ kelas: 'Sughro Awal Putri', subjectId: 6 });
    expect(plan.nextClassSubjects).toContainEqual({ kelas: 'Sughro Awal Putra', subjectId: 6 });

    const secondPlan = planSughroAwalPutriRisalatulMahid(
      [...baseSubjects, plan.subjectToCreate!],
      plan.nextClassSubjects,
    );
    expect(secondPlan.needsApply).toBe(false);
    expect(secondPlan.subjectToCreate).toBeNull();
    expect(secondPlan.removedTarikhId).toBeNull();
  });

  it('also replaces Tarikh with Risalatul Mahid in Sughro Tsani Putri without touching Putra classes', () => {
    const baseSubjects = [
      { id: 1, nameId: 'Fiqih', nameAr: 'المبدي الفقهية', kkm: 70, category: 'A' as const },
      { id: 6, nameId: 'Tarikh', nameAr: 'خلاصة نور اليقين', kkm: 70, category: 'A' as const },
      { id: 12, nameId: 'Risalatul Mahid', nameAr: 'رِسَالَةُ الْمَحِيْضِ', kkm: 70, category: 'A' as const },
    ];
    const baseMappings = [
      { kelas: 'Sughro Awal Putri', subjectId: 1 },
      { kelas: 'Sughro Awal Putri', subjectId: 12 },
      { kelas: 'Sughro Tsani Putri', subjectId: 1 },
      { kelas: 'Sughro Tsani Putri', subjectId: 6 },
      { kelas: 'Sughro Tsani Putra', subjectId: 6 },
    ];

    const plan = planRisalatulMahidSwaps(baseSubjects, baseMappings);
    expect(plan.needsApply).toBe(true);
    expect(plan.subjectToCreate).toBeNull();
    expect(plan.swaps).toEqual([
      {
        kelas: 'Sughro Tsani Putri',
        removedTarikhId: 6,
        addRisalatul: true,
        needsApply: true,
      },
    ]);
    expect(plan.nextClassSubjects).toContainEqual({ kelas: 'Sughro Tsani Putri', subjectId: 1 });
    expect(plan.nextClassSubjects).toContainEqual({ kelas: 'Sughro Tsani Putri', subjectId: 12 });
    expect(plan.nextClassSubjects).not.toContainEqual({ kelas: 'Sughro Tsani Putri', subjectId: 6 });
    expect(plan.nextClassSubjects).toContainEqual({ kelas: 'Sughro Tsani Putra', subjectId: 6 });

    const secondPlan = planRisalatulMahidSwaps(baseSubjects, plan.nextClassSubjects);
    expect(secondPlan.needsApply).toBe(false);
    expect(secondPlan.swaps).toEqual([]);
  });
});

describe("Ma'had Aly new students preset import", () => {
  it('creates 4 new female students with accurate NIS and parent phone, is idempotent, and preserves existing grades', () => {
    expect(MAHAD_ALY_NEW_BIODATA).toHaveLength(4);

    const emptyPlan = planMahadAlyImport([], settings, 'admin');
    expect(emptyPlan.createCount).toBe(4);
    expect(emptyPlan.updateCount).toBe(0);
    expect(emptyPlan.toSave.every((s) => s.kelas === MAHAD_ALY_CLASS && s.gender === 'P')).toBe(true);

    const jufia = emptyPlan.toSave.find((s) => s.nis === '786190529');
    expect(jufia?.noHpOrangTua).toBe('085279718622');
    expect(jufia?.tanggalLahir).toBe('2008-09-05');

    const namiyatur = emptyPlan.toSave.find((s) => s.nama === 'Namiyatur Rahma');
    expect(namiyatur?.nis).toBe('786190528');
    expect(namiyatur?.noHpOrangTua).toBe('085923970448');

    const aisyah = emptyPlan.toSave.find((s) => s.nis === '786190386');
    expect(aisyah?.anakKe).toBe('1');
    expect(aisyah?.namaIbu).toBe('Siti Munawaroh');

    // Idempotent second run
    const secondPlan = planMahadAlyImport(emptyPlan.toSave, settings, 'admin');
    expect(secondPlan.toSave).toEqual([]);
    expect(secondPlan.createCount).toBe(0);
    expect(secondPlan.updateCount).toBe(0);

    // Updates missing biodata without overwriting existing grades
    const existingWithGrades = {
      ...student,
      id: 'existing-jufia',
      nis: '786190529',
      nama: 'Jufia Armadita',
      kelas: MAHAD_ALY_CLASS,
      gender: '' as const,
      alamat: '',
      noHpOrangTua: '',
      grades: { 1: 91.25 },
      catatan: 'Pertahankan prestasinya',
    };
    const mergePlan = planMahadAlyImport([existingWithGrades], settings, 'admin');
    expect(mergePlan.createCount).toBe(3);
    expect(mergePlan.updateCount).toBe(1);
    const updatedJufia = mergePlan.toSave.find((s) => s.id === 'existing-jufia');
    expect(updatedJufia?.gender).toBe('P');
    expect(updatedJufia?.alamat).toBe('Kampung Baru, Pematang Sawah, Tanggamus');
    expect(updatedJufia?.noHpOrangTua).toBe('085279718622');
    expect(updatedJufia?.grades).toEqual({ 1: 91.25 });
    expect(updatedJufia?.catatan).toBe('Pertahankan prestasinya');
  });
});

describe('Kubro Awal Putra additional students preset import', () => {
  it('creates 9 male students with accurate biodata, is idempotent, and preserves existing grades', () => {
    expect(KUBRO_AWAL_PUTRA_NEW_BIODATA).toHaveLength(9);

    const emptyPlan = planKubroAwalPutraImport([], settings, 'admin');
    expect(emptyPlan.createCount).toBe(9);
    expect(emptyPlan.updateCount).toBe(0);
    expect(
      emptyPlan.toSave.every(
        (s) => s.kelas === KUBRO_AWAL_PUTRA_CLASS && s.gender === 'L',
      ),
    ).toBe(true);

    const rakha = emptyPlan.toSave.find((s) => s.nis === '786190075');
    expect(rakha?.nama).toBe('Muhammad Rakha Suryaputra');
    expect(rakha?.tanggalLahir).toBe('2012-06-12');
    expect(rakha?.namaAyah).toBe('Girry Suryadi');

    const keane = emptyPlan.toSave.find((s) => s.nis === '786190421');
    expect(keane?.pekerjaanIbu).toBe('Pedagang');
    expect(keane?.alamat).toBe('Bumi Ratu Nuban, Lampung Tengah');

    const aldi = emptyPlan.toSave.find((s) => s.nis === '786190523');
    expect(aldi?.tanggalLahir).toBe('2012-05-07');
    expect(aldi?.pekerjaanAyah).toBe('Swasta');

    // Idempotent second run
    const secondPlan = planKubroAwalPutraImport(emptyPlan.toSave, settings, 'admin');
    expect(secondPlan.toSave).toEqual([]);
    expect(secondPlan.createCount).toBe(0);
    expect(secondPlan.updateCount).toBe(0);

    // Updates missing biodata without overwriting existing grades
    const existingWithGrades = {
      ...student,
      id: 'existing-rakha',
      nis: '786190075',
      nama: 'Muhammad Rakha Suryaputra',
      kelas: KUBRO_AWAL_PUTRA_CLASS,
      gender: '' as const,
      alamat: '',
      grades: { 1: 88.5 },
      catatan: 'Tetap semangat belajar',
    };
    const mergePlan = planKubroAwalPutraImport([existingWithGrades], settings, 'admin');
    expect(mergePlan.createCount).toBe(8);
    expect(mergePlan.updateCount).toBe(1);
    const updatedRakha = mergePlan.toSave.find((s) => s.id === 'existing-rakha');
    expect(updatedRakha?.gender).toBe('L');
    expect(updatedRakha?.alamat).toBe('Tanjung Senang, Bandar Lampung');
    expect(updatedRakha?.grades).toEqual({ 1: 88.5 });
    expect(updatedRakha?.catatan).toBe('Tetap semangat belajar');
  });
});

describe("Ma'had Aly grades preset import", () => {
  const maSubjects = [
    { id: 101, nameId: "Al-Qur'an Bil Ghoib", nameAr: '', kkm: 70, category: 'B' as const },
    { id: 102, nameId: "Al-Qur'an Bin Nadzor", nameAr: '', kkm: 70, category: 'B' as const },
    { id: 103, nameId: "Imla'", nameAr: '', kkm: 70, category: 'C' as const },
    { id: 104, nameId: 'Aqidah', nameAr: '', kkm: 70, category: 'A' as const },
    { id: 105, nameId: 'Hadist', nameAr: '', kkm: 70, category: 'A' as const },
    { id: 106, nameId: 'Fiqih', nameAr: '', kkm: 70, category: 'A' as const },
    { id: 107, nameId: 'Tartil', nameAr: '', kkm: 70, category: 'B' as const },
    { id: 108, nameId: 'Tajwid Bin Nadzor', nameAr: '', kkm: 70, category: 'B' as const },
  ];
  const maMappings = maSubjects.map((s) => ({ kelas: MAHAD_ALY_CLASS, subjectId: s.id }));

  it('imports all 33 Ma\'had Aly students, resolves custom subjects, preserves biodata, and is idempotent', () => {
    expect(MAHAD_ALY_GRADES_DATA).toHaveLength(33);

    const emptyPlan = planMahadAlyGradesImport([], maSubjects, maMappings, settings, 'admin');
    expect(emptyPlan.missingSubjects).toEqual([]);
    expect(emptyPlan.createCount).toBe(33);
    expect(emptyPlan.updateCount).toBe(0);

    const yusuf = emptyPlan.toSave.find((s) => s.nis === '786190047');
    expect(yusuf?.alpa).toBe(4);
    expect(yusuf?.kerajinan).toBe('B');
    expect(yusuf?.grades[104]).toBe(82.67);

    const khofifa = emptyPlan.toSave.find((s) => s.nis === '786190104');
    expect(khofifa?.grades[101]).toBe(73.7);
    expect(khofifa?.grades[104]).toBe(91.91);
    expect(khofifa?.grades[106]).toBe(80.24);

    // Idempotent second run
    const secondPlan = planMahadAlyGradesImport(
      emptyPlan.toSave,
      maSubjects,
      maMappings,
      settings,
      'admin',
    );
    expect(secondPlan.toSave).toEqual([]);

    // Merges into existing biodata student without overwriting name, gender, or phone
    const existingJufia = {
      ...student,
      id: 'existing-jufia',
      nis: '786190529',
      nama: 'Jufia Armadita',
      kelas: MAHAD_ALY_CLASS,
      gender: 'P' as const,
      noHpOrangTua: '085279718622',
      grades: { 999: 88 },
    };
    const mergedPlan = planMahadAlyGradesImport(
      [existingJufia],
      maSubjects,
      maMappings,
      settings,
      'admin',
    );
    expect(mergedPlan.createCount).toBe(32);
    expect(mergedPlan.updateCount).toBe(1);
    const updatedJufia = mergedPlan.toSave.find((s) => s.id === 'existing-jufia');
    expect(updatedJufia?.gender).toBe('P');
    expect(updatedJufia?.noHpOrangTua).toBe('085279718622');
    expect(updatedJufia?.grades[999]).toBe(88);
    expect(updatedJufia?.grades[104]).toBe(84.42);
    expect(updatedJufia?.alpa).toBe(14);
  });

  it('auto-creates and maps missing Ma\'had Aly subjects when not configured yet, then becomes idempotent', () => {
    const plan = planMahadAlyGradesImport([], [], [], settings, 'admin');
    expect(plan.subjectsToCreate).toHaveLength(8);
    expect(plan.mappingsToAdd).toHaveLength(8);
    expect(plan.missingSubjects).toContain('Aqidah');
    expect(plan.missingSubjects).toContain('Hadist');

    // All 33 students already receive grades mapped to the planned subject IDs
    const anisatur = plan.toSave.find((s) => s.nis === '786190099');
    expect(anisatur?.grades[plan.resolvedSubjectIds.aqidah]).toBe(85.2);
    expect(anisatur?.grades[plan.resolvedSubjectIds.hadist]).toBe(78.54);
    expect(anisatur?.grades[plan.resolvedSubjectIds.fiqih]).toBe(71.87);

    // Once created & mapped, second run is completely clean
    const nextMappings = plan.mappingsToAdd.map((subjectId) => ({
      kelas: MAHAD_ALY_CLASS,
      subjectId,
    }));
    const secondPlan = planMahadAlyGradesImport(
      plan.toSave,
      plan.subjectsToCreate,
      nextMappings,
      settings,
      'admin',
    );
    expect(secondPlan.subjectsToCreate).toEqual([]);
    expect(secondPlan.mappingsToAdd).toEqual([]);
    expect(secondPlan.toSave).toEqual([]);
  });
});

describe('expand leading M. / M abbreviations to Muhammad', () => {
  it('expands leading M and M. while leaving Mohammad and Maulana untouched', () => {
    expect(formatStudentName('M. Arya Hansa')).toBe('Muhammad Arya Hansa');
    expect(formatStudentName('m husain al hurr')).toBe('Muhammad Husain Al Hurr');
    expect(formatStudentName('Mohammad Santoso')).toBe('Mohammad Santoso');
    expect(formatStudentName('Maulana Hasby Aljabar')).toBe('Maulana Hasby Aljabar');

    const abbreviated = {
      ...student,
      id: 'm-1',
      nama: 'M. Tata Virandi',
      grades: { 1: 90 },
    };
    const fullMohammad = {
      ...student,
      id: 'm-2',
      nama: 'Mohammad Santoso',
    };
    const updates = planExpandMuhammadNames([abbreviated, fullMohammad], settings);
    expect(updates).toHaveLength(1);
    expect(updates[0].id).toBe('m-1');
    expect(updates[0].nama).toBe('Muhammad Tata Virandi');
    expect(updates[0].grades).toEqual({ 1: 90 });

    // Idempotent once expanded
    expect(planExpandMuhammadNames(updates, settings)).toEqual([]);
  });
});

describe('Kubro Awal Putri additional students preset import', () => {
  it('creates 14 female students with accurate biodata, is idempotent, and preserves existing grades', () => {
    expect(KUBRO_AWAL_PUTRI_NEW_BIODATA).toHaveLength(14);

    const emptyPlan = planKubroAwalPutriImport([], settings, 'admin');
    expect(emptyPlan.createCount).toBe(14);
    expect(emptyPlan.updateCount).toBe(0);
    expect(
      emptyPlan.toSave.every(
        (s) => s.kelas === KUBRO_AWAL_PUTRI_CLASS && s.gender === 'P',
      ),
    ).toBe(true);

    const adelia = emptyPlan.toSave.find((s) => s.nis === '786190430');
    expect(adelia?.pekerjaanIbu).toBe('PNS');
    expect(adelia?.tanggalLahir).toBe('2010-11-07');

    const nabila = emptyPlan.toSave.find((s) => s.nis === '786190471');
    expect(nabila?.namaAyah).toBe('Muhammad Rofiq');
    expect(nabila?.pekerjaanAyah).toBe('BUMN');

    const reisya = emptyPlan.toSave.find((s) => s.nis === '786190410');
    expect(reisya?.tanggalLahir).toBe('2010-10-15');
    expect(reisya?.alamat).toBe('Ambarawa, Pringsewu');

    // Idempotent second run
    const secondPlan = planKubroAwalPutriImport(emptyPlan.toSave, settings, 'admin');
    expect(secondPlan.toSave).toEqual([]);
    expect(secondPlan.createCount).toBe(0);
    expect(secondPlan.updateCount).toBe(0);

    // Updates missing biodata without overwriting existing grades
    const existingWithGrades = {
      ...student,
      id: 'existing-adelia',
      nis: '786190430',
      nama: 'Adelia Aileenisa',
      kelas: KUBRO_AWAL_PUTRI_CLASS,
      gender: '' as const,
      alamat: '',
      grades: { 1: 89.25 },
      catatan: 'Rajin belajar',
    };
    const mergePlan = planKubroAwalPutriImport([existingWithGrades], settings, 'admin');
    expect(mergePlan.createCount).toBe(13);
    expect(mergePlan.updateCount).toBe(1);
    const updatedAdelia = mergePlan.toSave.find((s) => s.id === 'existing-adelia');
    expect(updatedAdelia?.gender).toBe('P');
    expect(updatedAdelia?.alamat).toBe('Kota Agung, Tanggamus');
    expect(updatedAdelia?.grades).toEqual({ 1: 89.25 });
    expect(updatedAdelia?.catatan).toBe('Rajin belajar');
  });
});

describe('Sughro Awal Putra special 3-student grade recovery preset', () => {
  const sapSubjects = [
    { id: 1, nameId: 'Fiqih', nameAr: 'الفقه', kkm: 70, category: 'A' as const },
    { id: 2, nameId: 'Tauhid', nameAr: 'التوحيد', kkm: 70, category: 'A' as const },
    { id: 3, nameId: 'Nahwu', nameAr: 'النحو', kkm: 70, category: 'A' as const },
    { id: 4, nameId: 'Tajwid', nameAr: 'تجويد', kkm: 70, category: 'A' as const },
    { id: 5, nameId: 'Akhlak', nameAr: 'الأخلاق', kkm: 70, category: 'A' as const },
    { id: 6, nameId: 'Tarikh', nameAr: 'التاريخ', kkm: 70, category: 'A' as const },
    { id: 7, nameId: "Al-Qur'an Bil Ghoib", nameAr: 'القرآن بالغيب', kkm: 70, category: 'B' as const },
    { id: 8, nameId: "Al-Qur'an Bin Nadzor", nameAr: 'القرآن بالنظر', kkm: 70, category: 'B' as const },
    { id: 9, nameId: 'Tartil', nameAr: 'ترتيل', kkm: 70, category: 'B' as const },
    { id: 10, nameId: 'Tajwid Bin Nadzor', nameAr: 'التجويد بالنظر', kkm: 70, category: 'B' as const },
    { id: 11, nameId: "Imla'", nameAr: 'إملاء', kkm: 70, category: 'C' as const },
  ];
  const sapMappings = sapSubjects.map((subj) => ({
    kelas: 'Sughro Awal Putra',
    subjectId: subj.id,
  }));

  it('updates Alvaro Daffa, Khoirul Rahman, and Al Gibran Ghaisan P without touching Muhammad Uwais Al-Qorny or El Gibran Ahmad', () => {
    expect(SUGHRO_AWAL_PUTRA_SPECIAL_GRADES).toHaveLength(3);

    const existing = [
      {
        ...student,
        id: 'existing-uwais',
        nis: '786190475',
        nama: 'Muhammad Uwais Al-Qorny',
        kelas: 'Sughro Awal Putra',
        grades: { 3: 79.84 },
        alpa: 1,
        catatan: 'Catatan asli Uwais',
      },
      {
        ...student,
        id: 'existing-elgibran',
        nis: '786190395',
        nama: 'El Gibran Ahmad',
        kelas: 'Sughro Awal Putra',
        grades: { 3: 61 },
        alpa: 8,
        catatan: 'Catatan asli El Gibran',
      },
      {
        ...student,
        id: 'existing-alvaro',
        nis: '786190473',
        nama: 'Alvaro Daffa Pradipta',
        kelas: 'Sughro Awal Putra',
        alamat: 'Sukoharjo 3',
        fotoUrl: 'https://example.com/alvaro.jpg',
        catatan: 'Catatan asli Alvaro',
        grades: {},
      },
      {
        ...student,
        id: 'existing-khoirul',
        nis: '786190486',
        nama: 'Khoirul Rahman',
        kelas: 'Sughro Awal Putra',
        alamat: 'Wonosobo, Way Liwo, Tanggamus',
        catatan: 'Catatan asli Khoirul',
        grades: {},
      },
      {
        ...student,
        id: 'existing-algibran',
        nis: '786190485',
        nama: 'Al Gibran Ghaisan P',
        kelas: 'Sughro Awal Putra',
        alamat: 'Krui, Pesisir Barat',
        catatan: 'Catatan asli Al Gibran',
        grades: {},
      },
    ];

    const plan = planSughroAwalPutraSpecialGradesImport(
      existing,
      sapSubjects,
      sapMappings,
      settings,
      'admin',
    );
    expect(plan.missingSubjects).toEqual([]);
    expect(plan.createCount).toBe(0);
    expect(plan.updateCount).toBe(3);
    expect(plan.toSave.map((s) => s.id)).toEqual([
      'existing-alvaro',
      'existing-khoirul',
      'existing-algibran',
    ]);

    const alvaro = plan.toSave.find((s) => s.id === 'existing-alvaro')!;
    expect(alvaro.nis).toBe('786190473');
    expect(alvaro.grades).toEqual({
      3: 64.17,
      2: 80.17,
      7: 80,
      8: 70,
      11: 20,
      1: 85.84,
      4: 76.5,
      6: 76.5,
      5: 78.17,
      9: 65,
      10: 70,
    });
    expect(alvaro.alpa).toBe(11);
    expect(alvaro.alamat).toBe('Sukoharjo 3');
    expect(alvaro.fotoUrl).toBe('https://example.com/alvaro.jpg');
    expect(alvaro.catatan).toBe('Catatan asli Alvaro');

    const khoirul = plan.toSave.find((s) => s.id === 'existing-khoirul')!;
    expect(khoirul.nis).toBe('786190486');
    expect(khoirul.grades[3]).toBe(68.33);
    expect(khoirul.grades[1]).toBe(88.33);
    expect(khoirul.grades[11]).toBe(67);
    expect(khoirul.alpa).toBe(10);

    const alGibran = plan.toSave.find((s) => s.id === 'existing-algibran')!;
    expect(alGibran.nis).toBe('786190485');
    expect(alGibran.grades[3]).toBe(60.17);
    expect(alGibran.grades[9]).toBe(90);
    expect(alGibran.grades[10]).toBe(80);
    expect(alGibran.alpa).toBe(13);

    // Idempotent second run
    const afterMerge = existing.map(
      (st) => plan.toSave.find((u) => u.id === st.id) || st,
    );
    const secondPlan = planSughroAwalPutraSpecialGradesImport(
      afterMerge,
      sapSubjects,
      sapMappings,
      settings,
      'admin',
    );
    expect(secondPlan.toSave).toEqual([]);
    expect(secondPlan.createCount).toBe(0);
    expect(secondPlan.updateCount).toBe(0);
  });

  it('also matches Excel typo name aliases when NIS is missing', () => {
    const existing = [
      {
        ...student,
        id: 'alias-alvaro',
        nis: '',
        nama: 'Al Varo Dafa Pradipta',
        kelas: 'Sughro Awal Putra',
        grades: {},
      },
      {
        ...student,
        id: 'alias-algibran',
        nis: '',
        nama: 'AL-Gibran Gaisan',
        kelas: 'Sughro Awal Putra',
        grades: {},
      },
    ];
    const plan = planSughroAwalPutraSpecialGradesImport(
      existing,
      sapSubjects,
      sapMappings,
      settings,
      'admin',
    );
    expect(plan.updateCount).toBe(2);
    expect(plan.createCount).toBe(1); // Khoirul Rahman
    expect(plan.toSave.find((s) => s.id === 'alias-alvaro')?.nis).toBe('786190473');
    expect(plan.toSave.find((s) => s.id === 'alias-algibran')?.nis).toBe('786190485');
  });
});

describe('Sughro Tsani Putri 37-student grades preset', () => {
  it('auto-creates Risalatul Mahid, swaps out Tarikh, imports all 37 students, preserves existing biodata/notes, and is idempotent', () => {
    expect(SUGHRO_TSANI_PUTRI_GRADES_DATA).toHaveLength(37);

    const baseSubjects = [
      { id: 1, nameId: 'Fiqih', nameAr: 'المبادئ الفقهية', kkm: 70, category: 'A' as const },
      { id: 2, nameId: 'Tauhid', nameAr: 'عقيدة العوام', kkm: 70, category: 'A' as const },
      { id: 3, nameId: 'Nahwu', nameAr: 'الجرومية', kkm: 70, category: 'A' as const },
      { id: 4, nameId: 'Tajwid (Tertulis)', nameAr: 'هداية الصبيان', kkm: 70, category: 'A' as const },
      { id: 5, nameId: 'Akhlak', nameAr: 'ألا لا', kkm: 70, category: 'A' as const },
      { id: 6, nameId: 'Tarikh', nameAr: 'خلاصة نور اليقين', kkm: 70, category: 'A' as const },
      { id: 7, nameId: 'Al-Quran Bil Ghoib', nameAr: 'القرآن بالغيب', kkm: 70, category: 'B' as const },
      { id: 8, nameId: "Al-Qur'an Binadzor", nameAr: 'القرآن بالنظر', kkm: 70, category: 'B' as const },
      { id: 9, nameId: "Tartilul Qur'an", nameAr: 'ترتيل القرآن', kkm: 70, category: 'B' as const },
      { id: 10, nameId: 'Tajwid (Praktek)', nameAr: 'تجويد', kkm: 70, category: 'B' as const },
      { id: 11, nameId: "Metode Imla'", nameAr: 'إملاء', kkm: 70, category: 'C' as const },
    ];
    const baseMappings = [
      { kelas: SUGHRO_TSANI_PUTRI_CLASS, subjectId: 1 },
      { kelas: SUGHRO_TSANI_PUTRI_CLASS, subjectId: 6 },
    ];

    const existingAnis = {
      ...student,
      id: 'existing-anis',
      nis: '786190281',
      nama: 'Anis Nabilatul Ulfah',
      kelas: SUGHRO_TSANI_PUTRI_CLASS,
      alamat: 'Pringsewu',
      fotoUrl: 'https://example.com/anis.jpg',
      catatan: 'Catatan asli Anis',
      grades: {},
    };

    const plan = planSughroTsaniPutriGradesImport(
      [existingAnis],
      baseSubjects,
      baseMappings,
      settings,
      'admin',
    );
    expect(plan.subjectsToCreate.map((s) => s.nameId)).toEqual(['Risalatul Mahid']);
    expect(plan.tarikhIdsToRemove).toEqual([6]);
    expect(plan.mappingsToAdd).toHaveLength(10); // all except Fiqih (id: 1) which is already mapped
    expect(plan.createCount).toBe(36);
    expect(plan.updateCount).toBe(1);

    const updatedAnis = plan.toSave.find((s) => s.id === 'existing-anis')!;
    expect(updatedAnis.alamat).toBe('Pringsewu');
    expect(updatedAnis.fotoUrl).toBe('https://example.com/anis.jpg');
    expect(updatedAnis.catatan).toBe('Catatan asli Anis');
    expect(updatedAnis.alpa).toBe(63);
    expect(updatedAnis.grades[plan.resolvedSubjectIds.tajwid]).toBe(62.46);
    expect(updatedAnis.grades[plan.resolvedSubjectIds.risalatulMahid]).toBe(61.79);
    expect(updatedAnis.grades[plan.resolvedSubjectIds.fiqih]).toBe(66.43);

    const mirani = plan.toSave.find((s) => s.nis === '786190296')!;
    expect(mirani.nama).toBe('Mirani Aprilia');
    expect(mirani.grades[plan.resolvedSubjectIds.fiqih]).toBe(91.37);
    expect(mirani.alpa).toBe(29);
    expect(mirani.akhlaq).toBe('A');

    // Idempotent second run once subjects & mappings are applied
    const nextSubjects = [...baseSubjects, ...plan.subjectsToCreate];
    const nextMappings = [
      ...baseMappings.filter((m) => m.subjectId !== 6),
      ...plan.mappingsToAdd.map((subjectId) => ({
        kelas: SUGHRO_TSANI_PUTRI_CLASS,
        subjectId,
      })),
    ];
    const secondPlan = planSughroTsaniPutriGradesImport(
      plan.toSave,
      nextSubjects,
      nextMappings,
      settings,
      'admin',
    );
    expect(secondPlan.subjectsToCreate).toEqual([]);
    expect(secondPlan.mappingsToAdd).toEqual([]);
    expect(secondPlan.tarikhIdsToRemove).toEqual([]);
    expect(secondPlan.toSave).toEqual([]);
  });
});
