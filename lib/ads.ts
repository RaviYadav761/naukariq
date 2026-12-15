// AdSense wiring for NaukriQ.
//
// Ads stay off until the AdSense account is approved. Two switches:
//   NEXT_PUBLIC_ADS_ENABLED=1  serves the real ad code and fills the units
//   NEXT_PUBLIC_ADS_PREVIEW=1  draws the reserved boxes in a local build only,
//                              so the layout can be checked before approval
//
// Slot IDs come from AdSense > Ads > By ad unit after approval. While a slot ID
// is empty that placement renders nothing, so a half-filled config never leaves
// an empty gap on the live site.
export const ADS = {
  // On by default so that the moment AdSense approves the account, Auto ads can
  // serve without waiting for another build. Set NEXT_PUBLIC_ADS_ENABLED=0 to
  // serve the site with no ad code at all.
  enabled: process.env.NEXT_PUBLIC_ADS_ENABLED !== '0',
  preview: process.env.NEXT_PUBLIC_ADS_PREVIEW === '1',
  client: 'ca-pub-7254854401305630',
  slots: {
    homeTop: '',
    homeMid: '',
    listTop: '',
    detailMid: '',
  } as Record<string, string>,
};

export const adsLoaded = ADS.enabled && ADS.client.length > 0;

export function slotId(name: string): string {
  return ADS.slots[name] || '';
}
