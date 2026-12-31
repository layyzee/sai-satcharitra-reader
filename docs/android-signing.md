# Android signing — persistent keystore, no progress wipe

## Why this matters

The old workflow built `assembleDebug` on a fresh GitHub runner every time. Each runner generated a different debug key, so a new APK could not reliably install over the tablet app. Android only allows an in-place upgrade when the package name, signing certificate and increasing `versionCode` line up.

The workflow now:

- builds a signed release APK when all four signing secrets exist;
- sets `versionCode` to `10000 + GitHub run number` and `versionName` from the tag;
- verifies the APK signature with `apksigner`;
- refuses to publish a tag release when signing secrets are missing;
- labels unsigned main-branch artifacts `SaiSatcharitra-debug-not-upgrade-safe.apk`.

## One-time setup (Balaji, on the Mac)

Never commit the keystore or passwords, and never paste them into chat.

1. Create the permanent keystore and choose strong passwords:

   ```bash
   keytool -genkeypair -v \
     -keystore ~/sai-release.jks \
     -alias sai \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Back up `sai-release.jks` and its passwords in two safe places (for example a password manager plus an encrypted offline copy). If this key is lost, future APKs cannot upgrade the signed app in place.

3. Copy the base64 form to the clipboard:

   ```bash
   base64 -i ~/sai-release.jks | pbcopy
   ```

4. In GitHub → `layyzee/sai-satcharitra-reader` → Settings → Secrets and variables → Actions, add:

   - `ANDROID_KEYSTORE_BASE64` — paste from clipboard
   - `ANDROID_KEYSTORE_PASSWORD` — keystore password
   - `ANDROID_KEY_ALIAS` — `sai`
   - `ANDROID_KEY_PASSWORD` — key password

5. Record the certificate fingerprint for future verification:

   ```bash
   keytool -list -v -keystore ~/sai-release.jks -alias sai
   ```

   Keep the SHA-256 fingerprint with the backup. Every signed release should show the same fingerprint in the workflow's `apksigner verify --print-certs` step.

## First signed install (the one unavoidable uninstall)

The tablet currently has a debug-signed APK. Android will not upgrade it in place to a differently signed release APK. To avoid losing progress:

1. On the tablet, open Settings → Sync and tap **Sync now**; confirm it says paired/synced.
2. Export JSON backup from Settings and keep the file somewhere safe.
3. Note the pairing code privately.
4. Install the first signed release. If Android asks to uninstall the old app first, do that only after steps 1–3.
5. Open the signed app, import the JSON backup, then pair/sync with the same code and confirm the exact chapter/line.
6. Future signed releases with the same keystore and higher `versionCode` should install over the app and keep progress. Still export a backup before major updates.

## What not to do

- Do not install a `debug-not-upgrade-safe` artifact over the tablet app.
- Do not regenerate the keystore for each release.
- Do not put the `.jks`, base64 keystore or passwords in the repo, issues, chat or release notes.
