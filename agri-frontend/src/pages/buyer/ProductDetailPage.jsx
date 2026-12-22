import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { productApi } from '../../api/productApi';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { FormField } from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { useBasket } from '../../context/BasketContext';
import { formatCurrencyEtb } from '../../utils/formatters';
import './ProductDetailPage.css';

export function ProductDetailPage() {
  const { id } = useParams();
  const { token, role } = useAuth();
  const { addItem } = useBasket();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [imageUrls, setImageUrls] = useState([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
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
        setActiveImageIdx(0);
        setError('');
      })
      .catch((err) => {
        if (err?.code !== 'REQUEST_ABORTED') setError(err.message || 'Product could not be loaded.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token, id]);

  useEffect(() => {
    if (!product?.images?.length) {
      setImageUrls([]);
      setActiveImageIdx(0);
      return;
    }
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
      .then((urls) => {
        setImageUrls(urls);
        setActiveImageIdx(0);
      })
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

  const inStock = product ? Number(product.quantity) > 0 : false;
  const safeImageIdx = activeImageIdx < imageUrls.length ? activeImageIdx : 0;

  return (
    <div className="product-detail-page">
      <div className="page-header product-detail-header">
        <div className="product-detail-header-main">
          <span className="product-detail-kicker">AgriLink Marketplace Listing</span>
          <div className="product-detail-title-row">
            <h1>{product ? product.name : 'Product Details'}</h1>
          </div>
          {product ? (
            <div className="product-detail-meta-strip">
              <span className="product-detail-meta-pill">Category: {product.categoryName}</span>
              <span className="product-detail-meta-pill">Location: {product.location}</span>
            </div>
          ) : null}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm product-detail-back-btn"
          onClick={() => navigate('/products')}
        >
          Back to Products
        </button>
      </div>

      <DataStateWrapper loading={loading} error={error} empty={!product}>
        {product ? (
          <div className="product-detail-grid">
            <section className="glass-surface product-detail-panel" aria-label="Product Media and Description">
              <div className="product-detail-gallery">
                <div className="product-detail-photo-frame">
                  {imageUrls.length > 0 ? (
                    <img
                      src={imageUrls[safeImageIdx]}
                      alt={product.name}
                      className="product-detail-hero-img"
                    />
                  ) : (
                    <div className="product-detail-photo-empty">
                      <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
                        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                      </svg>
                      <div>{product.categoryName || 'Agricultural Produce'}</div>
                      <span>Verified AgriLink farm product</span>
                    </div>
                  )}
                </div>

                {imageUrls.length > 1 ? (
                  <div className="product-detail-thumbs" role="group" aria-label="Product photos">
                    {imageUrls.map((u, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`product-detail-thumb-btn${idx === safeImageIdx ? ' is-active' : ''}`}
                        onClick={() => setActiveImageIdx(idx)}
                        aria-label={`View image ${idx + 1} of ${product.name}`}
                        aria-pressed={idx === safeImageIdx}
                      >
                        <img src={u} alt={`${product.name} ${idx + 1}`} className="product-detail-thumb-img" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="product-detail-description-box">
                <span className="product-detail-section-label">Product Description</span>
                <p className="product-detail-description-text">
                  {product.description || 'No additional description provided.'}
                </p>
              </div>
            </section>

            <aside className="glass-surface product-detail-panel" aria-label="Pricing, Seller, and Order Request">
              <div className="product-detail-price-box">
                <div className="product-detail-price-top">
                  <div>
                    <span className="product-detail-section-label">Unit Price</span>
                    <div className="product-detail-price-value">
                      {formatCurrencyEtb(product.price)}{' '}
                      <span className="product-detail-price-unit">per {product.unit}</span>
                    </div>
                  </div>
                  <span className={`product-detail-stock-badge ${inStock ? 'in-stock' : 'out-of-stock'}`}>
                    {inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
                <p className="product-detail-availability">
                  Available: {product.quantity} {product.unit}
                </p>
              </div>

              <div className="glass-surface--mint product-detail-seller-card">
                <span className="product-detail-section-label">Seller Information</span>
                <div className="product-detail-seller-name">
                  {product.seller?.businessName || product.seller?.fullName}
                </div>
                <div className="product-detail-seller-meta">
                  <span>Contact: {product.seller?.fullName}</span>
                  <span>Phone: {product.seller?.phone}</span>
                  <span>Location: {product.seller?.location}</span>
                </div>
              </div>

              {role === 'BUYER' ? (
                <div className="product-detail-order-box">
                  <span className="product-detail-section-label">Submit Purchase Request</span>
                  <form onSubmit={handleAdd} className="product-detail-order-form">
                    <FormField id="req-qty" label={`Quantity (${product.unit})`} error={qtyError}>
                      <input
                        id="req-qty"
                        type="number"
                        step="0.001"
                        min="0.001"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                      />
                    </FormField>
                    <button
                      type="submit"
                      className="btn btn-primary product-detail-submit-btn"
                      disabled={!inStock}
                    >
                      Add to Request Basket
                    </button>
                  </form>
                  {addedMsg ? (
                    <div className="alert alert-success product-detail-alert" role="status">
                      <span>{addedMsg}</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate('/basket')}
                      >
                        Open Basket
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </aside>
          </div>
        ) : null}
      </DataStateWrapper>
    </div>
  );
}
