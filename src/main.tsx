import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrowserRouter } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext';
import './index.css';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <ErrorBoundary>
       <BrowserRouter>
       <LanguageProvider>
         <App />
       </LanguageProvider>
       </BrowserRouter>
    </ErrorBoundary>
  );
}

