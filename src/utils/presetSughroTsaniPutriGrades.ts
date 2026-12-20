import { ClassSubject, Student, Subject, SystemSettings } from '../types';
import {
  formatStudentName,
  inTerm,
  normalizeStudentName,
  subjectsForClass,
  truncateDecimals,
} from './academic';

export const SUGHRO_TSANI_PUTRI_CLASS = 'Sughro Tsani Putri';

export type SughroTsaniPutriGradeKey =
  | 'bilGhoib'
  | 'binNadzor'
  | 'imla'
  | 'tajwid'
  | 'nahwu'
  | 'tauhid'
  | 'fiqih'
  | 'risalatulMahid'
  | 'akhlak'
  | 'tartil'
  | 'tajwidBinNadzor';

export interface SughroTsaniPutriGradeRow {
  nis: string;
  nama: string;
  scores: Record<SughroTsaniPutriGradeKey, number>;
  sakit: number;
  izin: number;
  alpa: number;
  akhlaq: 'A' | 'B' | 'C' | 'D';
  kerajinan: 'A' | 'B' | 'C' | 'D';
  kedisiplinan: 'A' | 'B' | 'C' | 'D';
  kerapihan: 'A' | 'B' | 'C' | 'D';
}

/**
 * 37 Sughro Tsani Putri Ganjil 2026/2027 grade rows extracted from spreadsheet screenshot image_58b0adaf.png.
 * Teacher notes (Catatan) are intentionally not overwritten because the spreadsheet column was visually truncated.
 */
export const SUGHRO_TSANI_PUTRI_GRADES_DATA: SughroTsaniPutriGradeRow[] = [
  { nis: '786190281', nama: 'Anis Nabilatul Ulfah', scores: { bilGhoib: 65, binNadzor: 70, imla: 90, tajwid: 62.46, nahwu: 64.13, tauhid: 66.46, fiqih: 66.43, risalatulMahid: 61.79, akhlak: 72.79, tartil: 65, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 63, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190316', nama: 'Aqila Natasya Putri', scores: { bilGhoib: 60, binNadzor: 60, imla: 50, tajwid: 71.37, nahwu: 72.37, tauhid: 70.7, fiqih: 81.87, risalatulMahid: 71.7, akhlak: 71.73, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 31, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190359', nama: 'Artus Aulia Izzatunnisa', scores: { bilGhoib: 85, binNadzor: 70, imla: 65, tajwid: 84.52, nahwu: 82.89, tauhid: 80.85, fiqih: 93.85, risalatulMahid: 75.85, akhlak: 87.18, tartil: 70, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 19, akhlaq: 'A', kerajinan: 'A', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190303', nama: 'Asyifa Zahra', scores: { bilGhoib: 80, binNadzor: 65, imla: 18, tajwid: 67.74, nahwu: 62.74, tauhid: 72.4, fiqih: 76.07, risalatulMahid: 69.4, akhlak: 71.07, tartil: 70, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 31, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'C', kerapihan: 'C' },
  { nis: '786190280', nama: 'Aulia Luna Safira', scores: { bilGhoib: 80, binNadzor: 75, imla: 51, tajwid: 71.54, nahwu: 68.92, tauhid: 74.26, fiqih: 87.92, risalatulMahid: 67.26, akhlak: 78.26, tartil: 75, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 24, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190368', nama: 'Avrel Lia Lestari', scores: { bilGhoib: 80, binNadzor: 75, imla: 27, tajwid: 87.22, nahwu: 77.89, tauhid: 77.22, fiqih: 85.55, risalatulMahid: 68.89, akhlak: 83.22, tartil: 75, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 6, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190289', nama: 'Balqis Okta Maharani', scores: { bilGhoib: 80, binNadzor: 75, imla: 48, tajwid: 71.14, nahwu: 78.81, tauhid: 79.48, fiqih: 91.14, risalatulMahid: 74.81, akhlak: 86.81, tartil: 70, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 7, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190302', nama: 'Carissa Maharani Sodikin', scores: { bilGhoib: 60, binNadzor: 60, imla: 90, tajwid: 68.48, nahwu: 60.14, tauhid: 71.48, fiqih: 83.48, risalatulMahid: 66.48, akhlak: 76.81, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 46, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190321', nama: 'Dewi Nafis Kamila', scores: { bilGhoib: 65, binNadzor: 65, imla: 60, tajwid: 58.09, nahwu: 59.42, tauhid: 68.42, fiqih: 58.42, risalatulMahid: 62.09, akhlak: 62.76, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 58, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'C', kerapihan: 'B' },
  { nis: '786190366', nama: 'Dzakira Alya Azizah', scores: { bilGhoib: 65, binNadzor: 60, imla: 80, tajwid: 59, nahwu: 59, tauhid: 66, fiqih: 82.33, risalatulMahid: 62, akhlak: 62.33, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 66, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190350', nama: 'Faizatu Salma', scores: { bilGhoib: 70, binNadzor: 85, imla: 98, tajwid: 82.89, nahwu: 86.22, tauhid: 85.55, fiqih: 89.55, risalatulMahid: 80.89, akhlak: 86.22, tartil: 85, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 6, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190335', nama: 'Hadyaretno Budi Pangestu', scores: { bilGhoib: 70, binNadzor: 85, imla: 97, tajwid: 94, nahwu: 88.66, tauhid: 86, fiqih: 93.66, risalatulMahid: 86.33, akhlak: 90.33, tartil: 85, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 18, akhlaq: 'A', kerajinan: 'A', kedisiplinan: 'A', kerapihan: 'B' },
  { nis: '786190336', nama: "Hasanatus Sa'diyah", scores: { bilGhoib: 80, binNadzor: 87, imla: 100, tajwid: 92.13, nahwu: 86.46, tauhid: 88.46, fiqih: 94.79, risalatulMahid: 84.66, akhlak: 91.13, tartil: 75, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 4, akhlaq: 'A', kerajinan: 'A', kedisiplinan: 'A', kerapihan: 'A' },
  { nis: '786190315', nama: 'Inka Khoirunnisa', scores: { bilGhoib: 70, binNadzor: 80, imla: 90, tajwid: 65.69, nahwu: 80.26, tauhid: 81.26, fiqih: 83.59, risalatulMahid: 65.26, akhlak: 81.92, tartil: 75, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 41, akhlaq: 'C', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190382', nama: 'Lusi Jayanti', scores: { bilGhoib: 75, binNadzor: 80, imla: 33, tajwid: 74.31, nahwu: 83.64, tauhid: 83.64, fiqih: 85.98, risalatulMahid: 71.98, akhlak: 79.31, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 35, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190334', nama: 'Marsha Sheira', scores: { bilGhoib: 65, binNadzor: 60, imla: 65, tajwid: 78.33, nahwu: 66.66, tauhid: 69, fiqih: 76.33, risalatulMahid: 70.33, akhlak: 72.66, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 26, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190383', nama: 'Masna Aniskurlillah', scores: { bilGhoib: 75, binNadzor: 85, imla: 95, tajwid: 81.85, nahwu: 83.52, tauhid: 83.52, fiqih: 89.52, risalatulMahid: 82.18, akhlak: 86.85, tartil: 85, tajwidBinNadzor: 85 }, sakit: 0, izin: 0, alpa: 66, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190276', nama: 'Mei Zahra Auriska', scores: { bilGhoib: 70, binNadzor: 70, imla: 20, tajwid: 64.42, nahwu: 71.09, tauhid: 76.09, fiqih: 77.42, risalatulMahid: 72.09, akhlak: 77.76, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 34, akhlaq: 'C', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190371', nama: 'Meisya Amalia Putri', scores: { bilGhoib: 85, binNadzor: 75, imla: 20, tajwid: 74.85, nahwu: 67.18, tauhid: 80.52, fiqih: 83.85, risalatulMahid: 70.85, akhlak: 74.18, tartil: 70, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 42, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190338', nama: 'Meisya Jihan Lolyta', scores: { bilGhoib: 75, binNadzor: 70, imla: 80, tajwid: 71.42, nahwu: 66.42, tauhid: 74.04, fiqih: 86.09, risalatulMahid: 68.09, akhlak: 73.09, tartil: 70, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 51, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'C' },
  { nis: '786190278', nama: 'Nadia Putri Alhusna', scores: { bilGhoib: 75, binNadzor: 80, imla: 88, tajwid: 79.37, nahwu: 80.37, tauhid: 80.7, fiqih: 88.72, risalatulMahid: 75.03, akhlak: 82.03, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 19, akhlaq: 'C', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'C' },
  { nis: '786190274', nama: 'Nafisah Aura Zahra Wijaya', scores: { bilGhoib: 80, binNadzor: 85, imla: 94, tajwid: 74.55, nahwu: 76.22, tauhid: 82.89, fiqih: 84.55, risalatulMahid: 71.22, akhlak: 77.55, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 6, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190369', nama: 'Nafisah Zakiyah', scores: { bilGhoib: 70, binNadzor: 70, imla: 62, tajwid: 66, nahwu: 75.66, tauhid: 69.66, fiqih: 81.33, risalatulMahid: 66.66, akhlak: 69, tartil: 75, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 36, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'C' },
  { nis: '786190298', nama: 'Nasywa Rafidatul Barroq', scores: { bilGhoib: 70, binNadzor: 80, imla: 96, tajwid: 78.87, nahwu: 77.22, tauhid: 70.2, fiqih: 87.2, risalatulMahid: 72.53, akhlak: 85.53, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 16, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'A' },
  { nis: '786190364', nama: 'Naura Azkia Safitri', scores: { bilGhoib: 80, binNadzor: 85, imla: 100, tajwid: 83.59, nahwu: 81.92, tauhid: 85.26, fiqih: 91.92, risalatulMahid: 71.92, akhlak: 85.26, tartil: 83, tajwidBinNadzor: 86 }, sakit: 0, izin: 0, alpa: 22, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190384', nama: 'Nayla Kanza Adiba', scores: { bilGhoib: 85, binNadzor: 80, imla: 92, tajwid: 69.07, nahwu: 79.07, tauhid: 81.74, fiqih: 85.75, risalatulMahid: 71.74, akhlak: 78.74, tartil: 75, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 15, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190356', nama: 'Novi Rahmawati', scores: { bilGhoib: 85, binNadzor: 70, imla: 95, tajwid: 85.27, nahwu: 82.94, tauhid: 82.27, fiqih: 90.27, risalatulMahid: 74.94, akhlak: 79.94, tartil: 70, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 47, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'A', kerapihan: 'A' },
  { nis: '786190370', nama: 'Nur Aini Zalsabila', scores: { bilGhoib: 80, binNadzor: 80, imla: 95, tajwid: 69.98, nahwu: 69.98, tauhid: 78.31, fiqih: 91.64, risalatulMahid: 68.31, akhlak: 81.64, tartil: 75, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 24, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190297', nama: 'Nuzila Fadilatul Alya', scores: { bilGhoib: 75, binNadzor: 75, imla: 98, tajwid: 82.22, nahwu: 85.55, tauhid: 86.88, fiqih: 92.22, risalatulMahid: 82.22, akhlak: 87.22, tartil: 70, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 15, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190349', nama: 'Saqilah Qonita Putri', scores: { bilGhoib: 75, binNadzor: 75, imla: 50, tajwid: 73.55, nahwu: 70.22, tauhid: 75.55, fiqih: 90.22, risalatulMahid: 61.22, akhlak: 70.22, tartil: 70, tajwidBinNadzor: 70 }, sakit: 0, izin: 0, alpa: 49, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'C' },
  { nis: '786190275', nama: 'Syakila Azhiemah Nazwa', scores: { bilGhoib: 75, binNadzor: 70, imla: 80, tajwid: 73, nahwu: 67.77, tauhid: 71.11, fiqih: 88.44, risalatulMahid: 67.44, akhlak: 76.11, tartil: 75, tajwidBinNadzor: 65 }, sakit: 0, izin: 0, alpa: 32, akhlaq: 'B', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190309', nama: 'Talitha Alvita', scores: { bilGhoib: 65, binNadzor: 60, imla: 23, tajwid: 71.4, nahwu: 77.74, tauhid: 82.74, fiqih: 86.07, risalatulMahid: 80.4, akhlak: 81.07, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 10, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190273', nama: 'Viola Natasya', scores: { bilGhoib: 60, binNadzor: 75, imla: 17, tajwid: 63.33, nahwu: 61.66, tauhid: 68, fiqih: 65.33, risalatulMahid: 63, akhlak: 66.64, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 51, akhlaq: 'C', kerajinan: 'C', kedisiplinan: 'B', kerapihan: 'C' },
  { nis: '786190387', nama: 'Almira Belfa Khofya AR', scores: { bilGhoib: 75, binNadzor: 80, imla: 90, tajwid: 83.67, nahwu: 82.84, tauhid: 81.89, fiqih: 89.55, risalatulMahid: 77.22, akhlak: 80.89, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 75, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190277', nama: 'Akhsinlie Najla Maulida', scores: { bilGhoib: 80, binNadzor: 80, imla: 98, tajwid: 82.79, nahwu: 84.46, tauhid: 78.46, fiqih: 93.79, risalatulMahid: 76.46, akhlak: 86.13, tartil: 80, tajwidBinNadzor: 80 }, sakit: 0, izin: 0, alpa: 8, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'A' },
  { nis: '786190347', nama: 'Duana Dinda Erinda', scores: { bilGhoib: 80, binNadzor: 85, imla: 97, tajwid: 90.18, nahwu: 84.28, tauhid: 78.52, fiqih: 94.18, risalatulMahid: 73.75, akhlak: 82.52, tartil: 70, tajwidBinNadzor: 75 }, sakit: 0, izin: 0, alpa: 11, akhlaq: 'B', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
  { nis: '786190296', nama: 'Mirani Aprilia', scores: { bilGhoib: 75, binNadzor: 60, imla: 20, tajwid: 79.7, nahwu: 78.03, tauhid: 80.7, fiqih: 91.37, risalatulMahid: 78.03, akhlak: 83.03, tartil: 60, tajwidBinNadzor: 60 }, sakit: 0, izin: 0, alpa: 29, akhlaq: 'A', kerajinan: 'B', kedisiplinan: 'B', kerapihan: 'B' },
];

const SUBJECT_SPECS: {
  key: SughroTsaniPutriGradeKey;
  label: string;
  nameAr: string;
  category: 'A' | 'B' | 'C';
  aliases: string[];
}[] = [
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
    key: 'imla',
    label: "Imla'",
    nameAr: 'إملاء',
    category: 'C',
    aliases: ['imla', 'metodeimla'],
  },
  {
    key: 'tajwid',
    label: 'Tajwid',
    nameAr: 'هداية الصبيان',
    category: 'A',
    aliases: ['tajwid', 'tajwidtertulis'],
  },
  {
    key: 'nahwu',
    label: 'Nahwu',
    nameAr: 'الجرومية',
    category: 'A',
    aliases: ['nahwu'],
  },
  {
    key: 'tauhid',
    label: 'Tauhid',
    nameAr: 'عقيدة العوام',
    category: 'A',
    aliases: ['tauhid', 'aqidah', 'akidah'],
  },
  {
    key: 'fiqih',
    label: 'Fiqih',
    nameAr: 'المبادئ الفقهية',
    category: 'A',
    aliases: ['fiqih', 'fikih'],
  },
  {
    key: 'risalatulMahid',
    label: 'Risalatul Mahid',
    nameAr: 'رِسَالَةُ الْمَحِيْضِ',
    category: 'A',
    aliases: ['risalatulmahid', 'risalatulmahidh', 'risalatul'],
  },
  {
    key: 'akhlak',
    label: 'Akhlak',
    nameAr: 'ألا لا',
    category: 'A',
    aliases: ['akhlak', 'akhlaq'],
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
];

function normSubject(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanNis(nis?: string): string {
  return (nis || '').trim().replace(/^0+/, '');
}

export interface SughroTsaniPutriGradesPlan {
  toSave: Student[];
  createCount: number;
  updateCount: number;
  resolvedSubjectIds: Record<SughroTsaniPutriGradeKey, number>;
  subjectsToCreate: Subject[];
  mappingsToAdd: number[];
  tarikhIdsToRemove: number[];
  missingSubjects: string[];
}

function resolveSughroTsaniPutriSubjects(
  subjects: Subject[],
  classSubjects: ClassSubject[],
): {
  resolvedSubjectIds: Record<SughroTsaniPutriGradeKey, number>;
  subjectsToCreate: Subject[];
  mappingsToAdd: number[];
  tarikhIdsToRemove: number[];
  missingSubjects: string[];
} {
  const classPool = subjectsForClass(SUGHRO_TSANI_PUTRI_CLASS, subjects, classSubjects);
  const pools = [classPool, subjects];
  const resolvedSubjectIds = {} as Record<SughroTsaniPutriGradeKey, number>;
  const subjectsToCreate: Subject[] = [];
  const mappingsToAdd: number[] = [];
  const missingSubjects: string[] = [];

  const existingMappedIds = new Set(
    classSubjects
      .filter((cs) => cs.kelas === SUGHRO_TSANI_PUTRI_CLASS)
      .map((cs) => Number(cs.subjectId)),
  );
  let nextId = Math.max(12, ...subjects.map((s) => Number(s.id) || 0)) + 1;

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

  // Remove Tarikh mapping from Sughro Tsani Putri (replaced by Risalatul Mahid)
  const tarikhIdsToRemove = classSubjects
    .filter((cs) => cs.kelas === SUGHRO_TSANI_PUTRI_CLASS)
    .map((cs) => Number(cs.subjectId))
    .filter((subjectId) => {
      const subj = subjects.find((s) => Number(s.id) === subjectId);
      if (!subj) return false;
      const n = normSubject(subj.nameId);
      return n === 'tarikh' || n === 'tarikhislam';
    });

  return {
    resolvedSubjectIds,
    subjectsToCreate,
    mappingsToAdd,
    tarikhIdsToRemove,
    missingSubjects,
  };
}

/**
 * Plans ensuring all 11 Sughro Tsani Putri subjects (including Risalatul Mahid in place of Tarikh)
 * exist and are mapped to Sughro Tsani Putri, then importing grades, attendance, and personality
 * ratings for all 37 students without overwriting existing biodata, photos, or notes.
 */
export function planSughroTsaniPutriGradesImport(
  existingStudents: Student[],
  subjects: Subject[],
  classSubjects: ClassSubject[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): SughroTsaniPutriGradesPlan {
  const {
    resolvedSubjectIds,
    subjectsToCreate,
    mappingsToAdd,
    tarikhIdsToRemove,
    missingSubjects,
  } = resolveSughroTsaniPutriSubjects(subjects, classSubjects);

  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const row of SUGHRO_TSANI_PUTRI_GRADES_DATA) {
    const targetNis = cleanNis(row.nis);
    const targetNormName = normalizeStudentName(row.nama);
    const existing = activePool.find((s) => {
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return (
        s.kelas === SUGHRO_TSANI_PUTRI_CLASS &&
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
        id: `stud-stp-${row.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: row.nis,
        nama: formatStudentName(row.nama),
        kelas: SUGHRO_TSANI_PUTRI_CLASS,
        gender: 'P',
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
    resolvedSubjectIds,
    subjectsToCreate,
    mappingsToAdd,
    tarikhIdsToRemove,
    missingSubjects,
  };
}
