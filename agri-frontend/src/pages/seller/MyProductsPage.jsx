import { useCallback, useEffect, useRef, useState } from 'react';
import { productApi } from '../../api/productApi';
import { AsyncButton } from '../../components/AsyncButton';
import { CategorySelect } from '../../components/CategorySelect';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { FormField } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { sortCategoriesForDisplay } from '../../utils/categoryMeta';
import { formatCurrencyEtb } from '../../utils/formatters';

const EMPTY_FORM = {
  categoryId: '', name: '', description: '', price: '', quantity: '', unit: 'KG', location: '', lowStockThreshold: '5',
};

function ProductImageThumb({ token, image, alt }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    if (!image?.id || !token || typeof URL?.createObjectURL !== 'function') {
      setSrc(null);
      return;
    }
    const controller = new AbortController();
    let objectUrl = null;
    productApi
      .fetchImageBlob(token, image.id, controller.signal)
      .then((blob) => {
        if (blob && typeof blob.size === 'number') {
          objectUrl = URL.createObjectURL(blob);
          setSrc(objectUrl);
        }
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [image?.id, token]);

  if (!src) {
    return (
      <div className="products-img-thumb products-img-thumb--placeholder" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      </div>
    );
  }

  return <img src={src} alt={alt} className="products-img-thumb" />;
}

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
  const [uploadingImageForId, setUploadingImageForId] = useState(null);
  const [imageActionKey, setImageActionKey] = useState(null);
  const [csvFile, setCsvFile] = useState(null);
  const [csvSubmitting, setCsvSubmitting] = useState(false);
  const [csvResult, setCsvResult] = useState(null);
  const [csvError, setCsvError] = useState('');
  const [csvRowErrors, setCsvRowErrors] = useState([]);
  const csvInputRef = useRef(null);
  const topAnchorRef = useRef(null);
  const nameInputRef = useRef(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rawCats, activeRes, hiddenRes] = await Promise.all([
        productApi.listCategories(token),
        productApi.search(token, { sellerId: user.id, status: 'ACTIVE', size: 100 }),
        productApi.search(token, { sellerId: user.id, status: 'HIDDEN', size: 100 }),
      ]);
      const cats = sortCategoriesForDisplay(rawCats);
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
    const threshold = form.lowStockThreshold === '' ? 5 : Number(form.lowStockThreshold);
    const errs = {};
    if (!form.categoryId) errs.categoryId = 'Select a category.';
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (!Number.isFinite(Number(form.price)) || Number(form.price) <= 0) errs.price = 'Price must be greater than zero.';
    if (!Number.isFinite(Number(form.quantity)) || Number(form.quantity) < 0 || form.quantity === '') {
      errs.quantity = 'Quantity cannot be negative.';
    }
    if (form.location.trim().length < 2) errs.location = 'Location is required.';
    if (!Number.isFinite(threshold) || threshold < 0) errs.lowStockThreshold = 'Low-stock alert cannot be negative.';
    setErrors(errs);
    setError('');
    setMessage('');
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        price: Number(form.price),
        quantity: Number(form.quantity),
        lowStockThreshold: threshold,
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

  const handleImageUpload = async (productId, fileList, currentCount = 0) => {
    const files = Array.isArray(fileList) ? fileList : fileList ? [fileList] : [];
    if (files.length === 0) return;

    const remaining = Math.max(0, 5 - currentCount);
    if (remaining === 0) {
      setError('A maximum of 5 images is allowed per product.');
      return;
    }

    const batch = files.slice(0, remaining);
    const trimmed = files.length > remaining;
    setError('');
    setMessage('');
    setUploadingImageForId(productId);
    let uploadedCount = 0;

    try {
      for (const file of batch) {
        await productApi.uploadImage(token, productId, file);
        uploadedCount += 1;
      }
      await loadAll();
      const total = Math.min(5, currentCount + uploadedCount);
      const countText = total === 1 ? '1 image' : `${total} images`;
      setMessage(
        trimmed
          ? `Uploaded ${uploadedCount} image${uploadedCount === 1 ? '' : 's'} (max 5 per product). You chose ${countText}.`
          : `You chose ${countText}.`
      );
    } catch (err) {
      if (uploadedCount > 0) {
        await loadAll();
      }
      setError(err.message || 'Image upload failed.');
    } finally {
      setUploadingImageForId(null);
    }
  };

  const handleReplaceImage = async (productId, imageId, file) => {
    if (!file) return;
    const actionKey = `${productId}:${imageId}`;
    setError('');
    setMessage('');
    setImageActionKey(actionKey);
    try {
      await productApi.replaceImage(token, productId, imageId, file);
      await loadAll();
      setMessage('Product image updated.');
    } catch (err) {
      setError(err.message || 'Could not update image.');
    } finally {
      setImageActionKey(null);
    }
  };

  const handleDeleteImage = async (productId, imageId) => {
    const actionKey = `${productId}:${imageId}`;
    setError('');
    setMessage('');
    setImageActionKey(actionKey);
    try {
      await productApi.deleteImage(token, productId, imageId);
      await loadAll();
      setMessage('Product image removed.');
    } catch (err) {
      setError(err.message || 'Could not remove image.');
    } finally {
      setImageActionKey(null);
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

  const editingProduct = editingId ? products.find((item) => item.id === editingId) : null;

  const handleStartEdit = (p) => {
    setErrors({});
    setError('');
    setMessage('');
    setEditingId(p.id);
    setForm({
      categoryId: p.categoryId || categories[0]?.id || '',
      name: p.name || '',
      description: p.description || '',
      price: p.price !== undefined && p.price !== null ? String(p.price) : '',
      quantity: p.quantity !== undefined && p.quantity !== null ? String(p.quantity) : '',
      unit: p.unit || 'KG',
      location: p.location || '',
      lowStockThreshold: p.lowStockThreshold !== undefined && p.lowStockThreshold !== null ? String(p.lowStockThreshold) : '5',
    });
    topAnchorRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    nameInputRef.current?.focus?.({ preventScroll: true });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setErrors({});
    setError('');
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || '' });
  };

  return (
    <div>
      <div ref={topAnchorRef} className="products-top-anchor">
        <div className="page-header"><h1>My Agricultural Products</h1></div>
        {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
        {message ? <div className="alert alert-success">{message}</div> : null}
      </div>

      <div className={`card${editingId ? ' products-form-card is-editing' : ' products-form-card'}`}>
        <div className="products-form-header">
          <h2 style={{ margin: 0 }}>{editingId ? 'Edit Product' : 'Register New Product'}</h2>
          {editingId && editingProduct ? (
            <span className="products-editing-pill">Editing: {editingProduct.name}</span>
          ) : null}
        </div>
        <form onSubmit={handleSave} noValidate>
          <div className="row-flex">
            <div style={{ flex: '1 1 200px' }}>
              <FormField id="p-name" label="Product Name" error={errors.name}>
                <input ref={nameInputRef} id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </FormField>
            </div>
            <div style={{ flex: '1 1 220px' }}>
              <FormField id="p-cat" label="Category" error={errors.categoryId}>
                <CategorySelect
                  id="p-cat"
                  value={form.categoryId}
                  categories={categories}
                  fallbackName={editingProduct?.categoryName || ''}
                  onChange={(nextCategoryId) => {
                    setForm((prev) => ({ ...prev, categoryId: nextCategoryId }));
                    if (errors.categoryId) setErrors((prev) => ({ ...prev, categoryId: '' }));
                  }}
                />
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
              <FormField id="p-thresh" label="Low-Stock Alert" error={errors.lowStockThreshold}>
                <input id="p-thresh" type="number" min="0" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} />
              </FormField>
            </div>
          </div>
          <FormField id="p-desc" label="Description">
            <textarea id="p-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </FormField>
          {editingProduct ? (
            <div className="products-edit-images">
              <div className="products-edit-images-head">
                <strong>Product Images ({editingProduct.images?.length || 0}/5)</strong>
                {(editingProduct.images?.length || 0) < 5 ? (
                  <>
                    <input
                      id={`edit-add-img-${editingProduct.id}`}
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      aria-label={`Add image while editing ${editingProduct.name}`}
                      className="products-img-file-input"
                      disabled={uploadingImageForId === editingProduct.id}
                      onChange={(e) => {
                        const picked = Array.from(e.target.files || []);
                        e.target.value = '';
                        handleImageUpload(editingProduct.id, picked, editingProduct.images?.length || 0);
                      }}
                    />
                    <label
                      htmlFor={`edit-add-img-${editingProduct.id}`}
                      className={`btn btn-secondary btn-sm products-img-btn${uploadingImageForId === editingProduct.id ? ' is-disabled' : ''}`}
                    >
                      {uploadingImageForId === editingProduct.id
                        ? 'Uploading...'
                        : (editingProduct.images?.length || 0) === 0
                          ? 'Add Product Image'
                          : 'Add Another Image'}
                    </label>
                  </>
                ) : null}
              </div>
              {editingProduct.images?.length ? (
                <div className="products-edit-images-grid">
                  {editingProduct.images.map((img, idx) => {
                    const actionKey = `${editingProduct.id}:${img.id}`;
                    const isBusy = imageActionKey === actionKey || uploadingImageForId === editingProduct.id;
                    const inputId = `edit-replace-img-${editingProduct.id}-${img.id}`;
                    return (
                      <div key={img.id} className="products-edit-image-tile">
                        <ProductImageThumb token={token} image={img} alt={`${editingProduct.name} image ${idx + 1}`} />
                        <div className="products-edit-image-actions">
                          <span className="products-edit-image-index">Image {idx + 1}</span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              id={inputId}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              aria-label={`Edit form change image ${idx + 1} for ${editingProduct.name}`}
                              className="products-img-file-input"
                              disabled={isBusy}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) handleReplaceImage(editingProduct.id, img.id, file);
                              }}
                            />
                            <label
                              htmlFor={inputId}
                              className={`btn btn-secondary btn-sm products-img-action${isBusy ? ' is-disabled' : ''}`}
                            >
                              {imageActionKey === actionKey ? 'Updating...' : 'Edit Image'}
                            </label>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              aria-label={`Edit form remove image ${idx + 1} for ${editingProduct.name}`}
                              disabled={isBusy}
                              onClick={() => handleDeleteImage(editingProduct.id, img.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="products-edit-images-empty">
                  No images uploaded yet. Upload up to 5 product photos (PNG, JPEG, or WebP).
                </p>
              )}
            </div>
          ) : null}
          <div style={{ display: 'flex', gap: 8 }}>
            <AsyncButton type="submit" loading={saving}>{editingId ? 'Save Changes' : 'Add Product'}</AsyncButton>
            {editingId ? (
              <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>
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
                {products.map((p) => {
                  const imageCount = p.images?.length || 0;
                  const isMaxImages = imageCount >= 5;
                  const isUploadingThis = uploadingImageForId === p.id;
                  const imageInputId = `product-image-${p.id}`;
                  const chosenText = imageCount === 1 ? 'You chose 1 image' : `You chose ${imageCount} images`;

                  const isEditingThis = editingId === p.id;

                  return (
                    <tr key={p.id} className={isEditingThis ? 'products-row-editing' : undefined}>
                      <td>{p.name}</td>
                      <td>{p.categoryName}</td>
                      <td>{formatCurrencyEtb(p.price)} / {p.unit}</td>
                      <td>{p.quantity} {p.unit}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td>
                        <div className="products-img-cell">
                          <span className={`products-img-count${isMaxImages ? ' is-full' : ''}`}>{imageCount}/5</span>
                          <input
                            id={imageInputId}
                            type="file"
                            multiple
                            accept="image/png,image/jpeg,image/webp"
                            aria-label={`Upload image for ${p.name}`}
                            className="products-img-file-input"
                            disabled={isMaxImages || isUploadingThis}
                            onChange={(e) => {
                              const picked = Array.from(e.target.files || []);
                              e.target.value = '';
                              handleImageUpload(p.id, picked, imageCount);
                            }}
                          />
                          {!isMaxImages ? (
                            <label
                              htmlFor={imageInputId}
                              className={`btn btn-secondary btn-sm products-img-btn${isUploadingThis ? ' is-disabled' : ''}`}
                              title="Upload up to 5 PNG, JPEG, or WebP images"
                            >
                              {isUploadingThis ? 'Uploading...' : imageCount === 0 ? 'Choose Image' : 'Add Image'}
                            </label>
                          ) : null}
                          {imageCount > 0 ? (
                            <span className="products-img-chosen">{chosenText}</span>
                          ) : null}
                        </div>
                      </td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${isEditingThis ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => handleStartEdit(p)}
                        >
                          {isEditingThis ? 'Editing' : 'Edit'}
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleVisibility(p)}>
                          {p.status === 'ACTIVE' ? 'Hide' : 'Restore'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataStateWrapper>
      </div>
    </div>
  );
}
