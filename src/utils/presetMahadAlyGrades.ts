import { ClassSubject, Student, Subject, SystemSettings } from '../types';
import {
  formatStudentName,
  inTerm,
  normalizeStudentName,
  subjectsForClass,
  truncateDecimals,
} from './academic';
import { MAHAD_ALY_CLASS } from './presetMahadAly';

export type MahadAlyGradeKey =
  | 'bilGhoib'
  | 'binNadzor'
  | 'imla'
  | 'aqidah'
  | 'hadist'
  | 'fiqih'
  | 'tartil'
  | 'tajwidBinNadzor';

export interface MahadAlyGradeRow {
  nis: string;
  nama: string;
  scores: Record<MahadAlyGradeKey, number>;
  sakit: number;
  izin: number;
  alpa: number;
  akhlaq: 'A' | 'B' | 'C' | 'D';
  kerajinan: 'A' | 'B' | 'C' | 'D';
  kedisiplinan: 'A' | 'B' | 'C' | 'D';
  kerapihan: 'A' | 'B' | 'C' | 'D';
  catatan: string;
}

const DEFAULT_CATATAN =
  'Perkembangan belajarmu tergolong baik dan stabil. Dengan sedikit keberanian untuk bertanya atau berpendapat di kelas, hasilnya bisa jauh lebih optimal.';

/**
 * 33 Ma'had Aly Ganjil 2026/2027 grade rows extracted from spreadsheet screenshot image_f8444ce2.png.
 */
export const MAHAD_ALY_GRADES_DATA: MahadAlyGradeRow[] = [
  { nis: '786190381', nama: 'Afifah Khoirunnisa', scores: { bilGhoib: 70, binNadzor: 85, imla: 75, aqidah: 77.75, hadist: 73.67, fiqih: 71, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 76, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190386', nama: 'Aisyah Faiza Zain', scores: { bilGhoib: 60, binNadzor: 80, imla: 75, aqidah: 82.85, hadist: 76.85, fiqih: 78.85, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 98, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190047', nama: 'Yusuf Hanif', scores: { bilGhoib: 65, binNadzor: 84, imla: 60, aqidah: 82.67, hadist: 74.33, fiqih: 76, tartil: 80, tajwidBinNadzor: 76 }, sakit: 0, izin: 0, alpa: 4, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190415', nama: 'Khansa Rihhadatul A.', scores: { bilGhoib: 70, binNadzor: 85, imla: 65, aqidah: 89.76, hadist: 82.76, fiqih: 84.76, tartil: 85, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 48, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190198', nama: "Ailla Mir'atul Hayya", scores: { bilGhoib: 70, binNadzor: 80, imla: 70, aqidah: 87.24, hadist: 73.91, fiqih: 73.91, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 38, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190172', nama: 'Ahmad Lutfi Mustofa', scores: { bilGhoib: 80, binNadzor: 75, imla: 65, aqidah: 82.67, hadist: 76, fiqih: 76, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 5, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190106', nama: 'Almadesta Azelia', scores: { bilGhoib: 80, binNadzor: 78, imla: 80, aqidah: 90.94, hadist: 78.61, fiqih: 82.61, tartil: 78, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 33, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190099', nama: 'Anisatur Rahma', scores: { bilGhoib: 80, binNadzor: 80, imla: 60, aqidah: 85.2, hadist: 78.54, fiqih: 71.87, tartil: 75, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 42, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190267', nama: 'Anjali Nabilatussolihah', scores: { bilGhoib: 90, binNadzor: 70, imla: 70, aqidah: 86.89, hadist: 79.56, fiqih: 73.56, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 46, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190215', nama: 'Asma Luthfia Nafis', scores: { bilGhoib: 80, binNadzor: 80, imla: 70, aqidah: 81.83, hadist: 71.83, fiqih: 76.5, tartil: 80, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 66, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190245', nama: 'Az-Zahra Ramadhani', scores: { bilGhoib: 70, binNadzor: 80, imla: 70, aqidah: 80.41, hadist: 73.07, fiqih: 71.41, tartil: 80, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 88, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190528', nama: 'Namiyatur Rahmah', scores: { bilGhoib: 85, binNadzor: 85, imla: 75, aqidah: 85, hadist: 82.33, fiqih: 82.67, tartil: 80, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 21, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190388', nama: 'Okta Fitriani', scores: { bilGhoib: 63.7, binNadzor: 80, imla: 65, aqidah: 87.41, hadist: 82.74, fiqih: 83.41, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 36, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190263', nama: 'Faqih Muhammad Salmi', scores: { bilGhoib: 90, binNadzor: 90, imla: 60, aqidah: 81.67, hadist: 75, fiqih: 75, tartil: 90, tajwidBinNadzor: 90 }, sakit: 0, izin: 0, alpa: 0, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190264', nama: 'Faridatul Umami', scores: { bilGhoib: 65.5, binNadzor: 85, imla: 75, aqidah: 82.03, hadist: 75.28, fiqih: 75.28, tartil: 80, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 64, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190251', nama: 'Fatimah Salsabila', scores: { bilGhoib: 71.5, binNadzor: 85, imla: 70, aqidah: 88.05, hadist: 85.63, fiqih: 80.96, tartil: 85, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 28, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190094', nama: 'Fia Ausina Haqqi', scores: { bilGhoib: 68.7, binNadzor: 80, imla: 60, aqidah: 83.7, hadist: 77.7, fiqih: 72.04, tartil: 75, tajwidBinNadzor: 73 }, sakit: 0, izin: 0, alpa: 42, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190063', nama: 'Fiqa Debby Ariyanti', scores: { bilGhoib: 64.7, binNadzor: 80, imla: 70, aqidah: 84.63, hadist: 81.96, fiqih: 84.63, tartil: 80, tajwidBinNadzor: 76 }, sakit: 0, izin: 0, alpa: 28, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190101', nama: 'Fiqya Angelia', scores: { bilGhoib: 74, binNadzor: 80, imla: 80, aqidah: 89.81, hadist: 87.48, fiqih: 86.48, tartil: 80, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 7, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190080', nama: 'Ganjar Saifur Rohman', scores: { bilGhoib: 60, binNadzor: 80, imla: 60, aqidah: 80.17, hadist: 73.5, fiqih: 73.5, tartil: 79, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 34, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190260', nama: 'Kabtya Dinata', scores: { bilGhoib: 85, binNadzor: 80, imla: 85, aqidah: 89.49, hadist: 87.07, fiqih: 86.07, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 9, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190104', nama: 'Khofifa', scores: { bilGhoib: 73.7, binNadzor: 85, imla: 80, aqidah: 91.91, hadist: 83.91, fiqih: 80.24, tartil: 85, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 18, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190529', nama: 'Jufia Armadita', scores: { bilGhoib: 75, binNadzor: 78, imla: 60, aqidah: 84.42, hadist: 83.33, fiqih: 72.67, tartil: 78, tajwidBinNadzor: 78 }, sakit: 0, izin: 0, alpa: 14, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190248', nama: 'Mutia Anjani', scores: { bilGhoib: 65, binNadzor: 65, imla: 75, aqidah: 87.04, hadist: 85.37, fiqih: 84.7, tartil: 65, tajwidBinNadzor: 65 }, sakit: 0, izin: 0, alpa: 19, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190055', nama: 'Nayla Nur Hikama', scores: { bilGhoib: 64, binNadzor: 80, imla: 65, aqidah: 90.84, hadist: 86.43, fiqih: 77.43, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 36, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190236', nama: 'Nazla Fahira', scores: { bilGhoib: 70, binNadzor: 65, imla: 70, aqidah: 82.99, hadist: 80.07, fiqih: 83.41, tartil: 65, tajwidBinNadzor: 65 }, sakit: 0, izin: 0, alpa: 33, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190098', nama: 'Nova Liana Putri', scores: { bilGhoib: 68.2, binNadzor: 80, imla: 70, aqidah: 84.59, hadist: 78.93, fiqih: 74.59, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 51, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190253', nama: 'Ria Istiani', scores: { bilGhoib: 75, binNadzor: 70, imla: 70, aqidah: 84.94, hadist: 80.61, fiqih: 86.61, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 24, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190122', nama: 'Shakila Nur Fadhilah', scores: { bilGhoib: 68, binNadzor: 65, imla: 60, aqidah: 87.28, hadist: 75.61, fiqih: 75.61, tartil: 65, tajwidBinNadzor: 65 }, sakit: 0, izin: 0, alpa: 40, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190246', nama: 'Sifa Aulia', scores: { bilGhoib: 87, binNadzor: 68, imla: 60, aqidah: 86.37, hadist: 79.37, fiqih: 75.7, tartil: 65, tajwidBinNadzor: 65 }, sakit: 0, izin: 0, alpa: 4, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190191', nama: 'Syifa Fauziah Putri', scores: { bilGhoib: 80, binNadzor: 80, imla: 70, aqidah: 82.41, hadist: 84.07, fiqih: 82.41, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 14, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190086', nama: 'Tanzali Al-Isna', scores: { bilGhoib: 70.7, binNadzor: 80, imla: 65, aqidah: 88.84, hadist: 84.26, fiqih: 78.59, tartil: 80, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 19, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
  { nis: '786190093', nama: 'Zidna Kafaafan Kholida', scores: { bilGhoib: 60, binNadzor: 75, imla: 60, aqidah: 83.38, hadist: 71.3, fiqih: 69.96, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 97, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'A', catatan: DEFAULT_CATATAN },
];

const SUBJECT_SPECS: {
  key: MahadAlyGradeKey;
  label: string;
  nameAr: string;
  category: 'A' | 'B' | 'C';
  aliases: string[];
}[] = [
  {
    key: 'aqidah',
    label: 'Aqidah',
    nameAr: 'العقيدة',
    category: 'A',
    aliases: ['aqidah', 'akidah'],
  },
  {
    key: 'hadist',
    label: 'Hadist',
    nameAr: 'الحديث',
    category: 'A',
    aliases: ['hadist', 'hadits', 'hadis'],
  },
  {
    key: 'fiqih',
    label: 'Fiqih',
    nameAr: 'الفقه',
    category: 'A',
    aliases: ['fiqih', 'fikih'],
  },
  {
    key: 'bilGhoib',
    label: "Al-Qur'an Bil Ghoib",
    nameAr: 'القرآن بالغيب',
    category: 'B',
    aliases: ['alquranbilghoib', 'quranbilghoib', 'bilghoib'],
  },
  {
    key: 'binNadzor',
    label: "Al-Qur'an Bin Nadzor",
    nameAr: 'القرآن بالنظر',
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
  {
    key: 'tartil',
    label: 'Tartil',
    nameAr: 'ترتيل القرآن',
    category: 'B',
    aliases: ['tartil', 'tartilulquran'],
  },
  {
    key: 'tajwidBinNadzor',
    label: 'Tajwid Bin Nadzor',
    nameAr: 'التجويد بالنظر',
    category: 'B',
    aliases: ['tajwidbinnadzor', 'tajwidbinadzor', 'tajwidpraktek', 'tajwidpraktik'],
  },
  {
    key: 'imla',
    label: "Imla'",
    nameAr: 'إملاء',
    category: 'C',
    aliases: ['imla', 'metodeimla'],
  },
];

function normSubject(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanNis(nis?: string): string {
  return (nis || '').trim().replace(/^0+/, '');
}

export interface MahadAlyGradesPlan {
  toSave: Student[];
  createCount: number;
  updateCount: number;
  resolvedSubjectIds: Record<MahadAlyGradeKey, number>;
  subjectsToCreate: Subject[];
  mappingsToAdd: number[];
  missingSubjects: string[];
}

function resolveMahadAlySubjects(
  subjects: Subject[],
  classSubjects: ClassSubject[],
): {
  resolvedSubjectIds: Record<MahadAlyGradeKey, number>;
  subjectsToCreate: Subject[];
  mappingsToAdd: number[];
  missingSubjects: string[];
} {
  const classPool = subjectsForClass(MAHAD_ALY_CLASS, subjects, classSubjects);
  const pools = [classPool, subjects];
  const resolvedSubjectIds = {} as Record<MahadAlyGradeKey, number>;
  const subjectsToCreate: Subject[] = [];
  const mappingsToAdd: number[] = [];
  const missingSubjects: string[] = [];

  const existingMappedIds = new Set(
    classSubjects
      .filter((cs) => cs.kelas === MAHAD_ALY_CLASS)
      .map((cs) => Number(cs.subjectId)),
  );
  let nextId = Math.max(12, ...subjects.map((s) => Number(s.id) || 0)) + 1;

  for (const spec of SUBJECT_SPECS) {
    let foundId: number | undefined;
    for (const pool of pools) {
      for (const alias of spec.aliases) {
        const hit = pool.find((subj) => normSubject(subj.nameId) === alias);
        if (hit) {
          foundId = Number(hit.id);
          break;
        }
      }
      if (foundId !== undefined) break;
    }
    if (foundId === undefined) {
      const created: Subject = {
        id: nextId,
        nameId: spec.label,
        nameAr: spec.nameAr,
        kkm: 70,
        category: spec.category,
      };
      nextId += 1;
      foundId = created.id;
      subjectsToCreate.push(created);
      missingSubjects.push(spec.label);
    }
    resolvedSubjectIds[spec.key] = foundId;
    if (!existingMappedIds.has(foundId)) {
      mappingsToAdd.push(foundId);
    }
  }

  return { resolvedSubjectIds, subjectsToCreate, mappingsToAdd, missingSubjects };
}

/**
 * Plans ensuring the 8 Ma'had Aly subjects exist and are mapped to Ma'had Aly, then
 * importing grades, attendance, personality ratings, and teacher notes into the active
 * academic term without overwriting existing biodata or photos.
 */
export function planMahadAlyGradesImport(
  existingStudents: Student[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): MahadAlyGradesPlan {
  const {
    resolvedSubjectIds,
    subjectsToCreate,
    mappingsToAdd,
    missingSubjects,
  } = resolveMahadAlySubjects(subjects, classSubjects);
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const row of MAHAD_ALY_GRADES_DATA) {
    const targetNis = cleanNis(row.nis);
    const targetNormName = normalizeStudentName(row.nama);
    const existing = activePool.find((s) => {
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return (
        s.kelas === MAHAD_ALY_CLASS &&
        normalizeStudentName(s.nama) === targetNormName
      );
    });

    if (existing) {
      let changed = false;
      const nextGrades: Record<number, number> = { ...(existing.grades || {}) };
      for (const spec of SUBJECT_SPECS) {
        const subjectId = resolvedSubjectIds[spec.key];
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
      if ((merged.catatan || '') !== row.catatan) {
        merged.catatan = row.catatan;
        changed = true;
      }

      if (changed) {
        toSave.push(merged);
        updateCount += 1;
      }
    } else {
      const grades: Record<number, number> = {};
      for (const spec of SUBJECT_SPECS) {
        const subjectId = resolvedSubjectIds[spec.key];
        grades[subjectId] = truncateDecimals(row.scores[spec.key], 2);
      }

      toSave.push({
        id: `stud-ma-${row.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: row.nis,
        nama: formatStudentName(row.nama),
        kelas: MAHAD_ALY_CLASS,
        semester: term.semester,
        tahunAjaran: term.tahunAjaran,
        sakit: row.sakit,
        izin: row.izin,
        alpa: row.alpa,
        akhlaq: row.akhlaq,
        kerajinan: row.kerajinan,
        kedisiplinan: row.kedisiplinan,
        kerapihan: row.kerapihan,
        catatan: row.catatan,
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
    resolvedSubjectIds,
    subjectsToCreate,
    mappingsToAdd,
    missingSubjects,
  };
}
