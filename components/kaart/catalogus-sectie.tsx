"use client";

import { useMemo, useState } from "react";
import { ChevronDown, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import {
  CATALOGUS_ITEMS,
  DATASET_CATEGORIEEN,
  DATASET_TOTAAL,
  catalogusAantallenPerCategorie,
  type CatalogusItem,
} from "./catalogus-data";

const PER_KEER = 12;

function zoektekst(item: CatalogusItem) {
  return [item.naam, item.categorie, item.status, item.bron, item.omschrijving]
    .join(" ")
    .toLowerCase();
}

export default function CatalogusSectie() {
  const categorieen = useMemo(() => catalogusAantallenPerCategorie(), []);
  const [zoekterm, setZoekterm] = useState("");
  const [actieveCategorieen, setActieveCategorieen] = useState<string[]>(() =>
    categorieen.map((c) => c.naam),
  );
  const [filterOpen, setFilterOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [zichtbaarAantal, setZichtbaarAantal] = useState(PER_KEER);

  const zoekt = zoekterm.trim().length > 0;
  const term = zoekterm.trim().toLowerCase();

  // Zoeken doorzoekt ALLE catalogusitems, ook items uit categorieen die
  // in het filtermenu zijn uitgezet. Zonder zoekterm geldt het filtermenu.
  const resultaten = useMemo(() => {
    if (zoekt) {
      return CATALOGUS_ITEMS.filter((item) => zoektekst(item).includes(term));
    }
    return CATALOGUS_ITEMS.filter((item) =>
      actieveCategorieen.includes(item.categorie),
    );
  }, [zoekt, term, actieveCategorieen]);

  const zichtbaar = resultaten.slice(0, zichtbaarAantal);

  function schakelCategorie(naam: string) {
    setActieveCategorieen((vorige) =>
      vorige.includes(naam)
        ? vorige.filter((c) => c !== naam)
        : [...vorige, naam],
    );
    setZichtbaarAantal(PER_KEER);
  }

  function allesAan() {
    setActieveCategorieen(categorieen.map((c) => c.naam));
    setZichtbaarAantal(PER_KEER);
  }

  function allesUit() {
    setActieveCategorieen([]);
    setZichtbaarAantal(PER_KEER);
  }

  return (
    <section
      aria-label="Catalogus Leonida"
      className="mx-auto mt-10 w-full max-w-7xl px-4 pb-16 sm:px-6"
    >
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">Catalogus Leonida</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {CATALOGUS_ITEMS.length} van de {DATASET_TOTAAL} dataset-items
              staan nu in deze catalogus. De posities zijn nog niet
              geverifieerd: deze items krijgen daarom geen pin op de kaart.
              Er staan geen foto&apos;s bij, omdat er geen echte beelden voor
              deze items beschikbaar zijn.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            Positie te verifiëren
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Zoek in de catalogus</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={zoekterm}
              onChange={(e) => {
                setZoekterm(e.target.value);
                setZichtbaarAantal(PER_KEER);
              }}
              placeholder="Zoek op naam, categorie, status of bron..."
              className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-9 text-sm outline-none placeholder:text-muted-foreground focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
            />
            {zoekterm ? (
              <button
                type="button"
                onClick={() => setZoekterm("")}
                aria-label="Zoekopdracht wissen"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </label>

          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-expanded={filterOpen}
            aria-label="Filters openen"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium hover:bg-accent"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filters
            <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
              {actieveCategorieen.length}/{categorieen.length}
            </span>
          </button>
        </div>

        {zoekt ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Zoeken toont ook items uit categorieën die in het filtermenu zijn
            uitgezet.
          </p>
        ) : null}

        <p
          className="mt-4 text-sm font-medium"
          aria-live="polite"
        >
          {resultaten.length === 0
            ? "Geen items gevonden."
            : `${resultaten.length} ${resultaten.length === 1 ? "item" : "items"} gevonden`}
          {zoekt ? ` voor “${zoekterm.trim()}”` : ""}
        </p>

        {resultaten.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Niets gevonden</p>
            <p className="mt-1">
              Pas de zoekopdracht aan of zet meer categorieën aan in het
              filtermenu.
            </p>
            <button
              type="button"
              onClick={() => {
                setZoekterm("");
                allesAan();
              }}
              className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
            >
              Zoekopdracht wissen en alle filters aanzetten
            </button>
          </div>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {zichtbaar.map((item) => {
              const open = openId === item.id;
              return (
                <li
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-border bg-background"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : item.id)}
                    aria-expanded={open}
                    className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-accent/50"
                  >
                    <span>
                      <span className="block font-semibold">{item.naam}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 font-medium text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                          {item.categorie}
                        </span>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                          {item.status}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                          Positie te verifiëren
                        </span>
                      </span>
                    </span>
                    <ChevronDown
                      className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </button>
                  {open ? (
                    <div className="border-t border-border p-4 text-sm">
                      {item.omschrijving ? <p className="text-muted-foreground">{item.omschrijving}</p> : null}
                      <dl className="mt-3 space-y-1.5">
                        <div className="flex gap-2">
                          <dt className="w-24 shrink-0 font-medium">Bron</dt>
                          <dd className="text-muted-foreground">{item.bron || 'Niet vermeld in dataset'}</dd>
                        </div>
                        <div className="flex gap-2">
                          <dt className="w-24 shrink-0 font-medium">Status</dt>
                          <dd className="text-muted-foreground">{item.status}</dd>
                        </div>
                        <div className="flex gap-2">
                          <dt className="w-24 shrink-0 font-medium">Positie</dt>
                          <dd className="text-muted-foreground">
                            Nog niet geverifieerd — dit item heeft geen pin op de
                            kaart.
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {resultaten.length > zichtbaarAantal ? (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setZichtbaarAantal((a) => a + PER_KEER)}
              className="rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium hover:bg-accent"
            >
              Meer laden ({resultaten.length - zichtbaarAantal} over)
            </button>
          </div>
        ) : null}

        <details className="mt-6 rounded-xl bg-accent/50 p-4 text-sm">
          <summary className="cursor-pointer font-medium">
            Volledige dataset: {DATASET_TOTAAL} items — bekijk de categorieën
          </summary>
          <p className="mt-2 text-muted-foreground">
            Dit zijn de totalen uit de dataset. Alle openbare items staan live in deze catalogus, uit alle categorieën.
            Items met een geverifieerde positie staan óók als pin of gebiedsmarker op de kaart hierboven;
            items zonder geverifieerde positie staan alleen hier in de catalogus, eerlijk gemarkeerd als &quot;Positie te verifiëren&quot;.
          </p>
          <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
            {DATASET_CATEGORIEEN.map((c) => (
              <li key={c.naam} className="flex justify-between gap-2">
                <span>{c.naam}</span>
                <span className="font-medium tabular-nums">{c.aantal}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {filterOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => setFilterOpen(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Catalogusfilters"
            className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">Filters</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Kies welke categorieën je in de catalogus ziet. De aantallen
                  zijn de items die nu live staan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Filters sluiten"
                className="rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={allesAan}
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent"
              >
                Alles aan
              </button>
              <button
                type="button"
                onClick={allesUit}
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent"
              >
                Alles uit
              </button>
            </div>

            <ul className="mt-4 space-y-1">
              {categorieen.map((c) => {
                const aan = actieveCategorieen.includes(c.naam);
                return (
                  <li key={c.naam}>
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-accent/60">
                      <span className="flex items-center gap-2.5 text-sm">
                        <input
                          type="checkbox"
                          checked={aan}
                          onChange={() => schakelCategorie(c.naam)}
                          className="h-4 w-4 accent-rose-600"
                        />
                        {c.naam}
                      </span>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                        {c.aantal}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              className="mt-5 w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-700"
            >
              Klaar
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
