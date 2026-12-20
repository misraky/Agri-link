import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderApi } from '../../api/orderApi';
import { AsyncButton } from '../../components/AsyncButton';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { useAuth } from '../../context/AuthContext';
import { useBasket } from '../../context/BasketContext';
import { formatCurrencyEtb } from '../../utils/formatters';

export function BasketPage() {
  const { token } = useAuth();
  const { groupedBySeller, updateQuantity, removeItem, clearSellerGroup } = useBasket();
  const navigate = useNavigate();

  const [notes, setNotes] = useState({});
  const [submittingSeller, setSubmittingSeller] = useState(null);
  const [error, setError] = useState('');

  const handleSubmitGroup = async (group) => {
    setError('');
    setSubmittingSeller(group.sellerId);
    try {
      const submissionToken =
        typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
      await orderApi.placeOrder(token, {
        sellerId: group.sellerId,
        items: group.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        note: notes[group.sellerId] || '',
        submissionToken,
      });
      clearSellerGroup(group.sellerId);
      navigate('/orders');
    } catch (err) {
      setError(err.message || 'Order submission failed.');
    } finally {
      setSubmittingSeller(null);
    }
  };

  return (
    <div>
      <div className="page-header"><h1>Request Basket (Grouped by Seller)</h1></div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      <DataStateWrapper
        empty={groupedBySeller.length === 0}
        emptyMessage="Your purchase request basket is currently empty."
        emptyAction={<button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/products')}>Browse Products</button>}
      >
        {groupedBySeller.map((group) => (
          <div key={group.sellerId} className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>Seller: {group.sellerName}</h2>
            <div className="table-scroll" style={{ marginBottom: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Unit Price</th>
                  <th>Quantity</th>
                  <th>Line Total</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.productName}</td>
                    <td>{formatCurrencyEtb(item.unitPrice)} / {item.unit}</td>
                    <td>
                      <input
                        type="number"
                        min="0.001"
                        step="0.001"
                        max={item.availableQuantity}
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.productId, e.target.value)}
                        style={{ width: 90, padding: 4 }}
                      />
                    </td>
                    <td>{formatCurrencyEtb(item.unitPrice * item.quantity)}</td>
                    <td>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(item.productId)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="form-field" style={{ marginTop: 12 }}>
              <label htmlFor={`note-${group.sellerId}`}>Note for Seller (optional)</label>
              <input
                id={`note-${group.sellerId}`}
                value={notes[group.sellerId] || ''}
                onChange={(e) => setNotes((n) => ({ ...n, [group.sellerId]: e.target.value }))}
                placeholder="Preferred pickup date or packaging preference"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Total: {formatCurrencyEtb(group.subtotal)}</strong>
              <AsyncButton
                loading={submittingSeller === group.sellerId}
                loadingText="Submitting request..."
                onClick={() => handleSubmitGroup(group)}
              >
                Submit Purchase Request
              </AsyncButton>
            </div>
          </div>
        ))}
      </DataStateWrapper>
    </div>
  );
}
