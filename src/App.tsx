import { useState, useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { Feedback } from './components/Feedback';
import {
  GRAMS_PER_BANANA, MIN_BANANA_GRAMS, MAX_BANANA_GRAMS,
  readRecipeLink, recipeLink, scaleRecipe, wholeNumber, type BakeFormat, type Ingredient,
} from './lib/recipeScaling';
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

function commitOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') event.currentTarget.blur();
}

export default function App() {
  const [initial] = useState(() => readRecipeLink(window.location.hash));
  const [grams, setGrams] = useState(initial.grams);
  const [weightDraft, setWeightDraft] = useState(String(initial.grams));
  const [isMetric, setIsMetric] = useState(initial.isMetric);
  const [countDraft, setCountDraft] = useState(String(Math.round(initial.grams / GRAMS_PER_BANANA)));
  const [countError, setCountError] = useState('');
  const [weightError, setWeightError] = useState('');
  const [bakeFormat, setBakeFormat] = useState<BakeFormat>(initial.bakeFormat);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [customMixins, setCustomMixins] = useState<Array<{ id: string; name: string; baseAmount: number; unit: string }>>([]);
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newCustomMixin, setNewCustomMixin] = useState({ name: '', baseAmount: 0, unit: 'g' });
  const [isBananaSizeGuideOpen, setIsBananaSizeGuideOpen] = useState(false);

  const pendingCount = useRef<{ initial: number; timer: number } | null>(null);
  const weightStartGrams = useRef<number | null>(null);
  const guideTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => () => {
    if (pendingCount.current) window.clearTimeout(pendingCount.current.timer);
  }, []);

  const recipe = scaleRecipe(grams);
  const bananaCount = Math.round(recipe.bananaEquivalent);
  const mashedVolume = toFraction(recipe.mashedCups);
  const cupsLabel = mashedVolume === '1' ? 'cup' : 'cups';
  const shareUrl = recipeLink(window.location.origin, { grams, bakeFormat, isMetric });

  async function copyRecipe() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus('copied');
    } catch {
      setShareStatus('manual');
    }
  }

  useEffect(() => setShareStatus('idle'), [grams, bakeFormat, isMetric]);

  useEffect(() => {
    function openSharedRecipe() {
      const shared = readRecipeLink(window.location.hash);
      if (pendingCount.current) window.clearTimeout(pendingCount.current.timer);
      pendingCount.current = null;
      weightStartGrams.current = null;
      setGrams(shared.grams);
      setWeightDraft(String(shared.grams));
      setCountDraft(String(Math.round(shared.grams / GRAMS_PER_BANANA)));
      setBakeFormat(shared.bakeFormat);
      setIsMetric(shared.isMetric);
      setCountError('');
      setWeightError('');
    }

    window.addEventListener('hashchange', openSharedRecipe);
    return () => window.removeEventListener('hashchange', openSharedRecipe);
  }, []);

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
    const displayedWeight = isMetric ? `${recipe.batterGrams} g` : `${(recipe.batterGrams / 454).toFixed(1)} lb`;
    if (bakeFormat === 'muffins') {
      return { panSize: 'Standard 12-cup muffin tin', batterWeight: displayedWeight, time: '20–25 min per batch' };
    }
    let panInfo, time;

    if (recipe.bananaEquivalent <= 2) {
      panInfo = isMetric ? "Mini loaf (15cm)" : "Mini loaf (6in)";
      time = "35-40 min";
    } else if (recipe.bananaEquivalent <= 4) {
      panInfo = isMetric ? "Standard loaf (21×11cm)" : "Standard loaf (8×4in)";
      time = "45-55 min";
    } else if (recipe.bananaEquivalent <= 6) {
      panInfo = isMetric ? "Large loaf (23×13cm)" : "Large loaf (9×5in)";
      time = "55-65 min";
    } else {
      const loaves = Math.ceil(recipe.bananaEquivalent / 5);
      panInfo = `${loaves} large loaves`;
      time = "55-65 min each";
    }

    return {
      panSize: panInfo,
      batterWeight: displayedWeight,
      time
    };
  };

  const getIngredientAmount = (ingredient: Ingredient) => {
    const amount = recipe.ingredient(ingredient);
    if (!isMetric) {
      const value = toFraction(amount.volume);
      const unit = amount.unit === 'cup' && value !== '1' ? 'cups' : amount.unit;
      return `${value} ${unit}`;
    }
    if (ingredient === 'milk' || ingredient === 'vanilla') {
      return `${Number(amount.grams.toFixed(1))} mL`;
    }
    const precision = ['bakingPowder', 'bakingSoda', 'salt', 'cinnamon'].includes(ingredient) ? 1 : 0;
    return `${Number(amount.grams.toFixed(precision))} g`;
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
    const nextGrams = numValue * GRAMS_PER_BANANA;
    setGrams(nextGrams);
    setCountDraft(String(numValue));
    setWeightDraft(String(nextGrams));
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
    const grams = wholeNumber(value, MIN_BANANA_GRAMS, MAX_BANANA_GRAMS);
    if (grams === null) return;
    setGrams(grams);
    setCountDraft(String(Math.round(grams / GRAMS_PER_BANANA)));
    setCountError('');
  };

  const commitWeight = () => {
    const start = weightStartGrams.current;
    weightStartGrams.current = null;
    const grams = wholeNumber(weightDraft, MIN_BANANA_GRAMS, MAX_BANANA_GRAMS);
    if (grams === null) {
      setWeightError('Enter a whole weight from 120 to 12,000 g.');
      return;
    }

    setWeightDraft(String(grams));
    if (start !== null && grams !== start) recordScale(Math.round(grams / GRAMS_PER_BANANA), 'weight');
  };

  const handleUnitChange = (metric: boolean) => {
    if (metric === isMetric) return;
    setIsMetric(metric);
    recordCustomization(bananaCount, metric ? 'metric_units' : 'us_units');
  };

  const status = getBananaStatus();
  const bakingInfo = getBakingInfo();

  const wetIngredients = [
    { name: 'Mashed bananas', value: isMetric ? `${grams} g` : `About ${mashedVolume} ${cupsLabel}` },
    { name: 'Melted butter', value: getIngredientAmount('butter') },
    { name: 'Eggs', value: `${recipe.eggs} ${recipe.eggs === 1 ? 'egg' : 'eggs'}` },
    { name: 'Milk', value: getIngredientAmount('milk') },
    { name: 'Vanilla extract', value: getIngredientAmount('vanilla') }
  ];

  const dryIngredients = [
    { name: 'Plain flour', value: getIngredientAmount('flour') },
    { name: 'Sugar', value: getIngredientAmount('sugar') },
    { name: 'Baking powder', value: getIngredientAmount('bakingPowder') },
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
        ? `${Math.round(mixin.baseAmount * recipe.bananaEquivalent)}${mixin.unit}`
        : `${toFraction(mixin.baseAmount * recipe.bananaEquivalent / (mixin.unit === 'g' ? 14.3 : mixin.unit === 'ml' ? 4.93 : 1))} ${mixin.unit === 'g' ? 'tbsp' : mixin.unit === 'ml' ? 'tsp' : mixin.unit}`,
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
  const muffinYield = recipe.muffins;
  const conventional = isMetric ? '180°C' : '355°F';
  const fan = isMetric ? '160°C' : '320°F';
  const methodSteps = [
    `Preheat the oven to ${conventional} conventional or ${fan} fan bake.`,
    'Mash the bananas. Whisk the eggs, then stir in the butter, milk, vanilla and mashed banana.',
    'Whisk the dry ingredients together in a separate bowl.',
    'Fold the wet and dry ingredients together just until no dry flour remains. Fold in any add-ins.',
    ...(bakeFormat === 'loaf' ? [
      `Spoon into a greased, lined tin and bake for ${bakingInfo.time}, until a skewer comes out clean.`,
      'Cool in the tin for 10 minutes, then turn out onto a rack.',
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
          <h2 id="calculator-title">How much banana do you have?</h2>
          <div className="calculator-grid">
            <div className="field">
              <label htmlFor="banana-count">Bananas (approx.)</label>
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
                  onFocus={() => { weightStartGrams.current = grams; }}
                  onChange={event => handleGramChange(event.target.value)}
                  onBlur={commitWeight}
                  onKeyDown={event => {
                    if (event.key === 'Escape') { setWeightDraft(String(grams)); setWeightError(''); }
                    commitOnEnter(event);
                  }}
                />
                <span className="weight-unit">g</span>
              </div>
              <p className="counter-label" id="weight-equivalent" aria-live="polite">
                About {mashedVolume} {cupsLabel} mashed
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
            <p className="recipe-banana-amount">{grams} g peeled banana · about {mashedVolume} {cupsLabel} mashed</p>
            <div className="recipe-actions">
              <button className="button" type="button" onClick={() => window.print()}>Print recipe</button>
              <button className="text-button" type="button" onClick={copyRecipe}>Copy recipe link</button>
              {shareStatus === 'copied' && <span role="status">Recipe link copied.</span>}
              {shareStatus === 'manual' && <label>Copy this recipe link
                <input readOnly value={shareUrl} onFocus={event => event.currentTarget.select()} />
              </label>}
            </div>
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
                <div><dt>Conventional bake</dt><dd className="info-value">{conventional}</dd></div>
                <div><dt>Fan bake</dt><dd className="info-value">{fan}</dd></div>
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
      </main>

      <footer className="page-width footer">
        <p>Made with <span aria-hidden="true">🍞</span> by Steph</p>
        <a href="https://github.com/titania-nz/banana-bread-calculator">GitHub</a>
        <Feedback />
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
