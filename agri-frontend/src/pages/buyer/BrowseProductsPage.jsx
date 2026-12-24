import { useCallback, useEffect, useState } from 'react';
import { productApi } from '../../api/productApi';
import { CategorySelect } from '../../components/CategorySelect';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { ProductCard } from '../../components/ProductCard';
import { useAuth } from '../../context/AuthContext';
import { sortCategoriesForDisplay } from '../../utils/categoryMeta';

export function BrowseProductsPage() {
  const { token } = useAuth();
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    keyword: '', categoryId: '', minPrice: '', maxPrice: '', location: '', sortBy: 'createdAt', sortDir: 'desc', page: 0,
  });
  const [result, setResult] = useState({ items: [], page: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    productApi
      .listCategories(token)
      .then((cats) => setCategories(sortCategoriesForDisplay(cats)))
      .catch(() => {});
  }, [token]);

  const loadProducts = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const data = await productApi.search(token, { ...filters, size: 12 }, signal);
      setResult(data);
    } catch (err) {
      if (err?.code !== 'REQUEST_ABORTED') setError(err.message || 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  const clearFilters = () => setFilters({
    keyword: '', categoryId: '', minPrice: '', maxPrice: '', location: '', sortBy: 'createdAt', sortDir: 'desc', page: 0,
  });

  return (
    <div>
      <div className="page-header"><h1>Browse Agricultural Products</h1></div>
      <div className="card">
        <div className="row-flex">
          <div className="form-field" style={{ flex: '1 1 180px' }}>
            <label htmlFor="search-kw">Keyword</label>
            <input id="search-kw" placeholder="e.g. Teff, Maize..." value={filters.keyword}
              onChange={(e) => setFilters((f) => ({ ...f, keyword: e.target.value, page: 0 }))} />
          </div>
          <div className="form-field" style={{ flex: '1 1 215px' }}>
            <label htmlFor="search-cat">Category</label>
            <CategorySelect
              id="search-cat"
              value={filters.categoryId}
              categories={categories}
              includeAllOption
              allLabel="All Categories"
              onChange={(nextCategoryId) => setFilters((f) => ({ ...f, categoryId: nextCategoryId, page: 0 }))}
            />
          </div>
          <div className="form-field" style={{ width: 110 }}>
            <label htmlFor="search-min">Min Price</label>
            <input id="search-min" type="number" min="0" value={filters.minPrice}
              onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value, page: 0 }))} />
          </div>
          <div className="form-field" style={{ width: 110 }}>
            <label htmlFor="search-max">Max Price</label>
            <input id="search-max" type="number" min="0" value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value, page: 0 }))} />
          </div>
          <div className="form-field" style={{ flex: '1 1 140px' }}>
            <label htmlFor="search-loc">Location</label>
            <input id="search-loc" placeholder="e.g. Injibara" value={filters.location}
              onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value, page: 0 }))} />
          </div>
          <div className="form-field" style={{ width: 140 }}>
            <label htmlFor="search-sort">Sort</label>
            <select id="search-sort" value={`${filters.sortBy}:${filters.sortDir}`}
              onChange={(e) => {
                const [sortBy, sortDir] = e.target.value.split(':');
                setFilters((f) => ({ ...f, sortBy, sortDir, page: 0 }));
              }}>
              <option value="createdAt:desc">Newest</option>
              <option value="price:asc">Price: Low to High</option>
              <option value="price:desc">Price: High to Low</option>
              <option value="name:asc">Name: A–Z</option>
            </select>
          </div>
          <button type="button" className="btn btn-secondary" style={{ marginBottom: 12 }} onClick={clearFilters}>
            Reset
          </button>
        </div>
      </div>

      <DataStateWrapper
        loading={loading}
        error={error}
        empty={result.items.length === 0}
        emptyMessage="No agricultural products match your current filters."
        emptyAction={<button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear filters</button>}
        onRetry={() => loadProducts()}
      >
        <div className="grid-cards">
          {result.items.map((p) => <ProductCard key={p.id} product={p} showStockStatus={false} />)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
          <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
            Showing {result.items.length} of {result.totalElements} products
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" disabled={result.page <= 0}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button>
            <button type="button" className="btn btn-secondary btn-sm" disabled={result.page + 1 >= result.totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button>
          </div>
        </div>
      </DataStateWrapper>
    </div>
  );
}
