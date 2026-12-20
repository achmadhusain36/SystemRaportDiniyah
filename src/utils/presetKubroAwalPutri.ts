import { Student, SystemSettings } from '../types';
import { formatStudentName, inTerm, normalizeStudentName } from './academic';
import type { PresetImportPlan, PresetStudentBiodata } from './presetSughroAwalPutra';

export const KUBRO_AWAL_PUTRI_CLASS = 'Kubro Awal Putri';

/**
 * 14 Kubro Awal Putri students extracted from the user-provided spreadsheet screenshot (image_74bbc24a.png).
 * - Leading "M." in parent name M.Rofiq is expanded to Muhammad Rofiq per naming preference.
 */
export const KUBRO_AWAL_PUTRI_NEW_BIODATA: PresetStudentBiodata[] = [
  {
    nis: '786190430',
    nama: 'Adelia Aileenisa',
    tempatLahir: 'Bandar Lampung',
    tanggalLahir: '2010-11-07',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Kota Agung, Tanggamus',
    namaAyah: 'Madnasir',
    namaIbu: 'Yuliana',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'PNS',
  },
  {
    nis: '786190440',
    nama: 'Aldila Karunia Putri',
    tempatLahir: 'Tanggerang',
    tanggalLahir: '2011-03-08',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Gunung Terang, Tanggamus',
    namaAyah: 'Djoko Priatin',
    namaIbu: 'Khoiriyah',
    pekerjaanAyah: 'Wirausaha',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190525',
    nama: 'Alfirana Sackia H.',
    tempatLahir: 'Kelahang',
    tanggalLahir: '2011-06-09',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '5',
    alamat: 'Madaraya, Pagelaran',
    namaAyah: 'Muhidin',
    namaIbu: 'Sarmunah',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190509',
    nama: 'Alya Nafisatur Rosida',
    tempatLahir: 'Sukamulya',
    tanggalLahir: '2010-04-02',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '3',
    alamat: 'Sinar Baru',
    namaAyah: 'Dimyati',
    namaIbu: 'Siti Mutiyah',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'Petani',
  },
  {
    nis: '786190464',
    nama: 'Aura Zahra',
    tempatLahir: 'Pringsewu',
    tanggalLahir: '2011-03-04',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Podorejo, Pringsewu',
    namaAyah: 'Mukhlisin',
    namaIbu: 'Sumarni',
    pekerjaanAyah: 'Wiraswasta',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190519',
    nama: 'Cahaya Qurratul Aini',
    tempatLahir: 'Pringsewu',
    tanggalLahir: '2011-10-31',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Margakaya, Pringsewu',
    namaAyah: 'Mudzakkir',
    namaIbu: 'Kuwat Suyanti',
    pekerjaanAyah: 'Wiraswasta',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190460',
    nama: 'Chintya Aprilliya Bella',
    tempatLahir: 'Giri Tunggal',
    tanggalLahir: '2011-04-25',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Sumber Bandung, Pagelaran',
    namaAyah: 'Solehan',
    namaIbu: 'Eti Suryati',
    pekerjaanAyah: 'Wirausaha',
    pekerjaanIbu: 'Wirausaha',
  },
  {
    nis: '786190504',
    nama: 'Fitka Roudlatul Huda',
    tempatLahir: 'Pringsewu',
    tanggalLahir: '2011-01-02',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '3',
    alamat: 'Sumber Bandung, Pagelaran',
    namaAyah: 'Basori',
    namaIbu: 'Siti Aisah',
    pekerjaanAyah: 'Guru',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190470',
    nama: 'Ice Lestari',
    tempatLahir: 'Sinar Banten',
    tanggalLahir: '2011-09-29',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Ulu Belu, Tanggamus',
    namaAyah: 'Jono',
    namaIbu: 'Waginah',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190510',
    nama: 'Annisa Aulya',
    tempatLahir: 'Jambi',
    tanggalLahir: '2011-07-20',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Suka Mulya, Pringsewu',
    namaAyah: 'Agus Sofyan',
    namaIbu: 'Erna Puspita',
    pekerjaanAyah: 'Wiraswasta',
    pekerjaanIbu: 'Wiraswasta',
  },
  {
    nis: '786190471',
    nama: 'Nabila Fikma Huwaida',
    tempatLahir: 'Way Harong',
    tanggalLahir: '2010-12-19',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Sidorejo, Wayharong, Pesawaran',
    namaAyah: 'Muhammad Rofiq',
    namaIbu: 'Ema Septiana',
    pekerjaanAyah: 'BUMN',
    pekerjaanIbu: 'Guru',
  },
  {
    nis: '786190418',
    nama: 'Nadia Husna',
    tempatLahir: 'Tanggamus',
    tanggalLahir: '2011-04-27',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '1',
    alamat: 'Banyu Urip, Wonosobo, Tanggamus',
    namaAyah: 'Syamsir',
    namaIbu: 'Suharti',
    pekerjaanAyah: 'Petani',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190417',
    nama: 'Nisa Ulfadilah',
    tempatLahir: 'Damarsari',
    tanggalLahir: '2011-03-14',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '3',
    alamat: 'Damarsari, Way Khilau, Pesawaran',
    namaAyah: 'Nur Zaman',
    namaIbu: 'Amnah',
    pekerjaanAyah: 'Buruh',
    pekerjaanIbu: 'IRT',
  },
  {
    nis: '786190410',
    nama: 'Reisya Najma Huwaida',
    tempatLahir: 'Ambarawa',
    tanggalLahir: '2010-10-15',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: '2',
    alamat: 'Ambarawa, Pringsewu',
    namaAyah: 'Arwani',
    namaIbu: 'Kusminah',
    pekerjaanAyah: 'Wiraswasta',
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
 * Plans inserting the 14 Kubro Awal Putri students or updating missing/outdated
 * biodata in the active academic term without overwriting grades.
 */
export function planKubroAwalPutriImport(
  existingStudents: Student[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): PresetImportPlan {
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const item of KUBRO_AWAL_PUTRI_NEW_BIODATA) {
    const formattedName = formatStudentName(item.nama);
    const targetNis = cleanNis(item.nis);
    const targetNormName = normalizeStudentName(formattedName);

    const existing = activePool.find((s) => {
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return (
        s.kelas === KUBRO_AWAL_PUTRI_CLASS &&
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
        id: `stud-kapu-${item.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: item.nis,
        nama: formattedName,
        kelas: KUBRO_AWAL_PUTRI_CLASS,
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
