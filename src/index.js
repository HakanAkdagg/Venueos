import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import CustomerPortal from './CustomerPortal';

// URL'de ?portal=EVENT_ID varsa müşteri portalını aç
const urlParams = new URLSearchParams(window.location.search);
const portalEventId = urlParams.get('portal');

const root = ReactDOM.createRoot(document.getElementById('root'));

if (portalEventId) {
  root.render(
    <React.StrictMode>
      <CustomerPortal eventId={portalEventId} />
    </React.StrictMode>
  );
} else {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
