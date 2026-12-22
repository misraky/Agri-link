import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productApi } from '../../api/productApi';
import { DataStateWrapper } from '../../components/DataStateWrapper';
import { ProductCard } from '../../components/ProductCard';
import { PublicProductsLayout } from '../../components/PublicProductsLayout';
import { useAuth } from '../../context/AuthContext';
import { normalizeCategoryKey, sortCategoriesForDisplay } from '../../utils/categoryMeta';
import './PublicProductsPage.css';

export function PublicProductsPage() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialKeyword = searchParams.get('keyword') || '';
  const initialCategoryParam = searchParams.get('category') || searchParams.get('categoryId') || '';

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');

  const [keyword, setKeyword] = useState(initialKeyword);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [pendingCategoryParam, setPendingCategoryParam] = useState(initialCategoryParam);
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  const [result, setResult] = useState({ items: [], page: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError('');
    try {
      const cats = await productApi.listCategories(token || null, false);
      const sorted = sortCategoriesForDisplay(cats || []);
      setCategories(sorted);
      return sorted;
    } catch (err) {
      setCategoriesError(err.message || 'Could not load categories.');
      return [];
    } finally {
      setCategoriesLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (!pendingCategoryParam || categories.length === 0) return;
    const matchById = categories.find((c) => c.id === pendingCategoryParam);
    if (matchById) {
      setSelectedCategoryId(matchById.id);
      setPendingCategoryParam('');
      return;
    }
    const targetKey = normalizeCategoryKey(pendingCategoryParam);
    const matchByName = categories.find((c) => normalizeCategoryKey(c.name) === targetKey);
    if (matchByName) {
      setSelectedCategoryId(matchByName.id);
    }
    setPendingCategoryParam('');
  }, [categories, pendingCategoryParam]);

  const loadProducts = useCallback(
    async (signal) => {
      if (pendingCategoryParam && categoriesLoading) return;
      setLoading(true);
      setError('');
      try {
        const [sortBy, sortDir] = sortOption.split(':');
        const data = await productApi.search(
          token || null,
          {
            keyword: keyword.trim(),
            categoryId: selectedCategoryId,
            sortBy,
            sortDir,
            page,
            size: 12,
          },
          signal
        );
        setResult(data || { items: [], page: 0, totalPages: 0, totalElements: 0 });
      } catch (err) {
        if (err?.code !== 'REQUEST_ABORTED') {
          setError(err.message || 'Could not load agricultural products.');
        }
      } finally {
        setLoading(false);
      }
    },
    [token, keyword, selectedCategoryId, sortOption, page, pendingCategoryParam, categoriesLoading, refreshTick]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  const syncUrlParams = (nextKeyword, nextCategoryId) => {
    const next = new URLSearchParams();
    if (nextKeyword.trim()) next.set('keyword', nextKeyword.trim());
    if (nextCategoryId) next.set('categoryId', nextCategoryId);
    setSearchParams(next, { replace: true });
  };

  const handleSelectCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    setPage(0);
    syncUrlParams(keyword, categoryId);
  };

  const handleKeywordChange = (e) => {
    const nextKw = e.target.value;
    setKeyword(nextKw);
    setPage(0);
    syncUrlParams(nextKw, selectedCategoryId);
  };

  const handleResetFilters = () => {
    setKeyword('');
    setSelectedCategoryId('');
    setSortOption('createdAt:desc');
    setPage(0);
    setSearchParams({}, { replace: true });
  };

  const handleRefresh = () => {
    loadCategories();
    setRefreshTick((t) => t + 1);
  };

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const hasActiveFilters = Boolean(keyword.trim() || selectedCategoryId || sortOption !== 'createdAt:desc');

  const emptyMessage = useMemo(() => {
    if (keyword.trim() && activeCategoryObj) {
      return `No matching products found for "${keyword.trim()}" in ${activeCategoryObj.name}.`;
    }
    if (keyword.trim()) {
      return `No matching products found for "${keyword.trim()}".`;
    }
    if (activeCategoryObj) {
      return `No products are currently available in ${activeCategoryObj.name}.`;
    }
    return 'No active agricultural products are currently listed.';
  }, [keyword, activeCategoryObj]);

  return (
    <PublicProductsLayout>
      <div className="public-products-page">
        {/* A. Page Header & Search Bar */}
        <section className="public-products-hero glass-panel" aria-labelledby="public-products-heading">
          <div className="public-products-hero-top">
            <div>
              <span className="public-products-kicker">AgriLink Marketplace Catalogue</span>
              <h1 id="public-products-heading">Explore Agricultural Products</h1>
              <p className="public-products-subtitle">
                Discover fresh agricultural products from sellers and suppliers on AgriLink. Browse categories and find
                the products you need.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm public-products-refresh-btn"
              onClick={handleRefresh}
              disabled={loading}
            >
              Refresh Listings
            </button>
          </div>

          <form
            className="public-products-toolbar"
            onSubmit={(e) => {
              e.preventDefault();
              setRefreshTick((t) => t + 1);
            }}
            role="search"
            aria-label="Search agricultural products"
          >
            <div className="public-search-input-wrap">
              <span className="public-search-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <label htmlFor="public-product-search" className="sr-only">
                Search products by name or keyword
              </label>
              <input
                id="public-product-search"
                type="search"
                placeholder="Search products by name or keyword (e.g. Teff, Onions, Honey)..."
                value={keyword}
                onChange={handleKeywordChange}
              />
            </div>

            <div className="public-sort-wrap">
              <label htmlFor="public-product-sort" className="sr-only">
                Sort products
              </label>
              <select
                id="public-product-sort"
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value);
                  setPage(0);
                }}
              >
                <option value="createdAt:desc">Newest Listings</option>
                <option value="price:asc">Price: Low to High</option>
                <option value="price:desc">Price: High to Low</option>
                <option value="name:asc">Name: A–Z</option>
              </select>
            </div>

            {hasActiveFilters ? (
              <button type="button" className="btn btn-secondary public-reset-btn" onClick={handleResetFilters}>
                Reset Filters
              </button>
            ) : null}
          </form>
        </section>

        {/* B. Product Categories Navigation (from Database) */}
        <section className="public-categories-panel glass-panel" aria-label="Product categories">
          <div className="public-categories-head">
            <h2>Product Categories</h2>
            <span className="public-categories-count">
              {categoriesLoading
                ? 'Loading categories...'
                : `${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`}
            </span>
          </div>

          {categoriesError ? (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
              {categoriesError}
            </div>
          ) : (
            <div className="public-category-pills" role="tablist" aria-label="Filter by product category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategoryId === ''}
                className={`public-category-pill${selectedCategoryId === '' ? ' is-active' : ''}`}
                onClick={() => handleSelectCategory('')}
              >
                All Products
              </button>
              {categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`public-category-pill${isSelected ? ' is-active' : ''}`}
                    onClick={() => handleSelectCategory(cat.id)}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}

          {activeCategoryObj?.description ? (
            <p className="public-active-category-desc">{activeCategoryObj.description}</p>
          ) : null}
        </section>

        {/* C. Product Display Section */}
        <section className="public-products-results" aria-label="Available agricultural products">
          <div className="public-results-summary">
            <span>
              {activeCategoryObj ? `Category: ${activeCategoryObj.name}` : 'Showing: All Products'}
              {keyword.trim() ? ` · Search: "${keyword.trim()}"` : ''}
            </span>
            <span>
              {result.totalElements} {result.totalElements === 1 ? 'product' : 'products'} found
            </span>
          </div>

          <DataStateWrapper
            loading={loading}
            error={error}
            empty={!loading && result.items.length === 0}
            emptyMessage={emptyMessage}
            emptyAction={
              hasActiveFilters ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={handleResetFilters}>
                  Show All Products
                </button>
              ) : null
            }
            onRetry={() => loadProducts()}
          >
            <div className="public-products-grid">
              {result.items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  detailBasePath="/marketplace"
                  showDescription
                />
              ))}
            </div>

            {result.totalPages > 1 ? (
              <div className="public-pagination glass-panel">
                <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                  Page {result.page + 1} of {result.totalPages} · Showing {result.items.length} of{' '}
                  {result.totalElements} products
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={result.page <= 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={result.page + 1 >= result.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </DataStateWrapper>
        </section>
      </div>
    </PublicProductsLayout>
  );
}
