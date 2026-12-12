import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { ModalOverlay } from '../../components/common/ModalOverlay';
import {
  fetchUpgradFinanceBatches,
  UpgradBatchData,
  UpgradBatchStatus,
  UpgradBatchStudent,
} from '../../services/presumeApi';
import { batchLabel } from '../../utils/docsHelpers';
import { useSessionState } from '../../hooks/useSessionState';

const batchStatusColors: Record<UpgradBatchStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  'Partially Paid': 'bg-blue-50 text-blue-800 ring-blue-200',
  Paid: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Overdue: 'bg-rose-50 text-rose-800 ring-rose-200',
};
const batchStatuses: UpgradBatchStatus[] = Object.keys(batchStatusColors) as UpgradBatchStatus[];
const batchRowClass =
  'grid grid-cols-[minmax(0,1fr)_3.25rem_minmax(6.5rem,0.7fr)_1rem] items-center gap-2 px-3 sm:grid-cols-[minmax(0,1fr)_7rem_10rem_1.25rem] sm:gap-4 sm:px-5';
const recordStatuses = ['Pending', 'Paid', 'Cancelled'];
const currencies = ['INR', 'EUR', 'USD', 'GBP'];
const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';

function formatAmount(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amountMinor / 100);
}

function groupByUpgradBatch(students: UpgradBatchStudent[], batchNumbers: number[] = []) {
  const ordered = [
    ...new Set([1, 2, 3, 4, 5, ...batchNumbers].filter((n) => Number.isSafeInteger(n) && n > 0)),
  ].sort((a, b) => a - b);

  const buckets = new Map<number | null, UpgradBatchStudent[]>();
  for (const num of ordered) buckets.set(num, []);
  buckets.set(null, []);

  for (const st of students) {
    const key = st.batchNumber && buckets.has(st.batchNumber) ? st.batchNumber : null;
    buckets.get(key)!.push(st);
  }

  return [
    ...ordered.map((batch) => ({ batch: batch as number | null, students: buckets.get(batch) || [] })),
    { batch: null as number | null, students: buckets.get(null) || [] },
  ];
}

export const DocsFinancePaymentsView: React.FC = () => {
  const [data, setData] = useState<UpgradBatchData | null>(null);
  const [batch, setBatch] = useSessionState<number | null | undefined>('upgrad_finance_batch_v1', undefined);
  const [detailView, setDetailView] = useSessionState<'students' | 'payments'>(
    'upgrad_finance_detail_view_v1',
    'students'
  );
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (data && batch !== undefined && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [data, batch]);

  useEffect(() => {
    let active = true;
    fetchUpgradFinanceBatches()
      .then((next) => {
        if (active) setData(next);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not load batches.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    setBusy(true);
    setError('');
    try {
      setData(await fetchUpgradFinanceBatches());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load batches.');
    } finally {
      setBusy(false);
    }
  };

  const displayBatch = (b?: number | null) => batchLabel(b, data?.batches);

  const groups = useMemo(
    () => groupByUpgradBatch(data?.students ?? [], data?.batchNumbers),
    [data?.students, data?.batchNumbers]
  );
  const students = useMemo(
    () => groups.find((group) => group.batch === batch)?.students ?? [],
    [groups, batch]
  );
  const payments = useMemo(
    () => data?.payments.filter((record) => record.batchNumber === batch) ?? [],
    [data?.payments, batch]
  );
  const statuses = useMemo(
    () => new Map(data?.statuses.map((entry) => [entry.batchNumber, entry.status])),
    [data?.statuses]
  );
  const status: UpgradBatchStatus = batch == null ? 'Pending' : statuses.get(batch) ?? 'Pending';

  const paidTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const record of payments) {
      if (record.status === 'Paid') {
        totals.set(record.currency, (totals.get(record.currency) ?? 0) + record.amountMinor);
      }
    }
    return totals;
  }, [payments]);

  return (
    <section aria-labelledby="finance-title" className="mx-auto max-w-[1200px] space-y-4 p-3 text-sm sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h1 id="finance-title" className="text-xl font-bold text-[#101d37]">
            Finance &amp; Payments
          </h1>
          <p className="mt-1 text-slate-600">UpGrad batch payments and student assignments</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={busy}
            className="rounded-md border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-50 cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            disabled
            className="rounded-md bg-blue-700 px-3 py-1.5 font-semibold text-white opacity-50 cursor-not-allowed"
          >
            Add batch
          </button>
        </div>
      </header>

      {batch === undefined && error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-red-800">
          {error}
        </p>
      )}
      {!data && busy && (
        <p role="status" className="text-slate-600">
          Loading batches…
        </p>
      )}

      {data && (
        <section
          aria-label="UpGrad batches"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white"
        >
          <div
            aria-hidden="true"
            className={`${batchRowClass} bg-slate-50 py-3 text-xs font-semibold text-slate-600`}
          >
            <span>Batch</span>
            <span>Students</span>
            <span>Payment status</span>
          </div>
          <ul className="divide-y divide-slate-100 border-t border-slate-200">
            {groups.map((group) => {
              const paymentStatus =
                group.batch == null ? null : statuses.get(group.batch) ?? 'Pending';
              return (
                <li key={group.batch ?? 'unassigned'}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`Open ${displayBatch(group.batch)}, ${group.students.length} students${
                      paymentStatus ? `, ${paymentStatus}` : ''
                    }`}
                    disabled={busy}
                    onClick={() => {
                      setDetailView('students');
                      setBatch(group.batch);
                      setError('');
                    }}
                    className={`${batchRowClass} w-full py-3.5 text-left hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700 disabled:opacity-50 cursor-pointer`}
                  >
                    <span className="break-words font-semibold text-[#101d37]">
                      {displayBatch(group.batch)}
                    </span>
                    <span className="tabular-nums text-slate-600">{group.students.length}</span>
                    {paymentStatus ? (
                      <span
                        className={`w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${batchStatusColors[paymentStatus]}`}
                      >
                        {paymentStatus}
                      </span>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                    <ChevronRight aria-hidden="true" className="h-4 w-4 text-slate-500" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {data && batch !== undefined && (
        <ModalOverlay>
          <dialog
            ref={dialogRef}
            aria-labelledby="batch-details-title"
            onClose={() => setBatch(undefined)}
            className="m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-5xl overflow-y-auto overscroll-contain rounded-xl bg-slate-50 p-0 text-sm text-slate-900 shadow-2xl backdrop:bg-slate-950/50"
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="batch-details-title" className="break-words text-lg font-bold text-[#101d37]">
                    {displayBatch(batch)}
                  </h2>
                  {batch !== null && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${batchStatusColors[status]}`}
                    >
                      {status}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  {students.length} {students.length === 1 ? 'student' : 'students'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close batch details"
                onClick={() => dialogRef.current?.close()}
                className="rounded-md p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-700 cursor-pointer"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>

            <div className="space-y-4 p-4 sm:p-6">
              {error && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-red-800">
                  {error}
                </p>
              )}

              {batch !== null && (
                <div
                  role="group"
                  aria-label="Batch details"
                  className="inline-flex gap-1 rounded-lg border border-slate-200 bg-white p-1"
                >
                  {(['students', 'payments'] as const).map((view) => (
                    <button
                      key={view}
                      type="button"
                      aria-pressed={detailView === view}
                      onClick={() => setDetailView(view)}
                      className={`rounded-md px-3 py-1.5 font-semibold focus-visible:outline-2 focus-visible:outline-blue-700 cursor-pointer ${
                        detailView === view ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {view === 'students' ? 'Students' : 'Payments'}
                    </button>
                  ))}
                </div>
              )}

              <section
                hidden={batch !== null && detailView !== 'students'}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <h3 className="mb-2 text-base font-semibold text-[#101d37]">Student roster</h3>
                {students.length === 0 && (
                  <p className="text-slate-600">No students in this group.</p>
                )}
                <ul className="divide-y divide-slate-100">
                  {students.map((student) => (
                    <li
                      key={student.id}
                      className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_9rem] sm:items-start sm:gap-4"
                    >
                      <div>
                        <p className="font-semibold text-[#101d37]">{student.name}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{student.studentId}</p>
                        {student.course && (
                          <p className="mt-1 text-xs text-slate-600">{student.course}</p>
                        )}
                      </div>
                      <div className="space-y-0.5 text-xs text-slate-600">
                        {student.stage && <p>{student.stage}</p>}
                        {student.email && <p className="break-words">{student.email}</p>}
                        {student.phone && <p>{student.phone}</p>}
                      </div>
                      <select
                        aria-label={`Batch for ${student.name}`}
                        disabled
                        className={`${inputClass} max-w-40`}
                        value={student.batchNumber ?? ''}
                      >
                        <option value="">Unassigned</option>
                        {data.batchNumbers.map((value) => (
                          <option key={value} value={value}>
                            {displayBatch(value)}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </section>

              {batch !== null && detailView === 'payments' && (
                <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#101d37]">Batch payments</h2>
                      <p className="text-slate-600">
                        {paidTotals.size
                          ? `Recorded paid amount: ${[...paidTotals]
                              .map(([currency, amount]) => formatAmount(amount, currency))
                              .join(' · ')}`
                          : 'No paid records'}
                      </p>
                    </div>
                    <label className="space-y-1 font-medium text-slate-700">
                      <span>Batch payment status</span>
                      <select value={status} className={inputClass} disabled>
                        {batchStatuses.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <form
                    onSubmit={(e) => e.preventDefault()}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 opacity-70"
                  >
                    <h3 className="mb-2 font-semibold text-[#101d37]">Record a batch payment</h3>
                    <fieldset
                      disabled
                      className="grid grid-cols-1 items-end gap-2 sm:grid-cols-3 xl:grid-cols-6"
                    >
                      <label className="space-y-1">
                        <span>Amount</span>
                        <input
                          type="number"
                          className={inputClass}
                          value=""
                          readOnly
                          placeholder="0.00"
                        />
                      </label>
                      <label className="space-y-1">
                        <span>Currency</span>
                        <select className={inputClass} value="INR" disabled>
                          {currencies.map((currency) => (
                            <option key={currency}>{currency}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span>Payment date</span>
                        <input type="date" className={inputClass} value="" readOnly />
                      </label>
                      <label className="space-y-1">
                        <span>Transaction reference</span>
                        <input type="text" className={inputClass} value="" readOnly />
                      </label>
                      <label className="space-y-1">
                        <span>Record status</span>
                        <select className={inputClass} value="Paid" disabled>
                          {recordStatuses.map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="submit"
                        disabled
                        className="rounded-md bg-blue-700 px-3 py-2 text-white font-semibold opacity-50 cursor-not-allowed"
                      >
                        Record payment
                      </button>
                    </fieldset>
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left">
                      <thead className="bg-slate-50 text-slate-700">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Amount</th>
                          <th className="px-3 py-2">Reference</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payments.map((record) => (
                          <tr key={record.id}>
                            <td className="px-3 py-2">{record.paymentDate}</td>
                            <td className="whitespace-nowrap px-3 py-2 font-medium">
                              {formatAmount(record.amountMinor, record.currency)}
                            </td>
                            <td className="break-all px-3 py-2">{record.reference || '—'}</td>
                            <td className="px-3 py-2">
                              <select
                                aria-label={`Status for payment ${record.reference || record.paymentDate}`}
                                disabled
                                className={inputClass}
                                value={record.status}
                              >
                                {recordStatuses.map((value) => (
                                  <option key={value}>{value}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                        {!payments.length && (
                          <tr>
                            <td colSpan={4} className="px-3 py-4 text-slate-600">
                              No payments recorded for this batch.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </div>
          </dialog>
        </ModalOverlay>
      )}
    </section>
  );
};
