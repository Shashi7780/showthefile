'use client';
export default function Problem({ reset }: { reset: () => void }) { return <div className="w head stack"><h1>Something broke</h1><p>Your money is not affected.</p><button onClick={reset}>Try again</button></div>; }
