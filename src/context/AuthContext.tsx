import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { dbService } from '../lib/db';
import { UserAccount } from '../types';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  currentUser: UserAccount | null;
  isLoggedIn: boolean;
  isLoadingAuth: boolean;
  login: (
    username: string,
    password: string,
    users?: UserAccount[],
  ) => Promise<UserAccount>;
  loginWithGoogle: () => Promise<UserAccount>;
  logout: () => Promise<void>;
  updateUserPassword: (
    newPassword: string,
    currentPassword?: string,
  ) => Promise<void>;
  setCurrentUser: React.Dispatch<React.SetStateAction<UserAccount | null>>;
  refreshAuthClaims: () => Promise<void>;
  sendOwnerVerification?: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function usernameToEmail(input: string) {
  const value = input.trim().toLowerCase();
  return value.includes('@') ? value : `${value}@alhusna.app`;
}
async function resolveProfile(user: FirebaseUser): Promise<UserAccount> {
  const token = await user.getIdTokenResult();
  let profile: UserAccount | undefined;
  let teacherFullname: string | undefined;
  try {
    const users = await dbService.getUsers();
    profile =
      users.find((u) => u.id === user.uid) ||
      users.find((u) => u.email?.toLowerCase() === user.email?.toLowerCase());
    if (!profile && user.email) {
      const teachers = await dbService.getTeachers();
      const matchedTeacher = teachers.find(
        (t) => t.email?.trim().toLowerCase() === user.email?.toLowerCase(),
      );
      teacherFullname = matchedTeacher?.waliKelas;
    }
  } catch {
    /* The data-loading screen separately offers a retry on database failure. */
  }
  const isBootstrappedAdmin =
    user.email?.toLowerCase() === 'emhaainunnajib36@gmail.com' &&
    user.emailVerified === true;
  const hasFirestoreAdminRole =
    profile?.id === user.uid && profile?.role === 'admin';
  return {
    ...profile,
    id: user.uid,
    username: profile?.username || user.email?.split('@')[0] || 'user',
    fullname: profile?.fullname || user.displayName || teacherFullname || 'Pengguna',
    email: user.email || '',
    // Verified custom claims, bootstrapped owner email, or admin-written Firestore profile grant admin privileges.
    role:
      token.claims.admin === true ||
      isBootstrappedAdmin ||
      hasFirestoreAdminRole
        ? 'admin'
        : 'teacher',
  };
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  useEffect(() => {
    let version = 0;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const request = ++version;
      setIsLoadingAuth(true);
      setFirebaseUser(user);
      setCurrentUser(null);
      try {
        const profile = user ? await resolveProfile(user) : null;
        if (request === version) setCurrentUser(profile);
      } finally {
        if (request === version) setIsLoadingAuth(false);
      }
    });
    return () => {
      version++;
      unsubscribe();
    };
  }, []);
  const login = async (username: string, password: string) => {
    try {
      const result = await signInWithEmailAndPassword(
        auth,
        usernameToEmail(username),
        password,
      );
      return await resolveProfile(result.user);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (
        [
          'auth/invalid-credential',
          'auth/wrong-password',
          'auth/user-not-found',
          'auth/invalid-email',
        ].includes(code || '')
      ) {
        throw new Error(
          'Username, email, atau password salah. Periksa kembali data akun Anda.',
        );
      }
      if (code === 'auth/too-many-requests')
        throw new Error(
          'Terlalu banyak percobaan. Silakan tunggu sebelum mencoba lagi.',
        );
      if (code === 'auth/network-request-failed')
        throw new Error(
          'Koneksi terputus. Periksa jaringan Anda dan coba lagi.',
        );
      throw error;
    }
  };
  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      return await resolveProfile(result.user);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error('Login Google dibatalkan.');
      }
      if (code === 'auth/popup-blocked') {
        throw new Error('Popup login diblokir oleh browser. Izinkan popup untuk melanjutkan.');
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error('Login Google belum diaktifkan pada proyek Firebase.');
      }
      if (code === 'auth/unauthorized-domain') {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : '';
        throw new Error(
          `Domain "${host}" belum ditambahkan ke Authorized domains di Firebase Authentication. Tambahkan domain tersebut di Firebase Console → Authentication → Settings → Authorized domains, atau masuk menggunakan Email & Password.`,
        );
      }
      if (code === 'auth/network-request-failed') {
        throw new Error('Koneksi terputus. Periksa jaringan Anda dan coba lagi.');
      }
      throw error;
    }
  };
  const logout = async () => {
    try {
      await signOut(auth);
    } finally {
      setFirebaseUser(null);
      setCurrentUser(null);
    }
  };
  const updateUserPassword = async (next: string, current?: string) => {
    if (!auth.currentUser?.email)
      throw new Error('Silakan masuk kembali terlebih dahulu.');
    if (!current || !current.trim())
      throw new Error('Password saat ini wajib diisi untuk verifikasi keamanan.');
    if (next.length < 6) throw new Error('Password baru minimal 6 karakter.');
    try {
      await reauthenticateWithCredential(
        auth.currentUser,
        EmailAuthProvider.credential(auth.currentUser.email, current),
      );
      await updatePassword(auth.currentUser, next);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential'
      ) {
        throw new Error('Password saat ini yang Anda masukkan salah.');
      }
      if (code === 'auth/requires-recent-login') {
        throw new Error(
          'Sesi login sudah terlalu lama. Silakan keluar dan masuk kembali sebelum mengubah password.',
        );
      }
      if (code === 'auth/too-many-requests') {
        throw new Error(
          'Terlalu banyak percobaan. Silakan tunggu beberapa saat sebelum mencoba lagi.',
        );
      }
      if (code === 'auth/network-request-failed') {
        throw new Error(
          'Koneksi terputus. Periksa jaringan Anda dan coba lagi.',
        );
      }
      throw error;
    }
  };
  const refreshAuthClaims = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setFirebaseUser(auth.currentUser);
    setCurrentUser(await resolveProfile(auth.currentUser));
  };
  const sendOwnerVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };
  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        currentUser,
        isLoggedIn: !!firebaseUser && !!currentUser,
        isLoadingAuth,
        login,
        loginWithGoogle,
        logout,
        updateUserPassword,
        setCurrentUser,
        refreshAuthClaims,
        sendOwnerVerification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuthContext() {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error('useAuthContext must be used within an AuthProvider');
  return context;
}
