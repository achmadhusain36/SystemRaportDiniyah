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

export interface ClassRankEntry {
  rank: number;
  total: number;
  average: number;
  entered: number;
  expected: number;
  complete: boolean;
  totalStudents: number;
}

export function assignCompetitionRanks<T>(
  sortedItems: T[],
  isTied: (prev: T, curr: T) => boolean,
): number[] {
  const ranks: number[] = [];
  let currentRank = 1;
  for (let i = 0; i < sortedItems.length; i++) {
    if (i > 0 && !isTied(sortedItems[i - 1], sortedItems[i])) {
      currentRank = i + 1;
    }
    ranks.push(currentRank);
  }
  return ranks;
}

/**
 * Calculates class rankings using only active subjects mapped to that class.
 * Uses standard competition ranking (1, 1, 3) when totals/averages are tied.
 */
export function calculateClassRankings(
  studentsInClass: Student[],
  classSubjects: Subject[],
): Record<string, ClassRankEntry> {
  const entries = studentsInClass.map((student) => ({
    student,
    ...gradeSummary(student, classSubjects),
  }));

  entries.sort(
    (a, b) =>
      b.total - a.total ||
      b.average - a.average ||
      a.student.nama.localeCompare(b.student.nama),
  );

  const ranks = assignCompetitionRanks(
    entries,
    (prev, curr) =>
      prev.total === curr.total && Math.abs(prev.average - curr.average) < 1e-9,
  );

  const result: Record<string, ClassRankEntry> = {};
  const totalStudents = studentsInClass.length;
  entries.forEach((entry, index) => {
    result[entry.student.id] = {
      rank: ranks[index],
      total: entry.total,
      average: entry.average,
      entered: entry.entered,
      expected: entry.expected,
      complete: entry.complete,
      totalStudents,
    };
  });
  return result;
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

export function isMahadAlyClass(kelas: string): boolean {
  const lower = kelas.trim().toLowerCase();
  return lower === "ma'had aly" || lower.startsWith("ma'had aly ");
}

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
      return '';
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
  resetGrades?: boolean;
  createdBy?: string;
}

export function promoteAllStudents(
  students: Student[],
  sourceTerm: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  options: BulkPromotionOptions,
): Student[] {
  const active = students.filter((s) => inTerm(s, sourceTerm));
  const resetGrades = options.resetGrades ?? true;

  if (options.mode === 'in-place') {
    return active.flatMap((s) => {
      const nextClass = getNextClassLevel(s.kelas);
      // Ma'had Aly does not promote or graduate; leave their records untouched.
      if (!nextClass) return [];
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
    const nextClass =
      getNextClassLevel(s.kelas) || (isMahadAlyClass(s.kelas) ? s.kelas : '');
    if (!nextClass) return [];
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

export interface ClassTransferRequest {
  queryName: string;
  targetClass: string;
}

export interface ClassTransferMatch {
  queryName: string;
  targetClass: string;
  student: Student | null;
  status: 'to-move' | 'already-in-target' | 'not-found' | 'ambiguous';
}

export function normalizeStudentName(name?: string | null): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/['’`´]/g, '')
    .replace(/[.,/\\()\-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripListPrefix(line: string): string {
  return line.replace(/^\s*\d+\s*[.)\-:]\s*/, '').trim();
}

function isTokenPrefixMatch(query: string, candidate: string): boolean {
  const qTokens = normalizeStudentName(query).split(' ').filter(Boolean);
  const cTokens = normalizeStudentName(candidate).split(' ').filter(Boolean);
  if (qTokens.length === 0 || cTokens.length === 0) return false;
  if (qTokens.length !== cTokens.length) return false;
  const strongTokens = qTokens.filter((t) => t.length >= 3);
  if (strongTokens.length < 2 && qTokens.length > 1) return false;
  return qTokens.every((qt, idx) => {
    const ct = cTokens[idx];
    if (qt.length === 1) return ct.startsWith(qt);
    return qt === ct;
  });
}

function findMatchingStudents(pool: Student[], queryName: string): Student[] {
  const normalizedQuery = normalizeStudentName(queryName);
  if (!normalizedQuery) return [];

  const exactMatches = pool.filter(
    (s) => normalizeStudentName(s.nama) === normalizedQuery,
  );
  if (exactMatches.length > 0) return exactMatches;

  const prefixMatches = pool.filter((s) =>
    isTokenPrefixMatch(queryName, s.nama),
  );
  if (prefixMatches.length > 0) return prefixMatches;

  // Fallback: match when all non-trivial query tokens match uniquely (handles middle-name abbreviations)
  const qTokens = normalizedQuery.split(' ').filter(Boolean);
  if (qTokens.filter((t) => t.length >= 3).length >= 2) {
    const softMatches = pool.filter((s) => {
      const cTokens = normalizeStudentName(s.nama).split(' ').filter(Boolean);
      const used = new Set<number>();
      return qTokens.every((qt) => {
        const matchIdx = cTokens.findIndex((ct, idx) => {
          if (used.has(idx)) return false;
          if (qt.length === 1) return ct.startsWith(qt);
          return ct === qt;
        });
        if (matchIdx === -1) return false;
        used.add(matchIdx);
        return true;
      });
    });
    if (softMatches.length > 0) return softMatches;
  }

  return [];
}

export function planStudentClassTransfers(
  pool: Student[],
  requests: ClassTransferRequest[],
): ClassTransferMatch[] {
  return requests.map((req) => {
    const matches = findMatchingStudents(pool, req.queryName);
    if (matches.length === 0) {
      return {
        queryName: req.queryName,
        targetClass: req.targetClass,
        student: null,
        status: 'not-found',
      };
    }
    if (matches.length > 1) {
      // If one match differs from targetClass and matches exact name, prefer exact
      const exact = matches.filter(
        (m) => normalizeStudentName(m.nama) === normalizeStudentName(req.queryName),
      );
      if (exact.length === 1) {
        const st = exact[0];
        return {
          queryName: req.queryName,
          targetClass: req.targetClass,
          student: st,
          status: st.kelas === req.targetClass ? 'already-in-target' : 'to-move',
        };
      }
      return {
        queryName: req.queryName,
        targetClass: req.targetClass,
        student: null,
        status: 'ambiguous',
      };
    }
    const st = matches[0];
    return {
      queryName: req.queryName,
      targetClass: req.targetClass,
      student: st,
      status: st.kelas === req.targetClass ? 'already-in-target' : 'to-move',
    };
  });
}

export const PENDING_DEMOTION_REQUESTS: ClassTransferRequest[] = [
  { queryName: 'Azril Ghifari Meka', targetClass: 'Sughro Tsani Putra' },
  { queryName: "Arsil Faiz Rifa'i", targetClass: 'Sughro Tsani Putra' },
  { queryName: 'Afra Afifah', targetClass: 'Kubro Tsani' },
  { queryName: 'A. Daffa Al Muzaen', targetClass: 'Kubro Tsani' },
  { queryName: 'A. Krisna Pandu', targetClass: 'Kubro Tsani' },
  { queryName: 'Alin Afifah Thohiroh', targetClass: 'Kubro Tsani' },
  { queryName: 'Dian Permata Sari', targetClass: 'Kubro Tsani' },
  { queryName: 'Dianayu Ramadhani', targetClass: 'Kubro Tsani' },
  { queryName: 'Mahesya Rizki Ramadhani', targetClass: 'Kubro Tsani' },
  { queryName: 'Najwa Dwi Annisa', targetClass: 'Kubro Tsani' },
];


