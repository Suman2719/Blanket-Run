
import { useEffect, useState } from 'react';
import { fetchAuthSession, signOut } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';
import './VolunteerDashboard.css';

const API_URL =
  'https://k04h2nhdy6.execute-api.ap-south-1.amazonaws.com';

function VolunteerDashboard() {
  const navigate = useNavigate();

  const [opportunities, setOpportunities] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function getToken() {
    const session = await fetchAuthSession();
    return session.tokens?.idToken?.toString();
  }

  async function apiRequest(path, options = {}) {
    const token = await getToken();

    if (!token) {
      navigate('/login');
      throw new Error('Please sign in again.');
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });

    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      throw new Error(data.message || 'Your account is not authorised.');
    }

    if (!response.ok) {
      throw new Error(data.message || 'Request failed.');
    }

    return data;
  }

  async function loadDashboard() {
    setLoading(true);
    setError('');

    try {
      const [opportunityData, claimData] = await Promise.all([
        apiRequest('/volunteer/opportunities'),
        apiRequest('/volunteer/claims'),
      ]);

      setOpportunities(opportunityData.opportunities || []);
      setClaims(claimData.claims || []);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleClaim(donation, match) {
    const confirmed = window.confirm(
      `Claim ${donation.quantity} ${donation.itemType.replaceAll('_', ' ')} item(s) for this shelter?`
    );

    if (!confirmed) return;

    setClaimingId(donation.donationId);
    setError('');
    setMessage('');

    try {
      const data = await apiRequest('/volunteer/claims', {
        method: 'POST',
        body: JSON.stringify({
          donationId: donation.donationId,
          shelterId: match.shelterId,
          needId: match.needId,
        }),
      });

      setMessage(data.message || 'Donation claimed successfully.');
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Unable to claim donation.');
    } finally {
      setClaimingId(null);
    }
  }

  async function handleStatusUpdate(claim, status) {
    setUpdatingId(claim.claimId);
    setError('');
    setMessage('');

    try {
      const data = await apiRequest('/volunteer/claims', {
        method: 'PATCH',
        body: JSON.stringify({
          claimId: claim.claimId,
          status,
        }),
      });

      setMessage(data.message || 'Claim status updated.');
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Unable to update claim.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleLogout() {
    await signOut();
    navigate('/login');
  }

  function formatAddress(address) {
    if (!address) return 'Address unavailable';

    if (typeof address === 'string') return address;

    return [
      address.addressLine,
      address.locality,
      address.city,
      address.state,
      address.pinCode,
    ]
      .filter(Boolean)
      .join(', ');
  }

  function formatItem(item) {
    return (item || '').replaceAll('_', ' ');
  }

  return (
    <div className="volunteer-dashboard">
      <header className="volunteer-header">
        <div>
          <span className="volunteer-eyebrow">BLANKET RUN</span>
          <h1>Volunteer Dashboard</h1>
          <p>Make every donation count. Help winter essentials reach those who need them.</p>
        </div>

        <button className="volunteer-logout" onClick={handleLogout}>
          Sign Out
        </button>
      </header>

      <main className="volunteer-content">
        <section className="volunteer-stats">
          <article className="volunteer-stat">
            <span>Available Donations</span>
            <strong>{opportunities.length}</strong>
          </article>

          <article className="volunteer-stat">
            <span>My Claims</span>
            <strong>{claims.length}</strong>
          </article>

          <article className="volunteer-stat">
            <span>Delivered</span>
            <strong>
              {claims.filter((claim) => claim.status === 'DELIVERED').length}
            </strong>
          </article>
        </section>

        {error && <div className="volunteer-alert error">{error}</div>}
        {message && <div className="volunteer-alert success">{message}</div>}

        <section className="volunteer-opportunities">
          <div className="volunteer-section-heading">
            <div>
              <span className="volunteer-eyebrow">MAKE AN IMPACT</span>
              <h2>Available Donations</h2>
              <p>Explore donations and find the shelters that need them.</p>
            </div>

            <button
              className="volunteer-refresh"
              onClick={loadDashboard}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="volunteer-empty">Loading opportunities...</p>
          ) : opportunities.length === 0 ? (
            <p className="volunteer-empty">
              No approved donations are currently available for pickup.
            </p>
          ) : (
            <div className="volunteer-card-grid">
              {opportunities.map((donation) => (
                <article
                  className="volunteer-donation-card"
                  key={donation.donationId}
                >
                  <div className="volunteer-card-heading">
                    <div>
                      <span className="volunteer-eyebrow">DONATION</span>
                      <h3>{formatItem(donation.itemType)}</h3>
                    </div>
                    <span className="volunteer-available">AVAILABLE</span>
                  </div>

                  <div className="volunteer-detail">
                    <span>Quantity</span>
                    <strong>{donation.quantity}</strong>
                  </div>

                  <div className="volunteer-detail">
                    <span>Condition</span>
                    <strong>{formatItem(donation.condition)}</strong>
                  </div>

                  <div className="volunteer-detail">
                    <span>Usable lifespan</span>
                    <strong>{donation.usableMonths} months</strong>
                  </div>

                  <div className="volunteer-address">
                    <strong>Pickup location</strong>
                    <p>{formatAddress(donation.pickupAddress)}</p>
                  </div>

                  {donation.description && (
                    <p className="volunteer-description">
                      {donation.description}
                    </p>
                  )}

                  <div className="volunteer-matches">
                    <h4>Smart Shelter Matches</h4>

                    {!donation.matches?.length ? (
                      <p className="volunteer-no-match">
                        No matching unmet shelter requirement found.
                      </p>
                    ) : (
                      donation.matches.map((match) => (
                        <div
                          className="volunteer-match"
                          key={`${match.shelterId}-${match.needId}`}
                        >
                          <div className="volunteer-match-info">
                            <strong>{formatItem(match.itemType)}</strong>
                            <span>
                              {formatItem(match.recipientGroup)} ·{' '}
                              {match.urgency} urgency
                            </span>
                            <span>
                              Still needed: {match.unmetQuantity}
                            </span>
                            <span>
                              Suggested quantity: {match.suggestedQuantity}
                            </span>
                          </div>

                          <div className="volunteer-match-score">
                            <span>Match score</span>
                            <strong>{match.score}</strong>
                          </div>

                          <button
                            className="volunteer-claim-button"
                            disabled={
                              claimingId === donation.donationId ||
                              match.suggestedQuantity <= 0
                            }
                            onClick={() => handleClaim(donation, match)}
                          >
                            {claimingId === donation.donationId
                              ? 'Claiming...'
                              : 'Claim Donation'}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="volunteer-claims-section">
          <div className="volunteer-section-heading">
            <div>
              <span className="volunteer-eyebrow">YOUR CONTRIBUTION</span>
              <h2>My Pickup & Delivery Claims</h2>
            </div>
          </div>

          {loading ? (
            <p className="volunteer-empty">Loading your claims...</p>
          ) : claims.length === 0 ? (
            <p className="volunteer-empty">
              You haven't claimed any donations yet.
            </p>
          ) : (
            <div className="volunteer-claims-list">
              {claims.map((claim) => (
                <article className="volunteer-claim-card" key={claim.claimId}>
                  <div>
                    <h3>{formatItem(claim.donationId)}</h3>
                    <p>Claim ID: {claim.claimId}</p>
                    <span className={`volunteer-status ${claim.status.toLowerCase()}`}>
                      {formatItem(claim.status)}
                    </span>
                  </div>

                  <div className="volunteer-claim-actions">
                    {claim.status === 'CLAIMED' && (
                      <button
                        disabled={updatingId === claim.claimId}
                        onClick={() =>
                          handleStatusUpdate(claim, 'PICKED_UP')
                        }
                      >
                        Mark Picked Up
                      </button>
                    )}

                    {claim.status === 'PICKED_UP' && (
                      <button
                        disabled={updatingId === claim.claimId}
                        onClick={() =>
                          handleStatusUpdate(claim, 'DELIVERED')
                        }
                      >
                        Mark Delivered
                      </button>
                    )}

                    {claim.status === 'DELIVERED' && (
                      <span className="volunteer-complete">
                        Delivery Completed
                      </span>
                    )}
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

export default VolunteerDashboard;
