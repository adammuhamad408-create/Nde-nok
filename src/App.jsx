import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'
import DesktopLayout from './layouts/DesktopLayout.jsx'
import MobileLayout from './layouts/MobileLayout.jsx'
import { useIsMobile } from './hooks/useIsMobile.js'

const LANDING = 'landing'
const AUTH = 'auth'
const DASHBOARD = 'dashboard'

export default function App() {
  const [session, setSession] = useState(null)
  const [booted, setBooted] = useState(false)
  const [view, setView] = useState(LANDING)
  const [authMode, setAuthMode] = useState('login')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [signupName, setSignupName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [signupConfirm, setSignupConfirm] = useState('')

  const [errors, setErrors] = useState({ email: '', password: '', name: '', confirm: '' })
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [animating, setAnimating] = useState(false)
  const timerRef = useRef(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    []
  )

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setBooted(true)
      if (data.session) setView(DASHBOARD)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession) setView(DASHBOARD)
      else setView(LANDING)
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  const switchMode = (next) => {
    if (next === authMode || animating) return
    setAnimating(true)
    setAuthMode(next)
    timerRef.current = setTimeout(() => setAnimating(false), 650)
  }

  const clearError = (key) => {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev))
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    setStatus('')

    const nextErrors = { email: '', password: '' }
    if (!loginEmail.trim()) nextErrors.email = 'Email masih kosong.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim()))
      nextErrors.email = 'Format email tidak valid.'
    if (!loginPassword) nextErrors.password = 'Kata sandi masih kosong.'

    setErrors((prev) => ({ ...prev, email: nextErrors.email, password: nextErrors.password }))
    if (nextErrors.email || nextErrors.password) {
      document.getElementById(nextErrors.email ? 'email' : 'password')?.focus()
      return
    }

    setLoading(true)
    setStatus('Memasuk...')
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      })
      if (error) throw error
      setSession(data.session)
      setView(DASHBOARD)
    } catch (err) {
      const msg = err?.message || 'Gagal masuk. Coba lagi.'
      setStatus(msg.startsWith('Invalid login') ? 'Email atau kata sandi salah.' : msg)
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async (event) => {
    event.preventDefault()
    setStatus('')

    const nextErrors = { name: '', email: '', password: '', confirm: '' }
    if (!signupName.trim()) nextErrors.name = 'Nama masih kosong.'
    if (!signupEmail.trim()) nextErrors.email = 'Email masih kosong.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signupEmail.trim()))
      nextErrors.email = 'Format email tidak valid.'
    if (!signupPassword) nextErrors.password = 'Kata sandi masih kosong.'
    else if (signupPassword.length < 8) nextErrors.password = 'Kata sandi minimal 8 karakter.'
    if (!signupConfirm) nextErrors.confirm = 'Konfirmasi masih kosong.'
    else if (signupPassword && signupConfirm !== signupPassword)
      nextErrors.confirm = 'Kata sandi tidak cocok.'

    setErrors(nextErrors)

    const firstInvalid = nextErrors.name
      ? 'signup-name'
      : nextErrors.email
        ? 'signup-email'
        : nextErrors.password
          ? 'signup-password'
          : 'signup-confirm'
    const hasError = nextErrors.name || nextErrors.email || nextErrors.password || nextErrors.confirm
    if (hasError) {
      document.getElementById(firstInvalid)?.focus()
      return
    }

    setLoading(true)
    setStatus('Membuat akun...')
    try {
      const { data, error } = await supabase.auth.signUp({
        email: signupEmail.trim(),
        password: signupPassword,
        options: { data: { full_name: signupName.trim() } },
      })
      if (error) throw error
      if (data.session) {
        setSession(data.session)
        setView(DASHBOARD)
      } else {
        setStatus('Akun dibuat. Cek email kamu untuk mengonfirmasi, lalu masuk.')
      }
    } catch (err) {
      const msg = err?.message || 'Gagal membuat akun. Coba lagi.'
      setStatus(
        msg.startsWith('User already registered')
          ? 'Email sudah terdaftar. Silakan Sign In.'
          : msg
      )
    } finally {
      setLoading(false)
    }
  }

  const showAuth = (mode) => {
    setAuthMode(mode)
    setView(AUTH)
  }

  const page = !booted ? 'loading' : session ? DASHBOARD : view === AUTH ? authMode : LANDING

  const auth = {
    mode: authMode,
    animating,
    loading,
    status,
    errors,
    login: {
      email: loginEmail,
      password: loginPassword,
      onEmailChange: setLoginEmail,
      onPasswordChange: setLoginPassword,
    },
    signup: {
      name: signupName,
      email: signupEmail,
      password: signupPassword,
      confirm: signupConfirm,
      onNameChange: setSignupName,
      onEmailChange: setSignupEmail,
      onPasswordChange: setSignupPassword,
      onConfirmChange: setSignupConfirm,
    },
    switchMode,
    submitLogin: handleLogin,
    submitSignup: handleSignup,
    onClearError: clearError,
  }

  const isMobile = useIsMobile()
  const sharedProps = {
    page,
    auth,
    email: session?.user?.email ?? '',
    onSignOut: () => supabase.auth.signOut(),
    onLandingLogin: () => showAuth('login'),
    onLandingSignup: () => showAuth('signup'),
  }

  return (
    <main className="app" data-view={page}>
      {page === 'loading' ? (
        <div className="loading">Memuat...</div>
      ) : isMobile ? (
        <MobileLayout {...sharedProps} />
      ) : (
        <DesktopLayout {...sharedProps} />
      )}
    </main>
  )
}