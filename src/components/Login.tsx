import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  Loader2,
  GraduationCap,
  Check,
} from 'lucide-react';
import { SystemSettings, UserAccount } from '../types';
import { useAuth } from '../hooks/useAuth';

export default function Login({
  settings,
}: {
  settings: SystemSettings;
  users?: UserAccount[];
  useCloudSync?: boolean;
  onSaveLogo?: (logo: string) => void;
  onRefreshUsers?: () => Promise<UserAccount[]>;
}) {
  const { login, loginWithGoogle } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await login(username, password);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Gagal masuk. Silakan coba lagi.',
      );
    } finally {
      setBusy(false);
    }
  };
  const submitGoogle = async () => {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Gagal masuk dengan Google. Silakan coba lagi.',
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login-page">
      <section className="login-story">
        <div className="login-brand">
          <div className="brand-mark">
            <img
              src={settings.logoSekolah || '/logo.svg'}
              alt="Logo Al-Husna"
            />
          </div>
          <div>
            <strong>AL-HUSNA</strong>
            <span>MADRASAH DINIYAH</span>
          </div>
        </div>
        <div className="login-story-body">
          <span className="eyebrow light">
            <span className="status-dot" /> PORTAL AKADEMIK
          </span>
          <h1>
            Setiap proses belajar,
            <br />
            <em>tercatat dengan baik.</em>
          </h1>
          <p>
            Ruang bersama untuk mendampingi perjalanan belajar santri. Kelola
            nilai, pantau perkembangan, dan siapkan rapor dalam satu tempat.
          </p>
          <div className="login-illustration" aria-hidden="true">
            <div className="illustration-orbit" />
            <div className="report-sheet">
              <div className="report-sheet-head">
                <BookOpen size={24} />
                <span>
                  LAPORAN HASIL BELAJAR<small>Madrasah Diniyah Al-Husna</small>
                </span>
              </div>
              <div className="report-lines">
                <i />
                <i />
                <i />
              </div>
              <div className="report-score">
                <GraduationCap size={28} />
                <div>
                  Ilmu yang bermanfaat<small>Adab. Ilmu. Amal.</small>
                </div>
                <span>
                  <Check size={17} />
                </span>
              </div>
            </div>
            <div className="illustration-badge">
              <ShieldCheck size={17} /> Teratur & terjaga
            </div>
          </div>
        </div>
        <p className="login-story-footer">
          PPTQ Al-Husna <span>•</span> Bukit Raja Wali
        </p>
      </section>
      <main className="login-form-side">
        <div className="login-mobile-brand">
          <img src={settings.logoSekolah || '/logo.svg'} alt="" /> AL-HUSNA
        </div>
        <div className="login-form-wrap">
          <div className="login-icon">
            <LockKeyhole size={23} />
          </div>
          <span className="eyebrow">SELAMAT DATANG KEMBALI</span>
          <h2>Masuk ke ruang akademik.</h2>
          <p className="login-description">
            Gunakan akun admin atau guru yang telah terdaftar.
          </p>
          <form onSubmit={submit} className="login-form">
            {error && (
              <div className="form-error" role="alert">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}
            <label htmlFor="username">Username atau email</label>
            <div className="login-input">
              <UserRound size={18} />
              <input
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username atau email"
                disabled={busy}
              />
            </div>
            <label htmlFor="password">Password</label>
            <div className="login-input">
              <LockKeyhole size={18} />
              <input
                id="password"
                name="password"
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password Anda"
                disabled={busy}
              />
              <button
                type="button"
                aria-label={
                  visible ? 'Sembunyikan password' : 'Tampilkan password'
                }
                aria-pressed={visible}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="login-help">
              Lupa password? Hubungi administrator madrasah.
            </p>
            <button
              type="submit"
              className="button-primary login-submit"
              disabled={busy}
            >
              {busy ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Sedang masuk…
                </>
              ) : (
                <>
                  Masuk ke sistem <ArrowRight size={18} />
                </>
              )}
            </button>
            <div className="relative my-5 flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-[#f7f9f8] px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                atau
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>
            <button
              type="button"
              onClick={submitGoogle}
              disabled={busy}
              className="w-full min-h-[46px] flex items-center justify-center gap-2.5 rounded-[9px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              <span>Masuk dengan Google (Admin)</span>
            </button>
          </form>
          <div className="login-note">
            <ShieldCheck size={18} />
            <p>
              Akses khusus pengelola dan pengajar.
              <br />
              Data akademik santri tersimpan dalam akun lembaga.
            </p>
          </div>
        </div>
        <footer>
          © {new Date().getFullYear()} PPTQ Al-Husna. Sistem Rapor Diniyah.
        </footer>
      </main>
    </div>
  );
}
