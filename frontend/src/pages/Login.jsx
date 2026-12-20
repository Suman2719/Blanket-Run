
import { useState } from 'react';
import { Link , useNavigate } from 'react-router-dom';
import { signIn , signOut , fetchAuthSession , getCurrentUser } from 'aws-amplify/auth';
import AuthLayout from '../layouts/AuthLayout';
import './Login.css';

function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

 const handleSubmit = async (event) => {
  event.preventDefault();
  setError('');
  setMessage('');
  setLoading(true);

  try {
    // Clear any previous authenticated session
  try {
    await getCurrentUser();
    await signOut();
  } catch (sessionError) {
    if (sessionError.name !== 'UserUnAuthenticatedException') {
      throw sessionError;
    }
  }

    const result = await signIn({
      username: email.trim().toLowerCase(),
      password,
    });

    if (!result.isSignedIn) {
      const step = result.nextStep.signInStep;

      if (step === 'CONFIRM_SIGN_UP') {
        setError('Please verify your email address before signing in.');
      } else if (step === 'RESET_PASSWORD') {
        setError('You need to reset your password before continuing.');
      } else if (step === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        setError('You must set a new password before continuing.');
      } else {
        setError(`Additional verification required: ${step}`);
      }

      return;
    }

    // Get the authenticated Cognito ID token
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();

    if (!idToken) {
      throw new Error('Unable to retrieve authentication token.');
    }

    // Fetch the user's profile from our protected API
    const response = await fetch(
      `${import.meta.env.VITE_API_BASE_URL}/profile`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      }
    );

    const profile = await response.json();

    if (!response.ok) {
      throw new Error(profile.message || 'Unable to retrieve your profile.');
    }

    // Redirect according to role and approval status
    if (profile.approvalStatus !== 'ACTIVE') {
      navigate('/pending-approval', { replace: true });
      return;
    }

    const dashboardRoutes = {
      DONOR: '/donor/dashboard',
      SHELTER: '/shelter/dashboard',
      VOLUNTEER: '/volunteer/dashboard',
      ADMIN: '/admin/dashboard',
    };

    const destination = dashboardRoutes[profile.role];

    if (!destination) {
      throw new Error('Your account has an invalid role.');
    }

    navigate(destination, { replace: true });

  } catch (err) {
    console.error('Login error:', err);
    if (err.message === 'User profile not found') {
  await signOut();
  setError(
    'Your account is authenticated, but its profile is missing. Please contact the administrator.'
  );
}

    else if (err.name === 'NotAuthorizedException') {
      setError('Incorrect email or password.');
    } else if (err.name === 'UserNotFoundException') {
      setError('No account found with this email address.');
    } else if (err.name === 'UserNotConfirmedException') {
      setError('Please verify your email address first.');
    } else if (err.name === 'TooManyRequestsException') {
      setError('Too many attempts. Please try again later.');
    } else {
      setError(err.message || 'Unable to sign in. Please try again.');
    }
  } finally {
    setLoading(false);
  }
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
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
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
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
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

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className="login-success" role="status">
            {message}
          </p>
        )}

        <button
          type="submit"
          className="login-button"
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign in'}
          {!loading && <span>→</span>}
        </button>

        <p className="register-prompt">
          Don't have an account?{' '}
          <Link to="/register">Create an account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
