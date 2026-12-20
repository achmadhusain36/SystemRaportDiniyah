import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  buildNewStudentsFormWorkbook,
  buildStudentsWorkbook,
  parseStudentsExcel,
} from '../src/utils/excelStudents';
import { Student, Subject, ClassSubject } from '../src/types';

const sampleSubjects: Subject[] = [
  { id: 1, nameId: 'Fiqih', nameAr: 'فقه', kkm: 75, category: 'A' },
  { id: 2, nameId: 'Nahwu', nameAr: 'نحو', kkm: 70, category: 'A' },
  { id: 3, nameId: 'Shorof', nameAr: 'صرف', kkm: 70, category: 'B' },
];

const sampleClassSubjects: ClassSubject[] = [
  { kelas: 'Sughro Awal Putra', subjectId: 1 },
  { kelas: 'Sughro Awal Putra', subjectId: 2 },
];

const baseStudent: Student = {
  id: 'st-101',
  nis: '2026001',
  nama: 'Ahmad Fauzi',
  namaArab: 'أحمد فوزي',
  kelas: 'Sughro Awal Putra',
  semester: 'Ganjil',
  tahunAjaran: '2026/2027',
  gender: 'L',
  tempatLahir: 'Pringsewu',
  tanggalLahir: '2012-05-14',
  alamat: 'Jl. Pesantren No. 12',
  namaAyah: 'Hasan',
  namaIbu: 'Siti',
  noHpOrangTua: '6281234567890',
  tanggalMasuk: '2024-07-15',
  sakit: 1,
  izin: 0,
  alpa: 0,
  akhlaq: 'A',
  kerajinan: 'B',
  kedisiplinan: 'A',
  kerapihan: 'B',
  catatan: 'Rajin murojaah',
  grades: { 1: 88, 2: 91 },
};

describe('Excel export & import (Nilai + Biodata Santri)', () => {
  it('builds a 3-sheet template workbook and filters subjects by selected class', () => {
    const wb = buildStudentsWorkbook({
      students: [],
      subjects: sampleSubjects,
      classSubjects: sampleClassSubjects,
      selectedClass: 'Sughro Awal Putra',
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
      isTemplate: true,
    });

    expect(wb.SheetNames).toEqual(['Nilai_Santri', 'Biodata_Santri', 'Panduan']);

    const nilaiRows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets['Nilai_Santri']);
    expect(nilaiRows).toHaveLength(2);
    expect(Object.keys(nilaiRows[0]).slice(0, 5)).toEqual([
      'NIS',
      'Nama Lengkap',
      'Kelas',
      'Nilai: Fiqih',
      'Nilai: Nahwu',
    ]);
    expect(nilaiRows[0]).not.toHaveProperty('Nilai: Shorof');

    const biodataRows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets['Biodata_Santri']);
    expect(biodataRows).toHaveLength(2);
    expect(biodataRows[0]['Nama Arab']).toBe('أحمد فوزي');
    expect(biodataRows[0]['Jenis Kelamin (L/P)']).toBe('L');
    expect(biodataRows[0]['Tanggal Lahir (YYYY-MM-DD)']).toBe('2012-05-14');
  });

  it('round-trips Nilai_Santri and Biodata_Santri through XLSX binary buffers preserving Arabic & dates', () => {
    const wb = buildStudentsWorkbook({
      students: [baseStudent],
      subjects: sampleSubjects,
      classSubjects: sampleClassSubjects,
      selectedClass: 'ALL',
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
      isTemplate: false,
    });

    const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const parsed = parseStudentsExcel(new Uint8Array(buffer), {
      existingStudents: [],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    expect(parsed.newCount).toBe(1);
    expect(parsed.updatedCount).toBe(0);
    expect(parsed.skippedCount).toBe(0);
    expect(parsed.studentsToSave).toHaveLength(1);
    expect(parsed.studentsToSave[0]).toMatchObject({
      nis: '2026001',
      nama: 'Ahmad Fauzi',
      namaArab: 'أحمد فوزي',
      kelas: 'Sughro Awal Putra',
      gender: 'L',
      tempatLahir: 'Pringsewu',
      tanggalLahir: '2012-05-14',
      alamat: 'Jl. Pesantren No. 12',
      namaAyah: 'Hasan',
      namaIbu: 'Siti',
      noHpOrangTua: '6281234567890',
      tanggalMasuk: '2024-07-15',
      sakit: 1,
      akhlaq: 'A',
      catatan: 'Rajin murojaah',
      grades: { 1: 88, 2: 91 },
    });
  });

  it('normalizes Excel numeric date serials, DD/MM/YYYY strings, and gender aliases', () => {
    const wb = XLSX.utils.book_new();
    const biodataSheet = XLSX.utils.json_to_sheet([
      {
        NIS: '3001',
        'Nama Lengkap': 'Zainab',
        Kelas: 'Sughro Awal Putri',
        Semester: 'Ganjil',
        'Tahun Ajaran': '2026/2027',
        'Jenis Kelamin (L/P)': 'Perempuan',
        'Tanggal Lahir (YYYY-MM-DD)': 41043, // 2012-05-14 in Excel 1900 date system
        'Tanggal Masuk (YYYY-MM-DD)': '15/07/2024',
      },
    ]);
    XLSX.utils.book_append_sheet(wb, biodataSheet, 'Biodata_Santri');

    const result = parseStudentsExcel(wb, {
      existingStudents: [],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    expect(result.studentsToSave).toHaveLength(1);
    expect(result.studentsToSave[0].gender).toBe('P');
    expect(result.studentsToSave[0].tanggalLahir).toBe('2012-05-14');
    expect(result.studentsToSave[0].tanggalMasuk).toBe('2024-07-15');
  });

  it('preserves untouched fields on partial single-sheet import and returns only modified records', () => {
    const untouchedStudent: Student = {
      ...baseStudent,
      id: 'st-202',
      nis: '2026002',
      nama: 'Umar',
      kelas: 'Kubro Awal Putra',
    };

    const wb = XLSX.utils.book_new();
    const biodataOnlySheet = XLSX.utils.json_to_sheet([
      {
        NIS: '2026001',
        'Nama Lengkap': 'Ahmad Fauzi',
        Kelas: 'Sughro Awal Putra',
        Semester: 'Ganjil',
        'Tahun Ajaran': '2026/2027',
        Alamat: 'Jl. Baru No. 99',
        'No HP Orang Tua': '6281111222233',
      },
    ]);
    XLSX.utils.book_append_sheet(wb, biodataOnlySheet, 'Biodata_Santri');

    const result = parseStudentsExcel(wb, {
      existingStudents: [baseStudent, untouchedStudent],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    expect(result.updatedCount).toBe(1);
    expect(result.studentsToSave).toHaveLength(1);
    expect(result.studentsToSave[0]).toMatchObject({
      id: 'st-101',
      alamat: 'Jl. Baru No. 99',
      noHpOrangTua: '6281111222233',
      grades: { 1: 88, 2: 91 },
      sakit: 1,
      akhlaq: 'A',
    });
  });

  it('enforces teacher managedClasses filter during import', () => {
    const wb = buildStudentsWorkbook({
      students: [
        baseStudent,
        {
          ...baseStudent,
          id: 'st-999',
          nis: '2026999',
          nama: 'Fatimah',
          kelas: 'Sughro Awal Putri',
        },
      ],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    const result = parseStudentsExcel(wb, {
      existingStudents: [],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
      userRole: 'teacher',
      managedClasses: ['Sughro Awal Putra'],
    });

    expect(result.newCount).toBe(1);
    expect(result.skippedCount).toBe(2); // 1 in Nilai_Santri + 1 in Biodata_Santri for Putri
    expect(result.studentsToSave.map((s) => s.nis)).toEqual(['2026001']);
  });

  it('normalizes class names and restricts per-class import when restrictToClass is enabled', () => {
    const wb = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet([
      {
        NIS: '4001',
        'Nama Lengkap': 'Bilal',
        Kelas: 'sughro awal putra',
        'Nilai: Fiqih': 90,
      },
      {
        NIS: '4002',
        'Nama Lengkap': 'Aisyah',
        Kelas: 'Sughro Awal Putri',
        'Nilai: Fiqih': 95,
      },
    ]);
    XLSX.utils.book_append_sheet(wb, sheet, 'Nilai_Santri');

    const result = parseStudentsExcel(wb, {
      existingStudents: [],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
      selectedClassFilter: 'Sughro Awal Putra',
      restrictToClass: true,
    });

    expect(result.newCount).toBe(1);
    expect(result.skippedCount).toBe(1);
    expect(result.studentsToSave[0].kelas).toBe('Sughro Awal Putra');
    expect(result.studentsToSave[0].nis).toBe('4001');
  });

  it('builds a clean blank new-student form for Sughro Awal Putra & Putri and ignores unused blank rows on import', () => {
    const wb = buildNewStudentsFormWorkbook({
      targetClasses: ['Sughro Awal Putra', 'Sughro Awal Putri'],
      subjects: sampleSubjects,
      classSubjects: sampleClassSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
      rowsPerClass: 5,
    });

    const nilaiSheet = wb.Sheets['Nilai_Santri'];
    const biodataSheet = wb.Sheets['Biodata_Santri'];
    const nilaiRows = XLSX.utils.sheet_to_json<Record<string, any>>(nilaiSheet);
    const biodataRows = XLSX.utils.sheet_to_json<Record<string, any>>(biodataSheet);

    expect(nilaiRows).toHaveLength(10);
    expect(biodataRows).toHaveLength(10);
    expect(biodataRows[0]['Kelas']).toBe('Sughro Awal Putra');
    expect(biodataRows[0]['Jenis Kelamin (L/P)']).toBe('L');
    expect(biodataRows[5]['Kelas']).toBe('Sughro Awal Putri');
    expect(biodataRows[5]['Jenis Kelamin (L/P)']).toBe('P');

    // Fill only 1 Putra student and 1 Putri student across both sheets; leave remaining 8 rows blank
    nilaiRows[0]['NIS'] = '5001';
    nilaiRows[0]['Nama Lengkap'] = 'Zaid';
    nilaiRows[0]['Nilai: Fiqih'] = 89;
    biodataRows[0]['NIS'] = '5001';
    biodataRows[0]['Nama Lengkap'] = 'Zaid';
    biodataRows[0]['Tempat Lahir'] = 'Pringsewu';
    biodataRows[0]['Tanggal Lahir (YYYY-MM-DD)'] = '2013-02-10';

    nilaiRows[5]['NIS'] = '5002';
    nilaiRows[5]['Nama Lengkap'] = 'Khodijah';
    nilaiRows[5]['Nilai: Fiqih'] = 92;
    biodataRows[5]['NIS'] = '5002';
    biodataRows[5]['Nama Lengkap'] = 'Khodijah';
    biodataRows[5]['Alamat'] = 'Pesawaran';

    wb.Sheets['Nilai_Santri'] = XLSX.utils.json_to_sheet(nilaiRows);
    wb.Sheets['Biodata_Santri'] = XLSX.utils.json_to_sheet(biodataRows);

    const parsed = parseStudentsExcel(wb, {
      existingStudents: [],
      subjects: sampleSubjects,
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    expect(parsed.newCount).toBe(2);
    expect(parsed.skippedCount).toBe(0);
    expect(parsed.studentsToSave).toHaveLength(2);
    expect(parsed.studentsToSave[0]).toMatchObject({
      nis: '5001',
      nama: 'Zaid',
      kelas: 'Sughro Awal Putra',
      gender: 'L',
      tempatLahir: 'Pringsewu',
      tanggalLahir: '2013-02-10',
      grades: { 1: 89 },
    });
    expect(parsed.studentsToSave[1]).toMatchObject({
      nis: '5002',
      nama: 'Khodijah',
      kelas: 'Sughro Awal Putri',
      gender: 'P',
      alamat: 'Pesawaran',
      grades: { 1: 92 },
    });
  });

  it('matches Nilai:Risalatul Mahid without a space after the colon and truncates comma decimals to 2 digits', () => {
    const wb = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet([
      {
        NIS: '786190403',
        'Nama Lengkap': 'Afiqa Afdila',
        Kelas: 'Sughro Awal Putri',
        'Nilai: Fiqih': '83,57',
        'Nilai:Risalatul Mahid': '75,579',
      },
    ]);
    XLSX.utils.book_append_sheet(wb, sheet, 'Nilai_Santri');

    const parsed = parseStudentsExcel(wb, {
      existingStudents: [],
      subjects: [
        ...sampleSubjects,
        { id: 12, nameId: 'Risalatul Mahid', nameAr: 'رِسَالَةُ الْمَحِيْضِ', kkm: 70, category: 'A' },
      ],
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    expect(parsed.newCount).toBe(1);
    expect(parsed.studentsToSave[0].grades).toEqual({
      1: 83.57,
      12: 75.57,
    });
  });

  it('matches alias subject headers with apostrophes/spacing variants and ignores personality Akhlaq column', () => {
    const wb = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet([
      {
        NIS: '786190281',
        'Nama Lengkap': 'Anis Nabilatul Ulfah',
        Kelas: 'Sughro Tsani Putri',
        "Nilai: Al-Qur'an Bil Ghoib": '65',
        "Nilai: Al-Qur'an Bin Nadzor": '70',
        "Nilai: Imla'": '90',
        'Nilai: Tajwid': '62,\u00a046',
        'Nilai: Akhlak': '72,79',
        'Nilai: Tartil': '65',
        'Nilai: Tajwid Bin Nadzor': '60',
        Akhlaq: 'B',
        Kerajinan: 'B',
      },
    ]);
    XLSX.utils.book_append_sheet(wb, sheet, 'Nilai_Santri');

    const parsed = parseStudentsExcel(wb, {
      existingStudents: [],
      subjects: [
        { id: 4, nameId: 'Tajwid (Tertulis)', nameAr: 'هداية الصبيان', kkm: 70, category: 'A' },
        { id: 5, nameId: 'Akhlak', nameAr: 'ألا لا', kkm: 70, category: 'A' },
        { id: 7, nameId: 'Al-Quran Bil Ghoib', nameAr: 'القرآن بالغيب', kkm: 70, category: 'B' },
        { id: 8, nameId: "Al-Qur'an Binadzor", nameAr: 'القرآن بالنظر', kkm: 70, category: 'B' },
        { id: 9, nameId: "Tartilul Qur'an", nameAr: 'ترتيل القرآن', kkm: 70, category: 'B' },
        { id: 10, nameId: 'Tajwid (Praktek)', nameAr: 'تجويد', kkm: 70, category: 'B' },
        { id: 11, nameId: "Metode Imla'", nameAr: 'إملاء', kkm: 70, category: 'C' },
      ],
      activeSemester: 'Ganjil',
      activeTahunAjaran: '2026/2027',
    });

    expect(parsed.newCount).toBe(1);
    expect(parsed.studentsToSave[0].akhlaq).toBe('B');
    expect(parsed.studentsToSave[0].grades).toEqual({
      4: 62.46,
      5: 72.79,
      7: 65,
      8: 70,
      9: 65,
      10: 60,
      11: 90,
    });
  });
});
