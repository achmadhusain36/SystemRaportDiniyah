import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  logout: vi.fn().mockResolvedValue(undefined),
  addLog: vi.fn().mockRejectedValue(new Error('Log gagal')),
  setActiveTab: vi.fn(),
  setEditingStudentId: vi.fn(),
  setIsMobileMenuOpen: vi.fn(),
}));

vi.mock('../src/hooks/useAuth', () => ({
  useAuth: () => ({
    currentUser: {
      id: 'u1',
      username: 'ustadz',
      fullname: 'Ustadz Ahmad',
      role: 'teacher',
    },
    logout: mocks.logout,
    updateUserPassword: vi.fn(),
  }),
}));

vi.mock('../src/context/AppContext', () => ({
  useApp: () => ({
    activeTab: 'dashboard',
    setActiveTab: mocks.setActiveTab,
    setEditingStudentId: mocks.setEditingStudentId,
    settings: {
      tahunAjaran: '2025/2026',
      semester: 'Genap',
      logoSekolah: '',
    },
    useCloudSync: true,
    isMobileMenuOpen: false,
    setIsMobileMenuOpen: mocks.setIsMobileMenuOpen,
    addLog: mocks.addLog,
  }),
}));

import MainLayout from '../src/components/MainLayout';

describe('MainLayout logout flow', () => {
  it('opens an in-app confirmation modal and completes logout even if addLog fails', async () => {
    render(
      <MainLayout>
        <div>Konten</div>
      </MainLayout>,
    );

    const logoutButtons = screen.getAllByRole('button', { name: /Keluar akun/i });
    fireEvent.click(logoutButtons[0]);

    expect(
      screen.getByRole('dialog', { name: /Keluar dari Sistem Rapor Diniyah/i }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Ya, Keluar' }));

    await waitFor(() => expect(mocks.logout).toHaveBeenCalledTimes(1));
  });
});
