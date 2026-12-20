import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/otherApis';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';

export function UsersPage() {
  const { token, user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await adminApi.listUsers(token));
    } catch (err) {
      setError(err.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (u) => {
    setError('');
    try {
      await adminApi.updateUserStatus(token, u.id, u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
      await load();
    } catch (err) {
      setError(err.message || 'Status update failed.');
    }
  };

  const changeRole = async (u, nextRole) => {
    setError('');
    try {
      await adminApi.updateUserRole(token, u.id, nextRole);
      await load();
    } catch (err) {
      setError(err.message || 'Role update failed.');
    }
  };

  return (
    <div>
      <div className="page-header"><h1>User Management</h1></div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      <DataStateWrapper loading={loading} empty={users.length === 0}>
        <div className="card">
          <div className="table-scroll">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>
                    <select aria-label={`Role for ${u.email}`} value={u.role} disabled={u.id === me?.id}
                      onChange={(e) => changeRole(u, e.target.value)}>
                      <option value="BUYER">BUYER</option>
                      <option value="SELLER">SELLER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                  <td><StatusBadge status={u.status} /></td>
                  <td>
                    <button type="button" className="btn btn-secondary btn-sm" disabled={u.id === me?.id}
                      onClick={() => toggleStatus(u)}>
                      {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </DataStateWrapper>
    </div>
  );
}
