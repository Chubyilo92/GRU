# M5: your steps for buying with real (sandbox) money

One sitting at the computer, about an hour, then the check on both phones. Nothing here charges anyone. Checked against Apple's, Google's and RevenueCat's help pages on 22 Dec 2026; a button may have moved a little.

**Who does what:** with the owner's laptop on (Claude desktop app open, Chrome running with the Claude extension), Claude does these steps in his Chrome. His own part: signing in, passwords and 2FA codes; accepting agreements; bank and tax forms; pasting the two secret keys into GitHub (step E); the check on both phones (step F).

**Done by Claude in the owner's Chrome, 23 Dec:** Firebase project `grumani-e65c5` with the Android app (step 0); **all of A** (Paid Apps agreement Active, both products created with price, text and review picture; nothing sent for review); **all of C** (service account `revenuecat@grumani-e65c5.iam.gserviceaccount.com`, invited to Play for Grumani only, so it cannot see CoupleIn); RevenueCat project Grumani with both store apps, the four products, the public keys and the webhook (D). A4 is not needed: the App Store app uses the in-app purchase key CoupleIn already has in RevenueCat (one key serves the whole Apple account; if that key is ever revoked, both apps need the new one). A5 is optional: TestFlight purchases are free without it. **This repo is public**, so `google-services.json` is the GitHub secret `GOOGLE_SERVICES_JSON`, never a file here.

**E is done too** (owner, 23 Dec) and proven on the live server. **All of B is done** (23 Dec: the owner uploaded the file, Claude did the rest). **Left:** F, the check on both phones. Android install link: https://play.google.com/apps/internaltest/4700815387674232186

**Before the real App Store submission:** replace the two review pictures in App Store Connect; today's show the small test badge ("taps · app").

**Decided (owner, 23 Dec): the £1.99 item is a Consumable** in both stores (steps A2 and B4).

**Step 0, Firebase (console.firebase.google.com), before the Android build.** Android notifications need one Google file inside the app; with it in now, M6a needs no second Android build.
1. **Create a project** > name `Grumani` > Google Analytics: off > **Create project**. It is free; stay on the Spark plan.
2. On the project page, **Add app** > the Android icon > package name `app.grumani` > **Register app**.
3. **Download google-services.json** and attach it in the chat. Press **Next** through the rest; nothing else to do there.

**Then I make** the one Android build for Google Play (1 of the 30 this month; Google needs one file uploaded before it lets anyone make products) and send you the `.aab` file.

## A. App Store Connect (appstoreconnect.apple.com)
1. **Business** (top menu) > Agreements: **Paid Apps** must say Active. If not: View and Agree to Terms, then fill in bank account and tax forms. Purchases do not work, even in the sandbox, until it is Active, and Apple can take a day.
2. **Apps** > **Grumani** > left side, under Monetization, **In-App Purchases** > **+**
   - Type: **Consumable** · Reference name: `Premium item` · Product ID: `grumani_premium_item` > **Create**
   - Availability: all countries · Price: **£1.99** (United Kingdom as the base)
   - App Store localisation, English (UK): Display name `Premium item` · Description `One Premium item for your Grumani`
   - Review screenshot: the item page picture I give you > **Save**
3. Left side, **Subscriptions** > create a group, reference name `Grumani+` > open it > **Create**
   - Reference name: `Grumani+ monthly` · Product ID: `grumani_plus_monthly` > **Create**
   - Duration: **1 month** · Availability: all countries · Subscription price: **£3.99** (United Kingdom)
   - Localisation, English (UK): Display name `Grumani+` · Description `2 premium items every week`
   - Review screenshot: the Grumani+ sheet picture I give you > **Save**
   - Back in the group: add a localisation, English (UK), group display name `Grumani+`
4. **Users and Access** (top menu) > **Integrations** > **In-App Purchase** > **Generate In-App Purchase Key** (or **+**) > name `RevenueCat` > **Download**. You can download it only once: keep the `.p8` file. Copy the **Issuer ID** at the top of the same page.
5. **Users and Access** > **Sandbox** > **+** : any name, an email address never used with Apple (`yourname+grumani1@gmail.com` works), a password you will remember, country United Kingdom.

## B. Google Play Console (play.google.com/console)
1. If Grumani is not there yet: **Create app** > name `Grumani`, App, Free > **Create app**.
2. **Settings** > **Payments profile**: one must exist (it asks for business and bank details if not).
3. Grumani > **Test and release** > **Testing** > **Internal testing** > **Create new release** > upload the `.aab` I send you > **Next** > **Save and publish**. In the **Testers** tab add an email list with the Google account that is on your Android phone.
4. Grumani > **Monetize with Play** > **Products** > **One-time products** > **Create**
   - Product ID: `grumani_premium_item` · Name: `Premium item` · Description: `One Premium item for your Grumani`
   - Purchase option: ID `buy`, type **Buy**, price **£1.99**, all countries > **Save** > **Activate**
5. **Monetize with Play** > **Products** > **Subscriptions** > **Create subscription**
   - Product ID: `grumani_plus_monthly` · Name: `Grumani+` > **Create**
   - **Add base plan**: ID `monthly`, **Auto-renewing**, billing period **Monthly**, price **£3.99**, all countries > **Save** > **Activate**
6. All apps > **Settings** > **License testing**: tick the same email list > **Save changes**. This is what makes test purchases free.

## C. The Google key for RevenueCat (console.cloud.google.com)
1. Pick a project at the top (any; the one used for Google sign-in is fine). Search bar: **Google Play Android Developer API** > **Enable**. Then **Google Play Developer Reporting API** > **Enable**.
2. **IAM & Admin** > **Service Accounts** > **Create service account** > name `revenuecat` > **Create and continue** > roles **Pub/Sub Editor** and **Monitoring Viewer** > **Done**.
3. In its row: three dots > **Manage keys** > **Add key** > **Create new key** > **JSON**. A file downloads. Copy the service account's email address.
4. Play Console > **Users and permissions** > **Invite new users** > paste that email address. **Permissions for specific apps** > **Add app** > Grumani, and tick *View app information*, *View financial data*, *Manage orders and subscriptions*, *Manage store presence* > **Apply** > **Invite user**. (Grumani only on purpose. If RevenueCat still refuses the key after 36 hours, give the same four account-wide.)
   Google can take up to 36 hours to accept this key, so do C early. The iPhone check does not wait for it.

## D. RevenueCat (app.revenuecat.com, Continue with Google, chubyilo92@gmail.com)
1. Project name at the top left > **Create new project** > `Grumani`. (Not your other app's project.)
2. **Apps** > add **App Store**: app name `Grumani`, bundle ID `app.grumani`. In **In-app purchase key configuration** upload the `.p8` from A4 and paste the Issuer ID > **Save changes**.
3. **Apps** > add **Play Store**: package `app.grumani`. Upload the JSON from C3 under **Service Account Credentials JSON** > **Save changes**.
4. **Product catalog** > **Products**: add both products for both stores: `grumani_premium_item` (if it asks: **Consumable**) and `grumani_plus_monthly` (Play Store base plan `monthly`).
5. **API keys**: copy the two **public** keys (one starts `appl_`, one starts `goog_`). They are made to be public: paste them to me in the chat.
6. **API keys** > **+ New secret API key** > name `Grumani server` (if it asks for a version, choose **V1**). It starts `sk_`. **Do not paste this one in the chat**: it goes into GitHub in step E.
7. **Integrations** > **Webhooks** > **Add new configuration**
   - Name: `Grumani server`
   - URL: `https://erjpscoucymdpqzhqiwk.supabase.co/functions/v1/api/v1/store/revenuecat`
   - Authorization header: a long random password you make up now (let your password manager make 40 letters and numbers). Keep it for step E.
   - Environment: **both** production and sandbox · All apps · All events > **Save**

## E. GitHub (github.com/Chubyilo92/gru)
**Settings** > **Secrets and variables** > **Actions** > **New repository secret**, twice:
- Name `REVENUECAT_SECRET_KEY`, value: the `sk_` key from D6.
- Name `REVENUECAT_WEBHOOK_SECRET`, value: exactly the authorization header text from D7.

Then write to me: "keys are in", with the two public keys. I put them in the app, deploy the server and send the update to your phones.

## F. The check on both phones (after my update)
Open Grumani twice (the first open downloads the update). **Me** > **Care test** > **Open the test group** > **Open the shop (+1,000 points)** > back > tap **Test group**.

**iPhone (TestFlight):** nothing to set up; TestFlight purchases are free. If it asks for an Apple account, use the sandbox one from A5.
1. **Shop** > a gold one (Varsity jacket) > **Buy · £1.99** > confirm. "Varsity jacket is in the wardrobe" should show within a few seconds.
2. Another gold one > **Take it with Grumani+** > **Subscribe** > confirm. The row changes to "2 of 2 left this week". Tap it > **Take it**.
3. **Me** > the gear > **Restore purchases**: "Your purchases are back."
4. Press **Buy** on something else and close Apple's sheet: nothing should happen, no message.

**Android:** the copy must come from Google Play: back up your account first (Me > the gear > Back up your account), delete the Grumani you have now, then open the "Join on Android" link from the internal testing **Testers** tab (B3) on the phone and install. Then the same four, signed in to Google Play with the tester account. The payment sheet must say it is a **test card**; if it shows your real card, stop and tell me.

Tell me what you saw at each number; a photo of anything odd is enough.
