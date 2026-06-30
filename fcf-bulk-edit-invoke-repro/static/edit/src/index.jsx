/**
 * FCF Bulk Edit Invoke Repro – Custom Field Edit UI
 *
 * This Custom UI edit resource calls invoke() on mount to simulate a
 * real-world pattern (loading field configuration before rendering the
 * editor). In any experience other than issue-bulk-edit this works fine.
 *
 * In issue-bulk-edit:
 *   1. The platform populates the extension context with "issues" and
 *      "projects" arrays (correct for a multi-issue surface).
 *   2. @forge/bridge calls POST /rest/internal/2/forge/context/token
 *      before dispatching the resolver request.
 *   3. The token endpoint validates the context against a JSON schema that
 *      does NOT allow "issues" or "projects" → 400 Bad Request.
 *   4. invoke() never resolves → any data-driven UI is impossible.
 *
 * Steps to reproduce:
 *   a) Install this app on a Jira Cloud site.
 *   b) Add the custom field to a project's screens (issue view, create,
 *      bulk-edit).
 *   c) Open an issue → click Edit on this field → observe "✅ invoke() succeeded".
 *   d) Select multiple issues → click Bulk Edit → select this field →
 *      observe "❌ invoke() FAILED" + the 400 error in the browser console.
 */

import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { invoke, view } from '@forge/bridge';

const STATUS = {
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
};

function EditField() {
  const [status, setStatus] = useState(STATUS.LOADING);
  const [message, setMessage] = useState('');
  const [errorDetail, setErrorDetail] = useState('');
  const [fieldValue, setFieldValue] = useState('');
  const [renderContext, setRenderContext] = useState('');

  useEffect(() => {
    (async () => {
      try {
        // Step 1 – read context so we can display which experience we are in
        const ctx = await view.getContext();
        const experience = ctx?.extension?.renderContext ?? ctx?.extension?.experience ?? 'unknown';
        setRenderContext(experience);

        // Step 2 – call invoke() to simulate loading field configuration.
        // THIS IS THE OPERATION THAT FAILS IN issue-bulk-edit.
        const result = await invoke('get-field-config', {});
        setStatus(STATUS.SUCCESS);
        setMessage(result.message);
      } catch (err) {
        setStatus(STATUS.ERROR);
        setErrorDetail(
          err?.message ??
          'invoke() rejected – check browser DevTools Network tab for the ' +
          'POST /forge/context/token 400 response.'
        );
      }
    })();
  }, []);

  const handleSubmit = async () => {
    try {
      await view.submit({ label: fieldValue || 'repro-value' });
    } catch (err) {
      console.error('view.submit failed:', err);
    }
  };

  const handleClose = () => view.close();

  const containerStyle = {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    padding: '16px',
    maxWidth: '480px',
  };

  const badgeStyle = (ok) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '3px',
    fontSize: '12px',
    fontWeight: 600,
    background: ok ? '#E3FCEF' : '#FFEBE6',
    color: ok ? '#006644' : '#BF2600',
    marginBottom: '8px',
  });

  const boxStyle = (ok) => ({
    border: `1px solid ${ok ? '#ABF5D1' : '#FFBDAD'}`,
    borderRadius: '4px',
    padding: '12px',
    background: ok ? '#F4FFFA' : '#FFF4F4',
    marginBottom: '12px',
    fontSize: '13px',
  });

  const inputStyle = {
    width: '100%',
    padding: '6px 8px',
    border: '2px solid #DFE1E6',
    borderRadius: '3px',
    fontSize: '14px',
    boxSizing: 'border-box',
    marginBottom: '12px',
  };

  const btnStyle = (primary) => ({
    padding: '6px 14px',
    marginRight: '8px',
    border: 'none',
    borderRadius: '3px',
    cursor: 'pointer',
    fontSize: '14px',
    background: primary ? '#0052CC' : '#F4F5F7',
    color: primary ? '#fff' : '#172B4D',
  });

  return (
    <div style={containerStyle}>
      <h4 style={{ margin: '0 0 4px', fontSize: '15px' }}>
        Bulk Edit invoke() Repro Field
      </h4>
      <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#6B778C' }}>
        Experience: <strong>{renderContext || '…'}</strong>
      </p>

      {/* ── invoke() status ── */}
      {status === STATUS.LOADING && (
        <div style={boxStyle(true)}>
          ⏳ Calling <code>invoke('get-field-config')</code>…
        </div>
      )}

      {status === STATUS.SUCCESS && (
        <div style={boxStyle(true)}>
          <span style={badgeStyle(true)}>✅ invoke() succeeded</span>
          <br />
          {message}
        </div>
      )}

      {status === STATUS.ERROR && (
        <div style={boxStyle(false)}>
          <span style={badgeStyle(false)}>❌ invoke() FAILED</span>
          <br />
          <strong>Error:</strong> {errorDetail}
          <br /><br />
          <em>
            Expected: POST /forge/context/token returns 400 because the
            platform injected <code>"issues"</code> and <code>"projects"</code>{' '}
            into the extension context, which the schema rejects.
          </em>
        </div>
      )}

      {/* ── Field input (works regardless of invoke status) ── */}
      <label style={{ fontSize: '13px', fontWeight: 600 }}>Field value</label>
      <input
        style={inputStyle}
        type="text"
        placeholder="Enter a value…"
        value={fieldValue}
        onChange={(e) => setFieldValue(e.target.value)}
      />

      <div>
        <button style={btnStyle(true)} onClick={handleSubmit}>Submit</button>
        <button style={btnStyle(false)} onClick={handleClose}>Cancel</button>
      </div>
    </div>
  );
}

ReactDOM.render(
  <React.StrictMode>
    <EditField />
  </React.StrictMode>,
  document.getElementById('root')
);
