import { describe, expect, it } from 'vitest';
import {
  buildRosterOverhaulClassSubjects,
  enrollNextTerm,
  getManagedClasses,
  getNextAcademicYear,
  getNextClassLevel,
  GRADUATED_CLASS,
  gradeSummary,
  inTerm,
  isWaliKelasMatch,
  needsRosterOverhaul,
  normalizeTeacherName,
  promoteAllStudents,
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
    expect(getNextClassLevel("Ma'had Aly")).toBe(GRADUATED_CLASS);
    expect(getNextAcademicYear('2025/2026')).toBe('2026/2027');
  });

  it('promotes all active-term students to the next class in new-term and in-place modes', () => {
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
      includeGraduates: true,
    });
    expect(newTermPromoted).toHaveLength(4);
    expect(newTermPromoted.map((s) => s.kelas)).toEqual([
      'Sughro Tsani Putra',
      'Kubro Awal Putri',
      'Kubro Tsani',
      GRADUATED_CLASS,
    ]);
    expect(newTermPromoted[0].grades).toEqual({});
    expect(newTermPromoted[0].sakit).toBe(0);
    expect(newTermPromoted[0].tahunAjaran).toBe('2026/2027');
    expect(newTermPromoted[0].semester).toBe('Ganjil');

    // Skips duplicates if already promoted
    expect(
      promoteAllStudents([...roster, ...newTermPromoted], settings, {
        mode: 'new-term',
        targetYear: '2026/2027',
        targetSemester: 'Ganjil',
      }),
    ).toEqual([]);

    // In-place promotion preserves IDs and updates class
    const inPlacePromoted = promoteAllStudents(roster, settings, {
      mode: 'in-place',
      includeGraduates: false,
      resetGrades: true,
    });
    expect(inPlacePromoted).toHaveLength(3);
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
