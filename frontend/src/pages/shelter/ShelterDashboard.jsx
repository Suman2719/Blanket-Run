
import { useEffect, useState } from 'react';
import { fetchAuthSession, signOut } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';
import './ShelterDashboard.css';

const API_URL =
  'https://k04h2nhdy6.execute-api.ap-south-1.amazonaws.com';

const ITEM_TYPES = [
  'BLANKET',
  'SWEATER',
  'JACKET',
  'MUFFLER',
  'WINTER_CAP',
  'SOCKS',
  'GLOVES',
  'THERMAL_TOP',
  'THERMAL_BOTTOM',
  'WARM_SHIRT',
  'WARM_PANTS',
  'FLOOR_MAT',
  'OTHER',
];

const RECIPIENT_GROUPS = [
  'GENERAL',
  'CHILDREN',
  'ADULTS',
  'ELDERLY',
];

const emptyForm = {
  itemType: 'BLANKET',
  recipientGroup: 'GENERAL',
  requiredQuantity: '10',
  usableStock: '0',
  urgency: 'MEDIUM',
  seasonEndDate: '',
};

function ShelterDashboard() {
  const navigate = useNavigate();

  const [needs, setNeeds] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function getToken() {
    const session = await fetchAuthSession();
    return session.tokens?.idToken?.toString();
  }

  async function loadNeeds() {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();

      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_URL}/shelter/needs`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        setError(data.message || 'You are not authorised to access shelter needs.');
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load requirements.');
      }

      setNeeds(data.needs || []);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNeeds();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleEdit(need) {
    setEditingId(need.needId);

    setForm({
      itemType: need.itemType || 'BLANKET',
      recipientGroup: need.recipientGroup || 'GENERAL',
      requiredQuantity: String(need.requiredQuantity ?? 0),
      usableStock: String(need.usableStock ?? 0),
      urgency: need.urgency || 'MEDIUM',
      seasonEndDate: need.seasonEndDate || '',
    });

    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    const requiredQuantity = Number(form.requiredQuantity);
    const usableStock = Number(form.usableStock);

    if (
      !Number.isInteger(requiredQuantity) ||
      requiredQuantity < 1 ||
      requiredQuantity > 100000
    ) {
      setError('Required quantity must be a positive whole number.');
      setSaving(false);
      return;
    }

    if (
      !Number.isInteger(usableStock) ||
      usableStock < 0 ||
      usableStock > requiredQuantity
    ) {
      setError('Usable stock must be between zero and required quantity.');
      setSaving(false);
      return;
    }

    try {
      const token = await getToken();

      const payload = {
        itemType: form.itemType,
        recipientGroup: form.recipientGroup,
        requiredQuantity,
        usableStock,
        urgency: form.urgency,
        seasonEndDate: form.seasonEndDate,
      };

      const isEditing = Boolean(editingId);

      if (isEditing) {
        payload.needId = editingId;
      }

      const response = await fetch(`${API_URL}/shelter/needs`, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save requirement.');
      }

      setMessage(
        isEditing
          ? 'Requirement updated successfully.'
          : 'Requirement added successfully.'
      );

      resetForm();
      await loadNeeds();
    } catch (err) {
      setError(err.message || 'Unable to save requirement.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="shelter-dashboard">
      <header className="shelter-header">
        <div>
          <span className="shelter-eyebrow">BLANKET RUN</span>
          <h1>Shelter Dashboard</h1>
          <p>Manage your winter essentials and track your shelter's needs.</p>
        </div>

        <button className="shelter-logout" onClick={handleLogout}>
          Sign Out
        </button>
      </header>

      <main className="shelter-content">
        <section className="shelter-stats">
          <article className="shelter-stat">
            <span>Total Requirements</span>
            <strong>{needs.length}</strong>
          </article>

          <article className="shelter-stat">
            <span>Total Items Needed</span>
            <strong>
              {needs.reduce(
                (sum, need) => sum + Number(need.requiredQuantity || 0),
                0
              )}
            </strong>
          </article>

          <article className="shelter-stat">
            <span>Unmet Requirements</span>
            <strong>
              {needs.reduce(
                (sum, need) =>
                  sum +
                  Math.max(
                    0,
                    Number(need.requiredQuantity || 0) -
                      Number(need.usableStock || 0) -
                      Number(need.reservedQuantity || 0)
                  ),
                0
              )}
            </strong>
          </article>
        </section>

        <section className="shelter-form-section">
          <div className="shelter-section-heading">
            <div>
              <span className="shelter-eyebrow">SHELTER INVENTORY</span>
              <h2>{editingId ? 'Update Requirement' : 'Add a Requirement'}</h2>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="shelter-form">
            <div className="shelter-form-grid">
              <label>
                Item Type
                <select
                  name="itemType"
                  value={form.itemType}
                  onChange={handleChange}
                  required
                >
                  {ITEM_TYPES.map((item) => (
                    <option key={item} value={item}>
                      {item.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Recipient Group
                <select
                  name="recipientGroup"
                  value={form.recipientGroup}
                  onChange={handleChange}
                  required
                >
                  {RECIPIENT_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Required Quantity
                <input
                  type="number"
                  name="requiredQuantity"
                  min="1"
                  max="100000"
                  value={form.requiredQuantity}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Currently Usable Stock
                <input
                  type="number"
                  name="usableStock"
                  min="0"
                  max="100000"
                  value={form.usableStock}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Urgency
                <select
                  name="urgency"
                  value={form.urgency}
                  onChange={handleChange}
                  required
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </label>

              <label>
                Winter Season End Date
                <input
                  type="date"
                  name="seasonEndDate"
                  value={form.seasonEndDate}
                  onChange={handleChange}
                  required
                />
              </label>
            </div>

            {error && <p className="shelter-error">{error}</p>}
            {message && <p className="shelter-success">{message}</p>}

            <div className="shelter-form-actions">
              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Requirement'
                    : 'Add Requirement'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="shelter-cancel"
                  onClick={resetForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="shelter-needs-section">
          <div className="shelter-section-heading">
            <div>
              <span className="shelter-eyebrow">CURRENT STATUS</span>
              <h2>Your Requirements</h2>
            </div>

            <button
              className="shelter-refresh"
              onClick={loadNeeds}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="shelter-empty">Loading requirements...</p>
          ) : needs.length === 0 ? (
            <p className="shelter-empty">
              No requirements added yet. Add your first requirement above.
            </p>
          ) : (
            <div className="shelter-needs-grid">
              {needs.map((need) => {
                const required = Number(need.requiredQuantity || 0);
                const stock = Number(need.usableStock || 0);
                const reserved = Number(need.reservedQuantity || 0);
                const unmet = Math.max(0, required - stock - reserved);
                const percentage =
                  required > 0
                    ? Math.min(100, ((stock + reserved) / required) * 100)
                    : 0;

                return (
                  <article className="shelter-need-card" key={need.needId}>
                    <div className="shelter-need-top">
                      <div>
                        <h3>{(need.itemType || '').replaceAll('_', ' ')}</h3>
                        <span>{need.recipientGroup}</span>
                      </div>

                      <span
                        className={`shelter-urgency ${(
                          need.urgency || 'MEDIUM'
                        ).toLowerCase()}`}
                      >
                        {need.urgency || 'MEDIUM'}
                      </span>
                    </div>

                    <div className="shelter-quantity-row">
                      <span>Required</span>
                      <strong>{required}</strong>
                    </div>

                    <div className="shelter-quantity-row">
                      <span>Usable stock</span>
                      <strong>{stock}</strong>
                    </div>

                    <div className="shelter-quantity-row">
                      <span>Reserved</span>
                      <strong>{reserved}</strong>
                    </div>

                    <div className="shelter-quantity-row unmet">
                      <span>Still needed</span>
                      <strong>{unmet}</strong>
                    </div>

                    <div className="shelter-progress">
                      <div
                        className="shelter-progress-fill"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <p className="shelter-season">
                      Season ends: {need.seasonEndDate || 'Not specified'}
                    </p>

                    <button
                      className="shelter-edit"
                      onClick={() => handleEdit(need)}
                    >
                      Edit Requirement
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default ShelterDashboard;
