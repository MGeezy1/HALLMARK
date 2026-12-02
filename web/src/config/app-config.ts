import { t } from "@/i18n";

import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "HALLMARK",
  version: packageJson.version,
  copyright: `© ${currentYear}, HALLMARK.`,
  meta: {
    title: t("HALLMARK — Autonomous Penetration Testing Console"),
    description: t("Console for the LLM-driven autonomous penetration testing system"),
  },
};
