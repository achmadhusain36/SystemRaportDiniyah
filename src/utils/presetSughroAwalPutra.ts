import { Student, SystemSettings } from '../types';
import { formatStudentName, inTerm, normalizeStudentName } from './academic';

export interface PresetStudentBiodata {
  nis: string;
  nama: string;
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  agama: string;
  statusKeluarga: string;
  anakKe?: string;
  alamat: string;
  namaAyah?: string;
  namaIbu?: string;
  pekerjaanAyah?: string;
  pekerjaanIbu?: string;
}

export const SUGHRO_AWAL_PUTRA_CLASS = 'Sughro Awal Putra';

/**
 * 49 unique students extracted from DATA_BIODATA_SUGHRO_AWAL_PUTRA_FIXX (100 pages).
 * - Rifqi Ardiansyah (786190446) appeared twice (p.3–4 & p.97–98); the later entry (p.97–98) is kept.
 * - Novan Hansen Defansyah uses cover NIS 786190416 (p.67) because p.68 duplicated Khoirul Rahman's 786190486.
 */
export const SUGHRO_AWAL_PUTRA_BIODATA: PresetStudentBiodata[] = [
  { nis: '786190407', nama: 'Rofiq Al Nizar', tempatLahir: 'Suoh', tanggalLahir: '2013-07-01', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Suoh, Lampung Barat', namaAyah: 'Supomo', namaIbu: 'Srijayatun', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190446', nama: 'Rifqi Ardiansyah', tempatLahir: 'Pesisir Barat', tanggalLahir: '2014-05-09', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Krui, Pesisir Barat, Suka Rame', namaAyah: 'Sumarno', namaIbu: 'Fatma Hera', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190475', nama: 'Muhammad Uwais Al-Qorny', tempatLahir: 'Kali Rejo', tanggalLahir: '2013-08-03', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Sendang Agung, Lampung Tengah', namaAyah: 'Ilham Kholiq', namaIbu: 'Dara Humaera', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Bidan' },
  { nis: '786190456', nama: 'Faqih Al-Amin', tempatLahir: 'Sidomukti 2', tanggalLahir: '2014-06-24', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Limau, Tanggamus', namaAyah: 'Jumirin', namaIbu: 'Nur Anita', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190463', nama: 'Zidan Aidil Rosyid', tempatLahir: 'Pringsewu', tanggalLahir: '2012-03-10', agama: 'Islam', statusKeluarga: 'Anak Kandung', alamat: 'Krui, Pesisir Barat, Suka Rame', namaAyah: 'Ahmat Suteai', namaIbu: 'Yuli Setio Ningsih' },
  { nis: '786190449', nama: 'Ferli Fernanda', tempatLahir: 'Air Kubang', tanggalLahir: '2013-02-19', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Air Kubang, Tanggamus', namaAyah: 'Nur Kholis', namaIbu: 'Dewi Fitriyani', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190518', nama: 'Riski Pratama', tempatLahir: 'Rowo Rejo', tanggalLahir: '2014-03-03', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Rowo Rejo, Lampung Barat', namaAyah: 'Ocim', namaIbu: 'Imah', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190462', nama: 'Ahmad Al-Fariza', tempatLahir: 'Pandan Surat', tanggalLahir: '2014-02-22', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pandan Sari, Sukoharjo, Pringsewu', namaAyah: 'Juni Linarni', namaIbu: 'Riya Susadi', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190466', nama: 'Jazib Parsa Danish', tempatLahir: 'Gumukmas', tanggalLahir: '2013-12-30', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Gumukmas, Pagelaran, Pringsewu', namaAyah: 'Rosadi', namaIbu: 'Endang Setiawati', pekerjaanAyah: 'Guru', pekerjaanIbu: 'IRT' },
  { nis: '786190469', nama: 'Al Fahreza Hs', tempatLahir: 'Pulau Panggung', tanggalLahir: '2013-05-28', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Tanggamus, Pulau Panggung, Air Bakoman', namaAyah: 'Bambang Isro Sukiswo', namaIbu: 'Hadiyana', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190411', nama: 'Hafiz Aziz Al-Ghani', tempatLahir: 'Gunung Rejo', tanggalLahir: '2013-11-08', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Limau Antar Brak, Tanggamus', namaAyah: 'Suyono', namaIbu: 'Ela Astuti', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190412', nama: 'Zidan Al-Aqso', tempatLahir: 'Sinarwaya', tanggalLahir: '2014-05-22', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '4', alamat: 'Sinarwaya, Adiluwih, Pringsewu', namaAyah: 'Ikhwansya', namaIbu: 'Erlida Wati', pekerjaanAyah: 'Guru', pekerjaanIbu: 'IRT' },
  { nis: '786190483', nama: 'Aswan Faisal', tempatLahir: 'Sukoharjo 2', tanggalLahir: '2013-09-12', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Sukoharjo, Pandan Sari Selatan, Pringsewu', namaAyah: 'Pujiyanto', namaIbu: 'Raminah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190477', nama: 'Nizam Al Fadil', tempatLahir: 'Balai Rejo', tanggalLahir: '2013-10-27', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Pringkumpul, Pringsewu', namaAyah: 'Tohari Hari', namaIbu: 'Eka Riswati', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190432', nama: 'Zaidan Rizki Juniansyah', tempatLahir: 'Sukaraja', tanggalLahir: '2013-06-23', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Sukaraja, Semaka, Tanggamus', namaAyah: 'Suntoyo', namaIbu: 'Winarni', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190491', nama: 'Taufiq Rohmat Hidayat', tempatLahir: 'Binakasa', tanggalLahir: '2013-09-07', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Mesuji Makmur, Ogan Komering, Sumatera Selatan', namaAyah: 'Rudiono', namaIbu: 'Alm Royati' },
  { nis: '786190423', nama: 'Ibnun Azidni Al Denias', tempatLahir: 'Blitarrejo', tanggalLahir: '2014-04-20', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Gading Rejo, Pringsewu', namaAyah: 'Bambang Sumitro', namaIbu: 'Putri Antika', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190425', nama: 'Zaki Pratama', tempatLahir: 'Wai Rratai', tanggalLahir: '2012-07-11', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Tugu Sari, Halangan Ratu, Negri Katon, Pesawaran', namaAyah: 'Riadi', namaIbu: 'Sutini', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190482', nama: 'Muhammad Hibban Al Fatih', tempatLahir: 'Purwodadi', tanggalLahir: '2014-03-18', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Gisting, Purwodadi, Tanggamus', namaAyah: 'Ahmad Lani', namaIbu: 'Anita Wati', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Guru' },
  { nis: '786190473', nama: 'Alvaro Daffa Pradipta', tempatLahir: 'Sukoharjo 3', tanggalLahir: '2014-03-26', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Sukoharjo 3', namaAyah: 'Budi Sesiawan', namaIbu: 'Reni Wulandari', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190427', nama: 'Muhammad Arya Hansa', tempatLahir: 'Tanggamus', tanggalLahir: '2013-11-24', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pulau Panggung, Muara 2, Tanggamus', namaAyah: 'Sukohandarto', namaIbu: 'Khoirunnisa', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Guru' },
  { nis: '786190526', nama: 'Azfar Hugo Pratama', tempatLahir: 'Sidomukti', tanggalLahir: '2013-09-04', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Kota Bumi', namaAyah: 'Agustino', namaIbu: 'Nuraini Trie Padma', pekerjaanAyah: 'RT', pekerjaanIbu: 'IRT' },
  { nis: '786190461', nama: 'Rafael Aditia Kusuma', tempatLahir: 'Air Kubang', tanggalLahir: '2013-06-06', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Air Kubang, Air Naningan, Tanggamus', namaAyah: 'Herli Kerisdianto', namaIbu: 'Sri Ratna Ningsih', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190392', nama: 'Rafael Daniuz Pratama', tempatLahir: 'Palembang', tanggalLahir: '2012-10-10', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Palembang, Banyuasin, Tungkal Ilir', namaAyah: 'Eko Julianto', namaIbu: 'Dwi Susilo Wati', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Wiraswasta' },
  { nis: '786190393', nama: 'Rio Septian Hilham', tempatLahir: 'Simpang', tanggalLahir: '2013-09-23', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Kelumbayan Barat, Tanggamus', namaAyah: 'Hendra Kurniawan', namaIbu: 'Maysaroh', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190391', nama: 'Reihan Harist Daifullah', tempatLahir: 'Wonosobo', tanggalLahir: '2014-09-27', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Wonosobo, Banjarsari, Tanggamus', namaAyah: 'Ruslan Efendi', namaIbu: 'Sulami', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190405', nama: 'Al Dafa Septian Pramana', tempatLahir: 'Air Kubang', tanggalLahir: '2012-09-06', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Air Kubang, Air Naningan, Tanggamus', namaAyah: 'Asep Saiful Afandi', namaIbu: 'Susi Susanti', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190474', nama: 'Sinatria Alwi Fathur Rizky', tempatLahir: 'Warga Mulyo', tanggalLahir: '2014-02-10', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Warga Mulyo, Pardasuka', namaAyah: 'Tomi Firmansyah', namaIbu: 'Nur Janah', pekerjaanAyah: 'Buruh', pekerjaanIbu: 'Guru' },
  { nis: '786190488', nama: 'Nauval Adeva', tempatLahir: 'Pringsewu', tanggalLahir: '2014-05-13', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Pringsewu', namaAyah: 'Juli Purwanto', namaIbu: 'Sri Handayani', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190485', nama: 'Al Gibran Ghaisan P', tempatLahir: 'Sukanegara', tanggalLahir: '2013-06-12', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Krui, Pesisir Barat', namaAyah: 'Jalaludin', namaIbu: 'Eli Aprilina', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Guru' },
  { nis: '786190395', nama: 'El Gibran Ahmad', tempatLahir: 'Limau', tanggalLahir: '2014-04-13', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Limau, Tanggamus', namaAyah: 'Pudin', namaIbu: 'Lina', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190404', nama: 'Muhammad Alfin Mudzaki', tempatLahir: 'Pujo Dadi', tanggalLahir: '2014-01-15', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Ambarawa', namaAyah: 'Kiswanto', namaIbu: 'Ulfa Mulyana', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Guru' },
  { nis: '786190472', nama: 'Muhammad Irham Mufid', tempatLahir: 'Margoyoso', tanggalLahir: '2013-10-02', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Argopeni', namaAyah: 'Tarmudi', namaIbu: 'Duwi Saputri', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190416', nama: 'Novan Hansen Defansyah', tempatLahir: 'Pariyaman', tanggalLahir: '2013-11-19', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Limau, Tanggamus', namaAyah: 'David', namaIbu: 'Sifa', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190450', nama: 'Fikri Aji Pratama', tempatLahir: 'Banjar Agung', tanggalLahir: '2014-03-07', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Banjar Agung', namaAyah: 'Herlan', namaIbu: 'Heni Susi', pekerjaanAyah: 'Petani', pekerjaanIbu: 'Guru' },
  { nis: '786190513', nama: 'Habibi Wildan Albana', tempatLahir: 'Pringsewu', tanggalLahir: '2013-11-29', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Tanjung Sari, Pagelaran, Pringsewu', namaAyah: 'Ahmad Imam Gozali', namaIbu: 'Indah Permita Sari', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190481', nama: 'Muhammad Husain Al Hurr', tempatLahir: 'Bandar Lampung', tanggalLahir: '2014-04-10', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '4', alamat: 'Perumahan Nusantara Permai', namaAyah: 'Dadang Sumarno', namaIbu: 'Sutri Nur Yani', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190500', nama: 'Iqbal Athoillah', tempatLahir: 'Semaka', tanggalLahir: '2013-06-29', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Semaka, Sudimoro, Tanggamus', namaAyah: 'Ika Sundawah', namaIbu: 'Irma Yanti', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190452', nama: 'Ahmad Fawwas Setiawan', tempatLahir: 'Suka Ratu', tanggalLahir: '2013-08-21', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Binjai Wangi, Pugung, Tanggamus', namaAyah: 'Amron Setiawan', namaIbu: 'Harpena', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190413', nama: 'Muhammad Nouval Asyidiq', tempatLahir: 'Wonosobo', tanggalLahir: '2014-05-09', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Wonosobo, Soponyono, Tanggamus', namaAyah: 'Aris Sudibyo', namaIbu: 'Yuli Andeta', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'IRT' },
  { nis: '786190516', nama: 'Sholahudin Al Ayuby', tempatLahir: 'Bumi Mekar Jaya', tanggalLahir: '2013-08-09', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Bumi Mekar Jaya, Pondok Sugih', namaIbu: 'Suharti', pekerjaanIbu: 'Wirausaha' },
  { nis: '786190444', nama: 'Muhammad Nurul Ramdani', tempatLahir: 'Bulok', tanggalLahir: '2013-08-05', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Bulok, Gunung Terang, Tanggamus', namaAyah: 'Roni Husin', namaIbu: 'Nur Jannah', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190486', nama: 'Khoirul Rahman', tempatLahir: 'Wonosobo, Way Liwo', tanggalLahir: '2014-12-14', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Wonosobo, Way Liwo, Tanggamus', namaAyah: 'Basari', namaIbu: 'Siti', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190420', nama: 'Reza Tira Arta Negara', tempatLahir: 'Wonosobo', tanggalLahir: '2012-05-12', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Wonosobo, Tanggamus', namaAyah: 'Agus Pujianto', namaIbu: 'Sulastri', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190459', nama: 'Nafis Izzulhaq', tempatLahir: 'Parda Suka Selatan', tanggalLahir: '2014-05-22', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '3', alamat: 'Pardasuka Selatan', namaAyah: 'Saf Yaumi', namaIbu: 'Cici Sukarsih', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
  { nis: '786190489', nama: 'Muhammad Farhan Akhyar', tempatLahir: 'Pringadi', tanggalLahir: '2013-11-16', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Pringadi', namaAyah: 'Alm Fajar', namaIbu: 'Suparni', pekerjaanIbu: 'IRT' },
  { nis: '786190402', nama: 'Muhammad Tata Virandi', tempatLahir: 'Negri Kelumbayan', tanggalLahir: '2014-03-05', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Kelumbayan', namaAyah: 'Hertawan', namaIbu: 'Vera Wati', pekerjaanAyah: 'Wiraswasta', pekerjaanIbu: 'Guru' },
  { nis: '786190422', nama: 'Tubagus Aska Al Faiz', tempatLahir: 'Serang', tanggalLahir: '2013-11-06', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '1', alamat: 'Patoman, Pagelaran', namaAyah: 'Tubagus Muhammad Nasafudin', pekerjaanIbu: 'IRT' },
  { nis: '786190514', nama: 'Ilham Aji Wiraditto', tempatLahir: 'Kacamarga', tanggalLahir: '2014-08-21', agama: 'Islam', statusKeluarga: 'Anak Kandung', anakKe: '2', alamat: 'Kacamarga, Cuku Balak, Tanggamus', namaAyah: 'Andri Kristiawan', namaIbu: 'Iin Sunarsih', pekerjaanAyah: 'Petani', pekerjaanIbu: 'IRT' },
];

export interface PresetImportPlan {
  toSave: Student[];
  createCount: number;
  updateCount: number;
}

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
 * Plans inserting new students or updating missing/outdated biodata for
 * Sughro Awal Putra in the active academic term without overwriting grades.
 */
export function planSughroAwalPutraImport(
  existingStudents: Student[],
  term: Pick<SystemSettings, 'semester' | 'tahunAjaran'>,
  createdBy = 'admin',
): PresetImportPlan {
  const activePool = existingStudents.filter((s) => inTerm(s, term));
  const toSave: Student[] = [];
  let createCount = 0;
  let updateCount = 0;

  for (const item of SUGHRO_AWAL_PUTRA_BIODATA) {
    const formattedName = formatStudentName(item.nama);
    const targetNis = cleanNis(item.nis);
    const targetNormName = normalizeStudentName(formattedName);

    const existing = activePool.find((s) => {
      if (targetNis && cleanNis(s.nis) === targetNis) return true;
      return (
        s.kelas === SUGHRO_AWAL_PUTRA_CLASS &&
        normalizeStudentName(s.nama) === targetNormName
      );
    });

    if (existing) {
      let changed = false;
      const merged: Student = { ...existing };
      if (/^m\.?\s+/i.test((merged.nama || '').trim())) {
        merged.nama = formatStudentName(merged.nama);
        changed = true;
      }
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
        id: `stud-sap-${item.nis}-${term.tahunAjaran.replace(/[^0-9]/g, '')}-${term.semester}`,
        nis: item.nis,
        nama: formattedName,
        kelas: SUGHRO_AWAL_PUTRA_CLASS,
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
