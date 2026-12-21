import { getSupabaseClient } from './lib/supabase';

export function App() {
  const supabaseConfigured = Boolean(getSupabaseClient());

  return (
    <main className="min-h-screen grid place-items-center bg-amber-50 text-stone-800 p-6">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">Hello!</h1>
        <p className="text-stone-600">
          lari-xmas-tree-2026 is running with Vite + React + TypeScript + Tailwind.
        </p>
        <p className="text-xs text-stone-500">
          Supabase client: {supabaseConfigured ? 'configured' : 'not configured yet'}
        </p>
      </div>
    </main>
  );
}

export default App;
