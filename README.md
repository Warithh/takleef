# Takleef · تكليف

[![Live](https://img.shields.io/badge/live-takleef-174a8b)](https://warithh.github.io/takleef/)

A daily duty roster for field teams. It builds the day's schedule from rest days, leave and fixed tasks, then writes a report that is ready to paste into WhatsApp.

**Live:** https://warithh.github.io/takleef/

![Takleef daily schedule](docs/screenshot.png)

## Features

- **Daily schedule:** every date keeps its own roster, with a week strip to move between days.
- **Fair rotation:** members are spread across work points, avoiding repeats within the week.
- **Rules built in:** weekly rest days, leave, Friday-only points and fixed tasks.
- **WhatsApp report:** formatted text that can be edited before copying.
- **Backup:** JSON export and import.
- **Arabic, right-to-left interface** for phone and desktop.

## How it works

A single static page in plain HTML, CSS and JavaScript, with no build step and no dependencies. Data stays in the browser (`localStorage`); there is no server and no account.

## Run and test

Open `index.html` in a browser. The tests need Node.js 20 or later:

```sh
node --test
```

## Designer

Designed and built by **Warith Al-Awadi**, university lecturer and software developer, Engineering Technical College, Najaf. [Website](https://warithh.github.io/lof9x/) · [GitHub](https://github.com/Warithh)

## License notes

The interface font is [Mada](fonts/OFL.txt), under the SIL Open Font License.

---

<div dir="rtl">

**تكليف** جدول عمل يومي للفرق الميدانية: يوزّع الأعضاء على نقاط العمل حسب أيام الراحة والإجازات والمهام الثابتة، ويكتب تقريراً جاهزاً للنسخ إلى واتساب. البيانات تبقى في المتصفح، بلا خادم وبلا حساب.

</div>
