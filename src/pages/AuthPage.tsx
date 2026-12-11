import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { PageLoadingScreen } from '../components/ui/LoadingSkeleton';
import { WinterAtmosphere } from '../components/visual/WinterAtmosphere';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import {
  resendVerificationEmail,
  sendPasswordRecovery,
  signInWithEmail,
  signUpWithEmail,
} from '../services/kbyouApi';
import { QUICK_SIGNIN_ACCOUNTS, type MemberType } from '../types/kbyou';
import { translateMemberType } from '../utils/i18n';

type AuthMode = 'signin' | 'signup' | 'recovery';

export function AuthPage() {
  const { user, profile, loading, accountLoading } = useAuth();
  const { lang, setLang } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from ?? '/';

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [memberType, setMemberType] = useState<MemberType>('student');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [recoverySent, setRecoverySent] = useState(false);

  // Surface Supabase auth redirect errors (e.g. expired confirmation or OTP links) cleanly
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const authErr =
      queryParams.get('error_description') ||
      hashParams.get('error_description') ||
      queryParams.get('error') ||
      hashParams.get('error');

    if (authErr) {
      setErrorMsg(authErr.replace(/\+/g, ' '));
      window.history.replaceState({}, '', location.pathname);
    }
  }, [location.pathname, location.search, location.hash]);

  if (loading || (user && accountLoading)) {
    return (
      <PageLoadingScreen
        label={
          lang === 'th'
            ? 'กำลังตรวจสอบสถานะบัญชี KBYOU...'
            : 'Verifying your KBYOU session...'
        }
      />
    );
  }

  if (user) {
    if (profile && !profile.onboarding_completed) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        showToast(
          lang === 'th' ? 'ยินดีต้อนรับกลับสู่ KBYOU!' : 'Welcome back to KBYOU!',
          'success'
        );
        navigate(fromPath, { replace: true });
      } else if (mode === 'signup') {
        if (fullName.trim().length < 2) {
          throw new Error(
            lang === 'th'
              ? 'กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร'
              : 'Please enter your full name (at least 2 characters).'
          );
        }
        if (password.length < 6) {
          throw new Error(
            lang === 'th'
              ? 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'
              : 'Password must be at least 6 characters.'
          );
        }
        const res = await signUpWithEmail({
          email,
          password,
          fullName,
          memberType,
        });
        if (res.session) {
          showToast(
            lang === 'th'
              ? 'สร้างบัญชีสำเร็จ! มาตั้งค่าความชอบส่วนตัวของคุณกัน'
              : 'Account created! Let’s personalize your comfort preferences.',
            'success'
          );
          navigate('/onboarding', { replace: true });
        } else {
          setPendingVerifyEmail(email.trim());
          showToast(
            lang === 'th'
              ? 'ส่งอีเมลยืนยันตัวตนแล้ว กรุณาตรวจสอบกล่องข้อความของคุณ'
              : 'Verification email sent! Please check your inbox.',
            'info'
          );
        }
      } else {
        await sendPasswordRecovery(email);
        setRecoverySent(true);
        showToast(
          lang === 'th'
            ? 'ส่งลิงก์กู้คืนรหัสผ่านไปยังอีเมลของคุณแล้ว (หากมีบัญชีอยู่)'
            : 'Password recovery email sent if the account exists.',
          'success'
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerifyEmail || resending) return;
    setErrorMsg(null);
    setResending(true);
    try {
      await resendVerificationEmail(pendingVerifyEmail);
      showToast(
        lang === 'th'
          ? 'ส่งลิงก์ยืนยันตัวตนไปยังอีเมลของคุณอีกครั้งแล้ว'
          : 'Confirmation link re-sent to your inbox!',
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not resend verification email';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setResending(false);
    }
  };

  const handleQuickSignIn = async (accountEmail: string, accountLabel: string) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithEmail(accountEmail, 'KbyouDemo!2026');
      showToast(
        lang === 'th'
          ? `เข้าสู่ระบบสำเร็จ (${accountLabel})`
          : `Signed in as ${accountLabel}`,
        'success'
      );
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen px-4 py-8 text-[#0F172A] sm:px-6 dark:text-[#F8FAFC]">
      <WinterAtmosphere />
      <div className="relative z-10 mx-auto mb-4 flex max-w-5xl justify-end">
        <button
          type="button"
          onClick={() => setLang(lang === 'en' ? 'th' : 'en')}
          className="rounded-xl border border-slate-900/10 bg-white px-3 py-1.5 text-xs font-bold shadow-xs dark:border-slate-700 dark:bg-[#151E32]"
        >
          {lang === 'en' ? 'EN / ไทย' : 'ไทย / EN'}
        </button>
      </div>

      <div className="relative z-10 mx-auto grid max-w-5xl gap-8 lg:grid-cols-12 lg:items-start">
        {/* LEFT BRAND COLUMN */}
        <div className="space-y-6 lg:col-span-5 lg:pt-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-extrabold tracking-[-1.6px]">
              KB<span className="text-[#FF5A45]">YOU.</span>
            </h1>
            <p className="text-xs font-bold tracking-wide text-[#5B6475] uppercase dark:text-slate-400">
              {lang === 'th'
                ? 'Keep Bonding With You · มากกว่าเพื่อนร่วมชั้น'
                : 'Keep Bonding With You · More Than Classmates'}
            </p>
          </div>

          <div className="space-y-3">
            <span className="kb-eyebrow">
              {lang === 'th' ? '❄️ ชุมชนมหาวิทยาลัย KBU' : '❄️ Campus social & hangouts'}
            </span>
            <h2 className="font-display text-3xl leading-[1.08] font-extrabold tracking-tight">
              {lang === 'th'
                ? 'ไม่ต้องพลาดกิจกรรมดีๆ ในมอ เพียงเพราะไปคนเดียวอีกต่อไป'
                : 'More than classmates. Never go to a campus activity alone.'}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {lang === 'th'
                ? 'ค้นพบกิจกรรมในมหาวิทยาลัยเกษมบัณฑิตที่ตรงกับความสบายใจของคุณ จับคู่บัดดี้ที่มีภาษาตรงกัน และเปิดเผยชื่อเมื่อยอมรับทั้งสองฝ่าย'
                : 'Discover Kasem Bundit University activities matched to your comfort preferences, request a voluntary buddy with shared languages, and connect only after mutual acceptance.'}
            </p>
          </div>

          <div className="space-y-3 rounded-3xl border border-[#E5E2F0] bg-white p-5 shadow-xs dark:border-[#2A2542] dark:bg-[#171429]">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
              <div>
                <div className="text-sm font-bold">
                  {lang === 'th'
                    ? 'ระบบจับคู่บัดดี้ที่เคารพความเป็นส่วนตัว'
                    : 'Privacy-First Buddy Matching'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'th'
                    ? 'ความชอบส่วนตัวถูกเก็บเป็นความลับ และจะเปิดเผยชื่อเมื่อทั้งคู่กดยืนยันตรงกันเท่านั้น'
                    : 'Comfort preferences remain private, and names are revealed only when both participants accept.'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B6B]" />
              <div>
                <div className="text-sm font-bold">
                  {lang === 'th'
                    ? 'รองรับทั้งอีเมล KBU และผู้ทดสอบทั่วไป'
                    : 'Open to KBU & Community Testers'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'th' ? (
                    <>
                      บัญชีที่ใช้อีเมล <code>@ms.kbu.ac.th</code> หรือ <code>@kbu.ac.th</code>{' '}
                      จะได้รับป้ายยืนยัน KBU อัตโนมัติ และรองรับอีเมลทั่วไปผ่าน Supabase Auth
                    </>
                  ) : (
                    <>
                      Accounts using official KBU emails (<code>@ms.kbu.ac.th</code> or{' '}
                      <code>@kbu.ac.th</code>) automatically earn a KBU Verified badge. Standard
                      emails are also supported via Supabase Auth.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* CAMPUS QUICK SIGN-IN */}
          <div className="kb-card p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-[#C2410C] uppercase dark:text-rose-300">
                {lang === 'th' ? 'เข้าสู่ระบบด่วน' : 'Quick Campus Sign-In'}
              </span>
              <span className="rounded-full bg-[#FFF1EE] px-2.5 py-0.5 text-[10px] font-bold text-[#FF5A45] dark:bg-rose-950/60 dark:text-rose-300">
                {lang === 'th' ? 'คลิกเข้าใช้งานทันที' : '1-Click Sign-In'}
              </span>
            </div>
            <p className="mb-3 text-xs text-[#5B6475] dark:text-slate-300">
              {lang === 'th'
                ? 'เลือกบทบาทนักศึกษา อาจารย์ ผู้จัดกิจกรรม หรือผู้ดูแลระบบเพื่อเข้าใช้งานได้ทันที:'
                : 'Choose a student, faculty, verified organizer, or moderator/admin profile to sign in immediately:'}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {QUICK_SIGNIN_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleQuickSignIn(acc.email, acc.label)}
                  className="rounded-xl border border-slate-900/10 bg-[#F8FAFC] px-3 py-2 text-left transition hover:border-[#FF5A45] hover:bg-white hover:shadow-xs disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/80"
                >
                  <div className="truncate text-xs font-bold text-[#17132B] dark:text-white">
                    {acc.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {acc.role}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT AUTH CARD */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-[#E5E2F0] bg-white p-6 shadow-sm sm:p-8 dark:border-[#2A2542] dark:bg-[#171429]">
            {pendingVerifyEmail ? (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="font-display text-xl font-bold">
                  {lang === 'th' ? 'กรุณายืนยันอีเมลของคุณ' : 'Verify your email address'}
                </h2>
                <p className="mx-auto max-w-md text-sm text-slate-600 dark:text-slate-300">
                  {lang === 'th' ? (
                    <>
                      เราได้ส่งลิงก์ยืนยันตัวตนไปยัง <strong>{pendingVerifyEmail}</strong>{' '}
                      คลิกลิงก์ในอีเมลแล้วกลับมาเข้าสู่ระบบเพื่อเริ่มตั้งค่าโปรไฟล์
                    </>
                  ) : (
                    <>
                      We sent a confirmation link to <strong>{pendingVerifyEmail}</strong>. Click
                      the link in your inbox, then sign in to finish onboarding.
                    </>
                  )}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResendVerification()}
                    className="rounded-xl border border-[#E5E2F0] px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60 dark:border-[#2C2746] dark:hover:bg-[#1E1A33]"
                  >
                    {resending
                      ? lang === 'th'
                        ? 'กำลังส่ง...'
                        : 'Sending...'
                      : lang === 'th'
                        ? 'ส่งอีเมลยืนยันอีกครั้ง'
                        : 'Resend Confirmation Email'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingVerifyEmail(null);
                      setMode('signin');
                    }}
                    className="rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white hover:bg-[#6D28D9]"
                  >
                    {lang === 'th' ? 'กลับไปหน้าเข้าสู่ระบบ' : 'Back to Sign In'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6 flex rounded-2xl bg-[#F7F6FB] p-1 dark:bg-[#100D1E]">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                      mode === 'signin'
                        ? 'bg-white text-[#7C3AED] shadow-xs dark:bg-[#1E1A33] dark:text-violet-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'th' ? 'เข้าสู่ระบบ' : 'Sign In'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setErrorMsg(null);
                    }}
                    className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                      mode === 'signup'
                        ? 'bg-white text-[#7C3AED] shadow-xs dark:bg-[#1E1A33] dark:text-violet-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'th' ? 'สร้างบัญชีใหม่' : 'Create Account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('recovery');
                      setErrorMsg(null);
                      setRecoverySent(false);
                    }}
                    className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${
                      mode === 'recovery'
                        ? 'bg-white text-[#7C3AED] shadow-xs dark:bg-[#1E1A33] dark:text-violet-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lang === 'th' ? 'ลืมรหัสผ่าน' : 'Reset Password'}
                  </button>
                </div>

                {errorMsg && (
                  <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                    {errorMsg}
                  </div>
                )}

                {recoverySent && mode === 'recovery' && (
                  <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                    {lang === 'th'
                      ? `ส่งคำแนะนำการตั้งรหัสผ่านใหม่ไปยัง ${email} แล้ว`
                      : `Password reset instructions have been sent to ${email}.`}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-sm font-semibold">
                          {lang === 'th' ? 'ชื่อ-นามสกุล' : 'Full Name'}
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={lang === 'th' ? 'เช่น สมชาย ใจดี' : 'e.g., Somchai Jaidee'}
                          className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] px-3.5 py-2.5 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-sm font-semibold">
                          {lang === 'th' ? 'ประเภทสมาชิก' : 'Member Type'}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['student', 'teacher', 'staff'] as MemberType[]).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setMemberType(t)}
                              className={`rounded-xl border py-2 text-xs font-bold transition ${
                                memberType === t
                                  ? 'border-[#7C3AED] bg-[#EDE9FE] text-[#6D28D9] dark:border-violet-500 dark:bg-violet-950/70 dark:text-violet-200'
                                  : 'border-[#E5E2F0] bg-white text-slate-600 dark:border-[#2C2746] dark:bg-[#1E1A33] dark:text-slate-300'
                              }`}
                            >
                              {translateMemberType(t, lang)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">
                      {lang === 'th' ? 'อีเมล' : 'Email Address'}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="u65123456@ms.kbu.ac.th"
                        className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] py-2.5 pr-3.5 pl-10 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                      />
                    </div>
                  </div>

                  {mode !== 'recovery' && (
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold">
                        {lang === 'th' ? 'รหัสผ่าน' : 'Password'}
                      </label>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full rounded-xl border border-[#E5E2F0] bg-[#F7F6FB] py-2.5 pr-3.5 pl-10 text-sm focus:border-[#7C3AED] focus:bg-white focus:outline-none dark:border-[#2C2746] dark:bg-[#100D1E]"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="kb-primary-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold disabled:opacity-60"
                  >
                    {mode === 'signup' && <UserPlus className="h-4 w-4" />}
                    <span>
                      {submitting
                        ? lang === 'th'
                          ? 'กรุณารอสักครู่...'
                          : 'Please wait...'
                        : mode === 'signin'
                          ? lang === 'th'
                            ? 'เข้าสู่ระบบ KBYOU'
                            : 'Sign In to KBYOU'
                          : mode === 'signup'
                            ? lang === 'th'
                              ? 'สร้างบัญชี KBYOU'
                              : 'Create KBYOU Account'
                            : lang === 'th'
                              ? 'ส่งลิงก์กู้คืนรหัสผ่าน'
                              : 'Send Recovery Link'}
                    </span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
