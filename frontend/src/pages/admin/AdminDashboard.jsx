
import { useCallback, useEffect, useState } from 'react';
import { fetchAuthSession, signOut } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

const API_URL = import.meta.env.VITE_API_BASE_URL;

function AdminDashboard() {
  const navigate = useNavigate();

  // Registration applications
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState('');
  const [filter, setFilter] = useState('ALL');

  // Donation reviews
  const [donations, setDonations] = useState([]);
  const [donationsLoading, setDonationsLoading] = useState(true);
  const [donationProcessingId, setDonationProcessingId] = useState('');

  // Shared messages
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const getToken = async () => {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();

    if (!token) {
      throw new Error('Your session has expired. Please sign in again.');
    }

    return token;
  };

  // Load pending registration applications
  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/admin/applications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        await signOut();
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load applications.');
      }

      setApplications(data.applications || []);
    } catch (err) {
      console.error('Load applications error:', err);
      setError(err.message || 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // Load donations waiting for quality review
  const loadDonations = useCallback(async () => {
    setDonationsLoading(true);

    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/admin/donations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        await signOut();
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load donations.');
      }

      setDonations(data.donations || []);
    } catch (err) {
      console.error('Load donations error:', err);
      setError(err.message || 'Unable to load donations.');
    } finally {
      setDonationsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadApplications();
    loadDonations();
  }, [loadApplications, loadDonations]);

  // Approve or reject a registration application
  const handleDecision = async (userId, decision) => {
    const action = decision === 'APPROVED' ? 'approve' : 'reject';

    if (!window.confirm(`Are you sure you want to ${action} this application?`)) {
      return;
    }

    setProcessingId(userId);
    setError('');
    setMessage('');

    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/admin/applications`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, decision }),
      });

      const data = await response.json();

      if (response.status === 401) {
        await signOut();
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update application.');
      }

      setMessage(data.message);
      await loadApplications();
    } catch (err) {
      console.error('Application decision error:', err);
      setError(err.message || 'Unable to process application.');
    } finally {
      setProcessingId('');
    }
  };

  // Approve, mark for repair, or reject a donation
  const handleDonationDecision = async (donationId, decision) => {
    const actionLabels = {
      APPROVED: 'approve',
      NEEDS_REPAIR: 'mark for minor repair',
      REJECTED: 'reject',
    };

    const action = actionLabels[decision];

    if (!window.confirm(`Are you sure you want to ${action} this donation?`)) {
      return;
    }

    setDonationProcessingId(donationId);
    setError('');
    setMessage('');

    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/admin/donations`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ donationId, decision }),
      });

      const data = await response.json();

      if (response.status === 401) {
        await signOut();
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update donation.');
      }

      setMessage(data.message);
      await loadDonations();
    } catch (err) {
      console.error('Donation decision error:', err);
      setError(err.message || 'Unable to process donation.');
    } finally {
      setDonationProcessingId('');
    }
  };

  const filteredApplications =
    filter === 'ALL'
      ? applications
      : applications.filter((app) => app.role === filter);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const refreshAll = async () => {
    setMessage('');
    await Promise.all([loadApplications(), loadDonations()]);
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <h1>Blanket Run</h1>
          <p>Administration Portal</p>
        </div>

        <button className="admin-logout" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <main className="admin-content">
        <section className="admin-welcome">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h2>Management Dashboard</h2>
            <p>
              Manage registrations and review donated winter essentials.
            </p>
          </div>

          <button
            className="admin-refresh"
            onClick={refreshAll}
            disabled={loading || donationsLoading}
          >
            {loading || donationsLoading ? 'Loading...' : '↻ Refresh All'}
          </button>
        </section>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Pending applications</span>
            <strong>{applications.length}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Shelters</span>
            <strong>
              {applications.filter((app) => app.role === 'SHELTER').length}
            </strong>
          </div>

          <div className="admin-stat-card">
            <span>Volunteers</span>
            <strong>
              {applications.filter((app) => app.role === 'VOLUNTEER').length}
            </strong>
          </div>

          <div className="admin-stat-card">
            <span>Donations to review</span>
            <strong>{donations.length}</strong>
          </div>
        </section>

        {error && (
          <div className="admin-alert admin-error" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="admin-alert admin-success" role="status">
            {message}
          </div>
        )}

        {/* Registration Requests */}
        <section className="admin-applications">
          <div className="admin-section-heading">
            <div>
              <h3>Registration Requests</h3>
              <p>Review shelter and volunteer applications.</p>
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filter applications"
            >
              <option value="ALL">All applications</option>
              <option value="SHELTER">Shelters</option>
              <option value="VOLUNTEER">Volunteers</option>
            </select>
          </div>

          {loading ? (
            <div className="admin-empty">Loading applications...</div>
          ) : filteredApplications.length === 0 ? (
            <div className="admin-empty">
              <h3>No pending applications</h3>
              <p>There are currently no applications waiting for review.</p>
            </div>
          ) : (
            <div className="admin-application-list">
              {filteredApplications.map((app) => (
                <article className="admin-application-card" key={app.userId}>
                  <div className="admin-card-top">
                    <div>
                      <span className={`admin-role ${app.role.toLowerCase()}`}>
                        {app.role}
                      </span>
                      <h3>{app.organizationName || app.fullName}</h3>

                      {app.organizationName && (
                        <p className="admin-contact">
                          Contact: {app.fullName}
                        </p>
                      )}
                    </div>

                    <span className="admin-pending">Pending</span>
                  </div>

                  <div className="admin-details">
                    <p><strong>Email:</strong> {app.email}</p>
                    <p><strong>Phone:</strong> {app.phone}</p>

                    <p>
                      <strong>Address:</strong>{' '}
                      {[
                        app.address?.addressLine,
                        app.address?.locality,
                        app.address?.city,
                        app.address?.state,
                        app.address?.pinCode,
                      ].filter(Boolean).join(', ')}
                    </p>

                    {app.role === 'SHELTER' && (
                      <p>
                        <strong>Shelter capacity:</strong> {app.capacity}
                      </p>
                    )}

                    {app.role === 'VOLUNTEER' && (
                      <p>
                        <strong>Availability:</strong> {app.availability}
                      </p>
                    )}

                    {app.createdAt && (
                      <p>
                        <strong>Registered:</strong>{' '}
                        {new Date(app.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    )}
                  </div>

                  <div className="admin-card-actions">
                    <button
                      className="admin-approve"
                      disabled={processingId === app.userId}
                      onClick={() => handleDecision(app.userId, 'APPROVED')}
                    >
                      {processingId === app.userId ? 'Processing...' : 'Approve'}
                    </button>

                    <button
                      className="admin-reject"
                      disabled={processingId === app.userId}
                      onClick={() => handleDecision(app.userId, 'REJECTED')}
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Donation Quality Review */}
        <section className="admin-applications admin-donations">
          <div className="admin-section-heading">
            <div>
              <h3>Donation Quality Review</h3>
              <p>
                Inspect donated winter essentials before making them available
                for allocation.
              </p>
            </div>

            <button
              className="admin-refresh"
              onClick={loadDonations}
              disabled={donationsLoading}
            >
              {donationsLoading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>

          {donationsLoading ? (
            <div className="admin-empty">Loading donations...</div>
          ) : donations.length === 0 ? (
            <div className="admin-empty">
              <h3>No donations awaiting review</h3>
              <p>
                New donor submissions will appear here for quality inspection.
              </p>
            </div>
          ) : (
            <div className="admin-application-list">
              {donations.map((donation) => (
                <article
                  className="admin-application-card admin-donation-card"
                  key={donation.donationId}
                >
                  <div className="admin-card-top">
                    <div>
                      <span className="admin-role donor">
                        DONATION
                      </span>
                      <h3>
                        {donation.itemType.replaceAll('_', ' ')}
                      </h3>
                      <p className="admin-contact">
                        Donated by: {donation.donorName || 'Donor'}
                      </p>
                    </div>

                    <span className="admin-pending">Pending Review</span>
                  </div>

                  <div className="admin-details">
                    <p>
                      <strong>Quantity:</strong> {donation.quantity}
                    </p>
                    <p>
                      <strong>Condition:</strong>{' '}
                      {donation.condition?.replaceAll('_', ' ')}
                    </p>
                    <p>
                      <strong>Expected usable duration:</strong>{' '}
                      {donation.usableMonths} months
                    </p>

                    {donation.description && (
                      <p>
                        <strong>Description:</strong> {donation.description}
                      </p>
                    )}

                    <p>
  <strong>Pickup address:</strong>{' '}
  {typeof donation.pickupAddress === 'string'
    ? donation.pickupAddress
    : [
        donation.pickupAddress?.addressLine,
        donation.pickupAddress?.locality,
        donation.pickupAddress?.city,
        donation.pickupAddress?.state,
        donation.pickupAddress?.pinCode,
        donation.pickupAddress?.country,
      ]
        .filter(Boolean)
        .join(', ')}
</p>

                    {donation.createdAt && (
                      <p>
                        <strong>Submitted:</strong>{' '}
                        {new Date(donation.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    )}
                  </div>

                  <div className="admin-card-actions admin-donation-actions">
                    <button
                      className="admin-approve"
                      disabled={donationProcessingId === donation.donationId}
                      onClick={() =>
                        handleDonationDecision(donation.donationId, 'APPROVED')
                      }
                    >
                      {donationProcessingId === donation.donationId
                        ? 'Processing...'
                        : 'Approve'}
                    </button>

                    <button
                      className="admin-repair"
                      disabled={donationProcessingId === donation.donationId}
                      onClick={() =>
                        handleDonationDecision(
                          donation.donationId,
                          'NEEDS_REPAIR'
                        )
                      }
                    >
                      Needs Minor Repair
                    </button>

                    <button
                      className="admin-reject"
                      disabled={donationProcessingId === donation.donationId}
                      onClick={() =>
                        handleDonationDecision(donation.donationId, 'REJECTED')
                      }
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
