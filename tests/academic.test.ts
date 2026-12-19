import { describe, expect, it } from 'vitest';
import {
  buildRosterOverhaulClassSubjects,
  calculateClassRankings,
  enrollNextTerm,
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
  planStudentClassTransfers,
  promoteAllStudents,
  stripListPrefix,
  subjectsForClass,
} from '../src/utils/academic';
import { INITIAL_TEACHERS } from '../src/utils/initialData';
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
