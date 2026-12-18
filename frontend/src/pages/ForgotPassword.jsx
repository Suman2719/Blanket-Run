
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import './ForgotPassword.css';

function ForgotPassword() {
  const [email, setEmail] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();

    alert('Password reset functionality will be connected to Amazon Cognito.');
  };

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Don't worry. Enter your registered email address and we'll help you reset your password."
    >
      <form className="forgot-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="resetEmail">Email address</label>
          <input
            type="email"
            id="resetEmail"
            placeholder="Enter your registered email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <button type="submit" className="reset-button">
          Send reset instructions <span>→</span>
        </button>

        <p className="forgot-login">
          Remember your password? <Link to="/login">Back to login</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default ForgotPassword;
