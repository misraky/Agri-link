import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/otherApis';
import { productApi } from '../../api/productApi';
import { AsyncButton } from '../../components/AsyncButton';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { FormField } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';

export function CategoriesPage() {
  const { token } = useAuth();
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCategories(await productApi.listCategories(token, true));
    } catch (err) {
      setError(err.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const createCategory = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await adminApi.createCategory(token, { name, description, active: true });
      setName('');
      setDescription('');
      await load();
    } catch (err) {
      setError(err.message || 'Could not create category.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    setError('');
    try {
      await adminApi.updateCategory(token, c.id, { name: c.name, description: c.description, active: !c.active });
      await load();
    } catch (err) {
      setError(err.message || 'Update failed.');
    }
  };

  const removeCategory = async (id) => {
    setError('');
    try {
      await adminApi.deleteCategory(token, id);
      await load();
    } catch (err) {
      setError(err.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <div className="page-header"><h1>Manage Categories</h1></div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      <div className="card">
        <form onSubmit={createCategory} className="row-flex">
          <FormField id="cat-name" label="Category Name">
            <input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField id="cat-desc" label="Description">
            <input id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          <AsyncButton type="submit" loading={saving} style={{ marginBottom: 12 }}>Create Category</AsyncButton>
        </form>
      </div>
      <DataStateWrapper loading={loading} empty={categories.length === 0}>
        <div className="card">
          <div className="table-scroll">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.description}</td>
                  <td><StatusBadge status={c.active ? 'ACTIVE' : 'HIDDEN'} /></td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleActive(c)}>
                      {c.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeCategory(c.id)}>
                      Delete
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
