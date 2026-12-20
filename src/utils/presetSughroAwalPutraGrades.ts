import { ClassSubject, Student, Subject, SystemSettings } from '../types';
import {
  formatStudentName,
  inTerm,
  normalizeStudentName,
  subjectsForClass,
  truncateDecimals,
} from './academic';

export const SUGHRO_AWAL_PUTRA_CLASS = 'Sughro Awal Putra';

export type SughroAwalPutraGradeKey =
  | 'nahwu'
  | 'tauhid'
  | 'bilGhoib'
  | 'binNadzor'
  | 'imla'
  | 'fiqih'
  | 'tajwid'
  | 'tarikh'
  | 'akhlak'
  | 'tartil'
  | 'tajwidBinNadzor';

export interface SughroAwalPutraSpecialGradeRow {
  /** Official NIS from biodata PDF (prevents colliding with Excel typo NIS values). */
  nis: string;
  /** Canonical student name. */
  nama: string;
  /** Normalized name aliases accepted when matching existing records in Sughro Awal Putra. */
  nameAliases: string[];
  scores: Record<SughroAwalPutraGradeKey, number>;
  sakit: number;
  izin: number;
  alpa: number;
  akhlaq: 'A' | 'B' | 'C' | 'D';
  kerajinan: 'A' | 'B' | 'C' | 'D';
  kedisiplinan: 'A' | 'B' | 'C' | 'D';
  kerapihan: 'A' | 'B' | 'C' | 'D';
}

/**
 * Special grade recovery rows extracted from spreadsheet screenshot image_1af52190.png
 * for the 3 Sughro Awal Putra students whose Excel rows failed to import due to NIS/spelling mismatches:
 * - Alvaro Daffa Pradipta: Excel had NIS 786190475 (belongs to Muhammad Uwais Al-Qorny) & "Al Varo Dafa Pradipta"; official NIS is 786190473.
 * - Khoirul Rahman: Excel duplicated NIS 786190485 (belongs to Al Gibran Ghaisan P); official NIS is 786190486.
 * - Al Gibran Ghaisan P: Excel spelled "AL-Gibran Gaisan" & collided on NIS 786190485 with Khoirul Rahman; official NIS is 786190485.
 *
 * Teacher notes (Catatan) are intentionally not overwritten because the spreadsheet column was visually truncated.
 */
export const SUGHRO_AWAL_PUTRA_SPECIAL_GRADES: SughroAwalPutraSpecialGradeRow[] = [
  {
    nis: '786190473',
    nama: 'Alvaro Daffa Pradipta',
    nameAliases: ['alvarodaffapradipta', 'alvarodafapradipta', 'alvarodaffa', 'alvarodafa'],
    scores: {
      nahwu: 64.17,
      tauhid: 80.17,
      bilGhoib: 80,
      binNadzor: 70,
      imla: 20,
      fiqih: 85.84,
      tajwid: 76.5,
      tarikh: 76.5,
      akhlak: 78.17,
      tartil: 65,
      tajwidBinNadzor: 70,
    },
    sakit: 0,
    izin: 0,
    alpa: 11,
    akhlaq: 'B',
    kerajinan: 'B',
    kedisiplinan: 'B',
    kerapihan: 'B',
  },
  {
    nis: '786190486',
    nama: 'Khoirul Rahman',
    nameAliases: ['khoirulrahman'],
    scores: {
      nahwu: 68.33,
      tauhid: 81,
      bilGhoib: 75,
      binNadzor: 85,
      imla: 67,
      fiqih: 88.33,
      tajwid: 69.67,
      tarikh: 67.67,
      akhlak: 69.67,
      tartil: 70,
      tajwidBinNadzor: 70,
    },
    sakit: 0,
    izin: 0,
    alpa: 10,
    akhlaq: 'B',
    kerajinan: 'B',
    kedisiplinan: 'B',
    kerapihan: 'B',
  },
  {
    nis: '786190485',
    nama: 'Al Gibran Ghaisan P',
    nameAliases: ['algibranghaisanp', 'algibranghaisan', 'algibrangaisan', 'algibrangaisanp'],
    scores: {
      nahwu: 60.17,
      tauhid: 81.17,
      bilGhoib: 80,
      binNadzor: 88,
      imla: 35,
      fiqih: 87.5,
      tajwid: 69.5,
      tarikh: 76.17,
      akhlak: 61.17,
      tartil: 90,
      tajwidBinNadzor: 80,
    },
    sakit: 0,
    izin: 0,
    alpa: 13,
    akhlaq: 'B',
    kerajinan: 'B',
    kedisiplinan: 'B',
    kerapihan: 'B',
  },
];

const SUBJECT_SPECS: {
  key: SughroAwalPutraGradeKey;
  label: string;
  category: 'A' | 'B' | 'C';
  aliases: string[];
}[] = [
  { key: 'nahwu', label: 'Nahwu', category: 'A', aliases: ['nahwu'] },
  { key: 'tauhid', label: 'Tauhid', category: 'A', aliases: ['tauhid', 'aqidah', 'akidah'] },
  {
    key: 'bilGhoib',
    label: "Al-Qur'an Bil Ghoib",
    category: 'B',
    aliases: ['alquranbilghoib', 'quranbilghoib', 'bilghoib'],
  },
  {
    key: 'binNadzor',
    label: "Al-Qur'an Bin Nadzor",
    category: 'B',
    aliases: [
      'alquranbinnadzor',
      'alquranbinadzor',
      'quranbinnadzor',
      'quranbinadzor',
      'binnadzor',
      'binadzor',
    ],
  },
  { key: 'imla', label: "Imla'", category: 'C', aliases: ['imla', 'metodeimla'] },
  { key: 'fiqih', label: 'Fiqih', category: 'A', aliases: ['fiqih', 'fikih'] },
  {
    key: 'tajwid',
    label: 'Tajwid',
    category: 'A',
    aliases: ['tajwid', 'tajwidtertulis'],
  },
  { key: 'tarikh', label: 'Tarikh', category: 'A', aliases: ['tarikh', 'tarikhislam'] },
  { key: 'akhlak', label: 'Akhlak', category: 'A', aliases: ['akhlak', 'akhlaq'] },
  { key: 'tartil', label: 'Tartil', category: 'B', aliases: ['tartil', 'tartilulquran'] },
  {
    key: 'tajwidBinNadzor',
    label: 'Tajwid Bin Nadzor',
    category: 'B',
    aliases: ['tajwidbinnadzor', 'tajwidbinadzor', 'tajwidpraktek', 'tajwidpraktik'],
  },
];

function normSubject(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normCompact(raw: string): string {
  return normalizeStudentName(raw).replace(/[^a-z0-9]/g, '');
}

function cleanNis(nis?: string): string {
  return (nis || '').trim().replace(/^0+/, '');
}

function resolveSubjectIds(
  subjects: Subject[],
  classSubjects: ClassSubject[],
): {
  resolved: Partial<Record<SughroAwalPutraGradeKey, number>>;
  missingSubjects: string[];
} {
  const classPool = subjectsForClass(SUGHRO_AWAL_PUTRA_CLASS, subjects, classSubjects);
  const pools = [classPool, subjects];
  const resolved: Partial<Record<SughroAwalPutraGradeKey, number>> = {};
  const missingSubjects: string[] = [];

  for (const spec of SUBJECT_SPECS) {
    let foundId: number | undefined;
    for (const pool of pools) {
      for (const alias of spec.aliases) {
        const hit =
          pool.find(
            (subj) =>
              normSubject(subj.nameId) === alias && subj.category === spec.category,
          ) || pool.find((subj) => normSubject(subj.nameId) === alias);
        if (hit) {
          foundId = Number(hit.id);
          break;
        }
      }
      if (foundId !== undefined) break;
    }
    if (foundId !== undefined) {
      resolved[spec.key] = foundId;
    } else {
      missingSubjects.push(spec.label);
    }
  }

  return { resolved, missingSubjects };
}

export interface SughroAwalPutraSpecialGradesPlan {
  toSave: Student[];
  createCount: number;
  updateCount: number;
  resolvedSubjectIds: Partial<Record<SughroAwalPutraGradeKey, number>>;
  missingSubjects: string[];
}

/**
 * Plans inserting/updating grades, attendance, and personality ratings for
 * Alvaro Daffa Pradipta, Khoirul Rahman, and Al Gibran Ghaisan P in Sughro Awal Putra.
 * Uses official NIS + strict name aliases so it never collides with Muhammad Uwais Al-Qorny
 * (786190475) or El Gibran Ahmad (786190395), and preserves existing biodata, photos, and notes.
 */
export function planSughroAwalPutraSpecialGradesImport(
  existingStudents: Student[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): SughroAwalPutraSpecialGradesPlan {
  const { resolved, missingSubjects } = resolveSubjectIds(subjects, classSubjects);
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const row of SUGHRO_AWAL_PUTRA_SPECIAL_GRADES) {
    const targetNis = cleanNis(row.nis);
    const aliasSet = new Set([normCompact(row.nama), ...row.nameAliases]);

    // Match by official NIS first, then by strict name alias within Sughro Awal Putra.
    const existing =
      activePool.find(
        (s) =>
          s.kelas === SUGHRO_AWAL_PUTRA_CLASS &&
          cleanNis(s.nis) === targetNis,
      ) ||
      activePool.find(
        (s) =>
          s.kelas === SUGHRO_AWAL_PUTRA_CLASS &&
          aliasSet.has(normCompact(s.nama)),
      ) ||
      activePool.find((s) => cleanNis(s.nis) === targetNis);

    if (existing) {
      let changed = false;
      const nextGrades: Record<number, number> = { ...(existing.grades || {}) };

      for (const spec of SUBJECT_SPECS) {
        const subjectId = resolved[spec.key];
        if (subjectId === undefined) continue;
        const val = truncateDecimals(row.scores[spec.key], 2);
        if (nextGrades[subjectId] !== val) {
          nextGrades[subjectId] = val;
          changed = true;
        }
      }

      const merged: Student = { ...existing, grades: nextGrades };

      if (!merged.nis || cleanNis(merged.nis) !== targetNis) {
        merged.nis = row.nis;
        changed = true;
      }
      if ((merged.sakit ?? 0) !== row.sakit) {
        merged.sakit = row.sakit;
        changed = true;
      }
      if ((merged.izin ?? 0) !== row.izin) {
        merged.izin = row.izin;
        changed = true;
      }
      if ((merged.alpa ?? 0) !== row.alpa) {
        merged.alpa = row.alpa;
        changed = true;
      }
      if ((merged.akhlaq || '') !== row.akhlaq) {
        merged.akhlaq = row.akhlaq;
        changed = true;
      }
      if ((merged.kerajinan || '') !== row.kerajinan) {
        merged.kerajinan = row.kerajinan;
        changed = true;
      }
      if ((merged.kedisiplinan || '') !== row.kedisiplinan) {
        merged.kedisiplinan = row.kedisiplinan;
        changed = true;
      }
      if ((merged.kerapihan || '') !== row.kerapihan) {
        merged.kerapihan = row.kerapihan;
        changed = true;
      }

      if (changed) {
        toSave.push(merged);
        updateCount += 1;
      }
    } else {
      const grades: Record<number, number> = {};
      for (const spec of SUBJECT_SPECS) {
        const subjectId = resolved[spec.key];
        if (subjectId === undefined) continue;
        grades[subjectId] = truncateDecimals(row.scores[spec.key], 2);
      }

      toSave.push({
        id: `stud-sap-${row.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: row.nis,
        nama: formatStudentName(row.nama),
        kelas: SUGHRO_AWAL_PUTRA_CLASS,
        gender: 'L',
        semester: term.semester,
        tahunAjaran: term.tahunAjaran,
        sakit: row.sakit,
        izin: row.izin,
        alpa: row.alpa,
        akhlaq: row.akhlaq,
        kerajinan: row.kerajinan,
        kedisiplinan: row.kedisiplinan,
        kerapihan: row.kerapihan,
        catatan: '',
        grades,
        createdBy,
      });
      createCount += 1;
    }
  }

  return {
    toSave,
    createCount,
    updateCount,
    resolvedSubjectIds: resolved,
    missingSubjects,
  };
}
