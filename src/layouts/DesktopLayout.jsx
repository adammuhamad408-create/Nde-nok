import { BRAND, FilmReelMark, ProjectorArt } from '../components/CinemaArt.jsx'
import { LoginFields, SignupFields } from '../components/AuthFields.jsx'
import LearningDashboard from '../components/LearningDashboard.jsx'

function DesktopLanding({ onLogin, onSignup }) {
  return (
    <section className="page is-active" aria-labelledby="hero-title">
      <div className="split intro">
        <div className="panel-media" aria-hidden="true">
          <ProjectorArt />
        </div>
        <div className="panel-brand">
          <header className="brand-row">
            <FilmReelMark />
            <span className="brand-name">{BRAND}</span>
          </header>
          <h1 id="hero-title">Welcome Back</h1>
          <p className="welcome-note">
            To keep connected with us please
            <br />
            login with your personal info
          </p>
          <div className="actions">
            <button type="button" className="btn btn-outline-light" onClick={onLogin}>
              Masuk
            </button>
            <button type="button" className="btn btn-ghost-light" onClick={onSignup}>
              Buat akun
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function AuthSlider({ auth, active }) {
  const { mode, animating, loading, status, errors, login, signup, switchMode, submitLogin, submitSignup, onClearError } =
    auth
  const isSignup = mode === 'signup'
  const loginDisabled = isSignup || animating

  return (
    <section className={`page${active ? ' is-active' : ''}`} aria-labelledby={isSignup ? 'signup-title' : 'login-title'}>
      <div className={`slider ${mode}`} data-mode={mode}>
        <div className="form-layer">
          <div className={`panel-form-wrap ${isSignup ? 'is-signup' : 'is-login'}`}>
            <div className={`panel-form form-login ${isSignup ? 'is-inactive' : ''}`}>
              <div className="login-top">
                <span className="brand-inline">
                  <FilmReelMark />
                  <span>{BRAND}</span>
                </span>
              </div>

              <div className="login-head">
                <h2 id="login-title">Welcome Back</h2>
                <p className="hint">Masuk dengan email dan kata sandi akun kamu.</p>
              </div>

              <LoginFields
                email={login.email}
                password={login.password}
                errors={errors}
                status={status}
                loading={loading}
                disabled={loginDisabled}
                onSubmit={submitLogin}
                onEmailChange={login.onEmailChange}
                onPasswordChange={login.onPasswordChange}
                onClearError={onClearError}
              />
            </div>

            <div className={`panel-form form-signup ${isSignup ? '' : 'is-inactive'}`}>
              <SignupFields
                name={signup.name}
                email={signup.email}
                password={signup.password}
                confirm={signup.confirm}
                errors={errors}
                status={status}
                loading={loading}
                disabled={!isSignup || animating}
                onSubmit={submitSignup}
                onNameChange={signup.onNameChange}
                onEmailChange={signup.onEmailChange}
                onPasswordChange={signup.onPasswordChange}
                onConfirmChange={signup.onConfirmChange}
                onClearError={onClearError}
                onModeChange={switchMode}
              />
            </div>
          </div>
        </div>

        <div className="slider-overlay">
          <div className="overlay-inner">
            <div className="overlay-panel overlay-left">
              <span className="brand-inline brand-inline-light">
                <FilmReelMark />
                <span>{BRAND}</span>
              </span>
              <h2>Welcome Back</h2>
              <p>To keep connected with us please login with your personal info</p>
              <button
                type="button"
                className="btn btn-outline-light"
                disabled={animating}
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
              <div className="overlay-art" aria-hidden="true">
                <ProjectorArt />
              </div>
            </div>

            <div className="overlay-panel overlay-right">
              <span className="brand-inline brand-inline-light">
                <FilmReelMark />
                <span>{BRAND}</span>
              </span>
              <h2>Halo, Teman!</h2>
              <p>
                Enter your personal details
                <br />
                and start journey with us
              </p>
              <button
                type="button"
                className="btn btn-outline-light"
                disabled={animating}
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
              <div className="overlay-art" aria-hidden="true">
                <ProjectorArt />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function DesktopLayout({ page, auth, email, onSignOut, onLandingLogin, onLandingSignup }) {
  let content = null
  if (page === 'landing') content = <DesktopLanding onLogin={onLandingLogin} onSignup={onLandingSignup} />
  else if (page === 'login' || page === 'signup') content = <AuthSlider auth={auth} active />
  else if (page === 'dashboard') content = <LearningDashboard variant="desktop" email={email} onSignOut={onSignOut} />

  return (
    <div className="shell shell-desktop" data-page={page}>
      {content}
    </div>
  )
}