import { Student, SystemSettings } from '../types';
import { formatStudentName, inTerm, normalizeStudentName } from './academic';
import type { PresetImportPlan, PresetStudentBiodata } from './presetSughroAwalPutra';

export interface MahadAlyPresetBiodata extends PresetStudentBiodata {
  noHpOrangTua?: string;
}

export const MAHAD_ALY_CLASS = "Ma'had Aly";

/**
 * 4 new Ma'had Aly students extracted from pages 1–8 of DATA_BARU_MAHAD_ALY_bc407e96.pdf.
 * - Namiyatur Rahma uses full biodata NIS 786190528 (p.4); cover p.3 truncated the last digit (78619052).
 * - Pages 9–100 of that PDF are 46 existing Sughro Awal Putra (male) students and are intentionally excluded.
 */
export const MAHAD_ALY_NEW_BIODATA: MahadAlyPresetBiodata[] = [
  {
    nis: '786190529',
    nama: 'Jufia Armadita',
    tempatLahir: 'Tugu Papak',
    tanggalLahir: '2008-09-05',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    alamat: 'Kampung Baru, Pematang Sawah, Tanggamus',
    namaAyah: 'Joni Efendi',
    pekerjaanIbu: 'IRT',
    noHpOrangTua: '085279718622',
  },
  {
    nis: '786190528',
    nama: 'Namiyatur Rahma',
    tempatLahir: 'Pringsewu',
    tanggalLahir: '2003-08-15',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    alamat: 'Batu Raja, Betung, Pematang Sawah, Tanggamus',
    namaAyah: 'Ahmad Rofiq',
    pekerjaanIbu: 'IRT',
    noHpOrangTua: '085923970448',
  },
  {
    nis: '786190415',
    nama: 'Khansa Rihhadatul Aisy',
    tempatLahir: 'Lugusari',
    tanggalLahir: '2008-03-19',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    alamat: 'Lugusari, Pagelaran, Pringsewu',
    namaAyah: 'Winanto',
    namaIbu: 'Diah Safitri',
    pekerjaanAyah: 'Buruh',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190386',
    nama: 'Aisyah Faiza Zain',
    tempatLahir: 'Bogor',
    tanggalLahir: '2007-04-28',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Gunung Haji, Pubian, Lampung Tengah',
    namaAyah: 'Mustaqiem Marzuki',
    namaIbu: 'Siti Munawaroh',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'Wiraswasta',
  },
];

const BIODATA_KEYS: (keyof MahadAlyPresetBiodata)[] = [
  'tempatLahir',
  'tanggalLahir',
  'agama',
  'statusKeluarga',
  'anakKe',
  'alamat',
  'namaAyah',
  'namaIbu',
  'pekerjaanAyah',
  'pekerjaanIbu',
  'noHpOrangTua',
];

function cleanNis(nis?: string): string {
  return (nis || '').trim().replace(/^0+/, '');
}

/**
 * Plans inserting the 4 new Ma'had Aly students or updating missing/outdated biodata
 * in the active academic term without overwriting grades.
 */
export function planMahadAlyImport(
  existingStudents: Student[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): PresetImportPlan {
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const item of MAHAD_ALY_NEW_BIODATA) {
    const formattedName = formatStudentName(item.nama);
    const targetNis = cleanNis(item.nis);
    const targetNormName = normalizeStudentName(formattedName);

    const existing = activePool.find((s) => {
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return (
        s.kelas === MAHAD_ALY_CLASS &&
        normalizeStudentName(s.nama) === targetNormName
      );
    });

    if (existing) {
      let changed = false;
      const merged: Student = { ...existing };
      if (!merged.nis || cleanNis(merged.nis) !== targetNis) {
        merged.nis = item.nis;
        changed = true;
      }
      if (merged.gender !== 'P') {
        merged.gender = 'P';
        changed = true;
      }
      for (const key of BIODATA_KEYS) {
        const val = item[key];
        if (val !== undefined && (merged[key as keyof Student] || '') !== val) {
          (merged as unknown as Record<string, string | undefined>)[key] = val;
          changed = true;
        }
      }
      if (changed) {
        toSave.push(merged);
        updateCount += 1;
      }
    } else {
      toSave.push({
        id: `stud-ma-${item.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: item.nis,
        nama: formattedName,
        kelas: MAHAD_ALY_CLASS,
        semester: term.semester,
        tahunAjaran: term.tahunAjaran,
        gender: 'P',
        tempatLahir: item.tempatLahir,
        tanggalLahir: item.tanggalLahir,
        agama: item.agama,
        statusKeluarga: item.statusKeluarga,
        anakKe: item.anakKe,
        alamat: item.alamat,
        namaAyah: item.namaAyah,
        namaIbu: item.namaIbu,
        pekerjaanAyah: item.pekerjaanAyah,
        pekerjaanIbu: item.pekerjaanIbu,
        noHpOrangTua: item.noHpOrangTua,
        sakit: 0,
        izin: 0,
        alpa: 0,
        catatan: '',
        grades: {},
        createdBy,
      });
      createCount += 1;
    }
  }

  return { toSave, createCount, updateCount };
}
