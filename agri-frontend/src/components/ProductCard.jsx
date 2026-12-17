import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productApi } from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import { formatCurrencyEtb } from '../utils/formatters';

export function ProductCard({ product }) {
  const { token } = useAuth();
  const [thumbUrl, setThumbUrl] = useState(null);
  const firstImageId = product.images?.[0]?.id;

  useEffect(() => {
    if (!firstImageId || !token) return;
    const controller = new AbortController();
    let objectUrl = null;
    productApi
      .fetchImageBlob(token, firstImageId, controller.signal)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setThumbUrl(objectUrl);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [firstImageId, token]);

  return (
    <div className="card product-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <div className="product-thumb">
          {thumbUrl ? (
            <img src={thumbUrl} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{product.categoryName}</span>
          )}
        </div>
        <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: 'var(--ink)' }}>{product.name}</h3>
        <div style={{ fontWeight: 700, color: 'var(--green-dark)' }}>
          {formatCurrencyEtb(product.price)} / {product.unit}
        </div>
        <div style={{ fontSize: '0.88rem', color: 'var(--muted)', marginTop: 4 }}>
          Available: {product.quantity} {product.unit} · {product.location}
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
          Seller: {product.seller?.businessName || product.seller?.fullName}
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <Link className="btn btn-primary btn-sm" to={`/products/${product.id}`}>
          View Details
        </Link>
      </div>
    </div>
  );
}
