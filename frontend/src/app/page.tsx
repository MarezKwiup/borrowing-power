'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatPanel } from '@/components/ChatPanel';
import { ClientForm } from '@/components/ClientForm';
import { ResultsPanel } from '@/components/ResultsPanel';
import { ScenarioBar } from '@/components/ScenarioBar';
import { useSlowFlag } from '@/hooks/useSlowFlag';
import { api, ApiError } from '@/lib/api';
import { exampleValues, parseForm, toFormValues, type FormErrors, type FormValues } from '@/lib/form';
import type { CalculationResult, ClientInputs, Scenario } from '@/lib/types';

export default function Home() {
  const [values, setValues] = useState<FormValues>(exampleValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [calculatedInputs, setCalculatedInputs] = useState<ClientInputs | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(true);

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [current, setCurrent] = useState<{ id: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const slow = useSlowFlag(calculating);
  const resultsRef = useRef<HTMLElement>(null);

  const flash = (message: string) => {
    setStatus(message);
    setTimeout(() => setStatus(null), 3000);
  };

  const calculate = useCallback(async (inputs: ClientInputs) => {
    setCalculating(true);
    setCalcError(null);
    try {
      setResult(await api.calculate(inputs));
      setCalculatedInputs(inputs);
    } catch (error) {
      setCalcError(error instanceof ApiError ? error.details.join('. ') || error.message : 'Calculation failed');
    } finally {
      setCalculating(false);
    }
  }, []);

  const refreshScenarios = useCallback(async () => {
    try {
      setScenarios(await api.listScenarios());
    } catch {}
  }, []);

  useEffect(() => {
    const inputs = parseForm(exampleValues).inputs!;
    api
      .calculate(inputs)
      .then((initial) => {
        setResult(initial);
        setCalculatedInputs(inputs);
      })
      .catch((error) => setCalcError(error instanceof ApiError ? error.message : 'Calculation failed'))
      .finally(() => setCalculating(false));
    api
      .listScenarios()
      .then(setScenarios)
      .catch(() => {});
  }, []);

  function validate(): ClientInputs | null {
    const parsed = parseForm(values);
    setErrors(parsed.errors);
    return parsed.inputs ?? null;
  }

  async function handleSubmit() {
    const inputs = validate();
    if (!inputs) return;
    await calculate(inputs);
    if (window.innerWidth < 1024) resultsRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleOpen(id: string) {
    try {
      const scenario = await api.getScenario(id);
      setValues(toFormValues(scenario.inputs));
      setErrors({});
      setCurrent({ id: scenario.id, name: scenario.name });
      await calculate(scenario.inputs);
    } catch (error) {
      flash(error instanceof ApiError ? error.message : 'Could not open scenario');
    }
  }

  async function handleSave(name: string) {
    const inputs = validate();
    if (!inputs) {
      flash('Fix the highlighted fields before saving');
      return;
    }
    setSaving(true);
    try {
      const saved = current
        ? await api.updateScenario(current.id, { name, inputs })
        : await api.createScenario(name, inputs);
      setCurrent({ id: saved.id, name: saved.name });
      setResult(saved.results);
      setCalculatedInputs(inputs);
      await refreshScenarios();
      flash('Scenario saved');
    } catch (error) {
      flash(error instanceof ApiError ? error.message : 'Could not save scenario');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!current || !window.confirm(`Delete "${current.name}"?`)) return;
    try {
      await api.deleteScenario(current.id);
      setCurrent(null);
      await refreshScenarios();
      flash('Scenario deleted');
    } catch (error) {
      flash(error instanceof ApiError ? error.message : 'Could not delete scenario');
    }
  }

  function handleNew() {
    setCurrent(null);
    setValues(exampleValues);
    setErrors({});
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="z-10 border-b border-slate-200 bg-white/90 backdrop-blur md:sticky md:top-0">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Borrowing Power</h1>
            <p className="text-xs text-slate-500">Compare how much each lender will lend</p>
          </div>
          <div className="flex items-center gap-3">
            {status && (
              <span role="status" className="text-sm font-medium text-emerald-700">
                {status}
              </span>
            )}
            <ScenarioBar
              key={current?.id ?? 'new'}
              scenarios={scenarios}
              current={current}
              saving={saving}
              onOpen={handleOpen}
              onSave={handleSave}
              onNew={handleNew}
              onDelete={handleDelete}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_1fr] xl:grid-cols-[320px_1fr_380px]">
        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:self-start">
          <h2 className="mb-4 font-semibold text-slate-900">Client details</h2>
          <ClientForm
            values={values}
            errors={errors}
            loading={calculating}
            onChange={setValues}
            onSubmit={handleSubmit}
          />
        </aside>

        <section ref={resultsRef} aria-label="Results" className="min-w-0 scroll-mt-4">
          <ResultsPanel result={result} loading={calculating} slow={slow} error={calcError} />
        </section>

        <div className="lg:col-span-2 xl:sticky xl:top-24 xl:col-span-1 xl:h-[calc(100vh-7.5rem)]">
          <ChatPanel inputs={calculatedInputs} />
        </div>
      </main>
    </div>
  );
}