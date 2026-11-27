import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

// Publisher: Olgun TÜZÜN (pub-4807990840043329) — Echo Of Time Android
export const ADMOB_APP_ID = 'ca-app-pub-4807990840043329~9876778919';

const LIVE_UNITS = {
  banner: 'ca-app-pub-4807990840043329/9623442133',
  interstitial: 'ca-app-pub-4807990840043329/3385336848',
  rewarded: 'ca-app-pub-4807990840043329/7105090005',
};

// Official Google Android demo IDs used ONLY on sideloaded debug test APKs to protect publisher account from self-click flags
const GOOGLE_TEST_UNITS = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
};

export const IS_LIVE_PRODUCTION_ADS = import.meta.env.VITE_ADMOB_LIVE === 'true';
const ACTIVE_UNITS = IS_LIVE_PRODUCTION_ADS ? LIVE_UNITS : GOOGLE_TEST_UNITS;

let initialized = false;
let initPromise: Promise<boolean> | null = null;
let bannerVisible = false;

export function isNativeAdMobAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function initAdMob(): Promise<boolean> {
  if (!isNativeAdMobAvailable()) return false;
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      try {
        let consent = await AdMob.requestConsentInfo();
        if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
          consent = await AdMob.showConsentForm();
        }
      } catch {
        // Proceed if UMP form is not configured in AdMob console yet
      }

      await AdMob.initialize({
        initializeForTesting: !IS_LIVE_PRODUCTION_ADS,
        maxAdContentRating: MaxAdContentRating.General,
      });
      initialized = true;
      return true;
    } catch {
      initPromise = null;
      return false;
    }
  })();

  return initPromise;
}

export async function syncAdMobMute(muted: boolean): Promise<void> {
  if (!isNativeAdMobAvailable() || !initialized) return;
  try {
    await AdMob.setApplicationMuted({ muted });
  } catch {}
}

export async function syncAdMobBanner(shouldShow: boolean): Promise<void> {
  if (!isNativeAdMobAvailable()) return;
  if (!shouldShow) {
    if (bannerVisible) {
      bannerVisible = false;
      try {
        await AdMob.removeBanner();
      } catch {}
    }
    return;
  }

  const ready = await initAdMob();
  if (!ready || bannerVisible) return;

  try {
    await AdMob.showBanner({
      adId: ACTIVE_UNITS.banner,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 60, // Sits cleanly above the 58dp mobile bottom navigation bar
      isTesting: !IS_LIVE_PRODUCTION_ADS,
    });
    bannerVisible = true;
  } catch {
    bannerVisible = false;
  }
}

export async function showAdMobInterstitial(): Promise<'shown' | 'fallback'> {
  if (!isNativeAdMobAvailable()) return 'fallback';
  const ready = await initAdMob();
  if (!ready) return 'fallback';

  try {
    await AdMob.prepareInterstitial({
      adId: ACTIVE_UNITS.interstitial,
      isTesting: !IS_LIVE_PRODUCTION_ADS,
      immersiveMode: true,
    });

    return await new Promise<'shown' | 'fallback'>(async (resolve) => {
      let settled = false;
      const handles: Array<{ remove: () => Promise<void> }> = [];
      const finish = async (res: 'shown' | 'fallback') => {
        if (settled) return;
        settled = true;
        for (const h of handles) {
          await h.remove().catch(() => {});
        }
        resolve(res);
      };

      try {
        handles.push(await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => finish('shown')));
        handles.push(await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => finish('fallback')));
        await AdMob.showInterstitial();
        // Safety timeout in case Dismissed event is swallowed by OS task switch
        setTimeout(() => finish('shown'), 45000);
      } catch {
        await finish('fallback');
      }
    });
  } catch {
    return 'fallback';
  }
}

export async function showAdMobRewarded(): Promise<'rewarded' | 'dismissed' | 'fallback'> {
  if (!isNativeAdMobAvailable()) return 'fallback';
  const ready = await initAdMob();
  if (!ready) return 'fallback';

  try {
    await AdMob.prepareRewardVideoAd({
      adId: ACTIVE_UNITS.rewarded,
      isTesting: !IS_LIVE_PRODUCTION_ADS,
      immersiveMode: true,
    });

    return await new Promise<'rewarded' | 'dismissed' | 'fallback'>(async (resolve) => {
      let earned = false;
      let settled = false;
      const handles: Array<{ remove: () => Promise<void> }> = [];

      const finish = async (res: 'rewarded' | 'dismissed' | 'fallback') => {
        if (settled) return;
        settled = true;
        for (const h of handles) {
          await h.remove().catch(() => {});
        }
        resolve(res);
      };

      try {
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
            earned = true;
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
            finish(earned ? 'rewarded' : 'dismissed');
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
            finish('fallback');
          })
        );

        const item = await AdMob.showRewardVideoAd();
        if (item) {
          earned = true;
        }
      } catch {
        await finish('fallback');
      }
    });
  } catch {
    return 'fallback';
  }
}
