import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { STATUSES, STATUS_LABELS } from '../constants/status';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useInquiryList } from '../hooks/useInquiryList';
import { formatDate, formatRelative } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth } from '../auth/AuthContext';
import StatusBadge from '../components/StatusBadge';
import InboxIllustration from '../components/InboxIllustration';
import { PlusIcon, SearchIcon } from '../components/Icons';

const TABS = [{ value: '', label: 'All' }, ...STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))];

function initialsOf(name = '') {
  return name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

function SkeletonRows() {
  return [0, 1, 2].map((i) => (
    <div key={i} className="table-row" aria-hidden="true" style={{ animation: 'none' }}>
      <div className="cell-main">
        <span className="sk" style={{ width: 36, height: 36, borderRadius: 10 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
          <span className="sk" style={{ height: 12, width: '60%' }} />
          <span className="sk" style={{ height: 10, width: '35%' }} />
        </div>
      </div>
      <span className="sk" style={{ height: 12, width: '70%' }} />
      <span className="sk" style={{ height: 22, width: 90, borderRadius: 999 }} />
      <span className="sk" style={{ height: 12, width: '60%', marginLeft: 'auto' }} />
    </div>
  ));
}

export default function InquiriesPage() {
  useDocumentTitle('Inquiries');
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const searchRef = useRef(null);

  // Press "/" anywhere (outside a text field) to jump to the search box
  useEffect(() => {
    function onKeyDown(e) {
      const tag = e.target.tagName;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && !e.target.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const search = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);

  // Keep the URL in sync with the (debounced) search box
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedSearch) next.set('search', debouncedSearch);
        else next.delete('search');
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, setSearchParams]);

  const { inquiries, loading, error, reload } = useInquiryList({ status, search });
  const hasFilters = Boolean(status || search);

  function selectStatus(value) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set('status', value);
        else next.delete('status');
        return next;
      },
      { replace: true }
    );
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  }

  const showEmptyHero = inquiries && inquiries.length === 0 && !hasFilters;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Inquiries</h1>
          <p>Every customer request and where it stands.</p>
        </div>
        <Link to="/inquiries/new" className="btn">
          <PlusIcon /> New inquiry
        </Link>
      </div>

      <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="Filter by status">
          {TABS.map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              className="tab"
              aria-selected={status === tab.value}
              onClick={() => selectStatus(tab.value)}
            >
              <span className={`tab-dot tab-dot-${(tab.value || 'all').toLowerCase()}`} aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>
        <div className="search">
          <SearchIcon />
          <label htmlFor="search" className="sr-only">Search inquiries</label>
          <input
            ref={searchRef}
            id="search"
            type="search"
            placeholder="Search customer, subject, email or phone"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <kbd className="kbd" aria-hidden="true">/</kbd>
        </div>
      </div>

      {error && (
        <div className="error list-error" role="alert">
          <span>Couldn't load inquiries. {error.message}</span>
          <button className="btn-link" onClick={reload}>Try again</button>
        </div>
      )}

      {showEmptyHero ? (
        <div className="empty-hero">
          <InboxIllustration variant="small" size={140} />
          <p className="empty-title">No inquiries yet</p>
          <p>When a customer gets in touch, record it here so the team can follow up.</p>
          <div className="empty-actions">
            <Link to="/inquiries/new" className="btn">Record the first inquiry</Link>
          </div>
        </div>
      ) : (
        <div className="table-card">
          <div className="table">
            <div className="table-head">
              <span>Inquiry</span>
              <span>Contact</span>
              <span>Status</span>
              <span style={{ textAlign: 'right' }}>Last updated</span>
            </div>

            {inquiries === null && !error && <SkeletonRows />}

            {inquiries && inquiries.length === 0 && (
              <div className="empty">
                <p className="empty-title">No inquiries match your filters</p>
                <p className="muted">Try another status or clear the search.</p>
                <div className="empty-actions">
                  <button className="btn btn-secondary" onClick={clearFilters}>Clear filters</button>
                </div>
              </div>
            )}

            {inquiries?.map((inq, i) => (
              <Link
                key={inq.id}
                to={`/inquiries/${inq.id}`}
                className="table-row"
                style={{ animationDelay: `${i * 0.04}s` }}
              >
                <div className="cell-main">
                  <span className={`avatar-sm badge-${inq.status.toLowerCase()}`} aria-hidden="true">
                    {initialsOf(inq.customerName)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <strong>{inq.subject}</strong>
                    <span>
                      #{inq.id} · {inq.customerName}
                      {isAdmin && <span className="cell-by"> · by {inq.createdBy.name}</span>}
                    </span>
                  </div>
                </div>
                <span className="cell-contact">{inq.contactEmail || inq.contactPhone}</span>
                <span><StatusBadge status={inq.status} /></span>
                <span className="cell-date" title={formatDate(inq.updatedAt)}>{formatRelative(inq.updatedAt)}</span>
              </Link>
            ))}

            {inquiries && inquiries.length > 0 && (
              <div className="table-foot">
                {inquiries.length} {inquiries.length === 1 ? 'inquiry' : 'inquiries'}
                {loading && ' · Updating…'}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
