import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import BrandMark from '../components/BrandMark';
import { Button } from '../components/ui/button';
import { useAuth } from '../contexts/AuthContext';
import { googleAuthError } from '../lib/authForm';
import { getSessionToken } from '../lib/fetch';
import { getFirebaseAuth, isFirebaseReady } from '../lib/firebase';
import { preloadDashboard } from '../lib/pageLoaders';

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

function FormError({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export default function Login() {
  const { state } = useLocation();
  const { user, loading, loginWithGoogle } = useAuth();
  const configured = isFirebaseReady();
  const [error, setError] = useState(configured ? '' : 'Firebase er ikke satt opp i dette bygget.');
  const [submitting, setSubmitting] = useState(false);
  const submitRef = useRef(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) submitRef.current?.focus();
  }, []);

  if (user) {
    return <Navigate to={state?.from || '/dashboard'} replace />;
  }

  if (loading && getSessionToken()) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-secondary">Laster...</p>
        </div>
      </div>
    );
  }

  const signIn = async () => {
    if (submittingRef.current) return;
    const auth = getFirebaseAuth();
    if (!auth) {
      setError('Firebase er ikke satt opp i dette bygget.');
      return;
    }

    preloadDashboard();
    const provider = new GoogleAuthProvider();
    submittingRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      const result = await signInWithPopup(auth, provider);
      await loginWithGoogle(result.user, { force: true });
      toast.success('Innlogget');
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectError) {
          setError(googleAuthError(redirectError));
        }
      } else {
        setError(err?.code ? googleAuthError(err) : err.message || 'Noe gikk galt. Prøv igjen.');
      }
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-[100svh] grid-rows-[minmax(240px,43svh)_1fr] md:grid-cols-[53fr_47fr] md:grid-rows-1">
      <div className="login-cover relative isolate flex flex-col justify-between overflow-hidden bg-sunken p-6 sm:p-10 lg:p-14 xl:p-16">
        <img
          src={`${process.env.PUBLIC_URL}/pitch.webp`}
          fetchPriority="high"
          className="login-photo absolute inset-0 -z-20 h-full w-full object-cover object-[50%_35%] hue-rotate-[28deg]"
          alt=""
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(3,14,15,.55),transparent_35%,rgba(3,14,15,.06)_50%,rgba(3,14,15,.92))]"
          aria-hidden="true"
        />
        <div className="brand-lockup flex items-center gap-2.5">
          <BrandMark className="lg:h-10 lg:w-10" />
          Bet-Tracker
        </div>
        <p className="login-headline font-display text-[clamp(2rem,10vw,3.5rem)] font-bold uppercase leading-[1.1] text-white md:text-[clamp(2.25rem,5.6vw,6.75rem)]">
          <span>Alle spillene dine</span> <span className="text-primary-strong">på ett sted.</span>
        </p>
      </div>
      <section className="flex items-center justify-center px-6 py-10 sm:px-12" aria-labelledby="login-title">
        <div className="login-form w-full max-w-[388px]">
          <h1 id="login-title" className="font-display text-[40px] font-bold uppercase leading-none lg:text-[52px]">
            Velkommen
          </h1>
          <p className="mt-3 text-[15px] leading-6 text-text-secondary lg:text-base">
            Logg inn for å registrere spill, se resultatene dine og følge utviklingen over tid.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              signIn();
            }}
          >
            <Button
              ref={submitRef}
              data-testid="google-login-btn"
              type="submit"
              disabled={submitting || !configured}
              aria-busy={submitting}
              className="mb-4 mt-8 h-12 w-full gap-3 border border-border bg-white text-[15px] font-semibold text-[#0b0f0f] shadow-none hover:bg-white/90 [&_svg]:size-[18px]"
            >
              {submitting ? <Loader2 className="animate-spin" /> : <GoogleMark />}
              {submitting ? 'Logger inn...' : 'Fortsett med Google'}
            </Button>
            <FormError message={error} />
          </form>
          <p className="mt-1 text-center text-[13px] leading-5 text-text-secondary">
            Første gang her? Vi oppretter en konto for deg.
          </p>
          <div className="mt-8 flex justify-center border-t border-border pt-5">
            <Link
              to="/personvern"
              state={state}
              className="inline-flex items-center gap-2 rounded-md py-1 text-[13px] text-text-secondary transition-colors hover:text-primary"
              data-testid="privacy-link"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Personvern
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
