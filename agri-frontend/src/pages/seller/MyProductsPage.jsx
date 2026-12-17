import { useCallback, useEffect, useRef, useState } from 'react';
import { productApi } from '../../api/productApi';
import { AsyncButton } from '../../components/AsyncButton';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { FormField } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { formatCurrencyEtb } from '../../utils/formatters';

const EMPTY_FORM = {
  categoryId: '', name: '', description: '', price: '', quantity: '', unit: 'KG', location: '', lowStockThreshold: '5',
};

export function MyProductsPage() {
  const { token, user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [csvSubmitting, setCsvSubmitting] = useState(false);
  const [csvResult, setCsvResult] = useState(null);
  const [csvError, setCsvError] = useState('');
  const [csvRowErrors, setCsvRowErrors] = useState([]);
  const csvInputRef = useRef(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, activeRes, hiddenRes] = await Promise.all([
        productApi.listCategories(token),
        productApi.search(token, { sellerId: user.id, status: 'ACTIVE', size: 100 }),
        productApi.search(token, { sellerId: user.id, status: 'HIDDEN', size: 100 }),
      ]);
      setCategories(cats);
      setProducts([...activeRes.items, ...hiddenRes.items]);
      if (!form.categoryId && cats[0]) {
        setForm((f) => ({ ...f, categoryId: cats[0].id }));
      }
    } catch (err) {
      setError(err.message || 'Could not load your products.');
    } finally {
      setLoading(false);
    }
  }, [token, user.id]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.categoryId) errs.categoryId = 'Select a category.';
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (Number(form.price) <= 0) errs.price = 'Price must be greater than zero.';
    if (Number(form.quantity) < 0 || form.quantity === '') errs.quantity = 'Quantity cannot be negative.';
    if (form.location.trim().length < 2) errs.location = 'Location is required.';
    setErrors(errs);
    setError('');
    setMessage('');
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        quantity: Number(form.quantity),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
      };
      if (editingId) {
        await productApi.update(token, editingId, payload);
        setMessage('Product updated successfully.');
      } else {
        await productApi.create(token, payload);
        setMessage('Product created successfully.');
      }
      setEditingId(null);
      setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
      await loadAll();
    } catch (err) {
      const mapped = {};
      (err.fieldErrors || []).forEach((fe) => { mapped[fe.field] = fe.message; });
      if (Object.keys(mapped).length) setErrors(mapped);
      setError(err.message || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (productId, file) => {
    if (!file) return;
    setError('');
    setMessage('');
    try {
      await productApi.uploadImage(token, productId, file);
      setMessage('Image uploaded.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    }
  };

  const toggleVisibility = async (p) => {
    setError('');
    try {
      if (p.status === 'ACTIVE') await productApi.hide(token, p.id);
      else await productApi.restore(token, p.id);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Visibility update failed.');
    }
  };

  const handleCsvImport = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setCsvError('Please choose a CSV file first.');
      setCsvResult(null);
      setCsvRowErrors([]);
      return;
    }
    setCsvSubmitting(true);
    setCsvError('');
    setCsvResult(null);
    setCsvRowErrors([]);
    try {
      const res = await productApi.importCsv(token, csvFile);
      setCsvResult(res);
      setCsvFile(null);
      if (csvInputRef.current) {
        csvInputRef.current.value = '';
      }
      await loadAll();
    } catch (err) {
      setCsvError(err.message || 'CSV import failed.');
      setCsvRowErrors(err.fieldErrors || []);
    } finally {
      setCsvSubmitting(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>My Agricultural Products</h1>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      {message ? <div className="alert alert-success">{message}</div> : null}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>{editingId ? 'Edit Product' : 'Register New Product'}</h2>
        <form onSubmit={handleSave} noValidate>
          <div className="row-flex">
            <div style={{ flex: '1 1 200px' }}>
              <FormField id="p-name" label="Product Name" error={errors.name}>
                <input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </FormField>
            </div>
            <div style={{ flex: '1 1 180px' }}>
              <FormField id="p-cat" label="Category" error={errors.categoryId}>
                <select id="p-cat" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </FormField>
            </div>
            <div style={{ width: 120 }}>
              <FormField id="p-price" label="Price (ETB)" error={errors.price}>
                <input id="p-price" type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </FormField>
            </div>
            <div style={{ width: 120 }}>
              <FormField id="p-qty" label="Quantity" error={errors.quantity}>
                <input id="p-qty" type="number" step="0.001" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </FormField>
            </div>
            <div style={{ width: 120 }}>
              <FormField id="p-unit" label="Unit">
                <select id="p-unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                  {['KG', 'QUINTAL', 'LITRE', 'PIECE', 'BAG'].map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </FormField>
            </div>
            <div style={{ flex: '1 1 150px' }}>
              <FormField id="p-loc" label="Location" error={errors.location}>
                <input id="p-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </FormField>
            </div>
            <div style={{ width: 120 }}>
              <FormField id="p-thresh" label="Low-Stock Alert">
                <input id="p-thresh" type="number" min="0" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} />
              </FormField>
            </div>
          </div>
          <FormField id="p-desc" label="Description">
            <textarea id="p-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          <div style={{ display: 'flex', gap: 8 }}>
            <AsyncButton type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Add Product'}</AsyncButton>
            {editingId ? (
              <button type="button" className="btn btn-secondary" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}>
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="products-card-header">
          <div className="products-card-title-group">
            <h2 style={{ margin: 0 }}>Listed Products</h2>
          </div>
          <form onSubmit={handleCsvImport} className="products-csv-form" aria-label="Import products from CSV">
            <input
              id="csv-import-file"
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              aria-label="Choose Product CSV File"
              className="products-csv-file-input"
              onChange={(e) => {
                setCsvFile(e.target.files?.[0] || null);
                setCsvError('');
                setCsvResult(null);
                setCsvRowErrors([]);
              }}
            />
            <label
              htmlFor="csv-import-file"
              className="btn btn-secondary products-csv-pick"
              title="Select a CSV file containing your agricultural products to bulk import"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="M8 13h8M8 17h5" />
              </svg>
              <span>{csvFile ? 'Change Product CSV File' : 'Choose Product CSV File'}</span>
            </label>
            {csvFile ? (
              <span className="products-csv-selected" title={csvFile.name}>{csvFile.name}</span>
            ) : null}
            <AsyncButton
              type="submit"
              className="btn btn-primary products-csv-submit"
              loading={csvSubmitting}
              loadingText="Importing Products..."
              title="Validate all CSV rows and import products into your catalogue"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>Upload & Validate Product CSV</span>
            </AsyncButton>
          </form>
        </div>

        {csvError ? <div className="alert alert-error" role="alert">{csvError}</div> : null}
        {csvResult ? (
          <div className="alert alert-success">Successfully imported {csvResult.importedCount} products.</div>
        ) : null}
        {csvRowErrors.length > 0 ? (
          <table className="products-csv-errors">
            <thead>
              <tr><th>Line</th><th>Validation Error</th></tr>
            </thead>
            <tbody>
              {csvRowErrors.map((re, idx) => (
                <tr key={idx}><td>{re.field}</td><td>{re.message}</td></tr>
              ))}
            </tbody>
          </table>
        ) : null}

        <DataStateWrapper loading={loading} empty={products.length === 0} emptyMessage="You have not registered any products yet.">
          <div className="products-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Images</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.categoryName}</td>
                    <td>{formatCurrencyEtb(p.price)} / {p.unit}</td>
                    <td>{p.quantity} {p.unit}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      {p.images?.length || 0}/5{' '}
                      <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={`Upload image for ${p.name}`}
                        onChange={(e) => handleImageUpload(p.id, e.target.files?.[0])} style={{ maxWidth: 170 }} />
                    </td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => {
                        setEditingId(p.id);
                        setForm({
                          categoryId: p.categoryId, name: p.name, description: p.description || '',
                          price: String(p.price), quantity: String(p.quantity), unit: p.unit,
                          location: p.location, lowStockThreshold: String(p.lowStockThreshold),
                        });
                      }}>Edit</button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleVisibility(p)}>
                        {p.status === 'ACTIVE' ? 'Hide' : 'Restore'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataStateWrapper>
      </div>
    </div>
  );
}
