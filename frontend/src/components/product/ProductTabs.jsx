// Onglets accessibles (motif ARIA « tabs ») : flèches gauche/droite, Début, Fin.
// tabs : [{ key, label, content }] ; tous les panneaux restent montés.
const ProductTabs = ({ tabs, selected, onSelect, label, tabRefs }) => {
  const index = tabs.findIndex((tab) => tab.key === selected);

  const onKeyDown = (event) => {
    const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = tabs[(moves[event.key] + tabs.length) % tabs.length];
    onSelect(next.key);
    tabRefs.current[next.key]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label={label} className="mb-5 flex gap-2 border-b border-slate-200">
        {tabs.map((tab) => {
          const active = tab.key === selected;
          return (
            <button
              key={tab.key}
              ref={(node) => {
                tabRefs.current[tab.key] = node;
              }}
              type="button"
              role="tab"
              id={`onglet-${tab.key}`}
              aria-selected={active}
              aria-controls={`panneau-${tab.key}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onSelect(tab.key)}
              onKeyDown={onKeyDown}
              className={`-mb-px rounded-t-sm px-5 py-2 font-semibold ${
                active ? "bg-brand text-white" : "bg-slate-100 text-slate-700 hover:bg-brand-light"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.key}
          role="tabpanel"
          id={`panneau-${tab.key}`}
          aria-labelledby={`onglet-${tab.key}`}
          hidden={tab.key !== selected}
          tabIndex={0}
          className="outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
};

export default ProductTabs;
