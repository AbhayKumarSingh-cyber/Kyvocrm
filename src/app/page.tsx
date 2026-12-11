'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="flex flex-col items-center text-center">
        <img
          src="/digital-bros-logo.png"
          alt="Digital Bros"
          className="w-12 h-12 rounded-xl object-cover shrink-0 bg-black mb-3"
        />
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome to Digital Bros
        </h1>
        <p className="text-gray-500 mt-2">Redirecting to sign in...</p>
      </div>
    </div>
  );
}