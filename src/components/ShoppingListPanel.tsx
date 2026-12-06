import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  CloudDownload,
  ExternalLink,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  DEFAULT_STORES,
  STORE_BROCHURE_LINKS,
  estimateBaselineItemPriceEur,
  formatEuro,
  getStoreBadgeClass,
  optimizeSupermarketSplits,
} from '../lib/nutritionPlanner';
import {
  buildKaufdaSearchUrl,
  parseExternalDealsPayload,
  type AldiRegion,
  type SupermarketDealsProvider,
} from '../lib/supermarketDealsFeed';
import { fetchLiveSupermarketDeals } from '../lib/nutritionApi';
import { parseVoiceShoppingItem, parseVoiceWeeklyDeal } from '../lib/nutritionVoiceParser';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type {
  NewShoppingListItem,
  NewStoreWeeklyDeal,
  ShoppingListItem,
  StoreSplitOption,
  StoreWeeklyDeal,
} from '../types/nutritionPlanner';

const LOCAL_APIFY_TOKEN_KEY = 'tagestakt_apify_token';
const LOCAL_DEALS_PLZ_KEY = 'tagestakt_deals_plz';
const LOCAL_ALDI_REGION_KEY = 'tagestakt_aldi_region';
const LOCAL_DEALS_PROVIDER_KEY = 'tagestakt_deals_provider';

interface ShoppingListPanelProps {
  items: ShoppingListItem[];
  preferredStores: string[];
  maxStoresPreference: number;
  weeklyDeals: StoreWeeklyDeal[];
  weekLabel: string;
  onGenerateFromWeek: (scope: 'week' | 'weekend' | 'next_week') => Promise<{ addedCount: number }>;
  onAddItem: (item: NewShoppingListItem) => Promise<void>;
  onToggleItemChecked: (item: ShoppingListItem) => Promise<void>;
  onDeleteItem: (item: ShoppingListItem) => Promise<void>;
  onClearChecked: () => Promise<void>;
  onApplyStoreSplit: (option: StoreSplitOption) => Promise<void>;
  onAddWeeklyDeal: (deal: NewStoreWeeklyDeal) => Promise<void>;
  onImportWeeklyDeals: (
    deals: NewStoreWeeklyDeal[],
    replaceExisting?: boolean,
  ) => Promise<{ savedCount: number }>;
  onDeleteWeeklyDeal: (dealId: string) => Promise<void>;
  onClearAllWeeklyDeals: () => Promise<void>;
  showPriceOptimizer?: boolean;
}

export function ShoppingListPanel({
  items,
  preferredStores,
  maxStoresPreference,
  weeklyDeals,
  weekLabel,
  onGenerateFromWeek,
  onAddItem,
  onToggleItemChecked,
  onDeleteItem,
  onClearChecked,
  onApplyStoreSplit,
  onAddWeeklyDeal,
  onImportWeeklyDeals,
  onDeleteWeeklyDeal,
  onClearAllWeeklyDeals,
  showPriceOptimizer = true,
}: ShoppingListPanelProps) {
  const allStores = useMemo(
    () => Array.from(new Set([...preferredStores, ...DEFAULT_STORES])),
    [preferredStores],
  );
  const optimizerStores = useMemo(
    () =>
      preferredStores.length > 0 ? preferredStores : ['Penny', 'Aldi', 'Rewe', 'Lidl'],
    [preferredStores],
  );

  // Filter & Status
  const [activeStoreFilter, setActiveStoreFilter] = useState<string>('all');
  const [generatingScope, setGeneratingScope] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Schnelleingabe Einkaufsartikel
  const [quickName, setQuickName] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickUnit, setQuickUnit] = useState('');
  const [quickStore, setQuickStore] = useState(optimizerStores[0] ?? 'Lidl');
  const [addingItem, setAddingItem] = useState(false);

  // Supermarkt-Spar-Optimierer & Prospekt-Deals
  const [selectedStoreCount, setSelectedStoreCount] = useState<number>(
    Math.max(1, Math.min(4, maxStoresPreference)),
  );
  const [applyingSplit, setApplyingSplit] = useState(false);
  const [showDealsDrawer, setShowDealsDrawer] = useState(false);

  // Neues Prospekt-Angebot (manuell/Sprache) & Live-Abruf (KaufDA / Apify Free-Tier)
  const [dealStore, setDealStore] = useState(optimizerStores[0] ?? 'Lidl');
  const [dealItemName, setDealItemName] = useState('');
  const [dealPrice, setDealPrice] = useState('');
  const [dealUnitLabel, setDealUnitLabel] = useState('');
  const [savingDeal, setSavingDeal] = useState(false);

  const [dealsProvider, setDealsProvider] = useState<SupermarketDealsProvider>(() => {
    try {
      const saved = window.localStorage.getItem(LOCAL_DEALS_PROVIDER_KEY);
      return saved === 'kaufda' ? 'kaufda' : 'marktguru';
    } catch {
      return 'marktguru';
    }
  });
  const [dealsPlz, setDealsPlz] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LOCAL_DEALS_PLZ_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [aldiRegion, setAldiRegion] = useState<AldiRegion>(() => {
    try {
      const saved = window.localStorage.getItem(LOCAL_ALDI_REGION_KEY);
      return saved === 'aldi-nord' ? 'aldi-nord' : 'aldi-sued';
    } catch {
      return 'aldi-sued';
    }
  });
  const [apifyToken, setApifyToken] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LOCAL_APIFY_TOKEN_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [fetchingLiveDeals, setFetchingLiveDeals] = useState(false);
  const [liveDealsError, setLiveDealsError] = useState<string | null>(null);
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonImportText, setJsonImportText] = useState('');

  const openItems = useMemo(() => items.filter((i) => !i.is_checked), [items]);
  const checkedItems = useMemo(() => items.filter((i) => i.is_checked), [items]);

  const splitOptions = useMemo(
    () => optimizeSupermarketSplits(openItems, optimizerStores, weeklyDeals),
    [openItems, optimizerStores, weeklyDeals],
  );

  const activeSplitOption = useMemo(
    () =>
      splitOptions.find((o) => o.storeCount === selectedStoreCount) ??
      splitOptions[splitOptions.length - 1] ??
      null,
    [splitOptions, selectedStoreCount],
  );

  const groupedByStore = useMemo(() => {
    const visible =
      activeStoreFilter === 'all'
        ? items
        : items.filter((item) => item.store === activeStoreFilter);

    const map = new Map<string, ShoppingListItem[]>();
    for (const item of visible) {
      const store = item.store || 'Sonstiges';
      const arr = map.get(store) ?? [];
      arr.push(item);
      map.set(store, arr);
    }

    return Array.from(map.entries())
      .map(([store, list]) => ({
        store,
        openCount: list.filter((i) => !i.is_checked).length,
        items: [...list].sort(
          (a, b) => Number(a.is_checked) - Number(b.is_checked) || a.name.localeCompare(b.name, 'de'),
        ),
      }))
      .sort((a, b) => b.openCount - a.openCount || a.store.localeCompare(b.store, 'de'));
  }, [items, activeStoreFilter]);

  const storesPresent = useMemo(
    () => Array.from(new Set(items.map((i) => i.store || 'Sonstiges'))).sort((a, b) => a.localeCompare(b, 'de')),
    [items],
  );

  const itemVoice = useVoiceInput((transcript) => {
    const parsed = parseVoiceShoppingItem(transcript, allStores, quickStore);
    setQuickName(parsed.name);
    setQuickAmount(parsed.amount != null ? String(parsed.amount) : '');
    setQuickUnit(parsed.unit);
    setQuickStore(parsed.store);
    setStatusMessage(
      `Erkannt: ${parsed.amount != null ? `${parsed.amount} ${parsed.unit} ` : ''}${parsed.name} (${parsed.store})`,
    );
  });

  const dealVoice = useVoiceInput((transcript) => {
    const parsed = parseVoiceWeeklyDeal(transcript, allStores);
    if (parsed.store) setDealStore(parsed.store);
    if (parsed.itemName) setDealItemName(parsed.itemName);
    if (parsed.priceEur != null) setDealPrice(String(parsed.priceEur).replace('.', ','));
    setStatusMessage(
      `Prospekt-Angebot erkannt: ${parsed.store ?? dealStore} · ${parsed.itemName || '?'} · ${
        parsed.priceEur != null ? formatEuro(parsed.priceEur) : 'Preis bitte prüfen'
      }`,
    );
  });

  async function handleGenerate(scope: 'week' | 'weekend' | 'next_week') {
    setGeneratingScope(scope);
    setStatusMessage(null);
    try {
      const { addedCount } = await onGenerateFromWeek(scope);
      if (addedCount === 0) {
        setStatusMessage(
          'Für diesen Zeitraum waren keine neuen Rezept-Zutaten vorhanden (ggf. zuerst Mahlzeiten mit Rezepten einplanen).',
        );
      } else {
        setStatusMessage(`${addedCount} neue Zutaten aus dem Plan nach Laden gruppiert hinzugefügt!`);
      }
    } finally {
      setGeneratingScope(null);
    }
  }

  async function handleAddQuickItem(event: FormEvent) {
    event.preventDefault();
    if (!quickName.trim()) return;
    setAddingItem(true);
    try {
      const amt = quickAmount.trim()
        ? Number.parseFloat(quickAmount.replace(',', '.'))
        : null;
      const validAmt = amt != null && !Number.isNaN(amt) && amt > 0 ? amt : null;
      const est = estimateBaselineItemPriceEur(
        quickName.trim(),
        quickStore,
        validAmt,
        quickUnit.trim(),
      );
      await onAddItem({
        name: quickName.trim(),
        amount: validAmt,
        unit: quickUnit.trim(),
        store: quickStore,
        estimated_price_eur: est,
        is_checked: false,
        source_week_start: null,
        recipe_titles: [],
      });
      setQuickName('');
      setQuickAmount('');
      setQuickUnit('');
    } finally {
      setAddingItem(false);
    }
  }

  async function handleAddDeal(event: FormEvent) {
    event.preventDefault();
    const parsedPrice = Number.parseFloat(dealPrice.replace(',', '.'));
    if (!dealItemName.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) return;
    setSavingDeal(true);
    try {
      await onAddWeeklyDeal({
        store: dealStore,
        item_name: dealItemName.trim(),
        price_eur: Number(parsedPrice.toFixed(2)),
        regular_price_eur: null,
        unit_label: dealUnitLabel.trim(),
        valid_until: null,
      });
      setDealItemName('');
      setDealPrice('');
      setDealUnitLabel('');
      setStatusMessage(`Wochenangebot für ${dealStore} gespeichert & sofort im Spar-Rechner aktiv!`);
    } finally {
      setSavingDeal(false);
    }
  }

  async function handleFetchLiveDeals() {
    setFetchingLiveDeals(true);
    setLiveDealsError(null);
    setStatusMessage(null);

    try {
      try {
        window.localStorage.setItem(LOCAL_DEALS_PROVIDER_KEY, dealsProvider);
        window.localStorage.setItem(LOCAL_DEALS_PLZ_KEY, dealsPlz.trim());
        window.localStorage.setItem(LOCAL_ALDI_REGION_KEY, aldiRegion);
        if (apifyToken.trim()) {
          window.localStorage.setItem(LOCAL_APIFY_TOKEN_KEY, apifyToken.trim());
        } else {
          window.localStorage.removeItem(LOCAL_APIFY_TOKEN_KEY);
        }
      } catch {
        // ignore storage errors
      }

      const keywords =
        openItems.length > 0
          ? openItems.map((i) => i.name)
          : ['Hähnchen', 'Rinderhack', 'Skyr', 'Magerquark', 'Brokkoli', 'Eier', 'Beeren', 'Mais'];

      const result = await fetchLiveSupermarketDeals({
        provider: dealsProvider,
        apifyToken: apifyToken.trim() || undefined,
        postalCode: dealsPlz.trim() || '60311',
        city: dealsPlz.trim() || 'Frankfurt',
        aldiRegion,
        preferredStores: optimizerStores,
        keywords,
      });

      if (result.deals.length === 0) {
        setStatusMessage(
          `Abruf erfolgreich (${result.rawCount} Datensätze geprüft), aber aktuell kein direkter Treffer für deine Stichwörter bei ${optimizerStores.join(', ')}.`,
        );
      } else {
        const { savedCount } = await onImportWeeklyDeals(result.deals, true);
        setStatusMessage(
          `${savedCount} aktuelle Wochenangebote (${
            dealsProvider === 'marktguru' ? 'Marktguru · aktuelle & nächste Woche' : 'KaufDA'
          }) geladen & sofort im Spar-Optimierer aktiv!`,
        );
      }
    } catch (err) {
      setLiveDealsError(
        err instanceof Error
          ? err.message
          : 'Live-Prospekte konnten leider nicht abgerufen werden.',
      );
    } finally {
      setFetchingLiveDeals(false);
    }
  }

  async function handleImportJsonDeals() {
    setLiveDealsError(null);
    try {
      const parsedRaw = JSON.parse(jsonImportText);
      const deals = parseExternalDealsPayload(parsedRaw, optimizerStores);
      if (deals.length === 0) {
        setLiveDealsError(
          'Keine gültigen Angebote im JSON gefunden (erwartet Felder wie title/name, retailer/store, price).',
        );
        return;
      }
      const { savedCount } = await onImportWeeklyDeals(deals, false);
      setJsonImportText('');
      setShowJsonImport(false);
      setStatusMessage(`${savedCount} Angebote aus JSON übernommen & im Spar-Optimierer aktiv!`);
    } catch {
      setLiveDealsError('Ungültiges JSON-Format – bitte prüfe den eingefügten Text.');
    }
  }

  async function handleApplySplit() {
    if (!activeSplitOption) return;
    setApplyingSplit(true);
    try {
      await onApplyStoreSplit(activeSplitOption);
      setActiveStoreFilter('all');
      setStatusMessage(
        `Einkaufsliste auf ${activeSplitOption.stores.join(' + ')} optimiert (geschätzt ${formatEuro(activeSplitOption.totalPriceEur)})!`,
      );
    } finally {
      setApplyingSplit(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* 1. 1-Klick-Übernahme aus dem Wochenplan */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <ShoppingBasket className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <span>1-Klick-Einkaufsliste aus deinem Wochenplan</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Fasst alle Zutaten der eingeplanten Rezepte automatisch nach Mengen zusammen und
              sortiert nach Laden („Was & Wo“).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={generatingScope !== null}
              onClick={() => void handleGenerate('week')}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 disabled:opacity-60"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>
                {generatingScope === 'week' ? 'Erstelle...' : `Aktuelle Woche (${weekLabel})`}
              </span>
            </button>
            <button
              type="button"
              disabled={generatingScope !== null}
              onClick={() => void handleGenerate('weekend')}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Nur Wochenende (Sa–So)
            </button>
            <button
              type="button"
              disabled={generatingScope !== null}
              onClick={() => void handleGenerate('next_week')}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Nächste Woche
            </button>
          </div>
        </div>

        {statusMessage && (
          <p className="mt-3 rounded-xl bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-800 dark:bg-teal-950/50 dark:text-teal-200">
            {statusMessage}
          </p>
        )}
      </section>

      {/* 2. Supermarkt-Spar-Optimierer ("In wie viele Supermärkte möchtest du gehen?") */}
      {showPriceOptimizer && (
      <section className="rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50/70 via-white to-emerald-50/40 p-5 shadow-xs dark:border-sky-900/50 dark:from-sky-950/25 dark:via-slate-900 dark:to-emerald-950/20">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
              <Store className="h-3.5 w-3.5" />
              <span>Supermarkt-Spar-Optimierer ({optimizerStores.join(' · ')})</span>
            </div>
            <h3 className="mt-1.5 text-base font-bold">
              In wie viele Supermärkte möchtest du gehen?
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Vergleicht alle Kombinationen deiner naheliegenden Märkte anhand realistischer
              Richtpreise + deiner eingetragenen Wochen-Angebote aus den Prospekten.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={fetchingLiveDeals}
              onClick={() => {
                if (!showDealsDrawer) {
                  setShowDealsDrawer(true);
                } else {
                  void handleFetchLiveDeals();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white shadow-2xs hover:bg-sky-700 disabled:opacity-60"
            >
              {fetchingLiveDeals ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CloudDownload className="h-3.5 w-3.5" />
              )}
              <span>
                {fetchingLiveDeals
                  ? 'Rufe Prospekte ab...'
                  : 'Live-Prospekte abrufen'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowDealsDrawer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-50 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300"
            >
              <Tag className="h-3.5 w-3.5" />
              <span>Prospekt-Angebote ({weeklyDeals.length})</span>
              {showDealsDrawer ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Ausklappbarer Bereich für Live-Prospekt-Abruf (Marktguru / KaufDA), Prospektlinks & schnelle Eingabe */}
        {showDealsDrawer && (
          <div className="mt-4 space-y-4 rounded-2xl border border-sky-200/70 bg-white/95 p-4 dark:border-sky-900/50 dark:bg-slate-950/70">
            {/* Automatischer Live-Prospekt-Abruf (aktuelle + nächste Woche via Apify Free-Tier) */}
            <div className="space-y-3 rounded-2xl border border-sky-200/70 bg-sky-50/50 p-3.5 dark:border-sky-900/50 dark:bg-sky-950/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-sky-950 dark:text-sky-100">
                    Automatischer Wochenprospekt-Abruf (aktuelle & nächste Woche · 0 € Free-Tier)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    Ruft echte Angebote für{' '}
                    <strong>{optimizerStores.join(', ')}</strong> gezielt nach deiner PLZ und deiner
                    Einkaufsliste ab (Apify-Token bereits lokal eingerichtet).
                  </p>
                </div>
                <a
                  href="https://console.apify.com/settings/integrations"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-sky-700 shadow-2xs hover:bg-sky-100 dark:bg-slate-900 dark:text-sky-300"
                >
                  <span>Apify-Status (0 € Free)</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">
                    Datenquelle
                  </label>
                  <select
                    value={dealsProvider}
                    onChange={(e) => setDealsProvider(e.target.value as SupermarketDealsProvider)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="marktguru">Marktguru (PLZ · inkl. nächste Woche)</option>
                    <option value="kaufda">KaufDA Prospekte (nach Stadt)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">
                    {dealsProvider === 'marktguru' ? 'Deine PLZ' : 'Deine Stadt'}
                  </label>
                  <input
                    type="text"
                    value={dealsPlz}
                    onChange={(e) => setDealsPlz(e.target.value)}
                    placeholder={
                      dealsProvider === 'marktguru' ? 'z. B. 60311' : 'z. B. Frankfurt'
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">
                    Aldi-Region
                  </label>
                  <select
                    value={aldiRegion}
                    onChange={(e) => setAldiRegion(e.target.value as AldiRegion)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="aldi-sued">ALDI SÜD</option>
                    <option value="aldi-nord">ALDI Nord</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-500">
                    Token-Override (optional)
                  </label>
                  <input
                    type="password"
                    value={apifyToken}
                    onChange={(e) => setApifyToken(e.target.value)}
                    placeholder="Bereits in .env hinterlegt"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={fetchingLiveDeals}
                    onClick={() => void handleFetchLiveDeals()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60"
                  >
                    {fetchingLiveDeals ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudDownload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {fetchingLiveDeals
                        ? 'Lade aktuelle Prospekte (ca. 15–40 Sek.)...'
                        : `Jetzt Angebote für ${openItems.length > 0 ? `${openItems.length} Artikel` : 'Grundzutaten'} abrufen`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowJsonImport((prev) => !prev)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {showJsonImport ? 'JSON-Import schließen' : 'JSON einfügen'}
                  </button>
                </div>

                {weeklyDeals.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void onClearAllWeeklyDeals()}
                    className="text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-400"
                  >
                    Alle {weeklyDeals.length} alten Deals leeren
                  </button>
                )}
              </div>

              {liveDealsError && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {liveDealsError}
                </p>
              )}

              {showJsonImport && (
                <div className="space-y-2 pt-1">
                  <textarea
                    rows={3}
                    value={jsonImportText}
                    onChange={(e) => setJsonImportText(e.target.value)}
                    placeholder='[{"title": "Rinderhack 500g", "retailer": "Lidl", "price": 3.49}]'
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={!jsonImportText.trim()}
                    onClick={() => void handleImportJsonDeals()}
                    className="rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                  >
                    JSON-Angebote importieren
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Oder Prospekte manuell öffnen & einzelne Angebote einsprechen:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <a
                  href="https://www.kaufda.de/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-bold text-teal-800 hover:opacity-85 dark:bg-teal-950/60 dark:text-teal-300"
                >
                  <span>KaufDA Übersicht</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                {optimizerStores.map((st) => {
                  const link = STORE_BROCHURE_LINKS[st];
                  if (!link) return null;
                  return (
                    <a
                      key={st}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85 ${link.badgeClass}`}
                    >
                      <span>{link.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleAddDeal}
              className="grid gap-2 sm:grid-cols-[110px_1fr_95px_95px_auto]"
            >
              <select
                value={dealStore}
                onChange={(e) => setDealStore(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {optimizerStores.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={dealItemName}
                onChange={(e) => setDealItemName(e.target.value)}
                placeholder="Angebots-Artikel (z. B. Skyr, Hähnchenbrust, Brokkoli)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                inputMode="decimal"
                value={dealPrice}
                onChange={(e) => setDealPrice(e.target.value)}
                placeholder="Preis € (1,19)"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="text"
                value={dealUnitLabel}
                onChange={(e) => setDealUnitLabel(e.target.value)}
                placeholder="Menge (500 g)"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="flex gap-1.5">
                {dealVoice.isSupported && (
                  <button
                    type="button"
                    onClick={dealVoice.isListening ? dealVoice.stop : dealVoice.start}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                      dealVoice.isListening
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                    title="Angebot einsprechen (z. B. „Lidl Skyr 1 Euro 19“)"
                  >
                    {dealVoice.isListening ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingDeal}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Deal</span>
                </button>
              </div>
            </form>

            {weeklyDeals.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {weeklyDeals.map((deal) => (
                  <span
                    key={deal.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                  >
                    <strong className="text-sky-700 dark:text-sky-300">{deal.store}:</strong>
                    <span>{deal.item_name}</span>
                    <strong>{formatEuro(deal.price_eur)}</strong>
                    {deal.valid_until && (
                      <span className="text-[10px] text-slate-400">
                        bis {deal.valid_until.slice(8, 10)}.{deal.valid_until.slice(5, 7)}.
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDeleteWeeklyDeal(deal.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Angebot löschen"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Vergleichskarten: 1 Markt vs. 2 Märkte vs. 3 Märkte vs. 4 Märkte */}
        {openItems.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Sobald offene Artikel auf deiner Einkaufsliste stehen, siehst du hier automatisch die
            günstigsten Kombinationen für 1, 2, 3 oder 4 Märkte.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {splitOptions.map((opt) => {
                const selected = activeSplitOption?.storeCount === opt.storeCount;
                return (
                  <button
                    key={opt.storeCount}
                    type="button"
                    onClick={() => setSelectedStoreCount(opt.storeCount)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-sky-500 bg-white ring-2 ring-sky-500/30 shadow-xs dark:border-sky-400 dark:bg-slate-900'
                        : 'border-slate-200/90 bg-white/75 hover:bg-white dark:border-slate-800 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {opt.storeCount === 1 ? '1 Supermarkt' : `${opt.storeCount} Supermärkte`}
                      </span>
                      {opt.savingsVsBestSingleEur > 0.05 && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                          −{formatEuro(opt.savingsVsBestSingleEur)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xl font-extrabold tracking-tight">
                      ca. {formatEuro(opt.totalPriceEur)}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                      {opt.stores.join(' + ')}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {opt.dealHitsCount > 0
                        ? `${opt.dealHitsCount} Prospekt-Angebot${opt.dealHitsCount === 1 ? '' : 'e'} genutzt`
                        : 'Basis-Richtpreise'}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeSplitOption && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/70 bg-white/85 px-4 py-3 text-xs dark:border-sky-900/50 dark:bg-slate-900/80">
                <div>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Gewählte Route ({activeSplitOption.stores.join(' + ')}):
                  </span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">
                    Ordnet alle {openItems.length} offenen Artikel direkt dem jeweils günstigsten
                    Markt zu.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={applyingSplit}
                  onClick={() => void handleApplySplit()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-sky-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {applyingSplit ? 'Ordne um...' : 'Optimale Aufteilung auf Liste anwenden'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>
      )}

      {/* 3. Schnelleingabe (auch per Spracheingabe) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <form
          onSubmit={handleAddQuickItem}
          className="grid gap-2 sm:grid-cols-[1fr_80px_85px_125px_auto]"
        >
          <input
            type="text"
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
            placeholder="Artikel spontan ergänzen (z. B. Magerquark, Hafermilch)..."
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            inputMode="decimal"
            value={quickAmount}
            onChange={(e) => setQuickAmount(e.target.value)}
            placeholder="Menge"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            value={quickUnit}
            onChange={(e) => setQuickUnit(e.target.value)}
            placeholder="Einheit"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            value={quickStore}
            onChange={(e) => setQuickStore(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm font-medium dark:border-slate-700 dark:bg-slate-950"
          >
            {allStores.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <div className="flex gap-1.5">
            {itemVoice.isSupported && (
              <button
                type="button"
                onClick={itemVoice.isListening ? itemVoice.stop : itemVoice.start}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                  itemVoice.isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
                title="Per Sprache ergänzen (z. B. „500 Gramm Magerquark bei Lidl“)"
              >
                {itemVoice.isListening ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>
            )}
            <button
              type="submit"
              disabled={addingItem}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-60 sm:flex-none"
            >
              <Plus className="h-4 w-4" />
              <span>Dazu</span>
            </button>
          </div>
        </form>
        {itemVoice.error && (
          <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{itemVoice.error}</p>
        )}
      </section>

      {/* 4. Gruppierte Einkaufsliste ("Was & Wo") – Supermarkt-Abhak-Modus */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveStoreFilter('all')}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                activeStoreFilter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-teal-600'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              Alle Läden ({openItems.length} offen)
            </button>
            {storesPresent.map((st) => {
              const count = items.filter((i) => i.store === st && !i.is_checked).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setActiveStoreFilter(st)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    activeStoreFilter === st
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>

          {checkedItems.length > 0 && (
            <button
              type="button"
              onClick={() => void onClearChecked()}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{checkedItems.length} erledigte aufräumen</span>
            </button>
          )}
        </div>

        {groupedByStore.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <ShoppingBasket className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
              Deine Einkaufsliste ist noch leer
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Klicke oben auf „Aktuelle Woche“, um alle Zutaten deines Wochenplans per 1 Klick nach
              Laden gruppiert zu übernehmen.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groupedByStore.map((group) => (
              <div
                key={group.store}
                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold ${getStoreBadgeClass(group.store)}`}
                    >
                      {group.store}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {group.openCount} offen
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    ca.{' '}
                    {formatEuro(
                      group.items
                        .filter((i) => !i.is_checked)
                        .reduce(
                          (sum, i) =>
                            sum +
                            (i.estimated_price_eur ??
                              estimateBaselineItemPriceEur(i.name, i.store, i.amount, i.unit)),
                          0,
                        ),
                    )}
                  </span>
                </div>

                <ul className="space-y-1.5">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition ${
                        item.is_checked
                          ? 'border-slate-100 bg-slate-50/70 opacity-60 dark:border-slate-800/60 dark:bg-slate-950/40'
                          : 'border-slate-200/80 bg-white hover:border-teal-300 dark:border-slate-800 dark:bg-slate-950/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void onToggleItemChecked(item)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                            item.is_checked
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                          }`}
                        >
                          {item.is_checked && <Check className="h-4 w-4 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`truncate text-sm font-semibold ${
                              item.is_checked ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {item.amount != null ? (
                              <span className="mr-1.5 font-bold text-teal-700 dark:text-teal-300">
                                {item.amount} {item.unit}
                              </span>
                            ) : null}
                            {item.name}
                          </p>
                          {item.recipe_titles.length > 0 && (
                            <p className="truncate text-[11px] text-slate-400">
                              für: {item.recipe_titles.join(', ')}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-1">
                        {item.estimated_price_eur != null && (
                          <span className="mr-0.5 text-[11px] font-medium text-slate-400">
                            {formatEuro(item.estimated_price_eur)}
                          </span>
                        )}
                        {!item.is_checked && (
                          <a
                            href={buildKaufdaSearchUrl(item.name, dealsPlz)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/40"
                            title={`„${item.name}“ direkt auf KaufDA nach Angeboten prüfen`}
                          >
                            <Search className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void onDeleteItem(item)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          title="Artikel entfernen"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
