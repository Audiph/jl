import { BrandThemeText, COAT_PRICE } from '../copy';

enum Brand {
  Mono = 'mono',
  Warm = 'warm',
  Bold = 'bold',
}

interface BrandOption {
  readonly brand: Brand;
  readonly label: BrandThemeText;
}

const BRAND_OPTIONS: ReadonlyArray<BrandOption> = [
  { brand: Brand.Mono, label: BrandThemeText.Mono },
  { brand: Brand.Warm, label: BrandThemeText.Warm },
  { brand: Brand.Bold, label: BrandThemeText.Bold },
];

const FIRST_BRAND = Brand.Mono;
const GROUP_NAME = 'lab-brand';
const ITEM =
  'grid h-8 min-w-18 place-items-center rounded-4xl px-3.5 font-medium select-none';

export const BrandTheme = () => (
  <div className="lab-shop grid w-full justify-items-center gap-4.5">
    <div className="relative rounded-4xl border border-border bg-muted p-0.75">
      <fieldset className="grid grid-cols-3">
        <legend className="sr-only">{BrandThemeText.Group}</legend>
        {BRAND_OPTIONS.map(({ brand, label }) => (
          <label
            key={brand}
            className={`relative touch-manipulation text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring ${ITEM}`}
          >
            <input
              type="radio"
              name={GROUP_NAME}
              value={brand}
              defaultChecked={brand === FIRST_BRAND}
              autoComplete="off"
              className="absolute top-1/2 left-0 h-11 w-full -translate-y-1/2 touch-manipulation opacity-0"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <div
        aria-hidden="true"
        className="lab-shop-highlight pointer-events-none absolute inset-0.75 grid grid-cols-3 rounded-4xl"
      >
        {BRAND_OPTIONS.map(({ brand, label }) => (
          <span key={brand} className={ITEM}>
            {label}
          </span>
        ))}
      </div>
    </div>
    <div className="lab-shop-card flex w-full max-w-75 items-center gap-3.5 border p-3.5 forced-color-adjust-none">
      <div className="lab-shop-swatch h-24 w-19 shrink-0" />
      <div>
        <p className="font-medium">{BrandThemeText.Product}</p>
        <p className="lab-shop-price">{COAT_PRICE}</p>
        <span className="lab-shop-button mt-2.5 inline-flex h-8 items-center px-3.5 font-medium whitespace-nowrap select-none">
          {BrandThemeText.AddToBag}
        </span>
      </div>
    </div>
  </div>
);
