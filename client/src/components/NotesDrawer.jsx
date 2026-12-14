import { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';

function renderSafeMarkdown(text) {
  return text.split('\n').map((line, idx) => {
    if (line.startsWith('### ')) {
      return <h4 key={idx} className="text-sm font-semibold text-white mt-3 mb-1">{line.slice(4)}</h4>;
    }
    if (line.startsWith('## ')) {
      return <h3 key={idx} className="text-base font-bold text-white mt-3 mb-1">{line.slice(3)}</h3>;
    }
    if (line.startsWith('# ')) {
      return <h2 key={idx} className="text-lg font-bold text-white mt-3 mb-1">{line.slice(2)}</h2>;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return <li key={idx} className="ml-4 list-disc text-sm text-slate-300">{line.slice(2)}</li>;
    }
    if (line.trim() === '') {
      return <div key={idx} className="h-2" />;
    }
    return <p key={idx} className="text-sm text-slate-300 leading-relaxed">{line}</p>;
  });
}

export function NotesDrawer({ card, onClose, onSave, isSaving }) {
  const [notes, setNotes] = useState(card?.notes || '');
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    setNotes(card?.notes || '');
    setPreview(false);
  }, [card]);

  if (!card) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-slate-950 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-white">{card.problemId?.title}</h3>
            <p className="text-xs text-slate-400">Key invariants &amp; complexity notes (Markdown)</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-5 pt-3">
          <button
            onClick={() => setPreview(false)}
            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
              !preview ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Write
          </button>
          <button
            onClick={() => setPreview(true)}
            className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
              preview ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Preview
          </button>
        </div>

        <div className="flex-1 p-5 overflow-y-auto">
          {preview ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 min-h-full">
              {notes.trim() ? (
                renderSafeMarkdown(notes)
              ) : (
                <p className="text-xs text-slate-500">Nothing written yet.</p>
              )}
            </div>
          ) : (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="# Approach&#10;- Time: O(n)&#10;- Space: O(1)&#10;- Key invariant: ..."
              className="w-full h-full min-h-[300px] rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm font-mono text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none resize-none"
            />
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-800 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(card._id, notes)}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? 'Saving...' : 'Save Notes'}
          </button>
        </div>
      </div>
    </div>
  );
}
