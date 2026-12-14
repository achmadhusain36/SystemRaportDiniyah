import { ClassSubject, ClassTeacher, Student, Subject, SystemSettings } from '../types';
import { INITIAL_TEACHERS } from './initialData';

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

export const GRADUATED_CLASS = 'LULUS / ALUMNI';

export function getNextClassLevel(sourceClass: string): string {
  switch (sourceClass.trim()) {
    case 'Sughro Awal Putra':
      return 'Sughro Tsani Putra';
    case 'Sughro Awal Putri':
      return 'Sughro Tsani Putri';
    case 'Sughro Tsani Putra':
      return 'Kubro Awal Putra';
    case 'Sughro Tsani Putri':
      return 'Kubro Awal Putri';
    case 'Kubro Awal':
    case 'Kubro Awal Putra':
    case 'Kubro Awal Putri':
      return 'Kubro Tsani';
    case 'Kubro Tsani':
    case 'Kubro Tsani Putra':
    case 'Kubro Tsani Putri':
      return "Ma'had Aly";
    case "Ma'had Aly":
    case "Ma'had Aly Putra":
    case "Ma'had Aly Putri":
      return GRADUATED_CLASS;
    default:
      return '';
  }
}

export function getNextAcademicYear(tahunAjaran: string): string {
  const parts = tahunAjaran.split('/');
  if (parts.length === 2) {
    const y1 = parseInt(parts[0], 10);
    const y2 = parseInt(parts[1], 10);
    if (!Number.isNaN(y1) && !Number.isNaN(y2)) {
      return `${y1 + 1}/${y2 + 1}`;
    }
  }
  const match = tahunAjaran.match(/\d{4}/);
  if (match) {
    const y = parseInt(match[0], 10);
    return tahunAjaran.replace(/\d{4}/, String(y + 1));
  }
  return tahunAjaran;
}

export interface BulkPromotionOptions {
  mode: 'new-term' | 'in-place';
  targetYear?: string;
  targetSemester?: 'Ganjil' | 'Genap';
  includeGraduates?: boolean;
  resetGrades?: boolean;
  createdBy?: string;
}

export function promoteAllStudents(
  students: Student[],
  sourceTerm: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  options: BulkPromotionOptions,
): Student[] {
  const active = students.filter((s) => inTerm(s, sourceTerm));
  const includeGraduates = options.includeGraduates ?? true;
  const resetGrades = options.resetGrades ?? true;

  if (options.mode === 'in-place') {
    return active.flatMap((s) => {
      const nextClass = getNextClassLevel(s.kelas);
      if (!nextClass) return [];
      if (nextClass === GRADUATED_CLASS && !includeGraduates) return [];
      return [
        {
          ...s,
          kelas: nextClass,
          ...(resetGrades
            ? {
                grades: {},
                sakit: 0,
                izin: 0,
                alpa: 0,
                catatan: '',
                akhlaq: '' as const,
                kerajinan: '' as const,
                kedisiplinan: '' as const,
                kerapihan: '' as const,
              }
            : {}),
        },
      ];
    });
  }

  const targetTerm: Pick<SystemSettings, 'semester' | 'tahunAjaran'> = {
    tahunAjaran: options.targetYear || getNextAcademicYear(sourceTerm.tahunAjaran),
    semester: options.targetSemester || 'Ganjil',
  };
  const existingTargetNis = new Set(
    students.filter((s) => inTerm(s, targetTerm)).map((s) => s.nis),
  );

  return active.flatMap((s) => {
    const nextClass = getNextClassLevel(s.kelas);
    if (!nextClass) return [];
    if (nextClass === GRADUATED_CLASS && !includeGraduates) return [];
    if (existingTargetNis.has(s.nis)) return [];
    existingTargetNis.add(s.nis);
    return [
      {
        ...s,
        id: crypto.randomUUID(),
        kelas: nextClass,
        tahunAjaran: targetTerm.tahunAjaran,
        semester: targetTerm.semester,
        sakit: 0,
        izin: 0,
        alpa: 0,
        catatan: '',
        grades: {},
        akhlaq: '',
        kerajinan: '',
        kedisiplinan: '',
        kerapihan: '',
        createdBy: options.createdBy || s.createdBy || 'system',
      },
    ];
  });
}

export function buildRosterOverhaulClassSubjects(
  existingMappings: ClassSubject[],
): ClassSubject[] {
  const kubroAwalSubjectIds = existingMappings
    .filter((m) => m.kelas === 'Kubro Awal')
    .map((m) => m.subjectId);
  if (kubroAwalSubjectIds.length === 0) return existingMappings;

  const next = [...existingMappings];
  for (const targetClass of ['Kubro Awal Putra', 'Kubro Awal Putri']) {
    const hasExisting = next.some((m) => m.kelas === targetClass);
    if (!hasExisting) {
      for (const subjectId of kubroAwalSubjectIds) {
        next.push({ kelas: targetClass, subjectId });
      }
    }
  }
  return next;
}

export function needsRosterOverhaul(teachers: ClassTeacher[]): boolean {
  if (teachers.some((t) => t.kelas === 'Kubro Awal')) return true;
  return INITIAL_TEACHERS.some((expected) => {
    const current = teachers.find((t) => t.kelas === expected.kelas);
    if (!current) return true;
    if (current.waliKelas.trim() !== expected.waliKelas.trim()) return true;
    if ((current.email || '').trim().toLowerCase() !== (expected.email || '').trim().toLowerCase()) {
      return true;
    }
    return false;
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
  'alhafidzah',
  'alhafizhah',
  'hafidz',
  'hafizh',
  'hafidzah',
  'hafizhah',
  'bpk',
  'ibu',
]);

export function normalizeTeacherName(name?: string | null): string {
  if (!name) return '';
  const cleaned = name
    .toLowerCase()
    .replace(/\bal[-\s]+(hafid[zh]?(?:ah)?|hafizh?(?:ah)?)\b/gi, ' ')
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
  teachers: { kelas: string; waliKelas: string; email?: string }[],
  fullname?: string | null,
  email?: string | null,
): string[] {
  const normalizedEmail = email?.trim().toLowerCase();
  if (!fullname && !normalizedEmail) return [];
  return teachers
    .filter((t) => {
      if (normalizedEmail && t.email && t.email.trim().toLowerCase() === normalizedEmail) {
        return true;
      }
      return isWaliKelasMatch(t.waliKelas, fullname);
    })
    .map((t) => t.kelas);
}

