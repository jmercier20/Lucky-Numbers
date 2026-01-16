import type { locales } from "@/constants/config/language";
import type { Currency } from "@/types/currency.types";

export type Language = (typeof locales)[number];

export type UrlStateKey =
  | "sessionID"
  | "rgs_url"
  | "lang"
  | "currency"
  | "device"
  | "social"
  | "demo"
  | "force"
  | "deviceType"
  | "game"
  | "replay"
  | "version"
  | "mode"
  | "replay"
  | "amount"
  | "event";

class UrlStateController {
  private getParams(): URLSearchParams {
    if (typeof window !== "undefined") {
      return new URL(window.location.href).searchParams;
    }
    return new URLSearchParams();
  }

  private get(key: UrlStateKey): string | null {
    return this.getParams().get(key);
  }

  get lang(): Language {
    const raw = this.get("lang");
    if (raw === "br") return "pt" as Language;
    return (raw as Language) || "en";
  }

  get sessionID(): string {
    return this.get("sessionID") || "";
  }

  get rgsUrl(): string {
    return this.get("rgs_url") || "";
  }

  get force(): boolean {
    return this.get("force") === "true";
  }

  get social(): boolean {
    return this.get("social") === "true";
  }

  get device(): string {
    return this.get("device") || this.get("deviceType") || "";
  }

  get game(): string {
    return this.get("game") || "";
  }

  get version(): string {
    return this.get("version") || "";
  }

  get mode(): string {
    return this.get("mode") || "";
  }

  get event(): string {
    return this.get("event") || "";
  }

  get replay(): boolean {
    return this.get("replay") === "true";
  }

  get currency(): Currency {
    return (this.get("currency") ?? "USD") as Currency;
  }

  get amount(): number | null {
    const amount = this.get("amount");
    return amount ? Number(amount) : null;
  }
}

const UrlState = new UrlStateController();
export default UrlState;
