# Signature car purchases

Requested prices, using the game's Australian storefront (20 December 2026):

| Car | Product ID | Target AUD price | Type |
| --- | --- | ---: | --- |
| Rocket X | `com.justinsapps.jackthestreets.car.rocket` | A$17.00 | Non-consumable |
| Rosso V8 | `com.justinsapps.jackthestreets.car.f458` | A$14.00 | Non-consumable |
| Boxer RS | `com.justinsapps.jackthestreets.car.sti` | A$7.00 | Non-consumable |

These are one-time car purchases, with the signature designs included. Other cars retain their existing game-cash pricing. Existing ownership is preserved, including cars earned before this change. Paid cars cannot be sold for game cash or permanently claimed by bringing a stolen car to the garage.

The browser shows the target AUD price and a disabled purchase button. It does not take payments. In the native Apple app, buying is enabled only for a product returned by StoreKit. The purchase screen displays that product's localized Apple price, which is authoritative. No subscription is added. Cancelled and pending purchases grant nothing; verified ownership and restore use the existing native transaction bridge. Boxer RS retains its normal game-cash workshop upgrades; no new paid upgrade products were added for it.

## Apple release steps still required

The matching Xcode StoreKit test catalogue has these target prices. This file does not create or update live App Store Connect products. Configure the three non-consumables in App Store Connect, select their available Australian price points, finish metadata and agreements, and include them in the app submission. If an exact target is unavailable, obtain the owner's choice before using another amount.

Build and sign the native app, then verify purchase, cancellation, Ask to Buy, restore and interrupted delivery in Apple's sandbox on a device. Windows checks covered JavaScript and simulated bridge responses; native compilation and real Apple purchases were not run in this session. Publishing the web game on Vercel does not activate Apple checkout.
