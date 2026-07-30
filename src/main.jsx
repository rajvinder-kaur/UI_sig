import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Suppress antd v5 false-positive React 19 compat warning.
// antd 5.22 works with React 19; their version gate just hasn't been updated.
// See: https://u.ant.design/v5-for-19
const origWarn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === 'string' && args[0].includes('antd') && args[0].includes('compatible')) return;
  origWarn.apply(console, args);
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
