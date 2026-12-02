import { ClassSubject, Student, Subject, SystemSettings } from '../types';

export function inTerm(
  student: Student,
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
) {
  return (
    student.semester === term.semester &&
    student.tahunAjaran === term.tahunAjaran
  );
}
export function subjectsForClass(
  kelas: string,
  subjects: Subject[],
  mappings: ClassSubject[],
) {
  const ids = new Set(
    mappings.filter((m) => m.kelas === kelas).map((m) => m.subjectId),
  );
  return subjects.filter((s) => ids.has(s.id));
}
export function gradeSummary(student: Student, subjects: Subject[]) {
  const scores = subjects
    .map((s) => student.grades[s.id])
    .filter((s) => Number.isFinite(s) && s >= 0 && s <= 100);
  const total = scores.reduce((sum, score) => sum + score, 0);
  return {
    total,
    entered: scores.length,
    expected: subjects.length,
    average: subjects.length ? total / subjects.length : 0,
    complete: subjects.length > 0 && scores.length === subjects.length,
  };
}
export function enrollNextTerm(
  students: Student[],
  current: SystemSettings,
  next: SystemSettings,
): Student[] {
  const existing = new Set(
    students.filter((s) => inTerm(s, next)).map((s) => s.nis),
  );
  return students
    .filter((s) => inTerm(s, current))
    .flatMap((s) => {
      if (existing.has(s.nis)) return [];
      existing.add(s.nis);
      return [
        {
          ...s,
          id: crypto.randomUUID(),
          semester: next.semester,
          tahunAjaran: next.tahunAjaran,
          grades: {},
          sakit: 0,
          izin: 0,
          alpa: 0,
          catatan: '',
          akhlaq: '',
          kerajinan: '',
          kedisiplinan: '',
          kerapihan: '',
        },
      ];
    });
}

const TEACHER_DOTTED_TITLES_RE =
  /\b(?:k\.h|s\.pd\.i?|s\.ag|s\.kom|s\.si|s\.sos|s\.psi|s\.th\.i?|s\.h|s\.e|s\.t|s\.kep|m\.pd\.i?|m\.ag|m\.si|m\.kom|m\.hum|m\.sos|m\.th\.i?|m\.a|ph\.d|a\.md)\.?(?=\s|,|$)/gi;

const TEACHER_TITLE_TOKENS = new Set([
  'ustadz',
  'ustadzah',
  'ust',
  'ustz',
  'ustd',
  'kyai',
  'kh',
  'nyai',
  'h',
  'hj',
  'dr',
  'drs',
  'dra',
  'prof',
  'ir',
  'lc',
  'ma',
  'mpd',
  'mpdi',
  'mag',
  'msi',
  'mkom',
  'mh',
  'me',
  'mhum',
  'msos',
  'mth',
  'mthi',
  'spd',
  'spdi',
  'sag',
  'skom',
  'ssi',
  'sh',
  'se',
  'spsi',
  'ssos',
  'sthi',
  'st',
  'phd',
  'amd',
  'alhafidz',
  'alhafizh',
  'hafidz',
  'hafizh',
  'bpk',
  'ibu',
]);

export function normalizeTeacherName(name?: string | null): string {
  if (!name) return '';
  const cleaned = name
    .toLowerCase()
    .replace(/\bal[-\s]+(hafid[zh]|hafiz)\b/gi, ' ')
    .replace(TEACHER_DOTTED_TITLES_RE, ' ')
    .replace(/[.,/\\()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !TEACHER_TITLE_TOKENS.has(t))
    .join(' ');
}

export function isWaliKelasMatch(
  waliKelas?: string | null,
  fullname?: string | null,
): boolean {
  const normA = normalizeTeacherName(waliKelas);
  const normB = normalizeTeacherName(fullname);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const tokensA = normA.split(' ');
  const tokensB = normB.split(' ');
  const shorter = tokensA.length <= tokensB.length ? tokensA : tokensB;
  const longer = tokensA.length <= tokensB.length ? tokensB : tokensA;

  if (!shorter.some((token) => token.length >= 3)) return false;

  const used = new Set<number>();
  return shorter.every((token) => {
    const matchIndex = longer.findIndex((candidate, index) => {
      if (used.has(index)) return false;
      if (token.length === 1) return candidate.startsWith(token);
      return candidate === token;
    });
    if (matchIndex === -1) return false;
    used.add(matchIndex);
    return true;
  });
}

export function getManagedClasses(
  teachers: { kelas: string; waliKelas: string }[],
  fullname?: string | null,
): string[] {
  if (!fullname) return [];
  return teachers
    .filter((t) => isWaliKelasMatch(t.waliKelas, fullname))
    .map((t) => t.kelas);
}

