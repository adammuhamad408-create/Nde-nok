import { BRAND } from './CinemaArt.jsx'

function Field({ id, label, type, value, error, errorId, disabled, onChange, onClearError, autoComplete, inputMode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        disabled={disabled}
        autoComplete={autoComplete}
        inputMode={inputMode}
        required
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={errorId}
        onChange={(event) => {
          onChange(event.target.value)
          if (error) onClearError(id)
        }}
      />
      <div className="err" id={errorId} role="alert">
        {error}
      </div>
    </div>
  )
}

export function LoginFields({
  email,
  password,
  errors,
  status,
  loading,
  disabled,
  onSubmit,
  onEmailChange,
  onPasswordChange,
  onClearError,
}) {
  return (
    <form id="login-form" noValidate onSubmit={onSubmit}>
      <Field
        id="email"
        label="Email"
        type="email"
        value={email}
        error={errors.email}
        errorId="email-err"
        disabled={disabled}
        onChange={onEmailChange}
        onClearError={onClearError}
        autoComplete="email"
        inputMode="email"
      />
      <div className="field field-spacing">
        <Field
          id="password"
          label="Kata sandi"
          type="password"
          value={password}
          error={errors.password}
          errorId="password-err"
          disabled={disabled}
          onChange={onPasswordChange}
          onClearError={onClearError}
          autoComplete="current-password"
        />
      </div>
      <button type="submit" className="btn btn-block" disabled={loading || disabled}>
        {loading ? 'Memasuk...' : 'Masuk'}
      </button>
      <p className="hint status" role="status">
        {status}
      </p>
      <p className="hint">Lupa kata sandi? Minta reset ke admin timmu.</p>
    </form>
  )
}

export function SignupFields({
  name,
  email,
  password,
  confirm,
  errors,
  status,
  loading,
  disabled,
  onSubmit,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onConfirmChange,
  onClearError,
  onModeChange,
  showIntro = true,
}) {
  return (
    <>
      {showIntro && (
        <>
          <div className="login-top">
            <span className="brand-inline">
              <svg className="brand-mark" viewBox="0 0 48 48" role="img" aria-label={BRAND}>
                <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="3" />
                <circle cx="24" cy="24" r="5" fill="currentColor" />
                <circle cx="24" cy="12" r="4" fill="currentColor" />
                <circle cx="34" cy="28" r="4" fill="currentColor" />
                <circle cx="14" cy="28" r="4" fill="currentColor" />
                <circle cx="34" cy="20" r="4" fill="currentColor" />
                <circle cx="14" cy="20" r="4" fill="currentColor" />
              </svg>
              <span>{BRAND}</span>
            </span>
          </div>

          <div className="login-head">
            <h2 id="signup-title">Buat akun baru</h2>
            <p className="hint">Isi nama, email, dan kata sandi. Kamu langsung bisa masuk setelah daftar.</p>
          </div>
        </>
      )}

      <form id="signup-form" noValidate onSubmit={onSubmit}>
        <Field
          id="signup-name"
          label="Nama lengkap"
          type="text"
          value={name}
          error={errors.name}
          errorId="signup-name-err"
          disabled={disabled}
          onChange={onNameChange}
          onClearError={onClearError}
          autoComplete="name"
        />
        <div className="field field-spacing">
          <Field
            id="signup-email"
            label="Email"
            type="email"
            value={email}
            error={errors.email}
            errorId="signup-email-err"
            disabled={disabled}
            onChange={onEmailChange}
            onClearError={onClearError}
            autoComplete="email"
            inputMode="email"
          />
        </div>
        <div className="field field-spacing">
          <Field
            id="signup-password"
            label="Kata sandi"
            type="password"
            value={password}
            error={errors.password}
            errorId="signup-password-err"
            disabled={disabled}
            onChange={onPasswordChange}
            onClearError={onClearError}
            autoComplete="new-password"
          />
        </div>
        <div className="field field-spacing">
          <Field
            id="signup-confirm"
            label="Konfirmasi kata sandi"
            type="password"
            value={confirm}
            error={errors.confirm}
            errorId="signup-confirm-err"
            disabled={disabled}
            onChange={onConfirmChange}
            onClearError={onClearError}
            autoComplete="new-password"
          />
        </div>

        <button type="submit" className="btn btn-block" disabled={loading || disabled}>
          {loading ? 'Membuat...' : 'Buat akun'}
        </button>
        <p className="hint status" role="status">
          {status}
        </p>
      </form>

      <p className="hint">
        Sudah punya akun?{' '}
        <button type="button" className="linklike" disabled={disabled} onClick={() => onModeChange('login')}>
          Sign In
        </button>
      </p>
    </>
  )
}