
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
            <label htmlFor="organizationName">Organization name</label>
            <input
              type="text"
              id="organizationName"
              placeholder="Enter shelter / organization name"
              required
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="fullName">
            {role === 'shelter' ? 'Contact person name' : 'Full name'}
          </label>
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
          <label htmlFor="phone">Phone number</label>
          <input
            type="tel"
            id="phone"
            placeholder="Enter your phone number"
            pattern="[0-9]{10}"
            maxLength={10}
            required
          />
        </div>

        <div className="address-heading">
          <h3>Address details</h3>
          <p>Where can we locate you?</p>
        </div>

        <div className="form-group">
          <label htmlFor="addressLine">House / Building / Street</label>
          <input
            type="text"
            id="addressLine"
            placeholder="House number, building, street"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="locality">Area / Locality</label>
          <input
            type="text"
            id="locality"
            placeholder="Enter your area or locality"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="city">City</label>
          <input
            type="text"
            id="city"
            placeholder="Enter your city"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="state">State</label>
          <input
            type="text"
            id="state"
            placeholder="Enter your state"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="pinCode">PIN code</label>
          <input
            type="text"
            id="pinCode"
            placeholder="Enter 6-digit PIN code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
          />
        </div>

        {role === 'shelter' && (
          <div className="form-group">
            <label htmlFor="capacity">Shelter capacity (residents)</label>
            <input
              type="number"
              id="capacity"
              placeholder="Enter maximum resident capacity"
              min="1"
              required
            />
          </div>
        )}

        {role === 'volunteer' && (
          <div className="form-group">
            <label htmlFor="availability">Availability</label>
            <select id="availability" required>
              <option value="">Select your availability</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekends">Weekends</option>
              <option value="both">Both weekdays and weekends</option>
            </select>
          </div>
        )}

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
