import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ExchangeRateInfo {
  base: string;
  quote: string;
  rate: number;
  fetchedAt: string;
  stale: boolean;
  source: string;
}

const CACHE_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class ExchangeRateService {
  private readonly logger = new Logger(ExchangeRateService.name);
  private cache: { rate: number; fetchedAt: string; fetchedAtMs: number; source: string } | null = null;
  private readonly base = 'USD';
  private readonly quote = 'ILS';

  constructor(private readonly config: ConfigService) {}

  async getRate(force = false): Promise<ExchangeRateInfo> {
    const now = Date.now();
    if (!force && this.cache && now - this.cache.fetchedAtMs < CACHE_TTL_MS) {
      return {
        base: this.base,
        quote: this.quote,
        rate: this.cache.rate,
        fetchedAt: this.cache.fetchedAt,
        stale: false,
        source: this.cache.source,
      };
    }

    const url = this.config.get<string>('EXCHANGE_RATE_URL') || 'https://open.er-api.com/v6/latest/USD';
    const fallbackRate = Number(this.config.get('EXCHANGE_FALLBACK_RATE')) || 3.6;
    let timer: NodeJS.Timeout | undefined;
    try {
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: any = await res.json();
      const rate = Number(data?.rates?.ILS);
      if (!Number.isFinite(rate) || rate <= 0) throw new Error('ILS rate missing from response');
      const fetchedAt = new Date().toISOString();
      this.cache = { rate, fetchedAt, fetchedAtMs: now, source: url };
      return { base: this.base, quote: this.quote, rate, fetchedAt, stale: false, source: url };
    } catch (error) {
      this.logger.warn(`Exchange rate fetch failed: ${(error as Error).message}`);
      if (this.cache) {
        return { base: this.base, quote: this.quote, rate: this.cache.rate, fetchedAt: this.cache.fetchedAt, stale: true, source: this.cache.source };
      }
      return { base: this.base, quote: this.quote, rate: fallbackRate, fetchedAt: new Date(now).toISOString(), stale: true, source: 'fallback' };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
