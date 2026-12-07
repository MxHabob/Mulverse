import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "ea-play",
  slug: "ea-play",
  aliases: ["ea", "electronic-arts"],
  name: {
    ar: "EA Play",
    en: "EA Play",
  },
  description: {
    ar: "مكتبة ألعاب EA Sports وFC وBattlefield وNeed for Speed في اشتراك واحد.",
    en: "EA Play membership unlocking EA Sports FC, Battlefield, and top EA titles.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "EA",
    background: "#14161c",
    foreground: "#111216",
  },
  searchTerms: ["ea play", "ea", "fifa", "fc", "اي ايه بلاي", "فيفا", "ألعاب"],
  featured: false,
  order: 140,
};
