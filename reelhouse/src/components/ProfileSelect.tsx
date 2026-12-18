"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { cx } from "@/lib/format";
import { getProfiles, saveProfiles, setActiveProfile, useHydrated, useProfiles } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { AVATARS, Avatar } from "./Avatar";
import { PencilIcon, PlusIcon } from "./icons";
import { Logo } from "./Logo";

const MAX_PROFILES = 5;

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function ProfileSelect() {
  const router = useRouter();
  const hydrated = useHydrated();
  const profiles = useProfiles();
  // /#manage (from the profile menu) opens straight into manage mode.
  const hashManage = useSyncExternalStore(subscribeHash, () => window.location.hash === "#manage", () => false);
  const [manageChoice, setManage] = useState<boolean | null>(null);
  const manage = manageChoice ?? hashManage;
  const [editing, setEditing] = useState<Profile | "new" | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);

  useEffect(() => {
    router.prefetch("/browse");
  }, [router]);

  const choose = (p: Profile) => {
    if (manage) {
      setEditing(p);
      return;
    }
    setChosen(p.id);
    setActiveProfile(p.id);
    // Let the zoom animation play before navigating.
    setTimeout(() => router.push("/browse"), 280);
  };

  if (editing) {
    return <ProfileEditor profile={editing === "new" ? null : editing} onDone={() => setEditing(null)} canDelete={profiles.length > 1} />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="px-[4%] py-6">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-24 text-center">
        <h1 className="text-[clamp(1.8rem,3.5vw,3.5rem)] font-medium">{manage ? "Manage Profiles:" : "Who's watching?"}</h1>
        <ul
          className={cx(
            "mt-8 flex max-w-4xl flex-wrap justify-center gap-[2vw] transition-opacity duration-300",
            !hydrated && "opacity-0",
          )}
        >
          {profiles.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => choose(p)}
                className="group flex w-[clamp(5.5rem,10vw,10rem)] flex-col items-center gap-3 outline-none"
              >
                <span
                  className={cx(
                    "relative block aspect-square w-full overflow-hidden rounded-md ring-white transition duration-300 group-hover:ring-[3px] group-focus-visible:ring-[3px]",
                    chosen === p.id && "scale-110 ring-[3px]",
                  )}
                >
                  <Avatar index={p.avatar} className={cx("h-full w-full", manage && "opacity-50")} />
                  {manage && (
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid h-1/3 w-1/3 place-items-center rounded-full border-2 border-white">
                        <PencilIcon className="h-1/2 w-1/2" />
                      </span>
                    </span>
                  )}
                </span>
                <span className="truncate text-[clamp(0.85rem,1.2vw,1.25rem)] text-[#808080] transition group-hover:text-white group-focus-visible:text-white">
                  {p.name}
                  {p.kids && <span className="ml-1.5 rounded bg-white/15 px-1 text-[0.7em] text-white/80">KIDS</span>}
                </span>
              </button>
            </li>
          ))}
          {hydrated && profiles.length < MAX_PROFILES && (
            <li>
              <button type="button" onClick={() => setEditing("new")} className="group flex w-[clamp(5.5rem,10vw,10rem)] flex-col items-center gap-3 outline-none">
                <span className="grid aspect-square w-full place-items-center rounded-md text-[#808080] transition group-hover:bg-white group-hover:text-[#141414] group-focus-visible:bg-white group-focus-visible:text-[#141414]">
                  <PlusIcon className="h-1/2 w-1/2" />
                </span>
                <span className="text-[clamp(0.85rem,1.2vw,1.25rem)] text-[#808080] transition group-hover:text-white">Add Profile</span>
              </button>
            </li>
          )}
        </ul>
        <button
          type="button"
          onClick={() => {
            if (window.location.hash) history.replaceState(null, "", "/");
            setManage(!manage);
          }}
          className={cx(
            "mt-14 border px-6 py-2 text-[clamp(0.9rem,1.1vw,1.2rem)] tracking-[0.2em] transition",
            manage ? "border-white bg-white font-semibold text-[#141414] hover:bg-[var(--color-ember)] hover:border-[var(--color-ember)]" : "border-[#808080] text-[#808080] hover:border-white hover:text-white",
          )}
        >
          {manage ? "DONE" : "MANAGE PROFILES"}
        </button>
      </main>
    </div>
  );
}

function ProfileEditor({ profile, onDone, canDelete }: { profile: Profile | null; onDone: () => void; canDelete: boolean }) {
  const [name, setName] = useState(profile?.name ?? "");
  const [kids, setKids] = useState(profile?.kids ?? false);
  const [avatar, setAvatar] = useState(profile?.avatar ?? getProfiles().length % AVATARS.length);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().slice(0, 20);
    if (!trimmed) return;
    const all = getProfiles();
    if (profile) {
      saveProfiles(all.map((p) => (p.id === profile.id ? { ...p, name: trimmed, kids, avatar } : p)));
    } else {
      saveProfiles([...all, { id: `p${Date.now().toString(36)}`, name: trimmed, kids, avatar }]);
    }
    onDone();
  };

  const remove = () => {
    if (!profile) return;
    saveProfiles(getProfiles().filter((p) => p.id !== profile.id));
    onDone();
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={save} className="w-full max-w-xl">
        <h1 className="text-[clamp(2rem,4vw,3.5rem)] font-medium">{profile ? "Edit Profile" : "Add Profile"}</h1>
        {!profile && <p className="mt-1 text-[#808080]">Add a profile for another person watching Reelhouse.</p>}
        <div className="mt-6 flex gap-5 border-y border-white/20 py-6">
          <div className="space-y-3">
            <Avatar index={avatar} className="h-24 w-24 rounded sm:h-28 sm:w-28" />
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Avatar">
              {AVATARS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={avatar === i}
                  aria-label={`Avatar ${i + 1}`}
                  onClick={() => setAvatar(i)}
                  className={cx("rounded ring-white", avatar === i && "ring-2")}
                >
                  <Avatar index={i} className="h-7 w-7 rounded sm:h-8 sm:w-8" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 space-y-5">
            <label className="block">
              <span className="sr-only">Name</span>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                placeholder="Name"
                className="w-full bg-[#666] px-3 py-2 text-white outline-none placeholder:text-white/70 focus:ring-2 focus:ring-white"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={kids} onChange={(e) => setKids(e.target.checked)} className="h-6 w-6 accent-[var(--color-ember)]" />
              <span>
                Kids?
                <span className="block text-sm text-[#808080]">Only shows G and PG titles.</span>
              </span>
            </label>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-4">
          <button type="submit" className="bg-white px-6 py-2 font-semibold tracking-wider text-[#141414] hover:bg-[var(--color-ember)]">
            SAVE
          </button>
          <button type="button" onClick={onDone} className="border border-[#808080] px-6 py-2 tracking-wider text-[#808080] hover:border-white hover:text-white">
            CANCEL
          </button>
          {profile && canDelete && (
            <button type="button" onClick={remove} className="border border-[#808080] px-6 py-2 tracking-wider text-[#808080] hover:border-white hover:text-white">
              DELETE PROFILE
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
