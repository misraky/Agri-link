import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productApi } from '../../api/productApi';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { FormField } from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { useBasket } from '../../context/BasketContext';
import { formatCurrencyEtb } from '../../utils/formatters';

export function ProductDetailPage() {
  const { id } = useParams();
  const { token, role } = useAuth();
  const { addItem } = useBasket();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [imageUrls, setImageUrls] = useState([]);
  const [qty, setQty] = useState('1');
  const [qtyError, setQtyError] = useState('');
  const [addedMsg, setAddedMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    productApi
      .getById(token, id, controller.signal)
      .then((data) => {
        setProduct(data);
        setError('');
      })
      .catch((err) => {
        if (err?.code !== 'REQUEST_ABORTED') setError(err.message || 'Product could not be loaded.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token, id]);

  useEffect(() => {
    if (!product?.images?.length) return;
    const controller = new AbortController();
    const created = [];
    Promise.all(
      product.images.map((img) =>
        productApi.fetchImageBlob(token, img.id, controller.signal).then((b) => {
          const u = URL.createObjectURL(b);
          created.push(u);
          return u;
        })
      )
    )
      .then(setImageUrls)
      .catch(() => {});
    return () => {
      controller.abort();
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [product, token]);

  const handleAdd = (e) => {
    e.preventDefault();
    const num = Number(qty);
    if (!num || num <= 0) {
      setQtyError('Requested quantity must be greater than zero.');
      return;
    }
    if (num > Number(product.quantity)) {
      setQtyError(`Only ${product.quantity} ${product.unit} available.`);
      return;
    }
    setQtyError('');
    addItem(product, num);
    setAddedMsg(`Added ${num} ${product.unit} of ${product.name} to your request basket.`);
  };

  return (
    <div>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/products')} style={{ marginBottom: 12 }}>
        Back to Products
      </button>
      <DataStateWrapper loading={loading} error={error} empty={!product}>
        {product ? (
          <div className="card">
            <h1 style={{ marginTop: 0 }}>{product.name}</h1>
            <p style={{ color: 'var(--muted)' }}>
              Category: {product.categoryName} · Location: {product.location}
            </p>
            {imageUrls.length > 0 ? (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                {imageUrls.map((u, idx) => (
                  <img key={idx} src={u} alt={product.name} style={{ width: 200, height: 150, objectFit: 'cover', borderRadius: 6 }} />
                ))}
              </div>
            ) : null}
            <p>{product.description || 'No additional description provided.'}</p>
            <p style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--green-dark)' }}>
              {formatCurrencyEtb(product.price)} per {product.unit} (Available: {product.quantity} {product.unit})
            </p>
            <div className="card" style={{ background: 'var(--sage-bg)' }}>
              <strong>Seller Information</strong>
              <div>{product.seller?.businessName || product.seller?.fullName}</div>
              <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                Contact: {product.seller?.fullName} · {product.seller?.phone} · {product.seller?.location}
              </div>
            </div>
            {role === 'BUYER' ? (
              <form onSubmit={handleAdd} className="row-flex">
                <FormField id="req-qty" label={`Quantity (${product.unit})`} error={qtyError}>
                  <input id="req-qty" type="number" step="0.001" min="0.001" value={qty}
                    onChange={(e) => setQty(e.target.value)} />
                </FormField>
                <button type="submit" className="btn btn-primary" style={{ marginBottom: 12 }} disabled={Number(product.quantity) <= 0}>
                  Add to Request Basket
                </button>
              </form>
            ) : null}
            {addedMsg ? (
              <div className="alert alert-success">
                {addedMsg} <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/basket')}>Open Basket</button>
              </div>
            ) : null}
          </div>
        ) : null}
      </DataStateWrapper>
    </div>
  );
}
