export interface ShareCardOptions {
  headline: string;
  bigValue: string;
  subValue: string;
  rankBadge: string;
  rankTitle: string;
  xp: number;
  conqueredCount: number;
  totalEmpires: number;
  bestStreak: number;
  emojiGrid?: string;
  shareText: string;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function shareVisualScoreCard(opts: ShareCardOptions): Promise<'shared' | 'downloaded' | 'copied'> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    await navigator.clipboard?.writeText(opts.shareText);
    return 'copied';
  }

  // Deep imperial space background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#091228');
  bg.addColorStop(0.5, '#0F1D3D');
  bg.addColorStop(1, '#050914');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative globe rings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 2;
  for (const rad of [240, 360, 480]) {
    ctx.beginPath();
    ctx.arc(W / 2, 470, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outer gold frame
  roundRect(ctx, 44, 44, W - 88, H - 88, 42);
  ctx.strokeStyle = 'rgba(247, 196, 24, 0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Brand top pill
  roundRect(ctx, W / 2 - 260, 108, 520, 58, 29);
  ctx.fillStyle = 'rgba(247, 196, 24, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#F7C418';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#F7C418';
  ctx.font = '800 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏳ ECHO OF TIME · 3D EMPIRE ATLAS', W / 2, 146);

  // Headline
  ctx.fillStyle = '#93C5FD';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.headline.toUpperCase(), W / 2, 255);

  // Main Score / Result Card
  roundRect(ctx, 100, 300, W - 200, opts.emojiGrid ? 410 : 340, 34);
  const cardGrad = ctx.createLinearGradient(100, 300, 100, 700);
  cardGrad.addColorStop(0, 'rgba(24, 38, 74, 0.95)');
  cardGrad.addColorStop(1, 'rgba(13, 21, 44, 0.95)');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#F7C418';
  ctx.font = '900 104px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.bigValue, W / 2, 445);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(opts.subValue.slice(0, 44), W / 2, 520);

  if (opts.emojiGrid) {
    ctx.font = '56px system-ui, -apple-system, sans-serif';
    ctx.fillText(opts.emojiGrid, W / 2, 625);
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${opts.rankBadge} ${opts.rankTitle}`, W / 2, 590);
  }

  // 3 Imperial Stat Boxes
  const statY = opts.emojiGrid ? 770 : 710;
  const stats = [
    { label: 'IMPERIAL XP', val: `${opts.xp} XP`, color: '#38BDF8' },
    { label: 'CONQUERED', val: `${opts.conqueredCount} / ${opts.totalEmpires}`, color: '#34D399' },
    { label: 'BEST STREAK', val: `🔥 ${opts.bestStreak}`, color: '#FBBF24' },
  ];

  const boxW = 270;
  const gap = 35;
  const startX = (W - (boxW * 3 + gap * 2)) / 2;

  stats.forEach((s, idx) => {
    const bx = startX + idx * (boxW + gap);
    roundRect(ctx, bx, statY, boxW, 190, 26);
    ctx.fillStyle = '#131F3E';
    ctx.fill();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.label, bx + boxW / 2, statY + 62);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.val, bx + boxW / 2, statY + 135);
  });

  // Rank Banner
  const rankY = statY + 245;
  roundRect(ctx, 100, rankY, W - 200, 120, 24);
  ctx.fillStyle = 'rgba(247, 196, 24, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 196, 24, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Current Rank: ${opts.rankBadge} ${opts.rankTitle}`, W / 2, rankY + 72);

  // Footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('Can you conquer all 60 World Empires? · YouTube @EchooofTime', W / 2, H - 105);

  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) {
    await navigator.clipboard?.writeText(opts.shareText);
    return 'copied';
  }

  const file = new File([blob], 'echo-of-time-record.png', { type: 'image/png' });
  const nav = navigator as any;

  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({
        title: 'Echo Of Time — Imperial Record',
        text: opts.shareText,
        files: [file],
      });
      return 'shared';
    } catch {
      // User dismissed share sheet; fall through softly
      return 'shared';
    }
  }

  // Fallback on desktop browsers: download crisp PNG + copy text
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'echo-of-time-record.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  try {
    await navigator.clipboard?.writeText(opts.shareText);
  } catch {}
  return 'downloaded';
}
