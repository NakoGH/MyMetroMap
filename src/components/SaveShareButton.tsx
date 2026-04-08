import { useState } from 'react';
import type { UserProfile } from '../types';

interface SaveShareButtonProps {
  userProfile: UserProfile;
}

type Status = 'idle' | 'saving' | 'done' | 'error';

export default function SaveShareButton({ userProfile }: SaveShareButtonProps) {
  const [status, setStatus] = useState<Status>('idle');
  const [shareUrl, setShareUrl] = useState<string>('');

  const handleSave = async () => {
    setStatus('saving');
    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
      const res = await fetch(`${apiUrl}/maps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userProfile }),
      });

      if (!res.ok) throw new Error('Erreur serveur');

      const { slug } = await res.json();
      const url = `${window.location.origin}/?share=${slug}`;
      setShareUrl(url);
      setStatus('done');

      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Clipboard API can fail in some contexts; URL is still displayed
      }

      setTimeout(() => setStatus('idle'), 6000);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 4000);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleSave}
        disabled={status === 'saving'}
        className="flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/20 disabled:opacity-60"
        title="Sauvegarder et partager la carte"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <polyline points="16 6 12 2 8 6" />
          <line x1="12" y1="2" x2="12" y2="15" />
        </svg>
        {status === 'saving' ? 'Sauvegarde...' : 'Partager'}
      </button>

      {status === 'done' && (
        <div className="absolute right-0 top-full z-50 mt-1 w-72 rounded-lg bg-white p-3 shadow-lg ring-1 ring-black/10">
          <p className="mb-1.5 text-xs font-semibold text-gray-700">Lien copié dans le presse-papier !</p>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate rounded bg-gray-100 px-2 py-1 text-xs text-blue-600 underline hover:text-blue-800"
          >
            {shareUrl}
          </a>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute right-0 top-full z-50 mt-1 w-60 rounded-lg bg-red-50 p-3 shadow-lg ring-1 ring-red-200">
          <p className="text-xs text-red-600">Erreur lors de la sauvegarde. Réessayez.</p>
        </div>
      )}
    </div>
  );
}
