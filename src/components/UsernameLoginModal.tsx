import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Dices,
  Play,
  Users,
} from 'lucide-react';
import {
  generateAvatarAppearance,
  getAdminRole,
  sanitizeUsername,
  type AdminRole,
  type AvatarAppearance,
} from '../game/logic';
import { robloxAudio } from '../audio/robloxAudio';

interface UsernameLoginModalProps {
  initialUsername?: string;
  worldTarget?: 'world1' | 'world2';
  onBack: () => void;
  onJoinWorld: (payload: {
    username: string;
    appearance: AvatarAppearance;
    adminRole: AdminRole;
  }) => void;
}

function toCssHex(num: number): string {
  return `#${num.toString(16).padStart(6, '0')}`;
}

export const UsernameLoginModal: React.FC<UsernameLoginModalProps> = ({
  initialUsername = '',
  worldTarget = 'world2',
  onBack,
  onJoinWorld,
}) => {
  const [usernameInput, setUsernameInput] = useState(initialUsername);
  const [variantNonce, setVariantNonce] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sanitizedUser = useMemo(
    () => sanitizeUsername(usernameInput),
    [usernameInput]
  );

  const appearance = useMemo(
    () =>
      generateAvatarAppearance(
        sanitizedUser || 'BarangayExplorer',
        variantNonce
      ),
    [sanitizedUser, variantNonce]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeUsername(usernameInput);
    if (!cleanName) {
      robloxAudio.playError();
      setErrorMsg('Mangyaring maglagay ng Username bago pumasok.');
      return;
    }
    robloxAudio.playTeleport();
    onJoinWorld({
      username: cleanName,
      appearance: generateAvatarAppearance(cleanName, variantNonce),
      adminRole: getAdminRole(cleanName),
    });
  };

  return (
    <div
      data-testid="username-login-modal"
      className="fixed inset-0 z-40 flex flex-col justify-between bg-[#0a101b] text-white p-5 sm:p-8 overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            robloxAudio.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Bumalik</span>
        </button>

        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 border border-white/15 px-4 py-2 text-xs font-bold text-sky-300">
          <Users className="h-4 w-4" />
          <span>
            {worldTarget === 'world1'
              ? 'World 1 · 10-Wall Energizer'
              : 'Shared Global Barangay World'}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto my-auto w-full max-w-2xl rounded-2xl bg-[#191d24] border border-white/15 p-6 sm:p-8 shadow-2xl"
      >
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            ROBLOX AVATAR &amp; WORLD ENTRY
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            {worldTarget === 'world1'
              ? 'Gumawa ng Pangalan at Simulan ang World 1'
              : 'Gumawa ng Pangalan at Pumasok sa Isla'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            {worldTarget === 'world1'
              ? 'Ihanda ang iyong Roblox avatar para sa 10-Wall Guess the Thing Challenge.'
              : 'Bawat manlalaro ay may natatanging Roblox look at magkakasama sa iisang Barangay Bacao Global World.'}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6 items-center">
          {/* Live Blocky Roblox Avatar Preview */}
          <div className="flex flex-col items-center rounded-2xl bg-slate-900/95 border border-white/10 p-4">
            <div className="relative flex flex-col items-center justify-center h-36 w-full">
              {appearance.hatStyle !== 'none' && (
                <div
                  className="h-4 w-12 rounded-t-md border border-black/30 -mb-1 z-10"
                  style={{ backgroundColor: toCssHex(appearance.hairColor) }}
                />
              )}
              <div
                className="relative flex items-center justify-center h-11 w-11 rounded-lg border-2 border-black/25 shadow"
                style={{ backgroundColor: toCssHex(appearance.skinColor) }}
              >
                <div className="flex items-center gap-2.5 -mt-1">
                  <span className="h-2 w-1.5 rounded-full bg-slate-900" />
                  <span className="h-2 w-1.5 rounded-full bg-slate-900" />
                </div>
                {appearance.hasGlasses && (
                  <div className="absolute inset-x-1.5 top-3 h-3 border border-slate-950 bg-sky-200/35 rounded-sm" />
                )}
              </div>
              <div className="flex items-start gap-1 mt-0.5">
                <div
                  className="h-11 w-4 rounded-sm border border-black/20"
                  style={{ backgroundColor: toCssHex(appearance.skinColor) }}
                />
                <div
                  className="h-12 w-12 rounded-sm border border-black/25 shadow flex items-center justify-center text-[10px] font-bold text-white/85"
                  style={{ backgroundColor: toCssHex(appearance.shirtColor) }}
                >
                  {appearance.hasBackpack ? 'BAG' : ''}
                </div>
                <div
                  className="h-11 w-4 rounded-sm border border-black/20"
                  style={{ backgroundColor: toCssHex(appearance.skinColor) }}
                />
              </div>
              <div className="flex gap-1 mt-0.5">
                <div
                  className="h-9 w-5 rounded-b-sm border border-black/25"
                  style={{ backgroundColor: toCssHex(appearance.pantsColor) }}
                />
                <div
                  className="h-9 w-5 rounded-b-sm border border-black/25"
                  style={{ backgroundColor: toCssHex(appearance.pantsColor) }}
                />
              </div>
            </div>

            <div className="mt-2 text-center">
              <p className="text-xs font-bold text-white truncate max-w-[165px]">
                {sanitizedUser || 'Player'}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">
                Style: {appearance.hatStyle}
              </p>
            </div>

            <button
              type="button"
              data-testid="randomize-avatar-btn"
              onClick={() => {
                robloxAudio.playPop();
                setVariantNonce((n) => n + 1);
              }}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 px-3 py-1.5 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Randomize Look</span>
            </button>
          </div>

          {/* Single Username Input & World Entry */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="roblox-username-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Roblox Username
              </label>
              <input
                id="roblox-username-input"
                data-testid="username-input"
                type="text"
                maxLength={18}
                placeholder="Halimbawa: JuanDelaCruz"
                value={usernameInput}
                onChange={(e) => {
                  setUsernameInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                autoFocus
                className="w-full rounded-xl bg-slate-900 border border-white/20 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm font-semibold text-white placeholder:text-slate-500"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                {worldTarget === 'world1'
                  ? 'Hulaan ang lahat ng 10 pader upang mabuksan ang World 2.'
                  : 'Lahat ng manlalaro ay awtomatikong magkakasama sa iisang Global World at magka-sync ang oras ng araw at gabi.'}
              </p>
            </div>

            {errorMsg && (
              <div
                data-testid="login-error"
                className="rounded-xl bg-red-950/90 border border-red-400/50 px-3.5 py-2.5 text-xs font-semibold text-red-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              data-testid="join-world-btn"
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#00b06f] hover:bg-[#00c97e] active:scale-[0.99] px-6 py-4 font-display text-lg font-bold text-white shadow-[0_8px_24px_rgba(0,176,111,0.45)] cursor-pointer transition-all"
            >
              <Play className="h-5 w-5 fill-white" />
              <span>
                {worldTarget === 'world1'
                  ? 'Spawn in World 1 (Energizer)'
                  : 'Spawn in Barangay Bacao'}
              </span>
            </button>
          </div>
        </div>
      </form>

      <div className="h-4" />
    </div>
  );
};
