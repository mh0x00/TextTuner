# TextTuner — AI Layout Mirror (2.6.0)

MIT-licensed browser extension derived from V2.6. No build dependencies, bundled libraries or remote code. The layout engine is unchanged except for extension messaging. The Persian popup has a single per-site switch. Known AI chat sites are enabled by default; other sites require explicit permission. Generic support is best-effort; DeepSeek has dedicated rules. This is not an official extension of any AI provider.

## Install locally

Firefox 140+: unzip Firefox ZIP, open `about:debugging#/runtime/this-firefox`, select Load Temporary Add-on and choose manifest.json. Chrome: unzip Chrome ZIP, open `chrome://extensions`, enable Developer mode, Load unpacked. Remove the previous temporary extension first (new Firefox UUID means fresh preferences). Reload the AI page. For public installation upload the corresponding ZIP to the store; these archives are unsigned.

## Testing

Python 3 with Playwright and `/usr/bin/chromium` are required only for optional synthetic tests. Run `for f in tests/test_*.py; do python "$f" || exit 1; done` from the source root (bash). No build is required to review or run the extension. See release kit for test results and submission notes. Live sites can change; no guarantee of complete compatibility.

## فارسی

افزونه مستقل TextTuner برای معکوس‌سازی چیدمان گفتگوهای هوش مصنوعی با حفظ متن، کد و عملکرد اصلی طراحی شده است. تنظیمات هر سایت جداست. نسخه عمومی به مرورگر فایرفاکس ۱۴۰ یا جدیدتر نیاز دارد. فایل ZIP مربوط به هر مرورگر را جداگانه نصب کنید. برای انتشار فایل‌ها باید توسط فروشگاه بررسی و امضا شوند. هیچ اطلاعاتی به بیرون ارسال نمی‌شود. آزمون‌های مصنوعی جایگزین بررسی واقعی سایت نیستند.

See PRIVACY.md and CHANGELOG.md. Keep the UUID in manifest.json stable after first publication.
