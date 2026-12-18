
import './AuthLayout.css';

function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-page">
      <div className="auth-left">
        <a href="/" className="auth-brand">
          <span className="auth-brand-icon">❄</span> 
          <span>blanket<span className="brand-highlight">run</span></span>
        </a>

        <div className="auth-message">
          <span className="auth-eyebrow">WARMTH BEGINS WITH YOU</span>
          <h1>
            Together, we can make
            <span> every winter warmer.</span>
          </h1>
          <p>
            Connecting donors, shelters and volunteers to bring
            warmth to those who need it most.
          </p>
        </div>

        <p className="auth-footer">
          Made with warmth in Asansol, West Bengal. ♥
        </p>
      </div>

      <div className="auth-right">
        <div className="auth-form-container">
          <a href="/" className="back-home">← Back to home</a>

          <div className="auth-heading">
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
