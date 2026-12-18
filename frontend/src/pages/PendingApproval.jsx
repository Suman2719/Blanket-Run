
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import './PendingApproval.css';

function PendingApproval() {
  return (
    <AuthLayout
      title="Application received!"
      subtitle="Thank you for joining the Blanket Run community."
    >
      <div className="approval-content">
        <div className="approval-icon">✓</div>

        <h3>Your application is under review</h3>

        <p>
          Our admin team will review your registration details.
          You'll be able to access your dashboard once your
          account has been approved.
        </p>

        <div className="approval-status">
          <span className="status-dot"></span>
          Pending admin approval
        </div>

        <div className="approval-info">
          <strong>What's next?</strong>
          <ul>
            <li>Your registration details will be reviewed.</li>
            <li>Our team will update your application status.</li>
            <li>You can sign in once your account is approved.</li>
          </ul>
        </div>

        <Link to="/login" className="approval-login-button">
          Back to login →
        </Link>

        <Link to="/" className="approval-home-link">
          Return to homepage
        </Link>
      </div>
    </AuthLayout>
  );
}

export default PendingApproval;
