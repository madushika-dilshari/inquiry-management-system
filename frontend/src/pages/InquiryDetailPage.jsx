import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { updateInquiryStatus } from '../api/inquiries';
import { useInquiry } from '../hooks/useInquiry';
import { STATUS_ACTIONS, STATUS_LABELS } from '../constants/status';
import { formatDate, formatRelative } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CopyButton from '../components/CopyButton';
import StatusBadge from '../components/StatusBadge';
import StatusStepper from '../components/StatusStepper';
import { AlertIcon, CheckIcon, MailIcon, PhoneIcon, RefreshIcon, SearchOffIcon } from '../components/Icons';

function LoadError({ error, onRetry }) {
  const notFound = error.status === 404 || error.status === 400;
  return (
    <div className="panel not-found">
      <span className="not-found-icon">{notFound ? <SearchOffIcon size={24} /> : <AlertIcon size={24} />}</span>
      <div className="not-found-text">
        <h1>{notFound ? 'Inquiry not found' : "Couldn't load this inquiry"}</h1>
        <p>
          {notFound
            ? "It may have been removed, the link may be wrong, or you don't have access to it."
            : error.message}
        </p>
      </div>
      <div className="empty-actions" style={{ marginTop: 0 }}>
        {!notFound && (
          <button className="btn btn-secondary" onClick={onRetry}>Try again</button>
        )}
        <Link to="/inquiries" className="btn">Back to inquiries</Link>
      </div>
    </div>
  );
}

const NOTICE_ICONS = { success: CheckIcon, warning: RefreshIcon, error: AlertIcon };

function initialsOf(name = '') {
  return name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

export default function InquiryDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { inquiry, setInquiry, error, reload } = useInquiry(id);
  useDocumentTitle(inquiry ? inquiry.subject : `Inquiry #${id}`);
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState(() =>
    location.state?.flash ? { type: 'success', text: location.state.flash } : null
  );

  // Show the "Inquiry recorded" message once, then clear it from history
  useEffect(() => {
    if (location.state?.flash) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  async function changeStatus(to) {
    setUpdating(true);
    setNotice(null);
    try {
      const updated = await updateInquiryStatus(inquiry.id, to, inquiry.version);
      setInquiry(updated);
      setNotice({ type: 'success', text: `Status changed to ${STATUS_LABELS[updated.status]}.` });
    } catch (err) {
      if (err.code === 'STALE_INQUIRY') {
        // Someone changed it after we loaded it: show the latest version instead of overwriting
        const latest = await reload();
        setNotice({
          type: 'warning',
          text: `Someone else updated this inquiry${
            latest ? ` (it is now ${STATUS_LABELS[latest.status]})` : ''
          }. Check the latest details, then try again if needed.`,
        });
      } else if (err.code === 'INVALID_STATUS_TRANSITION') {
        await reload();
        setNotice({ type: 'error', text: err.message });
      } else {
        setNotice({ type: 'error', text: `Couldn't update the status. ${err.message}` });
      }
    } finally {
      setUpdating(false);
    }
  }

  const breadcrumb = (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/inquiries">Inquiries</Link>
      <span aria-hidden="true">/</span>
      <span>#{id}</span>
    </nav>
  );

  if (!inquiry) {
    if (error) {
      return (
        <>
          {breadcrumb}
          <LoadError error={error} onRetry={reload} />
        </>
      );
    }
    return <p className="center muted">Loading inquiry…</p>;
  }

  const actions = STATUS_ACTIONS[inquiry.status] || [];
  const NoticeIcon = notice ? NOTICE_ICONS[notice.type] : null;

  return (
    <>
      {breadcrumb}

      {notice && (
        <div
          className={`notice notice-${notice.type}`}
          role={notice.type === 'success' ? 'status' : 'alert'}
        >
          <NoticeIcon size={18} />
          <span>{notice.text}</span>
        </div>
      )}

      <div className="detail-layout">
        <div className="detail-main">
          <section className="panel">
            <div className="detail-header">
              <div>
                <span className="muted" style={{ fontSize: 13 }}>Inquiry #{inquiry.id}</span>
                <h1>{inquiry.subject}</h1>
              </div>
              <StatusBadge status={inquiry.status} />
            </div>
            <div>
              <h2 className="section-label" style={{ marginBottom: 8 }}>Description</h2>
              <p className="description">{inquiry.description}</p>
            </div>
          </section>

          <section className="panel" style={{ gap: 22 }}>
            <h2>Status</h2>
            <StatusStepper status={inquiry.status} />
            <div className="action-buttons">
              {actions.map((action, i) => (
                <button
                  key={action.to}
                  className={i === 0 ? 'btn' : 'btn btn-secondary'}
                  disabled={updating}
                  onClick={() => changeStatus(action.to)}
                >
                  {action.label}
                </button>
              ))}
              {updating && <span className="muted">Saving…</span>}
            </div>
          </section>
        </div>

        <aside className="detail-side">
          <section className="panel" style={{ gap: 14 }}>
            <h2>Customer</h2>
            <div className="contact-row">
              <span className="avatar-sm" style={{ background: '#F2F4F7', color: '#344054' }} aria-hidden="true">
                {initialsOf(inquiry.customerName)}
              </span>
              <strong style={{ fontSize: 15 }}>{inquiry.customerName}</strong>
            </div>
            <div className="contact-row">
              <MailIcon size={16} />
              {inquiry.contactEmail ? (
                <>
                  <a href={`mailto:${inquiry.contactEmail}`}>{inquiry.contactEmail}</a>
                  <CopyButton value={inquiry.contactEmail} label="email" />
                </>
              ) : (
                <span className="muted">No email</span>
              )}
            </div>
            <div className="contact-row">
              <PhoneIcon size={16} />
              {inquiry.contactPhone ? (
                <>
                  <a href={`tel:${inquiry.contactPhone}`}>{inquiry.contactPhone}</a>
                  <CopyButton value={inquiry.contactPhone} label="phone number" />
                </>
              ) : (
                <span className="muted">No phone</span>
              )}
            </div>
          </section>

          <section className="panel" style={{ gap: 14 }}>
            <h2>Details</h2>
            <dl className="kv">
              <dt>Recorded by</dt>
              <dd>{inquiry.createdBy.name}</dd>
              <dt>Created</dt>
              <dd>{formatDate(inquiry.createdAt)}</dd>
              <dt>Last updated</dt>
              <dd title={formatDate(inquiry.updatedAt)}>{formatRelative(inquiry.updatedAt)}</dd>
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}
