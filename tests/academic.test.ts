import { describe, expect, it } from 'vitest';
import {
  enrollNextTerm,
  getManagedClasses,
  gradeSummary,
  inTerm,
  isWaliKelasMatch,
  normalizeTeacherName,
  subjectsForClass,
} from '../src/utils/academic';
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

  it('returns managed classes for a teacher regardless of titles', () => {
    const teachers = [
      { kelas: 'Kubro Awal', waliKelas: 'Ustadz H. Abdul Halim, Lc.' },
      { kelas: 'Kubro Tsani', waliKelas: 'Ustadz Dr. Rahmat Hidayat' },
    ];
    expect(getManagedClasses(teachers, 'Abdul Halim, M.Pd.I')).toEqual([
      'Kubro Awal',
    ]);
  });
});
