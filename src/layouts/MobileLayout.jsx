import { BRAND, FilmReelMark, ProjectorArt } from '../components/CinemaArt.jsx'
import { LoginFields, SignupFields } from '../components/AuthFields.jsx'
import LearningDashboard from '../components/LearningDashboard.jsx'

function MobileLanding({ onLogin, onSignup }) {
  return (
    <section className="page is-active" aria-labelledby="hero-title">
      <div className="m-landing">
        <span className="m-brand">
          <FilmReelMark />
          <span>{BRAND}</span>
        </span>
        <div className="m-landing-body">
          <h1 id="hero-title">Welcome Back</h1>
          <p className="hint">Masuk dengan email dan kata sandi akun kamu.</p>
          <div className="m-actions">
            <button type="button" className="btn btn-block" onClick={onLogin}>
              Masuk
            </button>
            <button type="button" className="btn btn-ghost btn-block" onClick={onSignup}>
              Buat akun
            </button>
          </div>
        </div>
        <div className="m-art" aria-hidden="true">
          <ProjectorArt />
        </div>
      </div>
    </section>
  )
}

function MobileAuth({ auth }) {
  const { mode, animating, loading, status, errors, login, signup, switchMode, submitLogin, submitSignup, onClearError } =
    auth
  const isSignup = mode === 'signup'
  const titleId = isSignup ? 'signup-title' : 'login-title'

  return (
    <section className="page is-active" aria-labelledby={titleId}>
      <div className="m-auth">
        <div className="m-auth-top">
          <span className="brand-inline">
            <FilmReelMark />
            <span>{BRAND}</span>
          </span>
          <div className="seg" role="group" aria-label="Mode masuk atau daftar">
            <button
              type="button"
              className={!isSignup ? 'is-active' : ''}
              aria-pressed={!isSignup}
              disabled={animating}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={isSignup ? 'is-active' : ''}
              aria-pressed={isSignup}
              disabled={animating}
              onClick={() => switchMode('signup')}
            >
              Daftar
            </button>
          </div>
        </div>

        <div className="m-auth-head">
          <h2 id={titleId}>{isSignup ? 'Buat akun baru' : 'Welcome Back'}</h2>
          <p className="hint">
            {isSignup
              ? 'Isi nama, email, dan kata sandi. Kamu langsung bisa masuk setelah daftar.'
              : 'Masuk dengan email dan kata sandi akun kamu.'}
          </p>
        </div>

        {isSignup ? (
          <SignupFields
            name={signup.name}
            email={signup.email}
            password={signup.password}
            confirm={signup.confirm}
            errors={errors}
            status={status}
            loading={loading}
            disabled={animating}
            onSubmit={submitSignup}
            onNameChange={signup.onNameChange}
            onEmailChange={signup.onEmailChange}
            onPasswordChange={signup.onPasswordChange}
            onConfirmChange={signup.onConfirmChange}
            onClearError={onClearError}
            onModeChange={switchMode}
            showIntro={false}
          />
        ) : (
          <LoginFields
            email={login.email}
            password={login.password}
            errors={errors}
            status={status}
            loading={loading}
            disabled={animating}
            onSubmit={submitLogin}
            onEmailChange={login.onEmailChange}
            onPasswordChange={login.onPasswordChange}
            onClearError={onClearError}
          />
        )}
      </div>
    </section>
  )
}

export default function MobileLayout({ page, auth, email, onSignOut, onLandingLogin, onLandingSignup }) {
  let content = null
  if (page === 'landing') content = <MobileLanding onLogin={onLandingLogin} onSignup={onLandingSignup} />
  else if (page === 'login' || page === 'signup') content = <MobileAuth auth={auth} />
  else if (page === 'dashboard') content = <LearningDashboard variant="mobile" email={email} onSignOut={onSignOut} />

  return (
    <div className="shell shell-mobile" data-page={page}>
      {content}
    </div>
  )
}