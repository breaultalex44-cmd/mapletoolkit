# 🍁 Maple Toolkit

> **Canada Hub & Calculators**

A lightweight, mobile-friendly web app built for Canadians, with unit conversion, sales tax, tip splitting, mortgage payments, income tax estimates, TFSA growth projections, and quick links to live Canadian news and market data.

🌐 **Live Site:** [https://breaultalex44-cmd.github.io/mapletoolkit/](https://breaultalex44-cmd.github.io/mapletoolkit/)

---

## ✨ Key Features

### Calculators

* **Unit converter:** Length, mass, volume, temperature, speed, fuel economy, and area, from metric or imperial.
* **Sales tax:** GST, HST, PST, RST, and QST for every province and territory. Add tax to a price, or work backwards from a price that includes it.
* **Tip & split:** Tip, total, and the amount each person pays.
* **Mortgage payment:** Monthly payments with semi-annual compounding, plus a bar showing the amount borrowed against total interest.
* **Income tax estimator:** Take-home income with a federal and provincial or territorial breakdown.
* **TFSA / savings growth:** Projected value, split into what you put in and tax-free growth.

> Results are estimates only. The income tax estimator uses tax brackets alone, before credits and deductions.

### Canada Hub

* **News by topic:** Major News, Diplomacy, Economics, Local (by province and city), International, and Active Wars.
* **Elections:** Upcoming Canadian and international elections with date tiles and countdowns.
* **Bank of Canada:** Current policy rates and a countdown to the next rate decision. Rates are updated by hand in `script.js`.
* **Canada at a glance:** Population, GDP, government, and other key facts.

### Design

* **Responsive layout:** Bottom navigation on phones, and a top header with multi-column pages on desktop.
* **Automatic dark mode:** Follows the device setting (`prefers-color-scheme`).
* **Accessibility:** Labelled form fields, visible keyboard focus, and reduced-motion support.

---

## 🚀 Roadmap & System Migration

* **Replacing the Ontario Tax System:** The old Ontario Tax System module is being permanently retired and replaced with **The SiX**, an independent app. The Ontario Tax Hub tab currently links to it.
* **The SiX integration:** Once integrated, the module will mirror the standalone version.
* 🔗 **The SiX Live Preview:** [https://breaultalex44-cmd.github.io/TheSiX/](https://breaultalex44-cmd.github.io/TheSiX/)

---

## 🛠️ Technology Stack

* **Frontend:** Plain HTML5, CSS3, and JavaScript, with no frameworks or build step.
* **Font:** [Overpass](https://fonts.google.com/specimen/Overpass) from Google Fonts, with a system font fallback.
* **Storage:** LocalStorage remembers the last open tab and the metric or imperial choice.
* **External links:** Google News (Canada), Yahoo Finance (`^GSPTSE`, `CAD=X`), Statistics Canada, the Bank of Canada, Elections Canada, and Wikipedia.

### Project structure

```
mapletoolkit/
├── index.html   # Page shell, header, and navigation
├── styles.css   # Colours, layout, and dark mode
├── script.js    # Calculators, Canada Hub, and data
└── README.md
```

### Running locally

Download the repository and open `index.html` in a browser. Keep all three app files in the same folder.

---

## 📜 License

Distributed under the **MIT License**.
