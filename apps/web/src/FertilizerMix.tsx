import { tr } from '@savran/i18n';
import {
  FERT_MIX_CATEGORIES,
  FERT_MIX_ITEMS,
  fertMixGroups,
  fertMixRows,
  fertMixSide,
  searchFertMix,
  type FertMixItem,
  type FertMixLevel,
} from '@savran/shared';
import { useMemo, useState } from 'react';

const t = tr.fertMix;
const ORDER: FertMixLevel[] = ['no', 'caution', 'unknown', 'ok'];

/**
 * Gübre Karışımı (web): gübre seçilir, aynı bidona konmayanlar dört grupta gösterilir. Salt okunur, sabit veri.
 * Planlama ekranına bağlı değildir.
 */
export function FertilizerMixPage() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FertMixItem | null>(null);
  const found = useMemo(() => searchFertMix(query), [query]);
  const groups = useMemo(() => (selected ? fertMixGroups(selected) : null), [selected]);
  const side = (s: string) =>
    FERT_MIX_ITEMS.filter((i) => fertMixSide(i) === s && !(s === 'B' && i.category === 'npk')).map(
      (i) => i.name,
    );

  return (
    <section className="plans fert-mix" aria-label={t.title}>
      <h2>{t.title}</h2>
      <div className="notice info">{t.rule}</div>
      <div className="fert-mix-layout">
        <div className="fert-mix-pick">
          <label className="field">
            {t.search}
            <input
              type="search"
              value={query}
              placeholder={t.search}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <p className="hint">{t.pickHint}</p>
          {found.length === 0 ? <p>{t.empty}</p> : null}
          {FERT_MIX_CATEGORIES.map((c) => {
            const list = found.filter((i) => i.category === c);
            if (list.length === 0) return null;
            return (
              <div key={c} className="fert-mix-cat">
                <span className="pesticide-crops-label">{t.categories[c]}</span>
                <div className="chips">
                  {list.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      className={selected?.id === i.id ? 'chip on' : 'chip'}
                      aria-pressed={selected?.id === i.id}
                      onClick={() => setSelected(i)}
                      title={i.inCatalog ? undefined : t.notInCatalog}
                    >
                      {i.name}
                      {i.inCatalog ? null : <small className="fert-mix-note"> · {t.notInCatalog}</small>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="fert-mix-result">
          {selected && groups ? (
            <>
              <h3>{t.selectedTitle(selected.name)}</h3>
              {ORDER.filter((lv) => lv !== 'unknown' || groups.unknown.length > 0).map((lv) => (
                <div key={lv} className={`fert-mix-group ${lv}`}>
                  <div className="fert-mix-head">{t.groups[lv]}</div>
                  {groups[lv].length === 0 ? <p className="fert-mix-row">{t.groupEmpty}</p> : null}
                  {fertMixRows(groups[lv]).map(({ key, item, names, reason }) => (
                    <button
                      key={key}
                      type="button"
                      className="fert-mix-row"
                      disabled={!item}
                      onClick={() => item && setSelected(item)}
                    >
                      <strong>{item ? item.name : `${t.categories.npk}: ${names.join(', ')}`}</strong>
                      {reason && lv !== 'ok' ? (
                        <span className="fert-mix-reason">{t.reasons[reason]}</span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ))}
            </>
          ) : (
            <div className="card">
              <h3>{t.twoTanks}</h3>
              <p>
                <strong>{t.tankA}:</strong> {side('A').join(', ')}
              </p>
              <p>
                <strong>{t.tankB}:</strong> {[t.categories.npk, ...side('B')].join(', ')}
              </p>
              <p>
                <strong>{t.tankBoth}:</strong> {side('both').join(', ')}
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="pesticide-source">
        <p>{t.jarTest}</p>
        <p>{t.source}</p>
      </div>
    </section>
  );
}
