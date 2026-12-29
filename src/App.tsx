import { useState, useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { Feedback } from './components/Feedback';
import { recordScale, recordCustomization } from './lib/calculatorAnalytics';
import { BananaSizeGuide } from './components/BananaSizeGuide';

// Enhanced fraction conversion for cooking measurements
function toFraction(decimal: number): string {
  if (decimal === 0) return '0';

  const fractions = [
    { decimal: 0.125, fraction: '1/8' },
    { decimal: 0.25, fraction: '1/4' },
    { decimal: 0.3333, fraction: '1/3' },
    { decimal: 0.375, fraction: '3/8' },
    { decimal: 0.5, fraction: '1/2' },
    { decimal: 0.625, fraction: '5/8' },
    { decimal: 0.6667, fraction: '2/3' },
    { decimal: 0.75, fraction: '3/4' },
    { decimal: 0.875, fraction: '7/8' }
  ];

  const wholeNumber = Math.floor(decimal);
  const remainder = decimal - wholeNumber;

  if (remainder < 0.01) {
    return wholeNumber.toString();
  }

  let closestFraction = null;
  let closestDiff = Infinity;

  for (const frac of fractions) {
    const diff = Math.abs(remainder - frac.decimal);
    if (diff < closestDiff) {
      closestDiff = diff;
      closestFraction = frac.fraction;
    }
  }

  if (closestDiff < 0.03) {
    if (wholeNumber > 0) {
      return `${wholeNumber} ${closestFraction}`;
    }
    return closestFraction || '';
  }

  return decimal.toFixed(1);
}

function wholeNumber(value: string, min: number, max: number) {
  const number = Number(value);
  return /^\d+$/.test(value) && number >= min && number <= max ? number : null;
}

function commitOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') event.currentTarget.blur();
}

export default function App() {
  const [bananaCount, setBananaCount] = useState(3);
  const [weightDraft, setWeightDraft] = useState('360');
  const [validWeight, setValidWeight] = useState('360');
  const [isMetric, setIsMetric] = useState(true);
  const [countDraft, setCountDraft] = useState('3');
  const [countError, setCountError] = useState('');
  const [weightError, setWeightError] = useState('');
  const [bakeFormat, setBakeFormat] = useState<'loaf' | 'muffins'>('loaf');
  const [customMixins, setCustomMixins] = useState<Array<{ id: string; name: string; baseAmount: number; unit: string }>>([]);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newCustomMixin, setNewCustomMixin] = useState({ name: '', baseAmount: 0, unit: 'g' });
  const [isBananaSizeGuideOpen, setIsBananaSizeGuideOpen] = useState(false);

  const pendingCount = useRef<{ initial: number; timer: number } | null>(null);
  const weightStartCount = useRef<number | null>(null);
  const guideTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => () => {
    if (pendingCount.current) window.clearTimeout(pendingCount.current.timer);
  }, []);

  // Recipe calculations
  const perBananaFormula = {
    banana: 120, flour: 60, sugar: 50, butter: 28, bakingSoda: 1.5, salt: 0.75, vanilla: 1.25, cinnamon: 0.5,
    nuts: 17.5, chocolate: 17.5
  };

  const usConversions = {
    banana: 0.5, flour: 0.5, sugar: 0.25, butter: 2, bakingSoda: 0.25, salt: 0.125, vanilla: 0.25, cinnamon: 0.125,
    nuts: 2, chocolate: 2
  };

  const scaledRecipe = {
    banana: { metric: perBananaFormula.banana * bananaCount, us: usConversions.banana * bananaCount },
    flour: { metric: perBananaFormula.flour * bananaCount, us: usConversions.flour * bananaCount },
    sugar: { metric: perBananaFormula.sugar * bananaCount, us: usConversions.sugar * bananaCount },
    butter: { metric: perBananaFormula.butter * bananaCount, us: usConversions.butter * bananaCount },
    eggs: bananaCount * 0.5,
    bakingSoda: { metric: perBananaFormula.bakingSoda * bananaCount, us: usConversions.bakingSoda * bananaCount },
    salt: { metric: perBananaFormula.salt * bananaCount, us: usConversions.salt * bananaCount },
    vanilla: { metric: perBananaFormula.vanilla * bananaCount, us: usConversions.vanilla * bananaCount },
    cinnamon: { metric: perBananaFormula.cinnamon * bananaCount, us: usConversions.cinnamon * bananaCount },
    nuts: { metric: perBananaFormula.nuts * bananaCount, us: usConversions.nuts * bananaCount },
    chocolate: { metric: perBananaFormula.chocolate * bananaCount, us: usConversions.chocolate * bananaCount }
  };

  const getBananaStatus = () => {
    if (bananaCount === 69) return { message: "Nice.", emoji: "😎" };
    if (bananaCount === 100) return { message: "That's too many bananas! Your freezer called - it's filing a restraining order.", emoji: "🚨" };
    if (bananaCount === 1) return { message: "Lonely banana", emoji: "🍌" };
    if (bananaCount <= 3) return { message: "Perfect portion", emoji: "✨" };
    if (bananaCount <= 6) return { message: bakeFormat === 'loaf' ? "Family loaf" : "Family batch", emoji: "🏠" };
    if (bananaCount <= 12) return { message: "Baker mode", emoji: "👩‍🍳" };
    if (bananaCount <= 30) return { message: "Banana empire", emoji: "👑" };
    return { message: "Banana legend", emoji: "🦸‍♀️" };
  };

  const getBakingInfo = () => {
    const batterWeight = Math.round(bananaCount * 260);
    const temp = isMetric ? "175°C" : "350°F";
    const displayedWeight = isMetric ? `${batterWeight}g` : `${Math.round(batterWeight / 454)} lbs`;
    if (bakeFormat === 'muffins') {
      return { panSize: 'Standard 12-cup muffin tin', batterWeight: displayedWeight, temp, time: '20–25 min per batch' };
    }
    let panInfo, time;

    if (bananaCount <= 2) {
      panInfo = isMetric ? "Mini loaf (15cm)" : "Mini loaf (6in)";
      time = "35-40 min";
    } else if (bananaCount <= 4) {
      panInfo = isMetric ? "Standard loaf (21×11cm)" : "Standard loaf (8×4in)";
      time = "45-55 min";
    } else if (bananaCount <= 6) {
      panInfo = isMetric ? "Large loaf (23×13cm)" : "Large loaf (9×5in)";
      time = "55-65 min";
    } else {
      const loaves = Math.ceil(bananaCount / 5);
      panInfo = `${loaves} large loaves`;
      time = "55-65 min each";
    }

    return {
      panSize: panInfo,
      batterWeight: displayedWeight,
      temp,
      time
    };
  };

  const getIngredientAmount = (ingredient: string) => {
    const amounts: { [key: string]: string } = {
      banana: isMetric ? `${Math.round(scaledRecipe.banana.metric)}g` : `${toFraction(scaledRecipe.banana.us)} cups`,
      flour: isMetric ? `${Math.round(scaledRecipe.flour.metric)}g` : `${toFraction(scaledRecipe.flour.us)} cups`,
      sugar: isMetric ? `${Math.round(scaledRecipe.sugar.metric)}g` : `${toFraction(scaledRecipe.sugar.us)} cups`,
      butter: isMetric ? `${Math.round(scaledRecipe.butter.metric)}g` : `${toFraction(scaledRecipe.butter.us)} tbsp`,
      eggs: scaledRecipe.eggs % 1 === 0 ? `${scaledRecipe.eggs} ${scaledRecipe.eggs === 1 ? 'egg' : 'eggs'}` : `${toFraction(scaledRecipe.eggs)} eggs`,
      vanilla: isMetric ? `${scaledRecipe.vanilla.metric.toFixed(1)} mL` : `${toFraction(scaledRecipe.vanilla.us)} tsp`,
      bakingSoda: isMetric ? `${scaledRecipe.bakingSoda.metric.toFixed(1)}g` : `${toFraction(scaledRecipe.bakingSoda.us)} tsp`,
      salt: isMetric ? `${scaledRecipe.salt.metric.toFixed(1)}g` : `${toFraction(scaledRecipe.salt.us)} tsp`,
      cinnamon: isMetric ? `${scaledRecipe.cinnamon.metric.toFixed(1)}g` : `${toFraction(scaledRecipe.cinnamon.us)} tsp`,
      nuts: isMetric ? `${Math.round(scaledRecipe.nuts.metric)}g` : `${toFraction(scaledRecipe.nuts.us)} tbsp`,
      chocolate: isMetric ? `${Math.round(scaledRecipe.chocolate.metric)}g` : `${toFraction(scaledRecipe.chocolate.us)} tbsp`
    };
    return amounts[ingredient] || '';
  };

  const handleBananaCountChange = (value: number) => {
    const numValue = Math.max(1, Math.min(100, value));
    if (numValue !== bananaCount) {
      const initial = pendingCount.current?.initial ?? bananaCount;
      if (pendingCount.current) window.clearTimeout(pendingCount.current.timer);
      pendingCount.current = {
        initial,
        timer: window.setTimeout(() => {
          pendingCount.current = null;
          if (numValue !== initial) recordScale(numValue, 'count');
        }, 500)
      };
    }
    setBananaCount(numValue);
    setCountDraft(String(numValue));
    setWeightDraft(String(numValue * 120));
    setValidWeight(String(numValue * 120));
    setCountError('');
    setWeightError('');
  };

  const commitCount = () => {
    const value = wholeNumber(countDraft, 1, 100);
    if (value === null) {
      setCountError('Enter a whole number from 1 to 100.');
    } else if (value !== bananaCount) {
      handleBananaCountChange(value);
    } else {
      setCountDraft(String(value));
      setCountError('');
    }
  };

  const handleGramChange = (value: string) => {
    setWeightDraft(value);
    setWeightError('');
    const grams = wholeNumber(value, 120, 12000);
    if (grams === null) return;
    const count = Math.round(grams / 120);
    setValidWeight(String(grams));
    setBananaCount(count);
    setCountDraft(String(count));
    setCountError('');
  };

  const commitWeight = () => {
    const start = weightStartCount.current;
    weightStartCount.current = null;
    const grams = wholeNumber(weightDraft, 120, 12000);
    if (grams === null) {
      setWeightError('Enter a whole weight from 120 to 12,000 g.');
      return;
    }

    setWeightDraft(String(grams));
    const count = Math.round(grams / 120);
    if (start !== null && count !== start) recordScale(count, 'weight');
  };

  const handleUnitChange = (metric: boolean) => {
    if (metric === isMetric) return;
    setIsMetric(metric);
    recordCustomization(bananaCount, metric ? 'metric_units' : 'us_units');
  };

  const status = getBananaStatus();
  const bakingInfo = getBakingInfo();

  const wetIngredients = [
    { name: 'Mashed bananas', value: getIngredientAmount('banana') },
    { name: 'Sugar', value: getIngredientAmount('sugar') },
    { name: 'Melted butter', value: getIngredientAmount('butter') },
    { name: 'Eggs', value: getIngredientAmount('eggs') },
    { name: 'Vanilla extract', value: getIngredientAmount('vanilla') }
  ];

  const dryIngredients = [
    { name: 'All-purpose flour', value: getIngredientAmount('flour') },
    { name: 'Baking soda', value: getIngredientAmount('bakingSoda') },
    { name: 'Salt', value: getIngredientAmount('salt') },
    { name: 'Cinnamon (optional)', value: getIngredientAmount('cinnamon') }
  ];

  const optionalAddIns = [
    { name: 'Chopped nuts', value: getIngredientAmount('nuts') },
    { name: 'Chocolate chips', value: getIngredientAmount('chocolate') },
    ...customMixins.filter(mixin => mixin.name && mixin.baseAmount > 0).map(mixin => ({
      name: mixin.name,
      value: isMetric
        ? `${Math.round(mixin.baseAmount * bananaCount)}${mixin.unit}`
        : `${toFraction(mixin.baseAmount * bananaCount / (mixin.unit === 'g' ? 14.3 : mixin.unit === 'ml' ? 4.93 : 1))} ${mixin.unit === 'g' ? 'tbsp' : mixin.unit === 'ml' ? 'tsp' : mixin.unit}`,
      isCustom: true,
      id: mixin.id
    }))
  ];

  const handleNewCustomMixinChange = (field: string, value: string | number) => {
    setNewCustomMixin(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addCustomMixin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newCustomMixin.name.trim() && Number.isFinite(newCustomMixin.baseAmount) && newCustomMixin.baseAmount > 0) {
      const newMixin = {
        name: newCustomMixin.name.trim(),
        baseAmount: newCustomMixin.baseAmount,
        unit: newCustomMixin.unit,
        id: Date.now().toString()
      };
      setCustomMixins(prev => [...prev, newMixin]);
      recordCustomization(bananaCount, 'custom_add_in_added');
      setNewCustomMixin({ name: '', baseAmount: 0, unit: 'g' });
      setShowAddCustom(false);
    }
  };

  const removeCustomMixin = (id: string) => {
    if (!customMixins.some(mixin => mixin.id === id)) return;
    setCustomMixins(prev => prev.filter(mixin => mixin.id !== id));
    recordCustomization(bananaCount, 'custom_add_in_removed');
  };

  const toggleAddCustom = () => {
    setShowAddCustom(!showAddCustom);
    if (!showAddCustom) {
      setNewCustomMixin({ name: '', baseAmount: 0, unit: 'g' });
    }
  };
  const muffinYield = bananaCount * 4;
  const methodSteps = [
    `Preheat oven to ${bakingInfo.temp}`,
    'Mash bananas, mix with wet ingredients',
    'Combine dry ingredients separately',
    'Mix wet and dry until just combined',
    ...(bakeFormat === 'loaf' ? [
      `Pour into greased pan, bake ${bakingInfo.time}`,
      'Cool before removing from pan',
    ] : [
      'Line or grease a standard muffin tin and fill each cup about two-thirds full.',
      muffinYield > 12
        ? `Bake in batches for ${bakingInfo.time}. Start checking at 20 minutes. A toothpick should come out clean.`
        : `Bake for 20–25 minutes. A toothpick should come out clean.`,
      'Let the muffins cool briefly in the tin, then transfer them to a rack.',
    ]),
  ];

  return (
    <>
      <header className="masthead page-width">
        <a className="masthead-link" href="/" aria-label="Banana Bread Calculator home">
          <span className="brand-mark" aria-hidden="true" /> BANANA BREAD CALCULATOR
        </a>
      </header>

      <main className="page-width">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <h1 id="page-title">Banana Bread<br />Calculator<span>.</span></h1>
            <p>Got spotty bananas? Let’s turn them into a cosy loaf or a batch of muffins.</p>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-disc" />
            <div className="art-banana art-banana-back" />
            <div className="art-banana art-banana-front" />
            <div className="art-loaf"><i /><i /><i /></div>
            <div className="art-block" />
            <div className="art-dot" />
          </div>
        </section>

        <section className="calculator panel" aria-labelledby="calculator-title">
          <h2 id="calculator-title">How many bananas do you have?</h2>
          <div className="calculator-grid">
            <div className="field">
              <label htmlFor="banana-count">Bananas</label>
              <div className="stepper">
                <button className="counter-btn" type="button" aria-label="Remove one banana" disabled={bananaCount <= 1} onClick={() => handleBananaCountChange(bananaCount - 1)}>−</button>
                <input
                  className="counter-number"
                  id="banana-count"
                  inputMode="numeric"
                  value={countDraft}
                  aria-invalid={Boolean(countError)}
                  aria-describedby={countError ? 'count-error' : undefined}
                  onChange={event => { setCountDraft(event.target.value); setCountError(''); }}
                  onBlur={commitCount}
                  onKeyDown={event => {
                    if (event.key === 'Escape') { setCountDraft(String(bananaCount)); setCountError(''); }
                    commitOnEnter(event);
                  }}
                />
                <button className="counter-btn" type="button" aria-label="Add one banana" disabled={bananaCount >= 100} onClick={() => handleBananaCountChange(bananaCount + 1)}>+</button>
              </div>
              {countError && <p className="input-error" id="count-error" role="alert">{countError}</p>}
              <p className="status-badge"><span aria-hidden="true">{status.emoji}</span> {status.message}</p>
            </div>
            <div className="field">
              <label htmlFor="banana-weight">Peeled banana weight</label>
              <div className="weight-control">
                <input
                  className="weight-input"
                  id="banana-weight"
                  inputMode="numeric"
                  value={weightDraft}
                  aria-invalid={Boolean(weightError)}
                  aria-describedby={weightError ? 'weight-equivalent weight-error' : 'weight-equivalent'}
                  onFocus={() => { weightStartCount.current = bananaCount; }}
                  onChange={event => handleGramChange(event.target.value)}
                  onBlur={commitWeight}
                  onKeyDown={event => {
                    if (event.key === 'Escape') { setWeightDraft(validWeight); setWeightError(''); }
                    commitOnEnter(event);
                  }}
                />
                <span className="weight-unit">g</span>
              </div>
              <p className="counter-label" id="weight-equivalent" aria-live="polite">
                Recipe for {bananaCount} {bananaCount === 1 ? 'banana' : 'bananas'}
              </p>
              {weightError && <p className="input-error" id="weight-error" role="alert">{weightError}</p>}
              <button ref={guideTrigger} className="text-button" type="button" onClick={() => setIsBananaSizeGuideOpen(true)}>
                Banana size guide
              </button>
            </div>
            <div className="calculator-options">
              <fieldset>
                <legend>Bake as</legend>
                <div className="segments">
                  <label><input type="radio" name="bake-format" checked={bakeFormat === 'loaf'} onChange={() => setBakeFormat('loaf')} /><span>Loaf</span></label>
                  <label><input type="radio" name="bake-format" checked={bakeFormat === 'muffins'} onChange={() => setBakeFormat('muffins')} /><span>Muffins</span></label>
                </div>
              </fieldset>
              <fieldset>
                <legend>Measurements</legend>
                <div className="segments">
                  <label><input type="radio" name="measurement" checked={isMetric} onChange={() => handleUnitChange(true)} /><span>Metric</span></label>
                  <label><input type="radio" name="measurement" checked={!isMetric} onChange={() => handleUnitChange(false)} /><span>Cups &amp; spoons</span></label>
                </div>
                {!isMetric && <p className="unit-note">US cups, teaspoons and tablespoons</p>}
              </fieldset>
            </div>
          </div>
        </section>

        <div className="recipe-layout">
          <section className="panel recipe-card" aria-labelledby="recipe-title">
            <h2 id="recipe-title">{bakeFormat === 'loaf' ? 'Your banana bread' : 'Your banana muffins'}</h2>
            <div className="ingredient-columns">
              <IngredientList title="Wet Ingredients" items={wetIngredients} />
              <IngredientList title="Dry Ingredients" items={dryIngredients} />
            </div>
            <IngredientList title="Optional Add-ins" items={optionalAddIns} remove={removeCustomMixin} />
            <button className="text-button" type="button" aria-expanded={showAddCustom} onClick={toggleAddCustom}>
              {showAddCustom ? 'Close custom ingredient form' : '+ Add custom ingredient'}
            </button>
            {showAddCustom && (
              <form className="mixin-form" onSubmit={addCustomMixin} onKeyDown={event => {
                if (event.key === 'Escape') toggleAddCustom();
              }}>
                <label>Ingredient <input required maxLength={100} value={newCustomMixin.name} onChange={event => handleNewCustomMixinChange('name', event.target.value)} /></label>
                <label>Amount per banana <input type="number" min="0" step="any" required value={newCustomMixin.baseAmount || ''} onChange={event => handleNewCustomMixinChange('baseAmount', Number(event.target.value))} /></label>
                <label>Unit <select value={newCustomMixin.unit} onChange={event => handleNewCustomMixinChange('unit', event.target.value)}>
                  <option value="g">g</option><option value="ml">mL</option><option value="tsp">tsp</option><option value="tbsp">tbsp</option>
                </select></label>
                <div className="form-actions"><button className="button" type="submit" disabled={!newCustomMixin.name.trim() || newCustomMixin.baseAmount <= 0}>Add ingredient</button>
                <button className="text-button" type="button" onClick={toggleAddCustom}>Cancel</button></div>
              </form>
            )}
          </section>

          <div className="baking-column">
            <section className="panel baking-card" aria-labelledby="baking-title">
              <h2 id="baking-title">Oven &amp; pan</h2>
              <dl className="information">
                {bakeFormat === 'muffins' && (
                  <div><dt>Estimated yield</dt><dd>About {muffinYield} muffins</dd></div>
                )}
                <div><dt>Pan</dt><dd className="info-value">{bakingInfo.panSize}</dd></div>
                <div><dt>Temperature</dt><dd className="info-value">{bakingInfo.temp}</dd></div>
                <div><dt>Bake time</dt><dd className="info-value">{bakingInfo.time}</dd></div>
                <div><dt>Batter weight</dt><dd className="info-value">{bakingInfo.batterWeight}</dd></div>
                {bakeFormat === 'muffins' && muffinYield > 12 && (
                  <div><dt>Tin batches</dt><dd>About {Math.ceil(muffinYield / 12)}</dd></div>
                )}
              </dl>
            </section>
            <section className="panel method-card" aria-labelledby="method-title">
              <h2 id="method-title">Let’s bake</h2>
              <ol>{methodSteps.map((step, index) => <li className="method-text" key={index}>{step}</li>)}</ol>
              <p className="tip"><strong>Baker’s tip</strong> The more brown spots on your bananas, the sweeter your bake.</p>
            </section>
          </div>
        </div>
        <Feedback />
      </main>

      <footer className="page-width footer">
        Made with <span aria-hidden="true">🍞</span> by <a href="https://github.com/titania-nz/banana-bread-calculator">Steph</a>
      </footer>
      <BananaSizeGuide isOpen={isBananaSizeGuideOpen} onClose={() => {
        setIsBananaSizeGuideOpen(false);
        guideTrigger.current?.focus();
      }} />
    </>
  );
}

function IngredientList({ title, items, remove }: {
  title: string;
  items: Array<{ name: string; value: string; id?: string }>;
  remove?: (id: string) => void;
}) {
  return (
    <section className="ingredient-group">
      <h3>{title}</h3>
      <ul>
        {items.map(({ name, value, id }) => (
          <li key={id ?? name}>
            <span>{name}</span>
            <strong className="ingredient-amount">{value}</strong>
            {id && remove && <button className="remove-ingredient" type="button" aria-label={`Remove ${name}`} onClick={() => remove(id)}>×</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
