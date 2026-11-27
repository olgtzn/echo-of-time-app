import React, { useMemo, useState } from 'react';
import { Award, Bell, BellOff, CheckCircle2, Gift, Lock, Share2, Shield, Sparkles, Target } from 'lucide-react';
import { Empire, PlayerProgress, WorldGeoJSON } from '../types';
import { WorldMap } from './WorldMap';
import { getRank } from '../utils/progress';
import { sfx } from '../utils/sound';
import { shareVisualScoreCard } from '../utils/shareCard';
import { isDailyReminderEnabled, setDailyReminder } from '../utils/notifications';

interface Props {
  empires: Empire[];
  world: WorldGeoJSON | null;
  progress: PlayerProgress;
  onUnlockRandomCard: () => Empire | null;
  onClaimQuestXp: (questId: string, xpReward: number) => void;
  onSelectEmpireInAtlas: (id: string) => void;
}

const CHEST_STEP_XP = 500;

export const VaultConquest: React.FC<Props> = ({
  empires,
  world,
  progress,
  onUnlockRandomCard,
  onClaimQuestXp,
  onSelectEmpireInAtlas,
}) => {
  const [subTab, setSubTab] = useState<'conquest' | 'cards' | 'quests'>('conquest');
  const [chestReward, setChestReward] = useState<Empire | null>(null);
  const [reminderOn, setReminderOn] = useState<boolean>(() => isDailyReminderEnabled());
  const [vaultToast, setVaultToast] = useState('');

  const conqueredSet = useMemo(() => new Set(progress.conqueredIds), [progress.conqueredIds]);
  const unlockedCardsSet = useMemo(() => new Set(progress.unlockedCardIds), [progress.unlockedCardIds]);

  const conqueredEmpires = useMemo(
    () => empires.filter((e) => conqueredSet.has(e.id)),
    [empires, conqueredSet]
  );

  const pct = empires.length ? Math.round((conqueredEmpires.length / empires.length) * 100) : 0;
  const rank = getRank(progress.xp);
  const nextChestThreshold = progress.unlockedCardIds.length * CHEST_STEP_XP;
  const canClaimChest = progress.xp >= nextChestThreshold && progress.unlockedCardIds.length < empires.length;

  const handleOpenChest = () => {
    const won = onUnlockRandomCard();
    if (won) {
      sfx.playFanfare();
      setChestReward(won);
    }
  };

  const quests = [
    {
      id: 'q_explore_5',
      title: 'Globe Explorer: Inspect 5 Empires in the 3D Atlas',
      done: (progress.qExplored || 0) >= 5,
      status: `${Math.min(5, progress.qExplored || 0)} / 5`,
      xp: 80,
    },
    {
      id: 'q_bigger_3',
      title: 'Territory Master: Hit a 3+ Streak in Bigger or Smaller',
      done: Boolean(progress.qBiggerStreak3),
      status: progress.qBiggerStreak3 ? 'Completed' : '0 / 1',
      xp: 120,
    },
    {
      id: 'q_pin_800',
      title: 'Sharp Cartographer: Drop a Capital Pin within 800 km',
      done: Boolean(progress.qAccuratePin),
      status: progress.qAccuratePin ? 'Completed' : '0 / 1',
      xp: 150,
    },
  ];

  return (
    <div className="vault-container">
      {/* Rank & Daily Streak Hero Card */}
      <div className="rank-hero card">
        <div className="rank-left">
          <div className="rank-emblem">{rank.badge}</div>
          <div>
            <span className="region-tag">LEVEL {rank.level} IMPERIAL RANK</span>
            <h2>{rank.title}</h2>
            <p className="muted-sm">
              {progress.xp} XP · Next Rank at {rank.nextXp} XP · 🔥 {progress.streakDays}-Day Login Streak
            </p>
            <div className="xp-bar-outer">
              <div
                className="xp-bar-fill"
                style={{
                  width: `${Math.min(
                    100,
                    ((progress.xp - rank.currentFloor) / Math.max(1, rank.nextXp - rank.currentFloor)) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="rank-right">
          <button
            type="button"
            className={`chest-btn ${canClaimChest ? 'ready' : ''}`}
            disabled={!canClaimChest}
            onClick={handleOpenChest}
          >
            <Gift size={18} />
            <span>
              {canClaimChest ? 'Open Imperial Chest!' : `Next Chest at ${nextChestThreshold} XP`}
            </span>
          </button>

          <div className="rank-mini-actions">
            <button
              type="button"
              className={`rank-util-btn ${reminderOn ? 'active' : ''}`}
              onClick={async () => {
                sfx.playSelect();
                const res = await setDailyReminder(!reminderOn, progress.streakDays);
                setReminderOn(res.enabled);
                setVaultToast(res.message);
                setTimeout(() => setVaultToast(''), 3000);
              }}
              title="Toggle daily 19:30 notification reminder"
            >
              {reminderOn ? <Bell size={14} /> : <BellOff size={14} />}
              <span>{reminderOn ? '19:30 Reminder ON' : 'Daily Reminder'}</span>
            </button>

            <button
              type="button"
              className="rank-util-btn share"
              onClick={async () => {
                sfx.playSelect();
                const res = await shareVisualScoreCard({
                  headline: 'World Conquest Progress',
                  bigValue: `${conqueredEmpires.length} / ${empires.length}`,
                  subValue: `${pct}% of World History Illuminated`,
                  rankBadge: rank.badge,
                  rankTitle: rank.title,
                  xp: progress.xp,
                  conqueredCount: conqueredEmpires.length,
                  totalEmpires: empires.length,
                  bestStreak: Math.max(progress.bestStreak, progress.bestBiggerStreak),
                  shareText: `⏳ I reached ${rank.badge} ${rank.title} (${progress.xp} XP) and conquered ${conqueredEmpires.length}/${empires.length} Empires in Echo Of Time!`,
                });
                setVaultToast(res === 'shared' ? 'Conquest Card Shared!' : 'Conquest Card Saved!');
                setTimeout(() => setVaultToast(''), 2500);
              }}
              title="Share Visual Imperial Rank Card"
            >
              <Share2 size={14} />
              <span>Share Card</span>
            </button>
          </div>
          {vaultToast && <span className="vault-mini-toast">{vaultToast}</span>}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="vault-tabs">
        <button
          type="button"
          className={`gmode-btn m-gold ${subTab === 'conquest' ? 'active' : ''}`}
          onClick={() => setSubTab('conquest')}
        >
          🌍 World Conquest ({conqueredEmpires.length}/{empires.length} — {pct}%)
        </button>
        <button
          type="button"
          className={`gmode-btn m-emerald ${subTab === 'quests' ? 'active' : ''}`}
          onClick={() => setSubTab('quests')}
        >
          🎯 Daily Quests
        </button>
        <button
          type="button"
          className={`gmode-btn m-purple ${subTab === 'cards' ? 'active' : ''}`}
          onClick={() => setSubTab('cards')}
        >
          🃏 Ruler Cards ({progress.unlockedCardIds.length}/{empires.length})
        </button>
      </div>

        { subTab === 'quests' && (
          <div className="card conquest-grid-card">
            <div className="conquest-head">
              <h3>
                <Target size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Today's Imperial Quests — Resets Every Midnight!
              </h3>
              <span className="gold-text">Boosts Daily Retention</span>
            </div>
            <div className="quests-list">
              {quests.map((q) => {
                const claimed = (progress.qClaimed || []).includes(q.id);
                return (
                  <div key={q.id} className="quest-item">
                    <div>
                      <h4>{q.title}</h4>
                      <span className="muted-sm">Progress: {q.status} · Reward: +{q.xp} XP</span>
                    </div>
                    {claimed ? (
                      <span className="stat-chip gold">✔ Claimed</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-gold"
                        disabled={!q.done}
                        onClick={() => {
                          sfx.playFanfare();
                          onClaimQuestXp(q.id, q.xp);
                        }}
                      >
                        {q.done ? `Claim +${q.xp} XP` : 'In Progress'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

      {subTab === 'conquest' && (
        <div className="conquest-section">
          <WorldMap world={world} empire={conqueredEmpires[0] || null} conqueredEmpires={conqueredEmpires} />

          <div className="card conquest-grid-card">
            <div className="conquest-head">
              <h3>Fog-of-War Checklist — Answer Empire Quizzes to Illuminate All 60 Realms!</h3>
              <span className="gold-text">{pct}% Conquered</span>
            </div>
            <div className="conquest-chips">
              {empires.map((e) => {
                const done = conqueredSet.has(e.id);
                return (
                  <button
                    key={e.id}
                    type="button"
                    className={`conquest-chip ${done ? 'done' : ''}`}
                    onClick={() => onSelectEmpireInAtlas(e.id)}
                  >
                    {done ? <CheckCircle2 size={14} color="#3DD68C" /> : <Lock size={13} color="#64748B" />}
                    <span>{e.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'cards' && (
        <div className="ruler-cards-grid">
          {empires.map((emp) => {
            const unlocked = unlockedCardsSet.has(emp.id);
            return (
              <div
                key={emp.id}
                className={`ruler-card rarity-${emp.rarity.toLowerCase()} ${unlocked ? 'unlocked' : 'locked'}`}
              >
                <div className="rc-top">
                  <span className={`rarity-pill ${emp.rarity.toLowerCase()}`}>
                    <Sparkles size={11} /> {emp.rarity}
                  </span>
                  <span className="rc-year">{emp.peakYearLabel}</span>
                </div>

                {unlocked ? (
                  <>
                    <div className="rc-avatar" style={{ background: `linear-gradient(135deg, ${emp.color}, #0F172A)` }}>
                      <Shield size={28} color="#FFFBEB" />
                    </div>
                    <h4>{emp.ruler}</h4>
                    <span className="rc-title">{emp.rulerTitle}</span>
                    <p className="rc-empire">
                      {emp.name} · {emp.area}
                    </p>
                  </>
                ) : (
                  <div className="rc-locked-body">
                    <Lock size={26} />
                    <h4>Undiscovered Ruler</h4>
                    <span>Conquer {emp.name} in Quiz or earn {CHEST_STEP_XP} XP Chests!</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {chestReward && (
        <div className="modal-backdrop" onClick={() => setChestReward(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <span className="ad-tag">🎉 NEW COLLECTIBLE RULER UNLOCKED!</span>
            <div className={`ruler-card rarity-${chestReward.rarity.toLowerCase()} unlocked`}>
              <div className="rc-top">
                <span className={`rarity-pill ${chestReward.rarity.toLowerCase()}`}>{chestReward.rarity}</span>
                <span className="rc-year">{chestReward.peakYearLabel}</span>
              </div>
              <h4>{chestReward.ruler}</h4>
              <span className="rc-title">{chestReward.rulerTitle}</span>
              <p className="rc-empire">{chestReward.name}</p>
            </div>
            <button type="button" className="btn-gold full" onClick={() => setChestReward(null)}>
              Awesome! <Award size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
