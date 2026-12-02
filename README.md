# TextTuner 2.2 beta — اصلاح DeepSeek

- ردیف‌های تک‌عضوی و ردیف داخلی ویرایشگر دیگر به‌صورت عمومی معکوس نمی‌شوند. جهت هندسی textarea اصلی حفظ می‌شود و متن راست‌چین است.
- تشخیص نوار پیام در لبه محلی کادر گفتگو و با یک نشانگر نیز ممکن است. کلیک و hover اصلی سایت حفظ می‌شوند.
- گزینه «ذخیره گزارش چیدمان» در popup مختصات، کلاس‌ها و ویژگی‌های CSS عناصر را در JSON محلی ذخیره می‌کند؛ متن پیام‌ها، مقدار ورودی، HTML و مسیر گفتگو ذخیره نمی‌شوند. پیش از اشتراک گزارش آن را بررسی کنید.
- اگر نوار کناری یا نشانگر در سایت واقعی هنوز دیده نمی‌شود، در حالت اصلی و معکوس گزارش بگیرید. این نسخه رفتار visibility/opacity اصلی سایت را اجباراً تغییر نمی‌دهد.
- دو آزمون Chromium روی DOM آزمایشی موفق‌اند (شامل یک نشانگر در کادر مرکزی، کلیک، پیش‌نمایش، بازگردانی و گزارش بدون متن). آزمون Firefox و DeepSeek زنده انجام نشده است. همه سایت‌های دیگر منطق عمومی نسخه قبلی را حفظ می‌کنند.

---

# TextTuner 2.1.0 — Firefox beta

افزونه آزمایشی معکوس کردن چیدمان صفحات گفتگو با هوش مصنوعی، بر پایه سورس TextTuner 1.0. مستقل از بازارچه.

## نصب موقت

1. ZIP را استخراج کنید.
2. Firefox 128+ را باز کنید. به `about:debugging#/runtime/this-firefox` بروید.
3. Load Temporary Add-on را بزنید و `manifest.json` را انتخاب کنید.
4. اگر نسخه قدیمی TextTuner فعال است، قبل از آزمایش آن را غیرفعال کنید و تب را دوباره بارگذاری کنید.
5. از منوی افزونه‌ها TextTuner را باز کنید. برای سایت‌های شناخته‌شده حالت معکوس پیش‌فرض است؛ در سایت دیگر سوییچ را روشن کنید و مجوز همان دامنه را بدهید.

## سوییچ افزونه

- روشن: معکوس کردن جهت اصلی سایت.
- خاموش: بازگشت به ظاهر اصلی، بدون حذف یا بازسازی عناصر سایت.
- تنظیم برای هر origin مستقل ذخیره می‌شود. سایت ناشناخته نیازمند مجوز همان دامنه است.
- پنل فقط سوییچ دارد؛ ابزار گزارش‌گیری از رابط پنل حذف شده است.

## طراحی و محدودیت‌ها

هسته از direction و قواعد CSS قابل بازگشت استفاده می‌کند. هیچ عنصر اصلی را حذف، تکثیر، یا جابه‌جا نمی‌کند. زبان و ویژگی dir اصلی سند بازنویسی نمی‌شود. فلکس/گرید وابسته به جهت به صورت طبیعی واکنش نشان می‌دهند. پنل‌های ثابت/مطلق شناخته‌شده، اگر بعد از تغییر جهت سر جای قبلی مانده باشند، جابه‌جا می‌شوند. ترجمه افقی ساده inline به شکل translateX برای پنل منتقل‌شده اصلاح می‌شود؛ transition اصلی حفظ می‌شود. انیمیشن‌های keyframes، transformهای پیچیده، تصاویر و SVGها عمداً بازنویسی نمی‌شوند. برخلاف V1، هیچ علامت منفی عمومی حذف و visibility، opacity یا overflow اجباری نمی‌شود.

مهم: موتور عمومی هنوز معکوس‌کننده پیکسلی تمام عناصر نیست. موقعیت‌های فیزیکی CSS خارج از پنل‌های شناسایی‌شده، منوهای محاسبه‌شده با JavaScript، Shadow DOM، iframe، canvas، درگ/دراپ، انیمیشن‌های افقی پیچیده و رابط‌های دارای جهت صریح ممکن است به سازگارکننده مخصوص نیاز داشته باشند. حفظ قابلیت‌ها بر جابه‌جایی اجباری تقدم دارد. لیست دامنه‌ها صرفاً پوشش فعال‌سازی خودکار است نه گواهی سازگاری کامل. در هر سایت زنده، باز و بسته شدن پنل‌ها، پخش پاسخ، ارسال پیام، کپی کد، آپلود، منوها، اسکرول و موبایل باید جداگانه بررسی شوند. اگر مشکلی مشاهده شد، حالت اصلی را فعال کنید.

هیچ درخواست شبکه‌ای توسط کد افزونه ارسال نمی‌شود و محتوای گفتگو ذخیره یا منتقل نمی‌شود. مجوزهای دامنه برای تزریق CSS و JS هستند. این نسخه برای انتشار رسمی AMO امضا نشده و نصب موقت پس از راه‌اندازی مجدد Firefox از بین می‌رود.

## بررسی انجام‌شده

- `node --check content.js` و `node --check popup.js`
- آزمون صفحه مصنوعی با Chromium + Playwright: پنل فلکس، پنل ثابت، ترتیب دکمه‌ها، جهت کد، انیمیشن keyframe، حفظ موقعیت منوی JS، عدم معکوس شدن تصویر، handler کلیک، جهت حرکت پنل و بازگشت به حالت اصلی.
- خود Firefox، نصب/مجوز WebExtension و سایت‌های زنده در این محیط آزمایش نشده‌اند.

برای تکرار آزمون مصنوعی (در محیط دارای Python، Playwright و Chromium در مسیر `/usr/bin/chromium`):

```sh
python tests/test_browser.py
```

MIT — متن مجوز اصلی حفظ شده است.

## اصلاحات اختصاصی DeepSeek در 2.1

جهت اصلی سند در DeepSeek حفظ می‌شود. ردیف‌های فلکس و تراز افقی ساختاری جداگانه معکوس می‌شوند تا کادر پیام به دلیل تغییر جهت کل صفحه بریده نشود. پنل‌ها، کنترل‌های بالایی و نوار باریک پیمایش پیام‌ها با شناسایی هندسی/معنایی جابه‌جا می‌شوند. پیش‌نمایش مطلق داخل نوار پیمایش به سمت داخل صفحه باز می‌شود. هیچ رویداد کلیک یا اسکرول سایت جایگزین نمی‌شود. حرکت ساده افقی translateX/translate/translate3d پنل‌ها معکوس می‌شود و مؤلفه‌های دیگر حفظ می‌شوند. منوهای پورتال مستقل و انیمیشن‌های پیچیده ممکن است به سازگارسازی بیشتر نیاز داشته باشند.

آزمون اختصاصی روی DOM مصنوعی مشابه DeepSeek (نه سایت زنده):

```sh
python tests/test_deepseek.py
```

این آزمون انتخاب شاخه DeepSeek را به‌صورت محلی شبیه‌سازی می‌کند و درخواست شبکه ندارد. موقعیت نوار کناری، دکمه بالایی، پهنای کادر پیام، جهت متن و کد، نوار پیمایش، پیش‌نمایش، کلیک، درج پویای نوار و انیمیشن و بازگشت به حالت اصلی بررسی می‌شوند. سازگاری دقیق با کلاس‌های فعلی سایت و فایرفاکس نیازمند تست دستی است.

## 2.3.0 — report-based DeepSeek correction

The supplied 1920×922 diagnostic showed `.ca6d4be1` (157 px wide) moving from x=16 to x=1894, outside the viewport. `.dc04ec1d` was a zero-width sidebar slot that had already moved from x=0 to x=1920. The adapter now excludes that subtree from generic physical anchoring and anchors the native fixed control group inward, preserving its display, events and transform. Changes to the sidebar state refresh that group. Fixed containing-block detection also accounts for transformed and contained ancestors.

Diagnostics now prioritize visible elements, positioned elements, and shell components; include parent class signatures; and retain up to 500 entries rather than 160. No conversation text, input values or URL paths are collected. The supplied 2.2 diagnostic was dominated by hidden history items and did not identify the message rail, so its live placement is not verified yet.

Regression tests: `python tests/test_browser.py`, `python tests/test_deepseek.py`, `python tests/test_report_regression.py`. These are synthetic Chromium fixtures, not tests of the live DeepSeek site or Firefox. The report-shaped fixture assumes a native stacking order that keeps the sidebar controls clickable. Real-site validation is still necessary.


## V2.5 — اصلاح رگرسیون نسخه ۲.۴

- سوییچ تک‌دکمه‌ای روی زمینه سفید، با حرکت صحیح دایره از چپ به راست و رعایت prefers-reduced-motion.
- ردیف تاریخچه DeepSeek فقط یک بار معکوس می‌شود. عنوان به راست و منوی سه‌نقطه به چپ منتقل می‌شوند؛ padding اصلی به صورت متقارن جابه‌جا می‌شود. کلاس‌های تاریخچه از گزارش قبلی کاربر استخراج شده‌اند.
- قواعد اجباری عرض، ارتفاع، opacity، overflow و display نشانگرهای پیام از V2.4 حذف شده‌اند. نوار و پیش‌نمایش همچنان با سازگارکننده V2.3 جابه‌جا می‌شوند، ولی عناصر داخلی، وضعیت مخفی و محدوده کلیک اصلی حفظ می‌شوند.
- آزمون جدید مصنوعی `python tests/test_v25.py` برای تاریخچه، اندازه نشانگر، هاور، کلیک، وضعیت مخفی، بازگشت و هندسه سوییچ. سه آزمون قبلی نیز اجرا و موفق شدند.
- محدودیت: سایت زنده و Firefox در محیط آزمون موجود نبودند. کلاس‌های فعلی سایت و پیش‌نمایش‌های پورتال ممکن است نیازمند اصلاح بیشتر باشند. این نسخه هنوز Beta است.


## V2.6 — اصلاح نهایی ظاهر
- توضیح کوتاه فارسی درباره کاربرد افزونه و یک سوییچ ۶۴×۳۴ پیکسلی زیر آن؛ سایر کنترل‌ها اضافه نشده‌اند.
- فاصله افقی ۶ و ۸ پیکسلی در گروه‌های سربرگ نوار کناری باز DeepSeek، با قواعد محدود به همان کلاس‌ها. حالت بسته، تاریخچه، نشانگرهای پیام و موتور عمومی V2.5 بدون تغییر منطقی باقی مانده‌اند.
- آزمون چیدمان سربرگ بر اساس ساختار گزارش قبلی و آزمون سوییچ کوچک در صفحات مصنوعی Chromium؛ سایت زنده Firefox نیازمند بررسی کاربر است.
# TextTuner — AI Layout Mirror (3.0.0)

MIT-licensed browser extension derived from V2.6. No build dependencies, bundled libraries or remote code. The layout engine is unchanged except for extension messaging. The Persian popup has a single per-site switch. Known AI chat sites are enabled by default; other sites require explicit permission. Generic support is best-effort; DeepSeek has dedicated rules. This is not an official extension of any AI provider.

## Install locally
Firefox 140+: unzip Firefox ZIP, open `about:debugging#/runtime/this-firefox`, select Load Temporary Add-on and choose manifest.json. Chrome: unzip Chrome ZIP, open `chrome://extensions`, enable Developer mode, Load unpacked. Remove the previous temporary extension first (new Firefox UUID means fresh preferences). Reload the AI page. For public installation upload the corresponding ZIP to the store; these archives are unsigned.

## Testing
Python 3 with Playwright and `/usr/bin/chromium` are required only for optional synthetic tests. Run `for f in tests/test_*.py; do python "$f" || exit 1; done` from the source root (bash). No build is required to review or run the extension. See release kit for test results and submission notes. Live sites can change; no guarantee of complete compatibility.

## فارسی
افزونه مستقل TextTuner برای معکوس‌سازی چیدمان گفتگوهای هوش مصنوعی با حفظ متن، کد و عملکرد اصلی طراحی شده است. تنظیمات هر سایت جداست. نسخه عمومی به مرورگر فایرفاکس ۱۴۰ یا جدیدتر نیاز دارد. فایل ZIP مربوط به هر مرورگر را جداگانه نصب کنید. برای انتشار فایل‌ها باید توسط فروشگاه بررسی و امضا شوند. هیچ اطلاعاتی به بیرون ارسال نمی‌شود. آزمون‌های مصنوعی جایگزین بررسی واقعی سایت نیستند.

See PRIVACY.md and CHANGELOG.md. Keep the UUID in manifest.json stable after first publication.
