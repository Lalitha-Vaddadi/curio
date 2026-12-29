import { useState } from 'react'
import { Eye, EyeOff, MailCheck, Moon, Sun } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

export function AuthPage() {
  const { login, register, verifyEmail, resendVerification, devVerificationCode } = useAuth()
  const { dark, toggleDark } = useTheme()

  const [mode, setMode] = useState<'login' | 'register' | 'verify'>('login')
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [verifyCode, setVerifyCode] = useState('')
  const [verifyHint, setVerifyHint] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const usernameValid =
    /^[a-zA-Z][a-zA-Z0-9._]{2,23}$/.test(username.trim()) &&
    !/[._]{2}/.test(username) &&
    !/[._]$/.test(username)

  const pwRules = {
    len: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    num: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }
  const passwordStrong = Object.values(pwRules).every(Boolean)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(identifier, password)
      } else if (mode === 'register') {
        const res = await register(username, email, password, displayName)
        if (res.verification_required && !res.user.email_verified) {
          setEmail(res.user.email)
          setMode('verify')
          if (res.email_sent) {
            setVerifyHint(`We sent a 6-digit code to ${res.user.email}. Check Spam/Promotions if not in Inbox.`)
          } else if (res.dev_verification_code) {
            setVerifyHint('Enter your dev verification code below.')
          } else {
            setVerifyHint(null)
            setError(
              res.email_error ||
                'Account created, but verification email could not be delivered. Check server email settings.'
            )
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed'
      setError(msg)
      if (msg.toLowerCase().includes('verify your email') && identifier.includes('@')) {
        const cleanEmail = identifier.trim()
        setEmail(cleanEmail)
        setMode('verify')
        void resendVerification(cleanEmail)
          .then((r) => {
            if (r.emailSent) {
              setError(null)
              setVerifyHint(`We sent a fresh 6-digit code to ${cleanEmail}. Check Inbox or Spam.`)
            } else if (r.devCode) {
              setError(null)
              setVerifyHint('Enter your dev verification code below.')
            } else if (r.message) {
              setError(r.message)
            }
          })
          .catch(() => {})
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await verifyEmail(email, verifyCode.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#141513]">
      <div
        className={`notebook-paper mx-auto flex min-h-screen w-full max-w-[430px] flex-col shadow-[0_0_50px_rgba(0,0,0,0.6)] ${
          dark ? 'border-x border-[#262926]' : 'border-x border-[#2E302C]'
        }`}
      >
        <div className="flex flex-1 flex-col justify-center px-5 py-6">
          <div className="mb-7 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <img src="/icon.svg" alt="Curio" className="h-14 w-14 rounded-2xl border border-[#D6CFC0] shadow-md dark:border-[#2F323C]" />
              <div>
                <h1 className="text-[34px] font-extrabold leading-none tracking-tight">Curio</h1>
                <p className="text-muted mt-1 font-serif text-base italic">Explore things that interest you.</p>
              </div>
            </div>
            <button type="button" onClick={toggleDark} aria-label="Toggle theme" className="icon-btn shrink-0">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="glass-card rounded-[26px] p-5">
            {mode === 'verify' ? (
              <form onSubmit={handleVerify} className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#AAB996] bg-[#CAD8B8] text-[#181A17]">
                    <MailCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Verify your email</h2>
                    <p className="text-muted text-xs">{email}</p>
                  </div>
                </div>

                {verifyHint && <p className="text-xs opacity-85">{verifyHint}</p>}
                {devVerificationCode && (
                  <p className="rounded-xl border border-[#15803D]/30 bg-[#15803D]/10 px-3 py-2 text-xs font-bold text-[#15803D] dark:border-[#4ADE80]/30 dark:text-[#4ADE80]">
                    Dev code: <span className="font-mono">{devVerificationCode}</span>
                  </p>
                )}

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="6-digit code"
                  className="input-field text-center font-mono text-lg tracking-widest"
                />

                {error && <p className="text-sm font-medium text-[#DC2626] dark:text-[#F87171]">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-highlighter w-full rounded-full py-3.5 text-base font-bold"
                >
                  {submitting ? 'Verifying...' : 'Verify & Continue'}
                </button>

                <div className="flex justify-between text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null)
                      void resendVerification(email)
                        .then((r) => {
                          if (r.emailSent) {
                            setVerifyHint('Code resent! Check Inbox or Spam.')
                          } else if (r.devCode) {
                            setVerifyHint('Dev code refreshed below.')
                          } else {
                            setVerifyHint(null)
                            setError(r.message || 'Verification email could not be sent.')
                          }
                        })
                        .catch((err) => {
                          setError(err instanceof Error ? err.message : 'Failed to resend verification code.')
                        })
                    }}
                    className="text-[#4A627A] hover:underline dark:text-[#B4C5D8]"
                  >
                    Resend code
                  </button>
                  <button type="button" onClick={() => setMode('login')} className="text-muted hover:underline">
                    Back to Sign In
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="pill-muted mb-5 flex rounded-full p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login')
                      setError(null)
                    }}
                    className={`flex-1 rounded-full py-2.5 text-sm font-bold transition ${
                      mode === 'login' ? 'bg-[#CAD8B8] text-[#181A17] shadow-sm' : 'opacity-70'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register')
                      setError(null)
                    }}
                    className={`flex-1 rounded-full py-2.5 text-sm font-bold transition ${
                      mode === 'register' ? 'bg-[#CAD8B8] text-[#181A17] shadow-sm' : 'opacity-70'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  {mode === 'login' ? (
                    <>
                      <input
                        type="text"
                        required
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Username or email"
                        className="input-field"
                      />
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Password"
                          className="input-field pr-11"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 opacity-60"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Full name"
                        className="input-field"
                      />
                      <div>
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value.toLowerCase())}
                          placeholder="Username (e.g. maya_k)"
                          className="input-field"
                        />
                        {username.length > 0 && (
                          <p
                            className={`mt-1 px-1 text-[11px] font-semibold ${
                              usernameValid
                                ? 'text-[#15803D] dark:text-[#4ADE80]'
                                : 'text-[#EA580C] dark:text-[#FB923C]'
                            }`}
                          >
                            {usernameValid
                              ? '✓ Valid username format'
                              : '3-24 chars, starts with a letter, only a-z, 0-9, . or _'}
                          </p>
                        )}
                      </div>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email address"
                        className="input-field"
                      />
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Strong password"
                          className="input-field pr-11"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 opacity-60"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      {password.length > 0 && (
                        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#D6CFC0] bg-black/[0.03] p-3 font-mono text-[11px] font-semibold dark:border-[#2F323C] dark:bg-black/25">
                          <span className={pwRules.len ? 'text-[#15803D] dark:text-[#4ADE80]' : 'opacity-45'}>
                            ✓ 8+ characters
                          </span>
                          <span className={pwRules.upper ? 'text-[#15803D] dark:text-[#4ADE80]' : 'opacity-45'}>
                            ✓ Uppercase (A-Z)
                          </span>
                          <span className={pwRules.lower ? 'text-[#15803D] dark:text-[#4ADE80]' : 'opacity-45'}>
                            ✓ Lowercase (a-z)
                          </span>
                          <span className={pwRules.num ? 'text-[#15803D] dark:text-[#4ADE80]' : 'opacity-45'}>
                            ✓ Number (0-9)
                          </span>
                          <span className={pwRules.special ? 'text-[#15803D] dark:text-[#4ADE80]' : 'opacity-45'}>
                            ✓ Special (!@#$...)
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  {error && <p className="text-sm font-medium text-[#DC2626] dark:text-[#F87171]">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting || (mode === 'register' && (!usernameValid || !passwordStrong))}
                    className="btn-highlighter w-full rounded-full py-3.5 text-base font-bold disabled:opacity-40"
                  >
                    {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
