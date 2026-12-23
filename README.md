# اپلیکیشن جعبه لایتنر (Leitner Box)

اپلیکیشن کاملا سمت کاربر با React و TypeScript برای مرور هوشمند فلش‌کارت‌ها بر اساس جعبه لایتنر و ذخیره‌سازی در `LocalStorage`.

## اجرا و آزمایش
```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm test
pnpm build
```

## ساختار پروژه
- `src/types/`: تعریف تایپ‌ها و اینترفیس‌های داده
- `src/domain/`: منطق خالص لایتنر، جای‌خالی (Cloze)، جست‌وجو/فیلتر و آزمون نوشتاری
- `src/storage/`: اعتبارسنجی امن `LocalStorage` و ورود/خروج `JSON`
- `src/hooks/`: مدیریت وضعیت برنامه و تایمر مقاوم در برابر تغییر تب
- `src/components/` و `src/pages/`: رابط کاربری واکنش‌گرا
