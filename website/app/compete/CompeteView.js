'use client';

// /compete shows your watch groups; /compete?id=<group> shows one comparison.
// The id is read in the browser so the page stays a static export.

import { useEffect, useState } from 'react';
import CompareView from './CompareView';
import GroupsList from './GroupsList';
import { SkeletonPage } from '../components/ui/Skeleton';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function CompeteView() {
  const [id, setId] = useState(undefined);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('id') || '';
    setId(value === '' ? null : UUID.test(value) ? value : 'invalid');
  }, []);

  if (id === undefined) return <SkeletonPage label="Loading" lines={3} />;
  if (id === 'invalid') {
    return (
      <>
        <a className="vt-crumb" href="/compete">← All watch groups</a>
        <p className="vt-error" role="alert">That is not a watch group address.</p>
      </>
    );
  }
  return id ? <CompareView id={id} /> : (
    <>
      <header className="vt-head">
        <div>
          <h1 className="vt-title">Competitor <strong>watch</strong></h1>
          <p className="vt-sub">Put your site next to competitors, side by side. To watch more of them daily, with alerts and a Monday brief, use <a href="/intel">Market Intel</a>.</p>
        </div>
      </header>
      <GroupsList />
    </>
  );
}
