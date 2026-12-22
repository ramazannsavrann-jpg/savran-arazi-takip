import { tr } from '@savran/i18n';
import {
  BENEFICIAL_SPECIES,
  BUMBLEBEE_EMOJI,
  DEFAULT_BENEFICIALS,
  beneficialLine,
  PESTICIDE_CROP_EMOJI,
  PESTICIDE_CROP_GROUPS,
  bumblebeeLine,
  cropLabel,
  formatDateTr,
  harvestLabel,
  pestSummary,
  type BeneficialSpecies,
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

type CropChoice = PesticideCropGroup | 'all';
const CROPS: CropChoice[] = [...PESTICIDE_CROP_GROUPS, 'all'];

/**
 * İlaç Bilgisi (web): Ticari isim | Etkili madde | Zararlı/hastalık | Son ilaçlama–hasat | Bombus;
 * biberde bombus yerine seçili yararlı böcek sütunları.
 * Salt okunur. Doz ve ruhsat durumu yok; bombus bilgisinin kaynağı (firma adı) yazılmaz.
 */
export function PesticidesPage() {
  const tb = tr.pesticides.beneficial;
  const t = tr.pesticides;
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
  // Yararlı böcek (yalnız biber)
  const [species, setSpecies] = useState<BeneficialSpecies[]>(DEFAULT_BENEFICIALS);
  const [onlySafe, setOnlySafe] = useState(false);
  const isBiber = crop === 'biber';
  const safeKey = isBiber && onlySafe ? species.join(',') : '';
  const shown: BeneficialSpecies[] = species.length > 0 ? species : [...BENEFICIAL_SPECIES];
  const toggleSpecies = (sp: BeneficialSpecies) =>
    setSpecies((prev) =>
      prev.includes(sp)
        ? prev.filter((x) => x !== sp)
        : BENEFICIAL_SPECIES.filter((x) => x === sp || prev.includes(x)),
    );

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
      const safeFor = safeKey ? (safeKey.split(',') as BeneficialSpecies[]) : [];
      searchPesticides(getSupabase(), { query: q, cropGroup, pest: pest || null, safeFor, offset })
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
    [q, cropGroup, pest, safeKey],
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
      <div className="pesticide-crops" role="group" aria-label={t.cropFilter}>
        <span className="pesticide-crops-label">{t.cropFilter}</span>
        <div className="chips">
          {CROPS.map((c) => (
            <button
              key={c}
              type="button"
              className={crop === c ? 'chip on' : 'chip'}
              aria-pressed={crop === c}
              onClick={() => {
                setCrop(c);
                setPest('');
              }}
            >
              {c === 'all' ? null : <CropIcon crop={c} />}
              {t.crops[c]}
            </button>
          ))}
        </div>
      </div>
      <div className="pesticide-filters">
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
      {isBiber ? (
        <div className="pesticide-beneficial" role="group" aria-label={tb.released}>
          <span className="pesticide-crops-label">{tb.released}</span>
          <div className="chips">
            {BENEFICIAL_SPECIES.map((sp) => (
              <button
                key={sp}
                type="button"
                className={species.includes(sp) ? 'chip on' : 'chip'}
                aria-pressed={species.includes(sp)}
                onClick={() => toggleSpecies(sp)}
              >
                {tb.species[sp]}
              </button>
            ))}
          </div>
          <label className="safe-toggle">
            <input
              type="checkbox"
              checked={onlySafe && species.length > 0}
              disabled={species.length === 0}
              onChange={(e) => setOnlySafe(e.target.checked)}
            />
            {tb.onlySafe}
          </label>
          {species.length === 0 ? <p className="hint">{tb.chooseHint}</p> : null}
          <p className="hint">{tb.disclaimer}</p>
        </div>
      ) : null}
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
                {isBiber ? (
                  shown.map((sp) => (
                    <th key={sp} scope="col">
                      {tb.species[sp]}
                    </th>
                  ))
                ) : (
                  <th scope="col">{t.columns.bumblebee}</th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <PesticideRow key={c.id} card={c} beneficials={isBiber ? shown : null} />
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
        {isBiber ? <p>{tb.legend}</p> : null}
        <p>{harvestSource}</p>
        {isBiber ? null : <p>{t.sourceBumblebee}</p>}
        <p className="strong">{t.readLabel}</p>
      </footer>
    </section>
  );
}

function PesticideRow({
  card,
  beneficials,
}: {
  card: PesticideCard;
  beneficials: BeneficialSpecies[] | null;
}) {
  const tb = tr.pesticides.beneficial;
  const t = tr.pesticides;
  const bee = card.cropGroup === 'domates' ? bumblebeeLine(card.bumblebee, t) : null;
  const beeText = bee ? `${BUMBLEBEE_EMOJI} ${bee.text}` : '';
  return (
    <tr>
      <td className="name">{card.tradeName}</td>
      <td>{card.activeIngredient}</td>
      <td>
        <span className="crop">{cropLabel(card.crop)}</span>
        {card.pests.length > 0 ? ` · ${pestSummary(card.pests, t)}` : null}
      </td>
      <td>{harvestLabel(card, t)}</td>
      {beneficials ? (
        beneficials.map((sp) => {
          const line = beneficialLine(card.beneficials?.[sp], tb);
          return (
            <td key={sp}>
              <span className={`benefit ${line.tone}`}>{line.label}</span>
              {line.note ? <span className="benefit-note">{line.note}</span> : null}
            </td>
          );
        })
      ) : (
        <td>{bee ? <span className={bee.tone === 'ok' ? 'bee ok' : 'bee warn'}>{beeText}</span> : null}</td>
      )}
    </tr>
  );
}

/**
 * Bitki düğmesindeki küçük renkli simge (Ramazan'ın isteği, 2026-12-12). Kabak için standart emoji
 * yok: küçük yeşil kabak çizimi.
 */
function CropIcon({ crop }: { crop: PesticideCropGroup }) {
  const emoji = PESTICIDE_CROP_EMOJI[crop];
  if (emoji) {
    return (
      <span className="crop-icon" aria-hidden="true">
        {emoji}
      </span>
    );
  }
  return (
    <svg className="crop-icon" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="13" rx="10" ry="5.2" fill="#3F8F3A" transform="rotate(-35 12 13)" />
      <path
        d="M6 17.5 C9 15 14 11 18.5 8"
        stroke="#A7D48B"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M18.4 6.2 L21 3.5" stroke="#6B4F2A" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
