import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import StudentForm from '../src/components/StudentForm';
import BulkGradeEntry from '../src/components/BulkGradeEntry';
import SettingsManager from '../src/components/SettingsManager';
import MyProfile from '../src/components/MyProfile';
import ChangePasswordModal from '../src/components/ChangePasswordModal';
import * as imageCompressor from '../src/utils/imageCompressor';
import { student, subjects, mappings, settings } from './fixtures';

describe('save feedback', () => {
  it('preserves a blank grade and keeps the student form open on rejected save', async () => {
    const save = vi.fn().mockRejectedValue(new Error('Cloud sedang offline'));
    const { container } = render(
      <StudentForm
        student={student}
        subjects={subjects}
        classSubjects={mappings}
        availableClasses={['Kubro Awal']}
        currentTahunAjaran={settings.tahunAjaran}
        currentSemester={settings.semester}
        onSave={save}
        onCancel={vi.fn()}
      />,
    );
    const akhlakInput = screen.getByLabelText('Nilai Akhlak') as HTMLInputElement;
    expect(akhlakInput.required).toBe(false);
    fireEvent.submit(container.querySelector('form')!);
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Cloud sedang offline',
    );
    expect(save.mock.calls[0][0].grades).toEqual({ 1: 80 });
    expect(
      screen
        .getByRole('button', { name: 'Simpan Data Raport' })
        .hasAttribute('disabled'),
    ).toBe(false);
  });

  it('compresses uploaded student photo to 300x400 quality 0.7 before saving', async () => {
    const compressSpy = vi
      .spyOn(imageCompressor, 'compressBase64Image')
      .mockResolvedValue('data:image/jpeg;base64,compressed');
    const save = vi.fn().mockResolvedValue(undefined);
    const originalFileReader = globalThis.FileReader;
    class MockFileReader {
      result: string | ArrayBuffer | null = 'data:image/jpeg;base64,raw-large-image';
      onloadend: null | (() => void) = null;
      onerror: null | (() => void) = null;
      readAsDataURL() {
        this.onloadend?.();
      }
    }
    globalThis.FileReader = MockFileReader as unknown as typeof FileReader;

    try {
      const { container } = render(
        <StudentForm
          student={student}
          subjects={subjects}
          classSubjects={mappings}
          availableClasses={['Kubro Awal']}
          currentTahunAjaran={settings.tahunAjaran}
          currentSemester={settings.semester}
          onSave={save}
          onCancel={vi.fn()}
        />,
      );
      const fileInput = container.querySelector('#student-photo-file') as HTMLInputElement;
      const file = new File(['dummy'], 'photo.jpg', { type: 'image/jpeg' });
      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() =>
        expect(compressSpy).toHaveBeenCalledWith(
          'data:image/jpeg;base64,raw-large-image',
          300,
          400,
          0.7,
        ),
      );
      fireEvent.submit(container.querySelector('form')!);
      await waitFor(() => expect(save).toHaveBeenCalled());
      expect(save.mock.calls[0][0].foto).toBe('data:image/jpeg;base64,compressed');
    } finally {
      globalThis.FileReader = originalFileReader;
      compressSpy.mockRestore();
    }
  });

  it('always renders current password field in MyProfile and submits all credentials', async () => {
    const updatePassword = vi.fn().mockResolvedValue(undefined);
    render(
      <MyProfile
        currentUser={{
          id: 'u1',
          username: 'halim',
          fullname: 'Abdul Halim',
          role: 'teacher',
        }}
        teachers={[{ kelas: 'Kubro Awal', waliKelas: 'Ustadz H. Abdul Halim, Lc.' }]}
        students={[student]}
        onUpdateProfile={vi.fn()}
        onUpdatePassword={updatePassword}
      />,
    );

    expect(screen.getByText('Kubro Awal')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Password Saat Ini'), {
      target: { value: 'oldpass123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Minimal 6 karakter'), {
      target: { value: 'newpass123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ketik ulang password baru'), {
      target: { value: 'newpass123' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Ubah Password Kredensial' }),
    );
    await waitFor(() =>
      expect(updatePassword).toHaveBeenCalledWith(
        'u1',
        'newpass123',
        'oldpass123',
      ),
    );
  });

  it('requires current password in ChangePasswordModal and forwards it on save', async () => {
    const onSavePassword = vi.fn().mockResolvedValue(undefined);
    render(
      <ChangePasswordModal
        isOpen={true}
        onClose={vi.fn()}
        currentUser={{
          id: 'u1',
          username: 'halim',
          fullname: 'Abdul Halim',
          role: 'teacher',
        }}
        onSavePassword={onSavePassword}
      />,
    );

    fireEvent.change(screen.getByLabelText('Password Saat Ini'), {
      target: { value: 'oldpass123' },
    });
    fireEvent.change(screen.getByLabelText('Password Baru'), {
      target: { value: 'newpass123' },
    });
    fireEvent.change(screen.getByLabelText('Konfirmasi Password Baru'), {
      target: { value: 'newpass123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Password' }));

    await waitFor(() =>
      expect(onSavePassword).toHaveBeenCalledWith('newpass123', 'oldpass123'),
    );
  });

  it('waits for a bulk save and submits only the selected class and period', async () => {
    let resolve!: () => void;
    const save = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    render(
      <BulkGradeEntry
        students={[
          student,
          { ...student, id: 'other-class', kelas: 'Kubro Tsani' },
          { ...student, id: 'old-term', semester: 'Ganjil' },
        ]}
        subjects={subjects}
        classSubjects={mappings}
        teachers={[]}
        currentUser={null}
        userRole="admin"
        activeSemester={settings.semester}
        activeTahunAjaran={settings.tahunAjaran}
        onBulkSaveStudents={save}
        onNavigate={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText('Pilih kelas'), {
      target: { value: student.kelas },
    });
    fireEvent.change(screen.getByLabelText('Pilih mata pelajaran'), {
      target: { value: '1' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Simpan Semua Nilai Kelas/ }),
    );
    expect(save.mock.calls[0][0]).toHaveLength(1);
    expect(save.mock.calls[0][0][0].id).toBe(student.id);
    expect(screen.queryByText(/berhasil disimpan/i)).toBeNull();
    await act(async () => resolve());
    expect(await screen.findByText(/berhasil disimpan/i)).toBeTruthy();
  });
  it('retains the report lock when saving other settings', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      <SettingsManager
        settings={{ ...settings, nilaiRaportSelesai: true }}
        onSaveSettings={save}
        students={[]}
        subjects={[]}
        classSubjects={[]}
        teachers={[]}
        users={[]}
        logs={[]}
        onRestoreData={vi.fn()}
        onToggleLock={vi.fn()}
        onAdvanceSemester={vi.fn()}
        useCloudSync={true}
        onToggleCloudSync={vi.fn()}
      />,
    );
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0][0].nilaiRaportSelesai).toBe(true);
  });
});
