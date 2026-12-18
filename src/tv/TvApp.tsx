import { Route, Routes } from 'react-router-dom';
import { lazyNamed } from '@/lib/lazy';
import { TvLayout } from './TvLayout';
import { Watch } from './pages/Watch';

/*
 * Deck TV's routes. Watch ships in this bundle — it is where every visit
 * starts. The guide is fetched on arrival.
 */
const Guide = lazyNamed(() => import('./pages/Guide'), 'Guide');

export function TvApp() {
  return (
    <Routes>
      <Route element={<TvLayout />}>
        <Route path="/" element={<Watch />} />
        <Route path="/guide" element={<Guide />} />
        {/* No 404 of its own: anything unknown is the channel. */}
        <Route path="*" element={<Watch />} />
      </Route>
    </Routes>
  );
}
