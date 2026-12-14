import { useEffect } from 'react';

// Sets the browser tab title, e.g. "Inquiries · Inquiry Desk"
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Inquiry Desk` : 'Inquiry Desk';
  }, [title]);
}
