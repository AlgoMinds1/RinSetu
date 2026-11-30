import { Route, Routes } from 'react-router-dom';
import { PublicShell } from './components/layout/PublicShell';

export default function App() {
  return (
    <Routes>
      <Route
        path="*"
        element={
          <PublicShell>
            <div className="max-w-6xl mx-auto px-4 py-16">
              <h1 className="text-2xl font-semibold text-stone-900">RecoverIQ</h1>
              <p className="text-sm text-stone-600 mt-2">Design system and layout shells ready.</p>
            </div>
          </PublicShell>
        }
      />
    </Routes>
  );
}
