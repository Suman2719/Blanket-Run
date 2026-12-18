
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import './Login.css';

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();

    alert('Login functionality will be connected to Amazon Cognito.');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your Blanket Run account."
    >
      <form className="login-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <input
            type="email"
            id="email"
            placeholder="Enter your email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>

          <div className="password-wrapper">
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              placeholder="Enter your password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div className="login-options">
          <label className="remember-option">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            Remember me
          </label>

          <Link to="/forgot-password">Forgot password?</Link>
        </div>

        <button type="submit" className="login-button">
          Sign in <span>→</span>
        </button>

        <p className="register-prompt">
          Don't have an account? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
