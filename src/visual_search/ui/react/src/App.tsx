import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { siteTitle } from './config';
import { Header } from './components/layout/Header';
import { QueryPanel } from './views/QueryPanel';
import { ResultPanel } from './views/ResultPanel';

export default function App() {
  const { i18n } = useTranslation();

  useEffect(() => {
    document.title = siteTitle();
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  return (
    <div className="app-shell flex flex-col bg-canvas">
      <Header />

      <div className="layout-main min-h-0 flex-1 overflow-hidden">
        <QueryPanel />
        <ResultPanel />
      </div>
    </div>
  );
}
