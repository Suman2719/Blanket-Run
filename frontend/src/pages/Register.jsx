
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import './Register.css';

function Register() {
  const [role, setRole] = useState('donor');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();

    alert('Registration will be connected to Amazon Cognito.');
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join our community and help make winter warmer."
    >
      <form className="register-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="fullName">Full name</label>
          <input
            type="text"
            id="fullName"
            placeholder="Enter your full name"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="registerEmail">Email address</label>
          <input
            type="email"
            id="registerEmail"
            placeholder="Enter your email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="registerPassword">Password</label>
          <div className="password-wrapper">
            <input
              type={showPassword ? 'text' : 'password'}
              id="registerPassword"
              placeholder="Create a password"
              minLength={8}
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
          <small>Use at least 8 characters.</small>
        </div>

        <div className="form-group">
          <label htmlFor="role">I want to join as a</label>
          <select
            id="role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="donor">Donor</option>
            <option value="shelter">Shelter</option>
            <option value="volunteer">Volunteer</option>
          </select>
        </div>

        {role === 'shelter' && (
          <div className="form-group">
            <label htmlFor="shelterName">Shelter / Organization name</label>
            <input
              type="text"
              id="shelterName"
              placeholder="Enter organization name"
              required
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="phone">Phone number</label>
          <input
            type="tel"
            id="phone"
            placeholder="Enter your phone number"
            required
          />
        </div>

        <button type="submit" className="register-button">
          Create account <span>→</span>
        </button>

        <p className="approval-note">
          Shelter and Volunteer registrations require administrator approval.
        </p>

        <p className="login-prompt">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Register;
