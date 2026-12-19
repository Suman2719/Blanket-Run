
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  signUp,
  confirmSignUp,
  resendSignUpCode,
} from 'aws-amplify/auth';

import AuthLayout from '../layouts/AuthLayout';
import './Register.css';

function Register() {
  const [role, setRole] = useState('donor');
  const [showPassword, setShowPassword] = useState(false);

  const [step, setStep] = useState('register');
  const [email, setEmail] = useState('');
  const [confirmationCode, setConfirmationCode] = useState('');

  const [pendingProfile, setPendingProfile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError('');
    setMessage('');
    setLoading(true);

    try {
      const formData = new FormData(event.currentTarget);

      const emailValue = formData.get('registerEmail').trim().toLowerCase();
      const phoneValue = formData.get('phone').trim();

      // Cognito requires phone numbers in international format.
      if (!/^[0-9]{10}$/.test(phoneValue)) {
        throw new Error('Please enter a valid 10-digit phone number.');
      }

      const phoneNumber = `+91${phoneValue}`;

      // Keep the additional registration details for the next backend step.
      const profile = {
        role,
        organizationName: formData.get('organizationName') || '',
        fullName: formData.get('fullName').trim(),
        email: emailValue,
        phone: phoneValue,
        addressLine: formData.get('addressLine').trim(),
        locality: formData.get('locality').trim(),
        city: formData.get('city').trim(),
        state: formData.get('state').trim(),
        pinCode: formData.get('pinCode').trim(),
        capacity: formData.get('capacity') || '',
        availability: formData.get('availability') || '',
      };

      const result = await signUp({
        username: emailValue,
        password: formData.get('registerPassword'),
        options: {
          userAttributes: {
            email: emailValue,
            name: profile.fullName,
            phone_number: phoneNumber,
          },
        },
      });

      setEmail(emailValue);
      setPendingProfile(profile);

      if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
        setStep('verify');
        setMessage(
          'A verification code has been sent to your email address.'
        );
      } else {
        setMessage('Your Cognito registration was completed.');
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (event) => {
    event.preventDefault();

    setError('');
    setMessage('');
    setLoading(true);

    try {
      await confirmSignUp({
        username: email,
        confirmationCode: confirmationCode.trim(),
      });

      setStep('success');
      setMessage('Your email address has been successfully verified.');
    } catch (err) {
      console.error('Verification error:', err);
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await resendSignUpCode({ username: email });

      setMessage('A new verification code has been sent to your email.');
    } catch (err) {
      console.error('Resend code error:', err);
      setError(err.message || 'Unable to resend the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={
        step === 'verify'
          ? 'Verify your email'
          : step === 'success'
            ? 'Email verified'
            : 'Create your account'
      }
      subtitle={
        step === 'verify'
          ? 'Enter the verification code sent to your email.'
          : step === 'success'
            ? 'Your email verification is complete.'
            : 'Join our community and help make winter warmer.'
      }
    >
      {step === 'register' && (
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
                name="organizationName"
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
              name="fullName"
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="registerEmail">Email address</label>
            <input
              type="email"
              id="registerEmail"
              name="registerEmail"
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
                name="registerPassword"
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
            <small>
              At least 8 characters, including uppercase, lowercase, number
              and symbol.
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="phone">Phone number</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              placeholder="Enter your 10-digit phone number"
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
              name="addressLine"
              placeholder="House number, building, street"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="locality">Area / Locality</label>
            <input
              type="text"
              id="locality"
              name="locality"
              placeholder="Enter your area or locality"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="city">City</label>
            <input
              type="text"
              id="city"
              name="city"
              placeholder="Enter your city"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="state">State</label>
            <input
              type="text"
              id="state"
              name="state"
              placeholder="Enter your state"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="pinCode">PIN code</label>
            <input
              type="text"
              id="pinCode"
              name="pinCode"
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
                name="capacity"
                placeholder="Enter maximum resident capacity"
                min="1"
                required
              />
            </div>
          )}

          {role === 'volunteer' && (
            <div className="form-group">
              <label htmlFor="availability">Availability</label>
              <select id="availability" name="availability" required>
                <option value="">Select your availability</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekends">Weekends</option>
                <option value="both">Both weekdays and weekends</option>
              </select>
            </div>
          )}

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create account'}
            {!loading && <span>→</span>}
          </button>

          <p className="approval-note">
            Shelter and Volunteer registrations require administrator approval.
          </p>

          <p className="login-prompt">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      )}

      {step === 'verify' && (
        <form className="register-form" onSubmit={handleVerification}>
          <p className="verification-message">
            We sent a verification code to <strong>{email}</strong>.
            Please check your inbox and spam folder.
          </p>

          <div className="form-group">
            <label htmlFor="confirmationCode">Verification code</label>
            <input
              type="text"
              id="confirmationCode"
              value={confirmationCode}
              onChange={(event) => setConfirmationCode(event.target.value)}
              placeholder="Enter verification code"
              autoComplete="one-time-code"
              required
            />
          </div>

          {error && <p className="auth-error">{error}</p>}
          {message && <p className="auth-success">{message}</p>}

          <button
            type="submit"
            className="register-button"
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Verify email'}
          </button>

          <button
            type="button"
            className="resend-code-button"
            onClick={handleResendCode}
            disabled={loading}
          >
            Resend verification code
          </button>
        </form>
      )}

      {step === 'success' && (
        <div className="register-form">
          <p className="auth-success">{message}</p>

          <p className="verification-message">
            Your authentication account has been verified. Your additional
            registration details still need to be saved through our backend.
          </p>

          <p className="approval-note">
            {pendingProfile?.role === 'shelter' ||
            pendingProfile?.role === 'volunteer'
              ? 'Your registration will require administrator approval after your profile is submitted.'
              : 'Your donor profile will be completed after your registration details are submitted.'}
          </p>

          <Link to="/login" className="register-button register-login-link">
            Continue to sign in
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}

export default Register;
