'use client';

import { useState } from 'react';
import type { Scenario } from '@/lib/types';

interface Props {
  scenarios: Scenario[];
  current: { id: string; name: string } | null;
  saving: boolean;
  onOpen: (id: string) => void;
  onSave: (name: string) => void;
  onNew: () => void;
  onDelete: () => void;
}

export function ScenarioBar({ scenarios, current, saving, onOpen, onSave, onNew, onDelete }: Props) {
  // The parent remounts this component (via key) when the open scenario changes
  const [name, setName] = useState(current?.name ?? '');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={current?.id ?? ''}
        onChange={(e) => e.target.value && onOpen(e.target.value)}
        aria-label="Open a saved scenario"
        className="h-9 max-w-48 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700"
      >
        <option value="">{scenarios.length ? 'Open saved…' : 'No saved scenarios'}</option>
        {scenarios.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave(name.trim());
        }}
        className="flex gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder="Scenario name"
          aria-label="Scenario name"
          className="h-9 w-40 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="h-9 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : current ? 'Save changes' : 'Save'}
        </button>
      </form>

      {current && (
        <>
          <button onClick={onNew} className="h-9 px-2 text-sm font-medium text-slate-600 hover:text-slate-900">
            New
          </button>
          <button onClick={onDelete} className="h-9 px-2 text-sm font-medium text-red-600 hover:text-red-700">
            Delete
          </button>
        </>
      )}
    </div>
  );
}