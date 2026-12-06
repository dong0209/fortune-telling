# 萬象羅盤 App（Android／iOS）

用 [Capacitor](https://capacitorjs.com) 把 `docs/` 的網站包成手機 App。App 和網站是同一份程式，網站更新後重新同步、重新打包即可。

## 需要的工具

| 平台 | 需要 |
|---|---|
| Android | [Android Studio](https://developer.android.com/studio)（內含 Android SDK 與 JDK） |
| iOS | Mac、Xcode、CocoaPods（`sudo gem install cocoapods`） |

## 打包步驟

```bash
cd app
npm install
npx cap sync          # 把 docs/ 複製進 android/、ios/
npm run android       # 開 Android Studio → Build → Generate Signed Bundle / APK
npm run ios           # 開 Xcode → Product → Archive（需要 Apple Developer 帳號）
```

- `docs/` 有任何修改，都要再跑一次 `npx cap sync`。
- 上架 Google Play 需要 Google Play 開發者帳號（一次性 US$25）；上架 App Store 需要 Apple Developer Program（每年 US$99）。
- 套件名稱是 `io.github.dong0209.wanxiang`，在 `capacitor.config.json` 修改；上架後就不能再改。

## 目前的限制

- 塔羅、黃曆、八字、紫微、星盤、六爻等工具在 App 內本機計算，離線也能用（字型需要網路，離線時改用系統字型）。
- 會員登入用的是 Email 登入連結，連結會在瀏覽器打開，不會自動回到 App。要在 App 內登入，需要另外設定深層連結（Deep Link），這一版還沒做。
- 職運羅盤的深度報告需要連網呼叫 Supabase 伺服器。
- `@capacitor/cli` 依賴的 `tar` 套件有一個 npm audit 高風險警告，它只在電腦上打包時使用，不會打包進 App。
