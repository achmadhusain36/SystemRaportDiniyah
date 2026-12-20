import { Student, SystemSettings } from '../types';
import { formatStudentName, inTerm, normalizeStudentName } from './academic';
import type { PresetImportPlan, PresetStudentBiodata } from './presetSughroAwalPutra';

export const SUGHRO_AWAL_PUTRI_CLASS = 'Sughro Awal Putri';

/**
 * 41 female students extracted from Cover_dan_Biodata_Santri_Sughro_Awal_Putri (82 pages).
 * Notes on source PDF:
 * - Kayyisa Elma Mazea (p.1–2) and Alika Tusabila (p.19–20) both list NIS 786190408; matching and IDs
 *   disambiguate duplicate NIS entries by student name so neither overwrites the other.
 * - Futhia Azzahra (p.6) date typo "!9 September 2013" normalized to 2013-09-19.
 * - Al-Hisya Maula Zidni (p.8) date typo "3o Desember 2014" normalized to 2014-12-30.
 * - Eva Rohmatillah (p.58) agama typo "Pringsewu" normalized to "Islam".
 */
export const SUGHRO_AWAL_PUTRI_BIODATA: PresetStudentBiodata[] = [
  { nis: '786190408', nama: 'Kayyisa Elma Mazea', tempatLahir: 'Pujodadi', tanggalLahir: '2014-03-24', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Ambarawa, Pringsewu', namaAyah: 'Yusuf Setiawan', namaIbu: 'Umi Kholifah', pekerjaanAyah: 'Satpol PP', pekerjaanIbu: 'Guru' },
  { nis: '786190401', nama: 'Azkiya Qotrun Nada', tempatLahir: 'Sukoharjo', tanggalLahir: '2014-03-24', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pubian, Lampung Tengah', namaAyah: 'Ridwan Umar', namaIbu: 'Andy Risma Aprillia', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190433', nama: 'Futhia Azzahra', tempatLahir: 'Kalirejo', tanggalLahir: '2013-09-19', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Kalirejo, Lampung Tengah', namaAyah: 'Agus Suranto', namaIbu: 'Desti Mastiana', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190501', nama: 'Al-Hisya Maula Zidni', tempatLahir: 'Pringsewu', tanggalLahir: '2014-12-30', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Kedondong, Pesawaran', namaAyah: 'Syarifudin', namaIbu: 'Lisani Dewi', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190478', nama: 'Nasywa Aqila Al-Maira', tempatLahir: 'Pringsewu', tanggalLahir: '2013-12-07', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Gadingrejo, Pringsewu', namaAyah: 'Sumarno', namaIbu: 'Rumiyah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190409', nama: 'Mahira Rafifatur Rifda', tempatLahir: 'Pringsewu', tanggalLahir: '2013-12-16', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Adiluwih, Pringsewu', namaAyah: 'Tohir', namaIbu: 'Miftahul Jannah', pekerjaanAyah: 'PNS', pekerjaanIbu: 'PNS' },
  { nis: '786190448', nama: 'Vania Araminta', tempatLahir: 'Napal', tanggalLahir: '2014-10-10', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Bulok, Tanggamus', namaAyah: 'Agus Aprizal', namaIbu: 'Mei Ambar', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190512', nama: 'Sekar Putri Nabila', tempatLahir: 'Pringsewu', tanggalLahir: '2014-03-13', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Podomoro, Pringsewu', namaAyah: 'Sutriman', namaIbu: 'Purwanti', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190439', nama: 'Azalia Fathiyaturrohmah', tempatLahir: 'Air Naningan', tanggalLahir: '2014-03-20', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Air Naningan, Tanggamus', namaAyah: 'Mahfudin', namaIbu: 'Saudah', pekerjaanAyah: 'Perawat', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190408', nama: 'Alika Tusabila', tempatLahir: 'Pandansari', tanggalLahir: '2014-01-20', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Sukoharjo, Pringsewu', namaAyah: 'Yudi Kristiono', namaIbu: 'Dedeh Sunengsih', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190480', nama: "Ratu Roudhotul Jannah Su'aibi", tempatLahir: 'Bandar Lampung', tanggalLahir: '2014-03-05', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Bulok, Tanggamus', namaAyah: "Ahmad Su'aibi", namaIbu: 'Nur Hafidzoh', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190403', nama: 'Afiqa Afdilla', tempatLahir: 'Tekad', tanggalLahir: '2014-03-02', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Air Naningan, Tanggamus', namaAyah: 'Agus Triawan', namaIbu: 'Sundari Agustin', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Guru' },
  { nis: '786190438', nama: 'Azka Sakila Mutawaliyah', tempatLahir: 'Suka Agung', tanggalLahir: '2014-03-20', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Bulok, Tanggamus', namaAyah: 'Acung Muzakykhoir', namaIbu: 'Siti Juhairiah', pekerjaanAyah: 'Guru', pekerjaanIbu: 'Guru' },
  { nis: '786190441', nama: 'Selvi Ayunda Riyanti', tempatLahir: 'Tanggamus', tanggalLahir: '2014-09-07', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Kota Agung, Tanggamus', namaAyah: 'Goris Wariso', namaIbu: 'Pur Gianti', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190396', nama: 'Hanie Putri Qaila', tempatLahir: 'Way Harong', tanggalLahir: '2014-08-17', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Kedondong, Pesawaran', namaAyah: 'Subayri', namaIbu: 'Mardalena', pekerjaanAyah: 'Guru', pekerjaanIbu: 'Wirausaha' },
  { nis: '786190521', nama: 'Dewi Rastiana Sari', tempatLahir: 'Kacamarga', tanggalLahir: '2013-11-05', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Kacamarga, Tanggamus', namaAyah: 'Selamet Budiman', namaIbu: 'Poniati', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Petani' },
  { nis: '786190270', nama: 'Khoirun Nisa', tempatLahir: 'Pringsewu', tanggalLahir: '2013-09-18', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pajarisuk, Pringsewu', namaAyah: 'Nur Zaman', namaIbu: 'Tri Susilowati', pekerjaanAyah: 'Guru', pekerjaanIbu: 'Dosen' },
  { nis: '786190467', nama: "Ranu Rahma Khori'ah", tempatLahir: 'Pringsewu', tanggalLahir: '2014-07-29', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pajaresuk, Pringsewu', namaAyah: 'Rakim', namaIbu: 'Asmainah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190527', nama: 'Thalita Nasehatun Hikmah', tempatLahir: 'Kacamarga', tanggalLahir: '2014-03-05', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Cukuh Balak, Tanggamus', namaAyah: 'Tukiran', namaIbu: 'Nurlaila', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190394', nama: 'Mudrika Nabila Hasan', tempatLahir: 'Tanjung Serayan', tanggalLahir: '2013-01-31', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Limau, Tanggamus', namaAyah: 'Najam Hasan', namaIbu: 'Jumirah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190506', nama: 'Jihan Talita Ulfa', tempatLahir: 'Pringsewu', tanggalLahir: '2014-02-07', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pringsewu Selatan', namaAyah: 'Gunari', namaIbu: 'Siti Khuzaimatul Masruroh', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190511', nama: 'Sofia Qurrotu Aini', tempatLahir: 'Tanjung Anom', tanggalLahir: '2014-07-07', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Ambarawa, Pringsewu', namaAyah: 'Asrori', namaIbu: 'Supriatin', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190436', nama: 'Tsuraya Rizanti Nurtaqiyya', tempatLahir: 'Pringsewu', tanggalLahir: '2014-05-16', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Pagelaran, Pringsewu', namaAyah: 'Herizon', namaIbu: 'Indriyanti', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Guru' },
  { nis: '786190437', nama: 'Nilam Ayu Azizah', tempatLahir: 'Batam', tanggalLahir: '2013-04-14', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Trikora Poncokresno, Negri Katon', namaAyah: 'Jumadi', namaIbu: 'Titik Tri Dewi Rahayu', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190455', nama: 'Nurisa Al Zahra', tempatLahir: 'Krui', tanggalLahir: '2014-04-14', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Gading Rejo, Pringsewu', namaAyah: 'Bennur', namaIbu: 'Rosa Aprilia', pekerjaanAyah: 'Kantoran', pekerjaanIbu: 'Kantoran' },
  { nis: '786190503', nama: 'Nuriffa Ulwiyyah Mukarromah Ar Rohmah', tempatLahir: 'Bangun Rejo', tanggalLahir: '2014-03-26', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Bangun Rejo, Lampung Tengah', namaAyah: 'Saiful Anwar', namaIbu: 'Nur Yanti', pekerjaanAyah: 'Guru', pekerjaanIbu: 'Guru' },
  { nis: '786190479', nama: 'Arsya Qinan Denisya', tempatLahir: 'Sidomulyo', tanggalLahir: '2013-06-18', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Rowo Rejo, Pringsewu', namaAyah: 'Dita Pramayogi', namaIbu: 'Anisa Tiara Fani', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190424', nama: 'Azkia Pramudita Faiza', tempatLahir: 'Bandar Lampung', tanggalLahir: '2014-03-14', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Teluk Betung Barat', namaAyah: 'Sudirman', namaIbu: 'Tria Novitasari', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190520', nama: 'Eva Rohmatillah', tempatLahir: 'Pringsewu', tanggalLahir: '2013-09-12', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '5', alamat: 'Sidodadi Pardasuka, Pringsewu', namaAyah: 'Ahmad Sayfudin Al-Mahbub', namaIbu: 'Umi Kaltsum', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190399', nama: 'Shofia Zhofiroh Bilqis', tempatLahir: 'Gisting', tanggalLahir: '2014-03-31', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Gisting, Tanggamus', namaAyah: 'Andi M. Rosyid', namaIbu: 'Inayati', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190397', nama: 'Mufidatul Alimah', tempatLahir: 'Gisting', tanggalLahir: '2014-06-29', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Gisting, Tanggamus', namaAyah: 'Ibnu Abbas', namaIbu: 'Siswati', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Guru' },
  { nis: '786190398', nama: 'Bilqies Ainun Azizah', tempatLahir: 'Gisting', tanggalLahir: '2014-02-27', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Gisting, Tanggamus', namaAyah: 'Sujarwo', namaIbu: 'Nur Aisyah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190429', nama: 'Elvi Nihayatus Salmalina', tempatLahir: 'Tegal Arum', tanggalLahir: '2013-09-29', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Padang Cermin, Pesawaran', namaAyah: 'Darmawan', namaIbu: 'Mastin Rodiana', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190435', nama: 'Najwa Khoirin Nisa', tempatLahir: 'Pringsewu', tanggalLahir: '2014-05-25', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Limau, Tanggamus', namaAyah: 'Khoirudin', namaIbu: 'Fatimah Azzahra', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190458', nama: 'Anasyah Shofa', tempatLahir: 'Talang Padang', tanggalLahir: '2011-06-22', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pulau Panggung, Tanggamus', namaAyah: 'Ahmad Piri Anto', namaIbu: 'Anisah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190524', nama: 'Nadia Zulfatun Nihaya', tempatLahir: 'Banjarsari', tanggalLahir: '2018-01-08', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Bengkulu', namaAyah: 'Somondoyo', namaIbu: 'Nur Jannah', pekerjaanAyah: 'Buruh', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190168', nama: 'Najwa Nafisatul Mardiyah', tempatLahir: 'Sri Rahayu', tanggalLahir: '2014-05-12', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Banyumas, Pringsewu', namaAyah: 'Ahmad Fatoni', namaIbu: 'Yani Putri Oktarin', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Wirausaha' },
  { nis: '786190426', nama: 'Talita Alessia Sakhi', tempatLahir: 'Ambarawa', tanggalLahir: '2014-06-03', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Padang Cermin, Pesawaran', namaAyah: 'Dwi Agus Winarno', namaIbu: 'Gilang Sugesti', pekerjaanAyah: 'TNI AL', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190507', nama: 'Salsabila Putri Setianingsih', tempatLahir: 'Srikuncoro', tanggalLahir: '2013-10-18', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Kaur, Bengkulu', namaAyah: 'Setiawan Tea', namaIbu: 'Heni Wahyuningsih', pekerjaanAyah: 'Wirausaha', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190434', nama: 'Azline Aesyiella Makhfuro', tempatLahir: 'Pringsewu', tanggalLahir: '2013-05-16', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Kresnomulyo Selatan, Pringsewu', namaAyah: 'Edi Santoso', namaIbu: 'Umi Salamah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
  { nis: '786190414', nama: 'Keyla Salsabila', tempatLahir: 'Panjang', tanggalLahir: '2013-10-24', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '4', alamat: 'Katibung, Lampung Selatan', namaAyah: 'Pungut', namaIbu: 'Siti Fatimah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Ibu Rumah Tangga' },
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

function slugName(nama: string): string {
  return normalizeStudentName(nama).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const DUPLICATE_NIS_IN_PRESET = (() => {
  const counts = new Map<string, number>();
  for (const item of SUGHRO_AWAL_PUTRI_BIODATA) {
    const k = cleanNis(item.nis);
    if (k) counts.set(k, (counts.get(k) || 0) + 1);
  }
  return new Set(
    Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([nis]) => nis),
  );
})();

/**
 * Plans inserting new students or updating missing/outdated biodata for
 * Sughro Awal Putri in the active academic term without overwriting grades.
 * Entries sharing a duplicated NIS inside the PDF (786190408) are matched
 * and keyed by name so both students stay distinct.
 */
export function planSughroAwalPutriImport(
  existingStudents: Student[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): PresetImportPlan {
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const item of SUGHRO_AWAL_PUTRI_BIODATA) {
    const formattedName = formatStudentName(item.nama);
    const targetNis = cleanNis(item.nis);
    const targetNormName = normalizeStudentName(formattedName);
    const isDuplicateNis = DUPLICATE_NIS_IN_PRESET.has(targetNis);

    const existing = activePool.find((s) => {
      const sameClassAndName =
        s.kelas === SUGHRO_AWAL_PUTRI_CLASS &&
        normalizeStudentName(s.nama) === targetNormName;
      if (isDuplicateNis) {
        return sameClassAndName;
      }
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return sameClassAndName;
    });

    if (existing) {
      let changed = false;
      const merged: Student = { ...existing };
      if (!merged.nis || (!isDuplicateNis && cleanNis(merged.nis) !== targetNis)) {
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
      const yearDigits = term.tahunAjaran.replace(/[^0-9]/g, '');
      const id = isDuplicateNis
        ? `stud-saputri-${item.nis}-${slugName(formattedName)}-${yearDigits}-${term.semester}`
        : `stud-saputri-${item.nis}-${yearDigits}-${term.semester}`;
      toSave.push({
        id,
        nis: item.nis,
        nama: formattedName,
        kelas: SUGHRO_AWAL_PUTRI_CLASS,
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
