import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productApi } from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import { formatCurrencyEtb } from '../utils/formatters';

export function ProductCard({ product, detailBasePath = '/products', showDescription = false, showStockStatus = true }) {
  const { token } = useAuth();
  const [thumbUrl, setThumbUrl] = useState(null);
  const [imgError, setImgError] = useState(false);
  const firstImageId = product.images?.[0]?.id;

  useEffect(() => {
    setImgError(false);
    if (!firstImageId) {
      setThumbUrl(null);
      return undefined;
    }
    if (!token) {
      setThumbUrl(productApi.imageUrl(firstImageId));
      return undefined;
    }
    const controller = new AbortController();
    let objectUrl = null;
    productApi
      .fetchImageBlob(token, firstImageId, controller.signal)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setThumbUrl(objectUrl);
      })
      .catch(() => {
        setThumbUrl(null);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [firstImageId, token]);

  const inStock = showStockStatus && Number(product.quantity) > 0;
  const sellerName = product.seller?.businessName || product.seller?.fullName;

  return (
    <article className="card product-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div>
        <div className="product-thumb">
          {thumbUrl && !imgError ? (
            <img
              src={thumbUrl}
              alt={product.name}
              onError={() => setImgError(true)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div className="product-thumb-placeholder" aria-label="No product image available">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
              <span>{product.categoryName || 'Agricultural Produce'}</span>
            </div>
          )}
        </div>

        <div className="product-card-meta-row">
          {product.categoryName ? (
            <span className="product-card-category-pill">{product.categoryName}</span>
          ) : null}
          {showStockStatus ? (
            <span className={`product-card-stock-pill ${inStock ? 'is-in-stock' : 'is-out-of-stock'}`}>
              {inStock ? 'In Stock' : 'Out of Stock'}
            </span>
          ) : null}
        </div>

        <h3 style={{ margin: '6px 0 4px', fontSize: '1.06rem', color: 'var(--heading)' }}>{product.name}</h3>

        <div style={{ fontWeight: 700, color: 'var(--green-dark)', fontSize: '1.02rem' }}>
          {formatCurrencyEtb(product.price)} / {product.unit}
        </div>

        {showDescription && product.description ? (
          <p className="product-card-desc">{product.description}</p>
        ) : null}

        {product.location ? (
          <div style={{ fontSize: '0.88rem', color: 'var(--muted)', marginTop: 6 }}>
            {product.location}
          </div>
        ) : null}
        {sellerName ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
            Seller: {sellerName}
          </div>
        ) : null}
      </div>

      <div style={{ marginTop: 14 }}>
        <Link className="btn btn-primary btn-sm" to={`${detailBasePath}/${product.id}`}>
          View Details
        </Link>
      </div>
    </article>
  );
}
