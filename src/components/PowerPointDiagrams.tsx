import React from 'react';
import type { PowerPointSlide } from '../data/aralin7Data';

interface PowerPointDiagramProps {
  visualKind: PowerPointSlide['visualKind'];
  accentHex: string;
}

export const PowerPointLessonDiagram: React.FC<PowerPointDiagramProps> = ({
  visualKind,
  accentHex,
}) => {
  switch (visualKind) {
    case 'question':
      return (
        <div
          className="ppt-anim-card rounded-2xl border border-blue-400/40 bg-slate-900/95 p-4 shadow-[0_14px_34px_rgba(15,23,42,0.22)]"
          style={{ '--stagger': 2 } as React.CSSProperties}
        >
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-blue-300 mb-2">
            Tulay Mula Suliranin Patungong Solusyon
          </p>
          <svg viewBox="0 0 460 190" className="w-full h-auto">
            <g className="ppt-anim-pop" style={{ '--stagger': 1 } as React.CSSProperties}>
              <rect x="8" y="20" width="122" height="110" rx="14" fill="#1e293b" stroke="#f87171" strokeWidth="3" />
              <text x="69" y="55" textAnchor="middle" fill="#fca5a5" fontSize="14" fontWeight="bold">SULIRANIN</text>
              <text x="69" y="80" textAnchor="middle" fill="#e2e8f0" fontSize="11">Paaralan o</text>
              <text x="69" y="98" textAnchor="middle" fill="#e2e8f0" fontSize="11">Pamayanan</text>
            </g>

            <path d="M138 75 L196 75" stroke="#fbbf24" strokeWidth="5" strokeDasharray="6 4" />
            <polygon points="196,67 212,75 196,83" fill="#fbbf24" />

            <g className="ppt-anim-pop" style={{ '--stagger': 2 } as React.CSSProperties}>
              <rect x="216" y="14" width="126" height="122" rx="16" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="3" />
              <text x="279" y="48" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="bold">PANUKALANG</text>
              <text x="279" y="68" textAnchor="middle" fill="#fef08a" fontSize="13" fontWeight="bold">PROYEKTO</text>
              <text x="279" y="96" textAnchor="middle" fill="#ffffff" fontSize="11">Organisadong</text>
              <text x="279" y="114" textAnchor="middle" fill="#ffffff" fontSize="11">Plano + Badyet</text>
            </g>

            <path d="M348 75 L378 75" stroke="#34d399" strokeWidth="5" />
            <polygon points="376,67 392,75 376,83" fill="#34d399" />

            <g className="ppt-anim-pop" style={{ '--stagger': 3 } as React.CSSProperties}>
              <circle cx="422" cy="75" r="30" fill="#065f46" stroke="#34d399" strokeWidth="3" />
              <text x="422" y="72" textAnchor="middle" fill="#a7f3d0" fontSize="12" fontWeight="bold">SOLUSYON</text>
              <text x="422" y="89" textAnchor="middle" fill="#ffffff" fontSize="10">Maunlad!</text>
            </g>

            <text x="230" y="168" textAnchor="middle" fill="#cbd5e1" fontSize="12">
              Nag-uugnay ng pangangailangan ng komunidad sa malinaw na aksiyon
            </text>
          </svg>
        </div>
      );

    case 'community':
      return (
        <div
          className="ppt-anim-card rounded-2xl border border-indigo-400/40 bg-slate-900/95 p-4 shadow-[0_14px_34px_rgba(15,23,42,0.22)]"
          style={{ '--stagger': 2 } as React.CSSProperties}
        >
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-indigo-300 mb-2">
            Apat na Haligi ng Pagtugon sa Pamayanan
          </p>
          <svg viewBox="0 0 460 190" className="w-full h-auto">
            {[
              { x: 14, y: 16, title: '1. Kakulangan', sub: 'Agarang pagtugon', fill: '#1e3a8a', stroke: '#60a5fa' },
              { x: 238, y: 16, title: '2. Pagbabago', sub: 'Sistema o patakaran', fill: '#312e81', stroke: '#a78bfa' },
              { x: 14, y: 102, title: '3. Programa', sub: 'Pagpapabuti ng samahan', fill: '#065f46', stroke: '#34d399' },
              { x: 238, y: 102, title: '4. Solusyon', sub: 'Panukala sa suliranin', fill: '#92400e', stroke: '#fbbf24' },
            ].map((c, idx) => (
              <g key={c.title} className="ppt-anim-pop" style={{ '--stagger': idx + 1 } as React.CSSProperties}>
                <rect x={c.x} y={c.y} width="208" height="70" rx="12" fill={c.fill} stroke={c.stroke} strokeWidth="2.5" />
                <text x={c.x + 18} y={c.y + 30} fill="#ffffff" fontSize="15" fontWeight="bold">{c.title}</text>
                <text x={c.x + 18} y={c.y + 52} fill="#e2e8f0" fontSize="12">{c.sub}</text>
              </g>
            ))}
          </svg>
        </div>
      );

    case 'feasibility':
      return (
        <div
          className="ppt-anim-card rounded-2xl border border-sky-400/40 bg-slate-900/95 p-4 shadow-[0_14px_34px_rgba(15,23,42,0.22)]"
          style={{ '--stagger': 2 } as React.CSSProperties}
        >
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-sky-300 mb-2">
            Paghahambing: Feasibility Study vs. Panukalang Proyekto
          </p>
          <svg viewBox="0 0 460 195" className="w-full h-auto">
            <g className="ppt-anim-pop" style={{ '--stagger': 1 } as React.CSSProperties}>
              <rect x="10" y="18" width="202" height="162" rx="14" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
              <text x="111" y="48" textAnchor="middle" fill="#94a3b8" fontSize="14" fontWeight="bold">FEASIBILITY STUDY</text>
              <rect x="28" y="64" width="166" height="14" rx="4" fill="#334155" />
              <rect x="28" y="88" width="142" height="14" rx="4" fill="#334155" />
              <rect x="28" y="112" width="154" height="14" rx="4" fill="#334155" />
              <text x="111" y="156" textAnchor="middle" fill="#cbd5e1" fontSize="12">Mahabang pagsusuri (Posibilidad)</text>
            </g>

            <text x="230" y="102" textAnchor="middle" fill="#38bdf8" fontSize="18" fontWeight="bold">VS</text>

            <g className="ppt-anim-pop" style={{ '--stagger': 2 } as React.CSSProperties}>
              <rect x="248" y="18" width="202" height="162" rx="14" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="3" />
              <text x="349" y="48" textAnchor="middle" fill="#7dd3fc" fontSize="14" fontWeight="bold">PANUKALANG PROYEKTO</text>
              <rect x="266" y="66" width="166" height="22" rx="6" fill="#0284c7" />
              <text x="349" y="81" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">Maikli · Tiyak · Nakapokus</text>
              <rect x="266" y="98" width="166" height="22" rx="6" fill="#0369a1" />
              <text x="349" y="113" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="bold">May Malinaw na Badyet</text>
              <text x="349" y="156" textAnchor="middle" fill="#e0f2fe" fontSize="12" fontWeight="bold">Handang Aprubahan at Gawin!</text>
            </g>
          </svg>
        </div>
      );

    case 'scholars':
      return (
        <div
          className="ppt-anim-card rounded-2xl border border-cyan-400/40 bg-slate-900/95 p-4 shadow-[0_14px_34px_rgba(15,23,42,0.22)]"
          style={{ '--stagger': 2 } as React.CSSProperties}
        >
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-cyan-300 mb-3">
            Mga Dalubhasang Sanggunian (Aralin 7)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="ppt-anim-pop rounded-xl border border-sky-400/50 bg-sky-950/70 p-3 flex items-start gap-3" style={{ '--stagger': 1 } as React.CSSProperties}>
              <div className="h-11 w-11 shrink-0 rounded-xl bg-sky-500 text-white font-display font-bold flex items-center justify-center text-base shadow">
                PB
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">Dr. Phil Bartle (2011)</p>
                <p className="text-xs text-sky-200 leading-snug mt-0.5">
                  Isinulat na kasulatan na nagbibigay-linaw sa bawat gawain at hakbang.
                </p>
              </div>
            </div>
            <div className="ppt-anim-pop rounded-xl border border-emerald-400/50 bg-emerald-950/70 p-3 flex items-start gap-3" style={{ '--stagger': 2 } as React.CSSProperties}>
              <div className="h-11 w-11 shrink-0 rounded-xl bg-emerald-500 text-slate-950 font-display font-bold flex items-center justify-center text-base shadow">
                BN
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">Besim Nebiu (2002)</p>
                <p className="text-xs text-emerald-200 leading-snug mt-0.5">
                  Detalyadong deskripsyon ng mga hakbang upang lutasin ang suliranin.
                </p>
              </div>
            </div>
          </div>
          <div className="ppt-anim-pop mt-2.5 rounded-xl border border-amber-400/40 bg-amber-950/50 px-3 py-2 text-xs text-amber-200 font-semibold" style={{ '--stagger': 3 } as React.CSSProperties}>
            Miner &amp; Miner (2005): Tapat, totoo, at sapat ang detalye upang makumbinsi ang lupon.
          </div>
        </div>
      );

    case 'integrity':
      return (
        <div
          className="ppt-anim-card rounded-2xl border bg-slate-900/95 p-4 shadow-[0_14px_34px_rgba(15,23,42,0.22)]"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2">
            Katapatan Laban sa Pagmamayabang at Panlilinlang
          </p>
          <svg viewBox="0 0 460 190" className="w-full h-auto">
            <line x1="230" y1="30" x2="230" y2="165" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            <rect x="175" y="162" width="110" height="14" rx="6" fill="#475569" />
            <g transform="rotate(-9 230 56)">
              <line x1="85" y1="56" x2="375" y2="56" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
              <rect x="35" y="72" width="128" height="58" rx="10" fill="#065f46" stroke="#34d399" strokeWidth="3" />
              <text x="99" y="96" textAnchor="middle" fill="#a7f3d0" fontSize="13" fontWeight="bold">KATAPATAN ✓</text>
              <text x="99" y="116" textAnchor="middle" fill="#ffffff" fontSize="11">Totoo &amp; Sapat</text>

              <rect x="298" y="72" width="132" height="58" rx="10" fill="#7f1d1d" stroke="#f87171" strokeWidth="2.5" />
              <text x="364" y="96" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="bold">PAGMAMAYABANG ✕</text>
              <text x="364" y="116" textAnchor="middle" fill="#fecaca" fontSize="11">Panlilinlang</text>
            </g>
            <circle cx="230" cy="56" r="10" fill="#facc15" />
          </svg>
        </div>
      );

    case 'needs':
    case 'pagkakaisa':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-emerald-400/50 bg-slate-900/85 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-2">
            Mapa ng Pangangailangan: Barangay Pagkakaisa (Dengue + Tubig)
          </p>
          <svg viewBox="0 0 460 195" className="w-full h-auto">
            <rect x="10" y="14" width="440" height="168" rx="14" fill="#064e3b" stroke="#34d399" strokeWidth="2.5" />
            <line x1="230" y1="14" x2="230" y2="182" stroke="#1e293b" strokeWidth="14" />
            <line x1="10" y1="98" x2="450" y2="98" stroke="#1e293b" strokeWidth="14" />
            <rect x="26" y="26" width="180" height="58" rx="10" fill="#0f766e" stroke="#5eead4" strokeWidth="2" />
            <text x="116" y="49" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold">PUROK 1 &amp; 2</text>
            <text x="116" y="69" textAnchor="middle" fill="#fef08a" fontSize="11">Fumigation (4x / Taon)</text>

            <rect x="254" y="26" width="180" height="58" rx="10" fill="#075985" stroke="#38bdf8" strokeWidth="2" />
            <text x="344" y="49" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold">PUROK 3 &amp; 4</text>
            <text x="344" y="69" textAnchor="middle" fill="#bae6fd" fontSize="11">Poso / Malinis na Tubig</text>

            <rect x="26" y="112" width="180" height="58" rx="10" fill="#1e293b" stroke="#fbbf24" strokeWidth="2" />
            <text x="116" y="136" textAnchor="middle" fill="#fde047" fontSize="12" fontWeight="bold">Dengue Control Hub</text>
            <text x="116" y="155" textAnchor="middle" fill="#e2e8f0" fontSize="11">Iwas-Sakit sa Bawat Bahay</text>

            <rect x="254" y="112" width="180" height="58" rx="10" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
            <text x="344" y="136" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="bold">Kalinisan ng Kanal</text>
            <text x="344" y="155" textAnchor="middle" fill="#e2e8f0" fontSize="11">Barangay Water Team</text>
          </svg>
        </div>
      );

    case 'problems':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-emerald-400/50 bg-slate-900/85 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-2">
            Pagproseso ng Suliranin at Agarang Pagtugon
          </p>
          <svg viewBox="0 0 460 185" className="w-full h-auto">
            <rect x="16" y="24" width="128" height="136" rx="12" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.5" />
            <text x="80" y="54" textAnchor="middle" fill="#fde047" fontSize="13" fontWeight="bold">1. OBSERBASYON</text>
            <text x="80" y="84" textAnchor="middle" fill="#e2e8f0" fontSize="11">Panayam sa</text>
            <text x="80" y="104" textAnchor="middle" fill="#e2e8f0" fontSize="11">mga Residente</text>
            <path d="M150 92 L174 92" stroke="#34d399" strokeWidth="4" />
            <polygon points="172,85 186,92 172,99" fill="#34d399" />

            <rect x="190" y="24" width="118" height="136" rx="12" fill="#065f46" stroke="#34d399" strokeWidth="2.5" />
            <text x="249" y="54" textAnchor="middle" fill="#a7f3d0" fontSize="13" fontWeight="bold">2. PAGSUSURI</text>
            <text x="249" y="84" textAnchor="middle" fill="#ffffff" fontSize="11">Pinakamalala</text>
            <text x="249" y="104" textAnchor="middle" fill="#ffffff" fontSize="11">at Agaran</text>
            <path d="M312 92 L336 92" stroke="#38bdf8" strokeWidth="4" />
            <polygon points="334,85 348,92 334,99" fill="#38bdf8" />

            <rect x="352" y="24" width="96" height="136" rx="12" fill="#0284c7" stroke="#bae6fd" strokeWidth="2.5" />
            <text x="400" y="54" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold">3. SOLUSYON</text>
            <text x="400" y="90" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="bold">Malinaw</text>
            <text x="400" y="110" textAnchor="middle" fill="#ffffff" fontSize="11">na Layunin</text>
          </svg>
        </div>
      );

    case 'simple':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-emerald-400/55 bg-slate-900/90 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-2">
            S-I-M-P-L-E Acronym Step-Tower (Aralin 7 Layunin)
          </p>
          <div className="grid grid-cols-6 gap-1.5 items-end pt-2">
            {[
              { letter: 'S', word: 'Specific', sub: 'Tiyak', color: '#2563eb', h: 'h-20' },
              { letter: 'I', word: 'Immediate', sub: 'Agaran', color: '#0891b2', h: 'h-24' },
              { letter: 'M', word: 'Measurable', sub: 'Nasusukat', color: '#059669', h: 'h-28' },
              { letter: 'P', word: 'Practical', sub: 'Praktikal', color: '#d97706', h: 'h-32' },
              { letter: 'L', word: 'Logical', sub: 'Lohikal', color: '#ea580c', h: 'h-36' },
              { letter: 'E', word: 'Evaluable', sub: 'Nasusuri', color: '#9333ea', h: 'h-40' },
            ].map((step, i) => (
              <div
                key={step.letter}
                className={`ppt-anim-pop ${step.h} rounded-t-xl p-1.5 flex flex-col justify-between items-center text-center shadow-lg border border-white/25`}
                style={{
                  backgroundColor: step.color,
                  '--stagger': i,
                } as React.CSSProperties}
              >
                <span className="font-display text-2xl font-black text-white leading-none">
                  {step.letter}
                </span>
                <div>
                  <p className="text-[10px] font-extrabold text-white leading-tight">{step.word}</p>
                  <p className="text-[9px] text-white/90">{step.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'plan':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-blue-400/50 bg-slate-900/85 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-blue-300 mb-2">
            Gantt Timeline + Paghahambing ng 3 Kontraktor (Bidding)
          </p>
          <svg viewBox="0 0 460 195" className="w-full h-auto">
            <text x="12" y="24" fill="#cbd5e1" fontSize="11" fontWeight="bold">TIMELINE:</text>
            <rect x="85" y="12" width="110" height="16" rx="4" fill="#38bdf8" />
            <rect x="200" y="12" width="135" height="16" rx="4" fill="#34d399" />
            <rect x="340" y="12" width="108" height="16" rx="4" fill="#a78bfa" />

            <text x="12" y="64" fill="#fde047" fontSize="12" fontWeight="bold">3-CONTRACTOR BIDDING COMPARISON</text>
            <text x="12" y="96" fill="#e2e8f0" fontSize="11">Kontraktor A</text>
            <rect x="115" y="83" width="275" height="18" rx="5" fill="#64748b" />
            <text x="398" y="96" fill="#cbd5e1" fontSize="11">₱3.65M</text>

            <text x="12" y="130" fill="#4ade80" fontSize="11" fontWeight="bold">Kontraktor B ✓</text>
            <rect x="115" y="117" width="225" height="20" rx="5" fill="#10b981" stroke="#a7f3d0" strokeWidth="2" />
            <text x="348" y="131" fill="#6ee7b7" fontSize="11" fontWeight="bold">₱3.20M · PINILI!</text>

            <text x="12" y="164" fill="#e2e8f0" fontSize="11">Kontraktor C</text>
            <rect x="115" y="151" width="252" height="18" rx="5" fill="#64748b" />
            <text x="375" y="164" fill="#cbd5e1" fontSize="11">₱3.48M</text>
          </svg>
        </div>
      );

    case 'budget':
    case 'erasure':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-amber-400/60 bg-slate-900/90 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Audit ng Badyet: Zero Erasure Integrity Card
            </p>
            <span className="ppt-anim-pop rounded-md border-2 border-emerald-400 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
              ZERO ERASURE ✓
            </span>
          </div>
          <div className="rounded-xl bg-slate-950/90 border border-slate-700 p-3 font-mono-num text-xs space-y-1.5">
            <div className="flex justify-between text-slate-300 border-b border-slate-800 pb-1">
              <span>Materyales + Paggawa (Exact)</span>
              <span className="text-emerald-300 font-bold">PHP 3,200,000.00</span>
            </div>
            <div className="flex justify-between text-slate-300 border-b border-slate-800 pb-1">
              <span>Pagpapasinaya (Fixed)</span>
              <span className="text-sky-300 font-bold">PHP 20,000.00</span>
            </div>
            <div className="flex justify-between text-amber-300 font-extrabold pt-0.5">
              <span>KABUUANG BADYET (WALANG BURA)</span>
              <span>PHP 3,220,000.00</span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-300">
            Palaging isama ang sentimo (`.00`) at iwasan ang bura upang mapanatili ang tiwala.
          </p>
        </div>
      );

    case 'benefits':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-emerald-400/50 bg-slate-900/85 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-2">
            Pakinabang ng Pamayanan (Ripple Impact)
          </p>
          <svg viewBox="0 0 460 175" className="w-full h-auto">
            <circle cx="230" cy="88" r="76" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="5 5" />
            <circle cx="230" cy="88" r="48" fill="#065f46" stroke="#34d399" strokeWidth="3" />
            <text x="230" y="84" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold">PROYEKTO</text>
            <text x="230" y="102" textAnchor="middle" fill="#a7f3d0" fontSize="11">Aprubado</text>

            <rect x="16" y="24" width="128" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="80" y="51" textAnchor="middle" fill="#bae6fd" fontSize="12" fontWeight="bold">Kaligtasan ng Pamilya</text>

            <rect x="316" y="24" width="128" height="44" rx="8" fill="#1e293b" stroke="#fbbf24" strokeWidth="2" />
            <text x="380" y="51" textAnchor="middle" fill="#fde047" fontSize="12" fontWeight="bold">Proteksyon sa Pananim</text>

            <rect x="16" y="108" width="128" height="44" rx="8" fill="#1e293b" stroke="#a78bfa" strokeWidth="2" />
            <text x="80" y="135" textAnchor="middle" fill="#ddd6fe" fontSize="12" fontWeight="bold">Matatag na Kabuhayan</text>

            <rect x="316" y="108" width="128" height="44" rx="8" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
            <text x="380" y="135" textAnchor="middle" fill="#a7f3d0" fontSize="12" fontWeight="bold">Tiwala sa Pamahalaan</text>
          </svg>
        </div>
      );

    case 'balangkas':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-purple-400/60 bg-slate-900/90 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-purple-300 mb-2">
            8-Tier Architectural Blueprint Stack ng Panukalang Proyekto
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              '1. Pamagat',
              '2. Proponent',
              '3. Kategorya',
              '4. Petsa',
              '5. Rasyonal',
              '6. Deskripsiyon',
              '7. Badyet',
              '8. Pakinabang',
            ].map((tier, idx) => (
              <div
                key={tier}
                className="ppt-anim-pop rounded-lg border border-purple-400/50 bg-purple-950/75 px-2.5 py-2 text-xs font-bold text-white shadow"
                style={{ '--stagger': idx } as React.CSSProperties}
              >
                {tier}
              </div>
            ))}
          </div>
        </div>
      );

    case 'bacao-problem':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-purple-400/60 bg-slate-900/90 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-2">
            Cross-Section ng Barangay Bacao: Ilog vs. Concrete Breakwater
          </p>
          <svg viewBox="0 0 460 195" className="w-full h-auto">
            {/* Sky & labels */}
            <rect x="0" y="0" width="460" height="195" rx="12" fill="#0f172a" />
            {/* River bank & Flooded side (Left) */}
            <path d="M0 150 L185 150 L185 195 L0 195 Z" fill="#1e3a8a" />
            <path
              className="ppt-bacao-wave"
              d="M0 112 Q 30 102, 60 112 T 120 112 T 180 112 L 180 155 L 0 155 Z"
              fill="#0284c7"
              opacity="0.9"
            />
            <text x="90" y="92" textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="bold">TUMAAS NA ILOG</text>
            <text x="90" y="138" textAnchor="middle" fill="#ffffff" fontSize="11">Pigil ng Breakwater!</text>

            {/* Concrete Breakwater Wall (Center) */}
            <polygon points="182,195 194,68 232,68 248,195" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2.5" />
            <text x="214" y="54" textAnchor="middle" fill="#fef08a" fontSize="12" fontWeight="bold">BREAKWATER</text>

            {/* Protected Village & Rice Farms (Right) */}
            <rect x="246" y="134" width="214" height="61" fill="#15803d" />
            {/* Protected House */}
            <rect x="268" y="96" width="54" height="38" fill="#fca5a5" stroke="#ffffff" strokeWidth="2" />
            <polygon points="262,96 295,72 328,96" fill="#dc2626" />
            {/* Rice Farm rows */}
            <rect x="342" y="114" width="102" height="20" rx="4" fill="#84cc16" />
            <text x="358" y="160" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">LIGTAS: Bahay at Palayan ✓</text>
          </svg>
        </div>
      );

    case 'bacao-plan':
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-purple-400/60 bg-slate-900/90 p-4 shadow-xl"
          style={{ '--stagger': 3 } as React.CSSProperties}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-purple-300 mb-2">
            5-Phase Breakwater Construction Timeline (Brgy. Bacao)
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {[
              { n: '1', t: 'Bidding' },
              { n: '2', t: 'Pagsukat' },
              { n: '3', t: 'Materyales' },
              { n: '4', t: 'Pagtatayo (4 Mo)' },
              { n: '5', t: 'Pagsusuri' },
            ].map((p, idx) => (
              <div
                key={p.n}
                className="ppt-anim-pop rounded-xl bg-slate-800 border border-purple-400/50 p-2 text-center"
                style={{ '--stagger': idx } as React.CSSProperties}
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-purple-500 text-xs font-black text-white">
                  {p.n}
                </span>
                <p className="mt-1 text-[11px] font-bold text-white leading-tight">{p.t}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'bacao-budget':
    default:
      return (
        <div
          className="ppt-anim-card rounded-2xl border-2 border-amber-400/60 bg-slate-900/90 p-4 shadow-xl"
          style={{ '--stagger': 3, borderColor: accentHex } as React.CSSProperties}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Visual Budget Breakdown: Barangay Bacao Breakwater
            </p>
            <span className="ppt-anim-pop rounded-lg bg-amber-400 px-2.5 py-0.5 font-mono-num text-xs font-black text-slate-950">
              PHP 3,220,000.00
            </span>
          </div>
          <div className="h-5 w-full overflow-hidden rounded-full bg-slate-800 flex border border-white/20">
            <div className="h-full bg-emerald-500" style={{ width: '98.5%' }} />
            <div className="h-full bg-amber-400" style={{ width: '1.5%' }} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono-num">
            <div className="rounded-lg bg-emerald-950/70 border border-emerald-400/40 px-3 py-2">
              <p className="text-[10px] text-emerald-300 font-bold">Konstruksyon (99.4%)</p>
              <p className="font-black text-white">PHP 3,200,000.00</p>
            </div>
            <div className="rounded-lg bg-amber-950/70 border border-amber-400/40 px-3 py-2">
              <p className="text-[10px] text-amber-300 font-bold">Pagpapasinaya (0.6%)</p>
              <p className="font-black text-white">PHP 20,000.00</p>
            </div>
          </div>
        </div>
      );
  }
};
