import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import './index.css';
import App from './App';
import { ApiVersionProvider } from './contexts/ApiVersionContext';
import { LogUnreadProvider } from './contexts/LogUnreadContext';
import { registerServiceWorker } from './registerServiceWorker';

// A data router is required for `useBlocker`, which the unsaved-changes and
// quiz-exit guards use to intercept in-app navigation. A single splat route
// keeps the route table inside `App`.
const router = createBrowserRouter([{ path: '*', element: <App /> }]);

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);
root.render(
  <React.StrictMode>
    <ApiVersionProvider>
      <LogUnreadProvider>
        <RouterProvider router={router} />
      </LogUnreadProvider>
    </ApiVersionProvider>
  </React.StrictMode>,
);

registerServiceWorker();
