import index from '../../content/market-reference-index.json';

type Market = {
  office?: string;
  registry?: string;
  reporter?: string;
  '330290'?: number[];
  '330300'?: number[];
};
const markets: Record<string, Market> = index;
const directory = 'https://www.wipo.int/en/web/country-profiles/directory-ip-offices';
const wits = 'https://wits.worldbank.org/trade/comtrade/en/country/';
const groups = {
  '330300': 'Finished perfumes and toilet waters',
  '330290': 'Odoriferous mixtures for industrial use',
} as const;

export default function MarketReferences({ code, place }: { code: string; place: string }) {
  const market = markets[code];
  if (!market) return null;
  return (
    <section aria-labelledby="market-sources">
      <h2 id="market-sources">Research starting points for {place}</h2>
      {market.office && (
        <>
          <h3>Check a brand claim</h3>
          <p>
            Find <strong>{market.office}</strong> in the{' '}
            <a href={directory + '#:~:text=' + encodeURIComponent(market.office)} rel="noreferrer">
              WIPO directory of intellectual property offices
            </a>. Ask the seller for the mark, registration number and owner.
            If the invoice names another business, request the distribution agreement
            and confirm it directly with the owner.
          </p>
        </>
      )}
      {market.registry && (
        <>
          <h3>Check the business identity</h3>
          <p>
            Ask the supplier for its registered name, number and recent registration evidence.
            Review the <a href={market.registry} rel="noreferrer">South Sudan Business Registration Services</a> process.
            The business may need to sign in to validate its own information.
          </p>
        </>
      )}
      {market.reporter ? (
        <>
          <h3>Compare reported imports</h3>
          <p>
            Choose a product group and year in World Bank WITS. Compare the reported trading
            partners with the route on your quotation. Check the units before comparing values.
            A shipping partner can differ from the place of manufacture.
          </p>
          <ul>
            {(['330300', '330290'] as const).map(hs => market[hs] && (
              <li key={hs}>
                <strong>{groups[hs]}</strong> · HS {hs}
                {market[hs]?.map(year => (
                  <div key={year}>
                    <a rel="noreferrer" href={wits + market.reporter + '/year/' + year + '/tradeflow/Imports/partner/ALL/product/' + hs}>
                      {place} imports by partner, {year}
                    </a>{' · '}
                    <a rel="noreferrer" href={wits + 'ALL/year/' + year + '/tradeflow/Imports/partner/WLD/product/' + hs}>
                      All reporting markets, {year}
                    </a>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <p>These historical groups cover broad product ranges. They cannot establish the price, origin or quality of a particular oil.</p>
        </>
      ) : (
        <p>No country import table was matched in the two product groups checked for 2023 and 2024. Trade volume remains unknown.</p>
      )}
      <p className="muted">
        These directories and trade tables provide background only. Verify the actual seller,
        batch and supporting documents separately. FRL has made no finding about a supplier here.
      </p>
    </section>
  );
}
