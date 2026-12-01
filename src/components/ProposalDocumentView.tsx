import React from 'react';
import { BARANGAY_BACAO_PROPOSAL } from '../data/aralin7Data';
import { computeProjectBudgetTotal, formatPeso } from '../game/logic';

export const ProposalDocumentView: React.FC = () => {
  const totalBudget = computeProjectBudgetTotal(BARANGAY_BACAO_PROPOSAL.budgetItems);

  return (
    <article className="rounded-2xl border border-slate-300 bg-white p-6 sm:p-8 text-slate-900 shadow-sm space-y-6">
      <div className="border-b-2 border-slate-900 pb-4 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Kabuoang Halimbawa ng Panukalang Proyekto
        </p>
        <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-900">
          {BARANGAY_BACAO_PROPOSAL.pamagat}
        </h3>
      </div>

      {/* Header Metadata Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
        <div>
          <span className="font-bold text-slate-700">Mula kay:</span>{' '}
          <span>{BARANGAY_BACAO_PROPOSAL.mulaKay}</span>
        </div>
        <div>
          <span className="font-bold text-slate-700">Petsa:</span>{' '}
          <span>{BARANGAY_BACAO_PROPOSAL.petsa}</span>
        </div>
        <div className="sm:col-span-2">
          <span className="font-bold text-slate-700">Tirahan:</span>{' '}
          <span>{BARANGAY_BACAO_PROPOSAL.tirahan}</span>
        </div>
        <div className="sm:col-span-2">
          <span className="font-bold text-slate-700">Haba ng Panahong Gugulin:</span>{' '}
          <span>{BARANGAY_BACAO_PROPOSAL.habaNgPanahon}</span>
        </div>
      </div>

      {/* I. Pagpapahayag ng Suliranin */}
      <section className="space-y-2.5">
        <h4 className="font-display text-lg font-bold text-slate-900">
          I. Pagpapahayag ng Suliranin
        </h4>
        {BARANGAY_BACAO_PROPOSAL.suliraninParagraphs.map((p, idx) => (
          <p key={idx} className="text-sm sm:text-base leading-relaxed text-slate-800">
            {p}
          </p>
        ))}
      </section>

      {/* II. Layunin */}
      <section className="space-y-2">
        <h4 className="font-display text-lg font-bold text-slate-900">II. Layunin</h4>
        <p className="text-sm sm:text-base leading-relaxed text-slate-800">
          {BARANGAY_BACAO_PROPOSAL.layunin}
        </p>
      </section>

      {/* III. Plano ng Dapat Gawin */}
      <section className="space-y-2.5">
        <h4 className="font-display text-lg font-bold text-slate-900">
          III. Plano ng Dapat Gawin
        </h4>
        <ol className="space-y-2.5">
          {BARANGAY_BACAO_PROPOSAL.plano.map((item) => (
            <li
              key={item.step}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm sm:text-base"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold text-slate-900">
                  {item.step}. {item.task}
                </span>
                <span className="font-mono-num text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-md">
                  {item.duration}
                </span>
              </div>
              {item.details && (
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {item.details}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* IV. Badyet (Formatted Table) */}
      <section className="space-y-2.5">
        <h4 className="font-display text-lg font-bold text-slate-900">IV. Badyet</h4>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm sm:text-base">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-3 text-left font-bold rounded-tl-xl">Mga Gastusin</th>
                <th className="p-3 text-right font-bold rounded-tr-xl whitespace-nowrap">
                  Halaga
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 border border-slate-200">
              {BARANGAY_BACAO_PROPOSAL.budgetItems.map((b) => (
                <tr key={b.code} className="bg-white">
                  <td className="p-3.5 text-slate-800 leading-relaxed">
                    <strong className="mr-1.5">{b.code}</strong>
                    {b.description}
                  </td>
                  <td className="p-3.5 text-right font-mono-num font-bold text-slate-900 whitespace-nowrap">
                    {formatPeso(b.amount)}
                  </td>
                </tr>
              ))}
              <tr className="bg-emerald-50 font-bold">
                <td className="p-3.5 text-slate-900">Kabuoang Halaga</td>
                <td className="p-3.5 text-right font-mono-num text-emerald-800 whitespace-nowrap">
                  {formatPeso(totalBudget)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* V. Benepisyo ng Proyekto at mga Makikinabang Nito */}
      <section className="space-y-2.5">
        <h4 className="font-display text-lg font-bold text-slate-900">
          V. Benepisyo ng Proyekto at mga Makikinabang Nito
        </h4>
        {BARANGAY_BACAO_PROPOSAL.benepisyoParagraphs.map((p, idx) => (
          <p key={idx} className="text-sm sm:text-base leading-relaxed text-slate-800">
            {p}
          </p>
        ))}
      </section>
    </article>
  );
};
