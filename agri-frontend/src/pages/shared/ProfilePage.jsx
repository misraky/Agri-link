import { useState } from 'react';
import { authApi } from '../../api/authApi';
import { AsyncButton } from '../../components/AsyncButton';
import { FormField } from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';

export function ProfilePage() {
  const { token, user, updateUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [businessName, setBusinessName] = useState(user?.sellerProfile?.businessName || '');
  const [sellerLocation, setSellerLocation] = useState(user?.sellerProfile?.location || '');
  const [sellerDescription, setSellerDescription] = useState(user?.sellerProfile?.description || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const updated = await authApi.updateMe(token, {
        fullName, phone, businessName, sellerLocation, sellerDescription,
      });
      updateUser(updated);
      setMsg('Profile updated.');
    } catch (err) {
      setError(err.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-header"><h1>My Profile</h1></div>
      {error ? <div className="alert alert-error">{error}</div> : null}
      {msg ? <div className="alert alert-success">{msg}</div> : null}
      <div className="card">
        <p><strong>Email:</strong> {user?.email} · <strong>Role:</strong> {user?.role}</p>
        <form onSubmit={handleSave}>
          <FormField id="prof-name" label="Full Name">
            <input id="prof-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </FormField>
          <FormField id="prof-phone" label="Phone">
            <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </FormField>
          {user?.role === 'SELLER' ? (
            <>
              <FormField id="prof-biz" label="Business Name">
                <input id="prof-biz" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
              </FormField>
              <FormField id="prof-loc" label="Location">
                <input id="prof-loc" value={sellerLocation} onChange={(e) => setSellerLocation(e.target.value)} />
              </FormField>
              <FormField id="prof-desc" label="Description">
                <textarea id="prof-desc" rows={3} value={sellerDescription} onChange={(e) => setSellerDescription(e.target.value)} />
              </FormField>
            </>
          ) : null}
          <AsyncButton type="submit" loading={saving}>Save Profile</AsyncButton>
        </form>
      </div>
    </div>
  );
}
