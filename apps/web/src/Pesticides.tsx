import { tr } from '@savran/i18n';
import {
  bumblebeeLine,
  cropLabel,
  formatDateTr,
  harvestLabel,
  pestSummary,
  type PesticideCard,
  type PesticideCropGroup,
} from '@savran/shared';
import {
  getPesticideSourceDate,
  listPesticidePests,
  PESTICIDE_PAGE_SIZE,
  searchPesticides,
} from '@savran/supabase-client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDebounced } from './live';
import { getSupabase } from './supabase';

const t = tr.pesticides;
type CropChoice = PesticideCropGroup | 'all';
const CROPS: CropChoice[] = ['domates', 'biber', 'all'];

/**
 * İlaç Bilgisi (web): Ticari isim | Etkili madde | Zararlı/hastalık | Hasat arası | Bombus.
 * Salt okunur. Doz ve ruhsat durumu yok; bombus bilgisinin kaynağı (firma adı) yazılmaz.
 */
export function PesticidesPage() {
  const [crop, setCrop] = useState<CropChoice>('domates');
  const [pest, setPest] = useState('');
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const [pests, setPests] = useState<string[]>([]);
  const [items, setItems] = useState<PesticideCard[] | undefined>(undefined);
  const [hasMore, setHasMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sourceDate, setSourceDate] = useState<string | null>(null);
  const seq = useRef(0);
  const cropGroup = crop === 'all' ? null : crop;

  useEffect(() => {
    getPesticideSourceDate(getSupabase())
      .then(setSourceDate)
      .catch(() => setSourceDate(null));
  }, []);

  useEffect(() => {
    let alive = true;
    listPesticidePests(getSupabase(), cropGroup)
      .then((list) => alive && setPests(list))
      .catch(() => alive && setPests([]));
    return () => {
      alive = false;
    };
  }, [cropGroup]);

  const fetchPage = useCallback(
    (offset: number, append: boolean) => {
      const mine = ++seq.current;
      searchPesticides(getSupabase(), { query: q, cropGroup, pest: pest || null, offset })
        .then((list) => {
          if (mine !== seq.current) return;
          setItems((prev) => (append ? [...(prev ?? []), ...list] : list));
          setHasMore(list.length === PESTICIDE_PAGE_SIZE);
          setFailed(false);
          setBusy(false);
        })
        .catch(() => {
          if (mine !== seq.current) return;
          setFailed(true);
          setBusy(false);
        });
    },
    [q, cropGroup, pest],
  );

  useEffect(() => fetchPage(0, false), [fetchPage]);

  const harvestSource = sourceDate ? t.sourceHarvest(formatDateTr(sourceDate)) : t.sourceHarvestNoDate;

  return (
    <section className="plans pesticides" aria-label={t.title}>
      <h2>{t.title}</h2>
      <label className="field">
        {t.search}
        <input
          type="search"
          value={query}
          placeholder={t.search}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="pesticide-filters">
        <label className="field">
          {t.cropFilter}
          <select
            value={crop}
            onChange={(e) => {
              setCrop(e.target.value as CropChoice);
              setPest('');
            }}
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>
                {t.crops[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t.pestFilter}
          <select value={pest} onChange={(e) => setPest(e.target.value)}>
            <option value="">{t.allPests}</option>
            {pests.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>
      {failed ? (
        <div className="notice error" role="alert">
          {t.errors.network}
        </div>
      ) : null}
      {items === undefined && !failed ? <p>{tr.common.loading}</p> : null}
      {items?.length === 0 && !busy ? <p>{t.empty}</p> : null}
      {items && items.length > 0 ? (
        <div className="pesticide-table-wrap">
          <table className="pesticide-table">
            <thead>
              <tr>
                <th scope="col">{t.columns.tradeName}</th>
                <th scope="col">{t.columns.activeIngredient}</th>
                <th scope="col">{t.columns.pest}</th>
                <th scope="col">{t.columns.harvest}</th>
                <th scope="col">{t.columns.bumblebee}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <PesticideRow key={c.id} card={c} />
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {items && hasMore ? (
        <button
          type="button"
          className="big secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            fetchPage(items.length, true);
          }}
        >
          {busy ? tr.common.loading : t.loadMore}
        </button>
      ) : null}
      <footer className="pesticide-source">
        <p>{harvestSource}</p>
        <p>{t.sourceBumblebee}</p>
        <p className="strong">{t.readLabel}</p>
      </footer>
    </section>
  );
}

function PesticideRow({ card }: { card: PesticideCard }) {
  const bee = card.cropGroup === 'domates' ? bumblebeeLine(card.bumblebee, t) : null;
  return (
    <tr>
      <td className="name">{card.tradeName}</td>
      <td>{card.activeIngredient}</td>
      <td>
        <span className="crop">{cropLabel(card.crop)}</span>
        {card.pests.length > 0 ? ` · ${pestSummary(card.pests, t)}` : null}
      </td>
      <td>{harvestLabel(card, t)}</td>
      <td>{bee ? <span className={bee.tone === 'ok' ? 'bee ok' : 'bee warn'}>{bee.text}</span> : null}</td>
    </tr>
  );
}
