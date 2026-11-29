// Every area's strings but the title's, both languages (./index.ts loads shell, parts and play2).
// Each lazily loaded screen imports this module first, so its strings come in the same download as
// its code and are in place before it draws; the title never imports it (ADR 0012). Tests load it
// through the vitest setup (./test-setup.ts).
import { addStrings, type StringFiles } from "./index";

addStrings(import.meta.glob(["../../model/i18n/*/*.json", "!../../model/i18n/*/{shell,parts,play2}.json"], { eager: true, import: "default" }) as StringFiles);
