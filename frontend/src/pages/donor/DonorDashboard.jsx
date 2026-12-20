
import { useState } from 'react';
import { fetchAuthSession, signOut } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';
import './DonorDashboard.css';

const API_URL = import.meta.env.VITE_API_BASE_URL;

const initialForm = {
  itemType: 'BLANKET',
  quantity: '1',
  condition: 'NEW',
  usableMonths: '6',
  description: '',
  addressLine: '',
  locality: '',
  city: 'Asansol',
  state: 'West Bengal',
  pinCode: '',
};

const itemTypes = [
  ['BLANKET', 'Blankets'],
  ['SWEATER', 'Sweaters'],
  ['JACKET', 'Jackets'],
  ['MUFFLER', 'Mufflers / Scarves'],
  ['WINTER_CAP', 'Winter caps'],
  ['SOCKS', 'Socks'],
  ['GLOVES', 'Gloves'],
  ['THERMAL_TOP', 'Thermal tops'],
  ['THERMAL_BOTTOM', 'Thermal bottoms'],
  ['WARM_SHIRT', 'Warm shirts'],
  ['WARM_PANTS', 'Warm pants'],
  ['FLOOR_MAT', 'Floor mats / Rugs'],
  ['OTHER', 'Other winter essentials'],
];

function DonorDashboard() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess(null);
    setLoading(true);

    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) {
        await signOut();
        navigate('/login', { replace: true });
        return;
      }

      const response = await fetch(`${API_URL}/donations`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemType: form.itemType,
          quantity: Number(form.quantity),
          condition: form.condition,
          usableMonths: Number(form.usableMonths),
          description: form.description,
          pickupAddress: {
            addressLine: form.addressLine,
            locality: form.locality,
            city: form.city,
            state: form.state,
            pinCode: form.pinCode,
          },
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        await signOut();
        navigate('/login', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit donation.');
      }

      setSuccess(data.donation);
      setForm(initialForm);

    } catch (err) {
      console.error('Donation submission error:', err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="donor-page">
      <header className="donor-header">
        <div>
          <h1>Blanket Run</h1>
          <p>Donor Portal</p>
        </div>

        <button className="donor-logout" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <main className="donor-content">
        <section className="donor-welcome">
          <span className="donor-eyebrow">MAKE A DIFFERENCE</span>
          <h2>Welcome, Donor!</h2>
          <p>
            Your winter essentials can bring warmth and comfort
            to someone who needs them.
          </p>
        </section>

        {success && (
          <section className="donation-success" role="status">
            <h3>Donation submitted successfully!</h3>
            <p>
              Your donation has been recorded and is awaiting
              administrator quality review.
            </p>
            <div className="donation-reference">
              <span>Donation ID</span>
              <strong>{success.donationId}</strong>
            </div>
            <div className="donation-status">
              Quality status: {success.qualityStatus}
            </div>
            <button onClick={() => setSuccess(null)}>
              Submit another donation
            </button>
          </section>
        )}

        {!success && (
          <section className="donation-form-card">
            <div className="donation-form-heading">
              <h3>Donate Winter Essentials</h3>
              <p>Enter the details of the items you wish to donate.</p>
            </div>

            {error && (
              <div className="donor-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="donor-form-grid">
                <div className="donor-field">
                  <label htmlFor="itemType">Item category *</label>
                  <select
                    id="itemType"
                    name="itemType"
                    value={form.itemType}
                    onChange={handleChange}
                    required
                  >
                    {itemTypes.map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="donor-field">
                  <label htmlFor="quantity">Quantity (pieces) *</label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    max="10000"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="donor-field">
                  <label htmlFor="condition">Item condition *</label>
                  <select
                    id="condition"
                    name="condition"
                    value={form.condition}
                    onChange={handleChange}
                    required
                  >
                    <option value="NEW">New</option>
                    <option value="GENTLY_USED">Gently used</option>
                    <option value="NEEDS_MINOR_REPAIR">
                      Needs minor repair
                    </option>
                  </select>
                </div>

                <div className="donor-field">
                  <label htmlFor="usableMonths">
                    Estimated usable lifespan (months) *
                  </label>
                  <input
                    id="usableMonths"
                    name="usableMonths"
                    type="number"
                    min="1"
                    max="120"
                    value={form.usableMonths}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="donor-field full-width">
                  <label htmlFor="description">
                    Description {form.itemType === 'OTHER' ? '*' : '(optional)'}
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows="3"
                    maxLength="500"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe the donated items..."
                    required={form.itemType === 'OTHER'}
                  />
                </div>
              </div>

              <div className="donor-address-heading">
                <h4>Pickup Address</h4>
                <p>Where should volunteers collect the donation?</p>
              </div>

              <div className="donor-form-grid">
                <div className="donor-field full-width">
                  <label htmlFor="addressLine">Address line *</label>
                  <input
                    id="addressLine"
                    name="addressLine"
                    value={form.addressLine}
                    onChange={handleChange}
                    placeholder="House number, street, landmark"
                    required
                  />
                </div>

                <div className="donor-field">
                  <label htmlFor="locality">Locality *</label>
                  <input
                    id="locality"
                    name="locality"
                    value={form.locality}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="donor-field">
                  <label htmlFor="city">City *</label>
                  <input
                    id="city"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="donor-field">
                  <label htmlFor="state">State *</label>
                  <input
                    id="state"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="donor-field">
                  <label htmlFor="pinCode">PIN code *</label>
                  <input
                    id="pinCode"
                    name="pinCode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength="6"
                    value={form.pinCode}
                    onChange={handleChange}
                    placeholder="6-digit PIN"
                    required
                  />
                </div>
              </div>

              <div className="donor-review-note">
                <strong>Quality review:</strong> Every donation is reviewed
                by our team before it becomes available for allocation.
                Items needing minor repair cannot be allocated until
                repaired and approved.
              </div>

              <button
                type="submit"
                className="donor-submit"
                disabled={loading}
              >
                {loading ? 'Submitting donation...' : 'Submit Donation'}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

export default DonorDashboard;
