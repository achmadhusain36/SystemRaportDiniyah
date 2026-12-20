import { Student, SystemSettings } from '../types';
import { formatStudentName, inTerm, normalizeStudentName } from './academic';
import type { PresetImportPlan, PresetStudentBiodata } from './presetSughroAwalPutra';

export const KUBRO_AWAL_PUTRA_CLASS = 'Kubro Awal Putra';

/**
 * 9 additional Kubro Awal Putra students extracted from the user-provided spreadsheet screenshot.
 */
export const KUBRO_AWAL_PUTRA_NEW_BIODATA: PresetStudentBiodata[] = [
  {
    nis: '786190075',
    nama: 'Muhammad Rakha Suryaputra',
    tempatLahir: 'Tanjung Senang',
    tanggalLahir: '2012-06-12',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Tanjung Senang, Bandar Lampung',
    namaAyah: 'Girry Suryadi',
    namaIbu: 'Sri Murdiyani',
    pekerjaanAyah: 'Buruh',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190079',
    nama: 'Faiq Husain Annafi',
    tempatLahir: 'Ullubelu',
    tanggalLahir: '2012-09-17',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '3',
    alamat: 'Ullubelu, Tanggamus',
    namaAyah: 'Rusdiyanto',
    namaIbu: 'Sumiati',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190058',
    nama: 'Dhevan Rizqi Dharmawan',
    tempatLahir: 'Kalirejo',
    tanggalLahir: '2011-12-21',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '4',
    alamat: 'Kalirejo, Lampung Tengah',
    namaAyah: 'Maridin',
    namaIbu: 'Mustikawati',
    pekerjaanAyah: 'Wirausaha',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190502',
    nama: 'Argha Fahreza Putra',
    tempatLahir: 'Poncokresno',
    tanggalLahir: '2010-03-23',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Negeri Katon, Pesawaran',
    namaAyah: 'Suyanto',
    namaIbu: 'Umi Mawarti',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190465',
    nama: 'Muhammad Fatikhul Amin',
    tempatLahir: 'Sidoharjo',
    tanggalLahir: '2011-04-29',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Natar, Lampung Selatan',
    namaAyah: 'Juli Irawan',
    namaIbu: 'Ani Sukesih',
    pekerjaanAyah: 'Buruh',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190390',
    nama: 'Khildan Asyafiqi',
    tempatLahir: 'Sukamulya',
    tanggalLahir: '2011-05-19',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Sukoharjo, Pringsewu',
    namaAyah: 'Muhammad Yasin',
    namaIbu: 'Indah Kurniasih',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190421',
    nama: 'Keane Abimanyu',
    tempatLahir: 'Bandar Jaya',
    tanggalLahir: '2011-02-14',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Bumi Ratu Nuban, Lampung Tengah',
    namaAyah: 'Kiki Madya Maretha',
    namaIbu: 'Dian Prestiana',
    pekerjaanAyah: 'Buruh',
    pekerjaanIbu: 'Pedagang',
  },
  {
    nis: '786190487',
    nama: 'Affan Abdul Rahman',
    tempatLahir: 'Bandar Lampung',
    tanggalLahir: '2010-10-10',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Way Halim, Bandar Lampung',
    namaAyah: 'Hariyanto',
    namaIbu: 'Aisyah',
    pekerjaanAyah: 'Wiraswasta',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190523',
    nama: 'Aldi Alfansyah',
    tempatLahir: 'Mada Jaya',
    tanggalLahir: '2012-05-07',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '3',
    alamat: 'Way Khilau, Pesawaran',
    namaAyah: 'Rusdali',
    namaIbu: 'Birroh',
    pekerjaanAyah: 'Swasta',
    pekerjaanIbu: 'IRT',
  },
];

const BIODATA_KEYS: (keyof PresetStudentBiodata)[] = [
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
];

function cleanNis(nis?: string): string {
  return (nis || '').trim().replace(/^0+/, '');
}

/**
 * Plans inserting the 9 additional Kubro Awal Putra students or updating missing/outdated
 * biodata in the active academic term without overwriting grades.
 */
export function planKubroAwalPutraImport(
  existingStudents: Student[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): PresetImportPlan {
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const item of KUBRO_AWAL_PUTRA_NEW_BIODATA) {
    const formattedName = formatStudentName(item.nama);
    const targetNis = cleanNis(item.nis);
    const targetNormName = normalizeStudentName(formattedName);

    const existing = activePool.find((s) => {
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return (
        s.kelas === KUBRO_AWAL_PUTRA_CLASS &&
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
      if (merged.gender !== 'L') {
        merged.gender = 'L';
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
        id: `stud-kap-${item.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: item.nis,
        nama: formattedName,
        kelas: KUBRO_AWAL_PUTRA_CLASS,
        semester: term.semester,
        tahunAjaran: term.tahunAjaran,
        gender: 'L',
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
