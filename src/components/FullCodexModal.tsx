import React, { useState } from 'react';
import { BookOpen, FileText, MonitorPlay, UserCheck, X } from 'lucide-react';
import {
  BUILDINGS,
  NAMED_NPCS,
  POWERPOINT_DECKS,
} from '../data/aralin7Data';
import { ProposalDocumentView } from './ProposalDocumentView';
import { robloxAudio } from '../audio/robloxAudio';

interface FullCodexModalProps {
  onClose: () => void;
  onTeleportToBuilding: (buildingId: number) => void;
  onOpenPowerPoint: (deckId: string) => void;
}

export const FullCodexModal: React.FC<FullCodexModalProps> = ({
  onClose,
  onTeleportToBuilding,
  onOpenPowerPoint,
}) => {
  const [activeTab, setActiveTab] = useState<'aralin' | 'halimbawa'>('aralin');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Buong Aralin 7 Codex"
      data-testid="full-codex-modal"
    >
      <div className="flex max-h-[93vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-[#f8fafc] border-2 border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1e2124] px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00b06f] text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-400">
                FILIPINO SA PILING LARANG (AKADEMIK) · BUONG CODEX
              </p>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white">
                Aralin 7: Pagsulat ng Panukalang Proyekto
              </h2>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Full Codex"
            onClick={() => {
              robloxAudio.playClick();
              onClose();
            }}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 p-2.5 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs (Read-Only Lesson + Complete Proposal — Zero Quizzes/Exercises) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                robloxAudio.playClick();
                setActiveTab('aralin');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                activeTab === 'aralin'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>Buong Aralin (Gusali 1–4)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                robloxAudio.playClick();
                setActiveTab('halimbawa');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
                activeTab === 'halimbawa'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Kabuoang Halimbawa (Brgy. Bacao)</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto codex-scroll p-5 sm:p-8 space-y-8">
          {activeTab === 'aralin' &&
            BUILDINGS.map((b) => {
              const decks = b.deckIds
                .map((id) => POWERPOINT_DECKS[id])
                .filter(Boolean);
              const npcs = NAMED_NPCS.filter((n) => n.buildingId === b.id);

              return (
                <section
                  key={b.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <p
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: b.accentHex }}
                      >
                        GUSALI {b.id} · {b.name}
                      </p>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                        {b.lessonTitle}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTeleportToBuilding(b.id);
                      }}
                      className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Pumunta sa Gusali {b.id}
                    </button>
                  </div>

                  {/* PowerPoint Decks inside this building */}
                  <div className="space-y-4">
                    {decks.map((deck) => (
                      <div
                        key={deck.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-display text-base sm:text-lg font-bold text-slate-900">
                            {deck.screenCode}: {deck.title}
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenPowerPoint(deck.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <MonitorPlay className="h-3.5 w-3.5" />
                            <span>Buksan ang PowerPoint</span>
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {deck.slides.map((s) => (
                            <div
                              key={s.slideNumber}
                              className="rounded-lg bg-white border border-slate-200 p-3.5 space-y-1.5 text-sm text-slate-800"
                            >
                              <p className="font-bold text-slate-900">
                                Slide {s.slideNumber}: {s.title}
                              </p>
                              {s.callout && (
                                <p className="rounded bg-blue-50 border border-blue-200 p-2 text-slate-900 font-semibold">
                                  <strong>{s.callout.title}:</strong> {s.callout.text}
                                </p>
                              )}
                              {s.paragraphs &&
                                s.paragraphs.map((p, idx) => (
                                  <p key={idx} className="leading-relaxed">
                                    {p}
                                  </p>
                                ))}
                              {s.bullets && (
                                <ul className="space-y-1 list-disc pl-5">
                                  {s.bullets.map((bl, bIdx) => (
                                    <li key={bIdx}>
                                      {bl.label && (
                                        <strong className="mr-1 text-slate-950">
                                          {bl.label}
                                        </strong>
                                      )}
                                      <span>{bl.text}</span>
                                      {bl.subBullets && (
                                        <ul className="mt-1 space-y-0.5 pl-4 text-slate-700">
                                          {bl.subBullets.map((sb, sbIdx) => (
                                            <li key={sbIdx}>{sb}</li>
                                          ))}
                                        </ul>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Named NPCs inside this building */}
                  {npcs.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Mga Eksperto / May-Akda sa Loob ng Gusali
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {npcs.map((npc) => (
                          <div
                            key={npc.id}
                            className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2 text-sm text-slate-800"
                          >
                            <div className="flex items-center gap-2">
                              <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                              <div>
                                <p className="font-bold text-slate-950">{npc.name}</p>
                                <p className="text-xs text-emerald-800">{npc.role}</p>
                              </div>
                            </div>
                            {npc.pages.map((pg, idx) => (
                              <p key={idx} className="text-xs sm:text-sm leading-relaxed">
                                <strong className="text-slate-950">{pg.subtitle}:</strong>{' '}
                                &ldquo;{pg.quote}&rdquo;
                              </p>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}

          {activeTab === 'halimbawa' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  5. Kabuoang Halimbawa — Barangay Bacao Breakwater
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTeleportToBuilding(4);
                  }}
                  className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Pumunta sa Gusali 4
                </button>
              </div>
              <ProposalDocumentView />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
