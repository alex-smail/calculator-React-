/* React is loaded from the official UMD builds in index.html. */
const { createElement: h, useEffect, useMemo, useRef, useState } = window.React;
const { createRoot } = window.ReactDOM;

const number = (value) => Number(value) || 0;
const money = (value) => new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 2,
}).format(Number.isFinite(value) ? value : 0);
const amount = (value, digits = 2) => new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: digits,
}).format(Number.isFinite(value) ? value : 0);

const CAT_PALETTES = {
  white: { light: '#ffffff', base: '#e1e4e9', dark: '#b5bbc5', outline: '#858c98', patch: '#d2d6dc', belly: '#ffffff', paws: '#f7f8fa', mark: '#aeb4bd', faceLight: '#ffffff', faceDark: '#e5e8ed', shadow: '#cdd2da' },
  gray: { light: '#e0e3e9', base: '#aeb4bf', dark: '#7b8290', outline: '#727986', patch: '#8f96a4', belly: '#f0f1f3', paws: '#d8dbe2', mark: '#818895', faceLight: '#f0f1f4', faceDark: '#a3a9b5', shadow: '#858c9a' },
  black: { light: '#777e88', base: '#454b55', dark: '#262b32', outline: '#20242b', patch: '#343a43', belly: '#aeb4bd', paws: '#9299a3', mark: '#343a43', faceLight: '#858b95', faceDark: '#4b515b', shadow: '#303640' },
  orange: { light: '#ffd394', base: '#e5a153', dark: '#b96f32', outline: '#81512f', patch: '#c9833e', belly: '#fff0d8', paws: '#f2d9ba', mark: '#b96e30', faceLight: '#ffdda9', faceDark: '#e9ad62', shadow: '#c9833e' },
  multicolor: { light: '#ffffff', base: '#f4f2ee', dark: '#e4e0da', outline: '#56575b', patch: '#717378', belly: '#fffefa', paws: '#fffefa', mark: '#55565a', faceLight: '#ffffff', faceDark: '#f2f0ec', shadow: '#56575b' },
};
const CAT_COLOR_CHOICES = [
  ['white', 'Белый', '#f7f8fa'], ['gray', 'Серый', '#aeb4bf'], ['black', 'Чёрный', '#343941'],
  ['orange', 'Рыжий', '#e5a153'], ['multicolor', 'Трёхцветный', 'linear-gradient(135deg, #303238 0 28%, #fff 28% 52%, #cf7a31 52% 76%, #85878c 76%)'],
];

function readPreference(key, fallback) {
  try { return window.localStorage.getItem(key) || fallback; } catch { return fallback; }
}

function Field({ label, unit, value, onChange, placeholder = '0' }) {
  return h('label', { className: 'field' },
    h('span', { className: 'field__label' }, label),
    h('span', { className: 'field__control' },
      h('input', {
        type: 'number', min: '0', step: 'any', inputMode: 'decimal',
        value, placeholder,
        onChange: (event) => onChange(event.target.value),
        onFocus: (event) => event.target.select(),
        onWheel: (event) => { if (document.activeElement === event.currentTarget) event.preventDefault(); },
      }),
      h('span', { className: 'field__unit' }, unit),
    ),
  );
}

function Summary({ rows, className = '' }) {
  return h('div', { className: `summary ${className}` }, rows.map(([label, value], index) =>
    h('div', { className: `summary__row${label.startsWith('Себестоимость') ? ' summary__row--cost' : ''}${label.startsWith('Цена продажи') ? ' summary__row--sale' : ''}${label.startsWith('Прибыль') ? ' summary__row--profit' : ''}`, key: `${label}-${index}` },
      h('span', null, label), h('strong', null, value),
    ),
  ));
}

function ProductCard({ title, eyebrow, fields, values, setValues, result, children, className = '' }) {
  return h('section', { className: `card product-card ${className}` },
    h('div', { className: 'card__heading' },
      h('div', null, h('p', { className: 'eyebrow' }, eyebrow), h('h2', null, title)),
      children,
    ),
    h('div', { className: 'field-grid' }, fields.map(([key, label, unit]) =>
      h(Field, {
        key, label, unit, value: values[key],
        onChange: (value) => setValues((current) => ({ ...current, [key]: value })),
      }),
    )),
    h('div', { className: 'price-fields' },
      h(Field, {
        label: 'Себестоимость', unit: '₽ / кг', value: values.cost,
        onChange: (value) => setValues((current) => ({ ...current, cost: value })),
      }),
      h(Field, {
        label: 'Цена продажи', unit: '₽ / кг', value: values.sell,
        onChange: (value) => setValues((current) => ({ ...current, sell: value })),
      }),
    ),
    h(Summary, { rows: result }),
  );
}

function Calculator() {
  const [material, setMaterial] = useState('ПВД');
  const [tapeType, setTapeType] = useState('Рукав');
  const [showCalculator, setShowCalculator] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [cardTheme, setCardTheme] = useState(() => readPreference('polymer-card-theme', 'light'));
  const [catColor, setCatColor] = useState(() => readPreference('polymer-cat-color', 'gray'));
  const [catVisible, setCatVisible] = useState(() => readPreference('polymer-cat-visible', 'true') !== 'false');
  const [winterMode, setWinterMode] = useState(() => readPreference('polymer-winter-mode', 'false') === 'true');
  const [inputs, setInputs] = useState({
    width: '', height: '', thickness: '', circulation: '', weight: '', cost: '', sell: '',
    tapeWidth: '', tapeThickness: '', tapeLength: '', tapeWeight: '', tapeCost: '', tapeSell: '',
  });
  const factor = material === 'ПВД' ? 0.92 : 0.95;
  const packageResult = useMemo(() => {
    const piece = (number(inputs.width) * factor * 2 * number(inputs.height)
      * (number(inputs.thickness) / 10000)) / 1000;
    const batch = piece * number(inputs.circulation);
    const count = piece > 0 ? number(inputs.weight) / piece : 0;
    const cost = number(inputs.cost) * piece;
    const sale = number(inputs.sell) * piece;
    return [
      ['Вес одного пакета', `${amount(piece * 1000)} г`],
      ['Вес тиража', `${amount(batch)} кг`],
      ['Пакетов из заданного веса', `${amount(count, 0)} шт.`],
      ['Себестоимость пакета', money(cost)],
      ['Цена продажи пакета', money(sale)],
      ['Прибыль с тиража', money((sale - cost) * number(inputs.circulation))],
    ];
  }, [inputs, factor]);
  const tapeResult = useMemo(() => {
    const format = tapeType === 'Рукав' ? 2 : 1;
    const piece = (number(inputs.tapeWidth) * factor * format * 100
      * (number(inputs.tapeThickness) / 10000)) / 1000;
    const batch = piece * number(inputs.tapeLength);
    const count = piece > 0 ? number(inputs.tapeWeight) / piece : 0;
    const cost = number(inputs.tapeCost) * piece;
    const sale = number(inputs.tapeSell) * piece;
    return [
      ['Вес одного метра', `${amount(piece * 1000)} г`],
      ['Вес тиража', `${amount(batch)} кг`],
      ['Метров из заданного веса', `${amount(count, 0)} м`],
      ['Себестоимость метра', money(cost)],
      ['Цена продажи метра', money(sale)],
      ['Прибыль с тиража', money((sale - cost) * number(inputs.tapeLength))],
    ];
  }, [inputs, factor, tapeType]);

  useEffect(() => {
    try {
      window.localStorage.setItem('polymer-card-theme', cardTheme);
      window.localStorage.setItem('polymer-cat-color', catColor);
      window.localStorage.setItem('polymer-cat-visible', String(catVisible));
      window.localStorage.setItem('polymer-winter-mode', String(winterMode));
    } catch { /* Preferences still work until the page is closed. */ }
  }, [cardTheme, catColor, catVisible, winterMode]);

  const setField = (key, value) => setInputs((current) => ({ ...current, [key]: value }));
  const fields = [
    ['width', 'Ширина', 'см'], ['height', 'Высота', 'см'],
    ['thickness', 'Толщина', 'мкм'], ['circulation', 'Тираж', 'шт'],
    ['weight', 'Вес материала', 'кг'],
  ];
  const tapeFields = [
    ['width', 'Ширина', 'см'], ['thickness', 'Толщина', 'мкм'],
    ['circulation', 'Длина тиража', 'м'], ['weight', 'Вес материала', 'кг'],
  ];

  return h('main', { className: `app-shell${cardTheme === 'dark' ? ' app-shell--cards-dark' : ''}` },
    h('header', { className: 'topbar' },
      h('a', { className: 'brand', href: '#top', 'aria-label': 'Полимер — калькулятор' },
        h('span', { className: 'brand__mark' }, 'П'),
        h('span', null, h('strong', null, 'ПОЛИМЕР'), h('small', null, 'производственный калькулятор')),
      ),
      h('div', { className: 'topbar__actions' },
        h('span', { className: 'status' }, h('i'), 'Расчёт в реальном времени'),
        h('button', {
          className: `icon-button customize-trigger${showCustomize ? ' is-active' : ''}`,
          type: 'button', onClick: () => { setShowCustomize(!showCustomize); setShowCalculator(false); },
          'aria-label': 'Настроить оформление', 'aria-expanded': showCustomize,
          'aria-controls': 'customize-panel', title: 'Настроить оформление',
        }, '⚙'),
        h('button', {
          className: `icon-button${showCalculator ? ' is-active' : ''}`,
          type: 'button', onClick: () => { setShowCalculator(!showCalculator); setShowCustomize(false); },
          'aria-label': 'Открыть калькулятор', title: 'Калькулятор',
        }, '±'),
      ),
    ),
    showCustomize && h(CustomizationPanel, {
      cardTheme, setCardTheme, catColor, setCatColor, catVisible, setCatVisible,
      winterMode, setWinterMode,
      onClose: () => setShowCustomize(false),
    }),
    h('div', { className: 'product-grid' },
      h('div', { className: 'section-label' }, h('span', null, '01'), h('h2', null, 'Параметры производства'), h('span', { className: 'section-label__line' })),
      h(ProductCard, { title: 'Пакеты', eyebrow: 'ИЗДЕЛИЕ · ПАКЕТ', fields, values: inputs, setValues: setInputs, result: packageResult }),
      h('section', { className: 'material-switch' },
        h('div', { className: 'hero__settings' },
          h('div', { className: 'setting' }, h('span', null, 'Материал'),
            h('div', { className: 'segmented', role: 'group', 'aria-label': 'Тип материала' },
              ['ПВД', 'ПНД'].map((item) => h('button', {
                key: item, type: 'button', className: material === item ? 'selected' : '',
                onClick: () => setMaterial(item),
              }, item)),
            ),
          ),
          h('p', { className: 'material-note' }, material === 'ПВД' ? 'Коэффициент материала · 0,92' : 'Коэффициент материала · 0,95'),
        ),
      ),
      h(ProductCard, { className: 'product-card--tape', title: 'Плёнка', eyebrow: `ИЗДЕЛИЕ · ${tapeType.toUpperCase()}`, fields: tapeFields, values: {
        width: inputs.tapeWidth, thickness: inputs.tapeThickness, circulation: inputs.tapeLength,
        weight: inputs.tapeWeight, cost: inputs.tapeCost, sell: inputs.tapeSell,
      }, setValues: (update) => setInputs((current) => {
        const values = update({ width: current.tapeWidth, thickness: current.tapeThickness,
          circulation: current.tapeLength, weight: current.tapeWeight,
          cost: current.tapeCost, sell: current.tapeSell });
        return { ...current, tapeWidth: values.width, tapeThickness: values.thickness,
          tapeLength: values.circulation, tapeWeight: values.weight,
          tapeCost: values.cost, tapeSell: values.sell };
      }), result: tapeResult,
      }, h('div', { className: 'mini-toggle', role: 'group', 'aria-label': 'Тип плёнки' },
        ['Рукав', 'Полотно'].map((item) => h('button', {
          key: item, type: 'button', className: tapeType === item ? 'selected' : '',
          onClick: () => setTapeType(item),
        }, item)),
      )),
    ),
    h('div', { className: 'section-label section-label--later' }, h('span', null, '02'), h('h2', null, 'Мин. партии ПУК'), h('span', { className: 'section-label__line' })),
    h('section', { className: 'card minimum-card' },
      h('div', { className: 'minimum-card__icon', 'aria-hidden': 'true' }, '↗'),
      h('div', { className: 'minimum-card__content' },
        h('div', { className: 'minimum-comparison' },
          h('div', { className: 'minimum-column-heads' }, h('strong', null, 'Майка'), h('strong', null, 'ВУР')),
          [
            ['Маленькие', [['24 + 12 × 40 см', '30 тыс. шт.'], ['28 + 14 × 50 см', '25 тыс. шт.']], [['20 × 30 см', '20 тыс. шт.'], ['25 × 35 см', '18 тыс. шт.']]],
            ['Средние', [['30 + 15 × 50 см', '20 тыс. шт.'], ['30 + 15 × 60 см', '15 тыс. шт.'], ['35 + 15 × 55 см', '15 тыс. шт.']], [['30 × 40 см', '10 тыс. шт.'], ['40 × 50 см', '7 тыс. шт.']]],
            ['Большие', [['38 + 16 × 60 см', '12 тыс. шт.'], ['40 + 20 × 60 см', '10 тыс. шт.'], ['40 + 20 × 70 см', '7 тыс. шт.']], [['60 × 50 см', '5 тыс. шт.'], ['70 × 60 см', '3 тыс. шт.'], ['80 × 60 см', '3 тыс. шт.']]],
          ].map(([title, shirtSizes, vurSizes]) => h('section', { className: 'minimum-group', key: title },
            h('h4', null, title),
            h('div', { className: 'minimum-pairs' }, Array.from({ length: Math.max(shirtSizes.length, vurSizes.length) }, (_, index) =>
              h('div', { className: 'minimum-pair-row', key: `${title}-${index}` },
                [shirtSizes[index], vurSizes[index]].map((entry, column) => entry
                  ? h('div', { className: 'minimum-pair-cell', key: column }, h('span', null, entry[0]), h('strong', null, entry[1]))
                  : h('div', { className: 'minimum-pair-cell minimum-pair-cell--empty', key: column, 'aria-hidden': 'true' }),
                ),
              ),
            )),
          )),
        ),
      ),
      h('p', { className: 'minimum-note' }, 'Расчёт идёт исходя из 150 кг веса партии. Для расчёта фасовки ориентируемся на этот вес.'),
    ),
    showCalculator && h(QuickCalculator, { onClose: () => setShowCalculator(false) }),
    h('footer', { className: 'footer' }, h('span', null, 'ПОЛИМЕР · РАСЧЁТ МАТЕРИАЛА'), h('span', null, 'Все значения обновляются автоматически')),
    catVisible && h(InteractiveCat, { coat: catColor }),
    winterMode && h(NewYearEffects),
  );
}

function NewYearEffects() {
  const flakes = useMemo(() => Array.from({ length: 52 }, (_, index) => {
    const duration = 9 + Math.random() * 13;
    return {
      id: index,
      style: {
        left: `${Math.random() * 100}%`,
        width: `${3 + Math.random() * 5}px`,
        height: `${3 + Math.random() * 5}px`,
        animationDuration: `${duration}s`,
        animationDelay: `${-Math.random() * duration}s`,
        '--snow-sway': `${Math.round(Math.random() * 90 - 45)}px`,
      },
    };
  }), []);
  const [snowbank, setSnowbank] = useState({ height: 0, sweeping: false, pass: 0 });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSnowbank((current) => {
        if (current.sweeping) return current;
        if (current.height >= 48) return { height: current.height, sweeping: true, pass: current.pass + 1 };
        return { ...current, height: Math.min(48, current.height + 2) };
      });
    }, 2500);
    return () => window.clearInterval(timer);
  }, []);

  const finishPlowing = () => setSnowbank((current) => ({ ...current, height: 0, sweeping: false }));
  return h('div', { className: 'winter-effects', 'aria-hidden': 'true', style: { '--snowbank-height': `${snowbank.height}px` } },
    h('div', { className: 'winter-effects__flakes' }, flakes.map(({ id, style }) => h('i', { className: 'winter-flake', key: id, style }))),
    h('div', { className: `winter-effects__snowbank${snowbank.sweeping ? ' is-being-plowed' : ''}` }),
    snowbank.sweeping && h('svg', {
      key: snowbank.pass, className: 'winter-tractor', viewBox: '0 0 100 62', onAnimationEnd: finishPlowing,
    },
      h('path', { d: 'M75 41h17l6 8H74z', fill: '#bcc8c5', stroke: '#52635d', strokeWidth: '2', strokeLinejoin: 'round' }),
      h('circle', { cx: '30', cy: '46', r: '14', fill: '#28332f', stroke: '#839087', strokeWidth: '2' }),
      h('circle', { cx: '30', cy: '46', r: '6', fill: '#c4d2c8' }),
      h('circle', { cx: '70', cy: '48', r: '9', fill: '#28332f', stroke: '#839087', strokeWidth: '2' }),
      h('circle', { cx: '70', cy: '48', r: '3.5', fill: '#c4d2c8' }),
      h('path', { d: 'M15 37h17l8 7h28l6-14h14v16H42l-8-4H15z', fill: '#76a64c', stroke: '#405b39', strokeWidth: '2', strokeLinejoin: 'round' }),
      h('path', { d: 'M39 30l5-19h20l12 19H61l-4-10H49l-3 10z', fill: '#81b454', stroke: '#405b39', strokeWidth: '2', strokeLinejoin: 'round' }),
      h('path', { d: 'M48 14h12l7 13H45z', fill: '#c9e2e8', stroke: '#536d68', strokeWidth: '1.5', strokeLinejoin: 'round' }),
      h('path', { d: 'M38 10h5V5h3v7h-8z', fill: '#596b61' }),
      h('path', { d: 'M75 39h18', stroke: '#d9e7ea', strokeWidth: '2', strokeLinecap: 'round' }),
    ),
  );
}

function CustomizationPanel({ cardTheme, setCardTheme, catColor, setCatColor, catVisible, setCatVisible, winterMode, setWinterMode, onClose }) {
  return h('section', { id: 'customize-panel', className: 'customize-panel', 'aria-label': 'Настройки оформления' },
    h('div', { className: 'customize-panel__heading' },
      h('div', null, h('span', { className: 'customize-panel__eyebrow' }, 'ВНЕШНИЙ ВИД'), h('h2', null, 'Настройки')),
      h('button', { type: 'button', onClick: onClose, 'aria-label': 'Закрыть настройки' }, '×'),
    ),
    h('div', { className: 'customize-group' },
      h('p', null, 'Карточки расчёта'),
      h('div', { className: 'customize-theme', role: 'group', 'aria-label': 'Тема карточек' },
        [['light', 'Светлая'], ['dark', 'Тёмная']].map(([value, label]) => h('button', {
          key: value, type: 'button', className: cardTheme === value ? 'selected' : '',
          'aria-pressed': cardTheme === value,
          onClick: () => setCardTheme(value),
        }, label)),
      ),
    ),
    h('div', { className: 'customize-group' },
      h('p', null, 'Новогодняя тема'),
      h('label', { className: 'customize-toggle' },
        h('span', null, winterMode ? 'Снегопад включён' : 'Снегопад, сугробы и трактор'),
        h('input', {
          type: 'checkbox', checked: winterMode,
          onChange: (event) => setWinterMode(event.target.checked),
          'aria-label': 'Включить новогоднюю тему со снегопадом и трактором',
        }),
      ),
    ),
    h('div', { className: 'customize-group' },
      h('p', null, 'Интерактивный кот'),
      h('label', { className: 'customize-toggle' },
        h('span', null, catVisible ? 'Показывать кота' : 'Кот скрыт'),
        h('input', {
          type: 'checkbox', checked: catVisible,
          onChange: (event) => setCatVisible(event.target.checked),
          'aria-label': 'Показывать интерактивного кота',
        }),
      ),
    ),
    h('div', { className: 'customize-group' },
      h('p', null, 'Цвет кота'),
      h('div', { className: 'customize-colors', role: 'group', 'aria-label': 'Расцветка кота' },
        CAT_COLOR_CHOICES.map(([value, label, swatch]) => h('button', {
          key: value, type: 'button', className: `customize-color${catColor === value ? ' selected' : ''}`,
          'aria-pressed': catColor === value, onClick: () => setCatColor(value),
        },
          h('span', { className: 'customize-color__swatch', style: { background: swatch }, 'aria-hidden': 'true' }),
          h('span', null, label),
        )),
      ),
    ),
  );
}

function InteractiveCat({ coat = 'gray' }) {
  const palette = CAT_PALETTES[coat] || CAT_PALETTES.gray;
  const [position, setPosition] = useState(() => ({
    x: Math.max(12, window.innerWidth - 90),
    y: Math.max(0, window.innerHeight - 85),
  }));
  const [mood, setMood] = useState('idle');
  const [direction, setDirection] = useState('left');
  const [hearts, setHearts] = useState(false);
  const [meowText, setMeowText] = useState(false);
  const [visible, setVisible] = useState(true);
  const dragging = useRef(false);
  const moved = useRef(false);
  const pointerStart = useRef({ x: 0, y: 0 });
  const dragOffset = useRef({ x: 0, y: 0 });
  const moodRef = useRef('idle');
  const physics = useRef({ x: Math.max(12, window.innerWidth - 90), y: Math.max(0, window.innerHeight - 85), vx: 0, vy: 0, target: null, jump: null, zoneId: null, nextMove: 900, awakeUntil: performance.now() + 12000, sleepUntil: 0 });
  const sleepTimer = useRef(null);
  const petTimer = useRef(null);
  const meowTimer = useRef(null);

  useEffect(() => {
    let frame = 0;
    let previousTime = 0;
    let lastPaint = 0;
    let lastZoneRead = 0;
    let zones = [];
    const tick = (time) => {
      frame = window.requestAnimationFrame(tick);
      if (!previousTime) previousTime = time;
      const dt = Math.min((time - previousTime) / 1000, 0.04);
      previousTime = time;
      const body = physics.current;
      if (dragging.current) {
        body.vx = 0; body.vy = 0; body.target = null; body.jump = null;
        return;
      }
      if (time - lastZoneRead > 120) {
        zones = Array.from(document.querySelectorAll('.product-card, .material-switch, .minimum-card'))
          .map((element) => {
            const anchor = element.classList.contains('material-switch')
              ? element.querySelector('.hero__settings') || element : element;
            const rect = anchor.getBoundingClientRect();
            const id = element.classList.contains('material-switch') ? 'material'
              : element.classList.contains('product-card--tape') ? 'tape'
                : element.classList.contains('minimum-card') ? 'minimum' : 'package';
            return {
              id, rect,
              left: rect.left + 8,
              right: Math.max(rect.left + 8, rect.right - 80),
              y: rect.top - 70,
            };
          })
          .filter((zone) => zone.rect.bottom > 30 && zone.rect.top < window.innerHeight - 24)
          .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
        lastZoneRead = time;
      }
      if (!zones.length) {
        setVisible(false);
        body.target = null; body.jump = null; body.zoneId = null;
        body.vx = 0; body.vy = 0;
        return;
      }
      setVisible(true);
      if (body.jump) {
        const jump = body.jump;
        const progress = Math.min(1, (time - jump.startedAt) / jump.duration);
        const eased = progress * progress * (3 - 2 * progress);
        body.x = jump.startX + (jump.endX - jump.startX) * eased;
        body.y = jump.startY + (jump.endY - jump.startY) * eased - Math.sin(Math.PI * progress) * jump.height;
        if (progress >= 1) {
          body.x = jump.endX; body.y = jump.endY;
          body.zoneId = jump.zoneId; body.jump = null;
          body.nextMove = time + 1600 + Math.random() * 2200;
          moodRef.current = 'idle'; setMood('idle');
        }
        if (time - lastPaint > 32 || progress >= 1) {
          setPosition({ x: body.x, y: body.y }); lastPaint = time;
        }
        return;
      }
      let currentZone = zones.find((zone) => zone.id === body.zoneId);
      if (!currentZone) {
        currentZone = zones.reduce((closest, zone) =>
          Math.abs(zone.y - body.y) < Math.abs(closest.y - body.y) ? zone : closest, zones[0]);
        const startX = Math.max(currentZone.left, Math.min(currentZone.right, body.x));
        body.jump = {
          startX: body.x, startY: body.y, endX: startX, endY: currentZone.y,
          zoneId: currentZone.id, startedAt: time, duration: 720, height: 72,
        };
        moodRef.current = 'jump'; setMood('jump');
        return;
      }
      const previousX = body.x;
      const previousY = body.y;
      body.x = Math.max(currentZone.left, Math.min(currentZone.right, body.x));
      body.y = currentZone.y;
      if (body.target) {
        body.target.x = Math.max(currentZone.left, Math.min(currentZone.right, body.target.x));
        body.target.y = currentZone.y;
      }
      if (moodRef.current === 'pet') {
        body.vx = 0; body.vy = 0; body.target = null;
        if (Math.abs(body.x - previousX) > 1 || Math.abs(body.y - previousY) > 1) {
          setPosition({ x: body.x, y: body.y }); lastPaint = time;
        }
        return;
      }
      // Keep sleep and awake stretches long and even, so the cat rests for about 40 seconds.
      if (body.sleepUntil && time >= body.sleepUntil) {
        body.sleepUntil = 0;
        body.awakeUntil = time + 40000;
        moodRef.current = 'idle'; setMood('idle');
      }
      if (body.sleepUntil) {
        body.vx = 0; body.vy = 0; body.target = null;
        if (Math.abs(body.x - previousX) > 1 || Math.abs(body.y - previousY) > 1) {
          setPosition({ x: body.x, y: body.y }); lastPaint = time;
        }
        return;
      }
      if (!body.awakeUntil) body.awakeUntil = time + 40000;
      if (time >= body.awakeUntil && !body.jump) {
        body.awakeUntil = 0;
        body.sleepUntil = time + 40000;
        body.vx = 0; body.vy = 0; body.target = null;
        moodRef.current = 'sleep'; setMood('sleep');
        setPosition({ x: body.x, y: body.y }); lastPaint = time;
        return;
      }
      if (!body.target && (Math.abs(body.x - previousX) > 1 || Math.abs(body.y - previousY) > 1)) {
        setPosition({ x: body.x, y: body.y }); lastPaint = time;
      }
      if (!body.target && time >= body.nextMove) {
        const otherZones = zones.filter((zone) => zone.id !== currentZone.id);
        const nextZone = otherZones.length && Math.random() < 0.08
          ? otherZones[Math.floor(Math.random() * otherZones.length)] : currentZone;
        const nextX = nextZone.left + Math.random() * Math.max(0, nextZone.right - nextZone.left);
        if (nextZone.id !== currentZone.id) {
          body.vx = 0; body.vy = 0; body.target = null;
          body.jump = {
            startX: body.x, startY: currentZone.y, endX: nextX, endY: nextZone.y,
            zoneId: nextZone.id, startedAt: time,
            duration: Math.max(680, Math.min(1300, 620 + Math.abs(nextX - body.x) * 0.35)),
            height: 70 + Math.min(36, Math.abs(nextZone.y - currentZone.y) * 0.25),
          };
          const nextDirection = nextX < body.x ? 'left' : 'right';
          body.direction = nextDirection; setDirection(nextDirection);
          moodRef.current = 'jump'; setMood('jump');
          return;
        }
        body.target = { x: nextX, y: currentZone.y, zoneId: currentZone.id };
        moodRef.current = 'walk'; setMood('walk');
      }
      if (body.target) {
        const dx = body.target.x - body.x;
        const dy = body.target.y - body.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 7 && Math.hypot(body.vx, body.vy) < 14) {
          body.x = body.target.x; body.y = body.target.y; body.zoneId = body.target.zoneId;
          body.vx = 0; body.vy = 0; body.target = null;
          body.nextMove = time + 700 + Math.random() * 1300;
          moodRef.current = 'idle'; setMood('idle');
        } else {
          const speed = Math.min(54, Math.sqrt(2 * 62 * distance));
          const desiredX = (dx / Math.max(distance, 1)) * speed;
          const desiredY = (dy / Math.max(distance, 1)) * speed;
          let ax = (desiredX - body.vx) * 2.4;
          let ay = (desiredY - body.vy) * 2.4;
          const acceleration = Math.hypot(ax, ay);
          if (acceleration > 92) { ax *= 92 / acceleration; ay *= 92 / acceleration; }
          body.vx += ax * dt; body.vy += ay * dt;
          body.x = Math.max(currentZone.left, Math.min(currentZone.right, body.x + body.vx * dt));
          body.y = currentZone.y;
          const nextDirection = body.vx < -3 ? 'left' : body.vx > 3 ? 'right' : null;
          if (nextDirection && nextDirection !== body.direction) {
            body.direction = nextDirection; setDirection(nextDirection);
          }
        }
        if (time - lastPaint > 32) {
          setPosition({ x: body.x, y: body.y });
          lastPaint = time;
        }
      }
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(sleepTimer.current);
      window.clearTimeout(petTimer.current);
      window.clearTimeout(meowTimer.current);
    };
  }, []);

  const onPointerDown = (event) => {
    event.preventDefault();
    dragging.current = true;
    moved.current = false;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    dragOffset.current = { x: event.clientX - position.x, y: event.clientY - position.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    physics.current.vx = 0; physics.current.vy = 0; physics.current.target = null; physics.current.jump = null;
    physics.current.sleepUntil = 0;
    physics.current.awakeUntil = performance.now() + 40000;
    moodRef.current = 'drag';
    setMood('drag');
  };
  const onPointerMove = (event) => {
    if (!dragging.current) return;
    if (Math.hypot(event.clientX - pointerStart.current.x, event.clientY - pointerStart.current.y) > 4) moved.current = true;
    const nextPosition = {
      x: Math.max(0, Math.min(window.innerWidth - 72, event.clientX - dragOffset.current.x)),
          y: Math.max(0, Math.min(window.innerHeight - 77, event.clientY - dragOffset.current.y)),
    };
    physics.current.x = nextPosition.x; physics.current.y = nextPosition.y;
    setPosition(nextPosition);
  };
  const onPointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (moved.current) {
      const dropZones = Array.from(document.querySelectorAll('.product-card, .material-switch, .minimum-card'))
        .map((element) => {
          const anchor = element.classList.contains('material-switch')
            ? element.querySelector('.hero__settings') || element : element;
          const rect = anchor.getBoundingClientRect();
          const id = element.classList.contains('material-switch') ? 'material'
            : element.classList.contains('product-card--tape') ? 'tape'
              : element.classList.contains('minimum-card') ? 'minimum' : 'package';
          return {
            id, rect,
            left: rect.left + 8,
            right: Math.max(rect.left + 8, rect.right - 80),
            y: rect.top - 70,
          };
        })
        .filter((zone) => zone.rect.bottom > 30 && zone.rect.top < window.innerHeight - 24);
      if (dropZones.length) {
        const zone = dropZones.reduce((nearest, item) =>
          Math.abs(item.y - physics.current.y) < Math.abs(nearest.y - physics.current.y) ? item : nearest, dropZones[0]);
        const endX = Math.max(zone.left, Math.min(zone.right, physics.current.x));
        physics.current.jump = {
          startX: physics.current.x, startY: physics.current.y, endX, endY: zone.y,
          zoneId: zone.id, startedAt: performance.now(), duration: 620, height: 58,
        };
        physics.current.target = null;
        const nextDirection = endX < physics.current.x ? 'left' : 'right';
        physics.current.direction = nextDirection; setDirection(nextDirection);
        moodRef.current = 'jump'; setMood('jump');
        return;
      }
      physics.current.zoneId = null;
    }
    physics.current.nextMove = performance.now() + 1800;
    moodRef.current = 'idle';
    setMood('idle');
  };
  const pet = (event) => {
    event.preventDefault();
    physics.current.jump = null; physics.current.target = null;
    physics.current.sleepUntil = 0;
    physics.current.awakeUntil = performance.now() + 40000;
    moodRef.current = 'pet';
    setMood('pet');
    setHearts(true);
    window.clearTimeout(petTimer.current);
    petTimer.current = window.setTimeout(() => {
      setHearts(false);
      if (moodRef.current === 'pet') { moodRef.current = 'walk'; setMood('walk'); }
    }, 1700);
  };
  const meow = () => {
    if (moved.current) { moved.current = false; return; }
    moodRef.current = 'meow';
    setMood('meow');
    setMeowText(true);
    window.clearTimeout(meowTimer.current);
    meowTimer.current = window.setTimeout(() => {
      setMeowText(false);
      if (moodRef.current === 'meow') { moodRef.current = 'idle'; setMood('idle'); }
    }, 1000);
  };

  return h('div', {
    className: `cat-companion cat-companion--${mood} cat-companion--${direction} cat-companion--coat-${coat}`,
    style: {
      left: `${position.x}px`, top: `${position.y}px`, visibility: visible ? 'visible' : 'hidden',
      '--cat-fur-light': palette.light, '--cat-fur-base': palette.base, '--cat-fur-dark': palette.dark,
      '--cat-outline': palette.outline, '--cat-patch': palette.patch, '--cat-belly': palette.belly,
      '--cat-paws': palette.paws, '--cat-mark': palette.mark, '--cat-shadow': palette.shadow,
      '--cat-face-light': palette.faceLight, '--cat-face-dark': palette.faceDark,
    },
    role: 'button', tabIndex: 0, 'aria-label': `${CAT_COLOR_CHOICES.find(([value]) => value === coat)?.[1] || 'Серый'} котик. Нажмите, чтобы услышать мяу. Перетащите или нажмите дважды, чтобы погладить.`,
    title: 'Перетащите меня · дважды нажмите, чтобы погладить',
    onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClick: meow, onDoubleClick: pet,
    onKeyDown: (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); meow(); } },
  },
    h('svg', { className: 'cat-companion__art', viewBox: '0 0 112 120', 'aria-hidden': 'true' },
      h('g', { className: 'cat-companion__pose cat-companion__pose--front cat-companion__body' },
        h('defs', null,
          h('linearGradient', { id: 'cat-fur', x1: '0', y1: '0', x2: '0.8', y2: '1' },
            h('stop', { offset: '0%', stopColor: 'var(--cat-fur-light)' }), h('stop', { offset: '100%', stopColor: 'var(--cat-fur-dark)' })),
          h('linearGradient', { id: 'cat-face', x1: '0', y1: '0', x2: '1', y2: '1' },
            h('stop', { offset: '0%', stopColor: 'var(--cat-face-light)' }), h('stop', { offset: '100%', stopColor: 'var(--cat-face-dark)' })),
        ),
        h('g', { className: 'cat-companion__tail cat-companion__tail--front' },
          h('path', { d: 'M39 99 C22 116 10 106 17 95 C22 88 32 91 29 98 C27 103 33 105 40 97', fill: 'none', stroke: 'var(--cat-shadow)', strokeWidth: '10', strokeLinecap: 'round', strokeLinejoin: 'round' }),
          coat === 'multicolor' && h('path', { d: 'M33 105 C25 111 19 107 19 102', fill: 'none', stroke: '#c97832', strokeWidth: '4', strokeLinecap: 'round' }),
        ),
        h('ellipse', { cx: '56', cy: '84', rx: '27', ry: '30', fill: 'url(#cat-fur)', stroke: 'var(--cat-outline)', strokeWidth: '1.8' }),
        coat === 'multicolor' && h('g', null,
          h('path', { d: 'M61 58 C70 55 79 60 80 68 C81 75 75 79 69 75 C64 71 62 64 61 58Z', fill: '#292b2f' }),
          h('path', { d: 'M35 67 C39 61 46 62 49 67 C48 72 43 75 37 74Z', fill: '#85878c' }),
          h('path', { d: 'M73 80 C81 78 84 85 80 91 C76 96 70 95 67 90Z', fill: '#cf7a31' }),
        ),
        h('ellipse', { cx: '41', cy: '98', rx: '15', ry: '13', fill: 'var(--cat-patch)', stroke: 'var(--cat-outline)', strokeWidth: '1.4' }),
        h('ellipse', { cx: '71', cy: '98', rx: '15', ry: '13', fill: 'var(--cat-patch)', stroke: 'var(--cat-outline)', strokeWidth: '1.4' }),
        h('ellipse', { cx: '56', cy: '85', rx: '12', ry: '22', fill: 'var(--cat-belly)', stroke: 'var(--cat-mark)', strokeWidth: '1', opacity: '.98' }),
        h('path', { d: 'M43 62 C35 72 38 88 48 96 M69 62 C77 72 74 88 64 96', fill: 'none', stroke: 'var(--cat-shadow)', strokeWidth: '6', strokeLinecap: 'round' }),
        h('path', { d: 'M47 66 Q56 72 65 66', fill: 'none', stroke: 'var(--cat-mark)', strokeWidth: '2', strokeLinecap: 'round', opacity: '.7' }),
        h('ellipse', { cx: '45', cy: '108', rx: '10', ry: '5.5', fill: 'var(--cat-paws)', stroke: 'var(--cat-shadow)', strokeWidth: '1' }),
        h('ellipse', { cx: '67', cy: '108', rx: '10', ry: '5.5', fill: 'var(--cat-paws)', stroke: 'var(--cat-shadow)', strokeWidth: '1' }),
        h('path', { d: 'M41 107 v2 M46 107 v2 M63 107 v2 M68 107 v2', stroke: 'var(--cat-mark)', strokeWidth: '1', strokeLinecap: 'round' }),
        h('circle', { cx: '77', cy: '94', r: '2.2', fill: '#d8c86b' }),
        h('path', { d: 'M30 33 L34 9 L51 25 M61 25 L78 9 L82 34', fill: 'url(#cat-fur)', stroke: 'var(--cat-outline)', strokeWidth: '2.5', strokeLinejoin: 'round' }),
        h('path', { d: 'M36 25 L37 15 L46 27 M66 27 L75 15 L76 25', fill: '#d7aabb', opacity: '.95' }),
        h('circle', { cx: '56', cy: '40', r: '27', fill: 'url(#cat-face)', stroke: 'var(--cat-outline)', strokeWidth: '2' }),
        coat === 'multicolor' && h('g', null,
          h('path', { d: 'M30 37 C29 25 36 16 48 14 L52 25 C44 27 39 33 38 41Z', fill: '#292b2f' }),
          h('path', { d: 'M63 15 C74 17 81 26 82 37 L73 35 C71 27 67 22 62 21Z', fill: '#cf7a31' }),
          h('path', { d: 'M74 42 C80 42 82 47 78 51 C74 54 70 51 70 47Z', fill: '#85878c' }),
        ),
        h('path', { d: 'M43 20 Q48 26 53 22 M59 22 Q64 26 69 20', fill: 'none', stroke: 'var(--cat-mark)', strokeWidth: '3', strokeLinecap: 'round' }),
        mood === 'sleep'
          ? h('path', { d: 'M41 41 q5 6 10 0 M61 41 q5 6 10 0', fill: 'none', stroke: '#514479', strokeWidth: '2.5', strokeLinecap: 'round' })
          : mood === 'meow'
            ? h('g', { fill: '#454354' },
              h('path', { d: 'M46 31 l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z' }),
              h('path', { d: 'M66 31 l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z' }),
              h('circle', { cx: '47', cy: '38', r: '1.2', fill: '#fff' }),
              h('circle', { cx: '67', cy: '38', r: '1.2', fill: '#fff' }),
            )
          : h('g', null,
            h('ellipse', { cx: '46', cy: '39', rx: '5.2', ry: '7', fill: '#3e3564' }),
            h('ellipse', { cx: '66', cy: '39', rx: '5.2', ry: '7', fill: '#3e3564' }),
            h('ellipse', { cx: '47.5', cy: '37', rx: '1.8', ry: '2.4', fill: '#fffaff' }),
            h('ellipse', { cx: '67.5', cy: '37', rx: '1.8', ry: '2.4', fill: '#fffaff' }),
          ),
        h('ellipse', { cx: '44', cy: '48', rx: '5.5', ry: '2.8', fill: '#e3a9b8', opacity: '.58' }),
        h('ellipse', { cx: '68', cy: '48', rx: '5.5', ry: '2.8', fill: '#e3a9b8', opacity: '.58' }),
        h('ellipse', { cx: '56', cy: '48', rx: '8', ry: '5.5', fill: 'var(--cat-belly)' }),
        h('ellipse', { cx: '56', cy: '49', rx: '2.4', ry: '1.6', fill: '#df9bac' }),
        mood === 'meow'
          ? h('g', null,
            h('path', { d: 'M53 46 l6 0 -3 4 z', fill: '#5a4a5d' }),
            h('ellipse', { cx: '56', cy: '55', rx: '4.4', ry: '5.5', fill: '#594456' }),
            h('ellipse', { cx: '56', cy: '58', rx: '2.4', ry: '1.8', fill: '#ee8d9f' }),
          )
          : h('path', { d: 'M53 46 l6 0 -3 4 z M56 50 q-4 5-7 1 M56 50 q4 5 7 1', fill: '#5e5365', stroke: '#5e5365', strokeWidth: '1.5', strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M48 51 L37 49 M48 54 L36 55 M64 51 L75 49 M64 54 L76 55', fill: 'none', stroke: '#e0e1e7', strokeWidth: '1.2', strokeLinecap: 'round' }),
      ),
      h('g', { className: 'cat-companion__pose cat-companion__pose--side cat-companion__body' },
        h('g', { className: 'cat-companion__tail cat-companion__tail--side' },
          h('path', { d: 'M20 78 C16 77 14 74 14 69 L13 15 C13 10 16 7 20 7 C24 7 27 10 27 15 L26 68 C26 73 29 75 34 76 Z', fill: 'var(--cat-fur-base)', stroke: 'var(--cat-outline)', strokeWidth: '1.8', strokeLinejoin: 'round' }),
          coat === 'multicolor' && h('g', null,
            h('path', { d: 'M14 24 L26 24 L26 39 L14 39Z', fill: '#292b2f' }),
            h('path', { d: 'M14 47 L26 47 L26 60 L14 60Z', fill: '#cf7a31' }),
          ),
        ),
        h('g', { className: 'cat-companion__paw cat-companion__paw--rear-far' },
          h('path', { d: 'M48 77 C47 86 48 95 51 102', fill: 'none', stroke: 'var(--cat-shadow)', strokeWidth: '6', strokeLinecap: 'round' }),
          h('ellipse', { cx: '52', cy: '105', rx: '6.5', ry: '3.7', fill: 'var(--cat-paws)', stroke: 'var(--cat-outline)', strokeWidth: '1' }),
        ),
        h('g', { className: 'cat-companion__paw cat-companion__paw--rear-near' },
          h('path', { d: 'M31 77 C28 86 28 96 32 102', fill: 'none', stroke: 'var(--cat-outline)', strokeWidth: '7', strokeLinecap: 'round' }),
          h('ellipse', { cx: '33', cy: '105', rx: '7', ry: '4', fill: 'var(--cat-paws)', stroke: 'var(--cat-outline)', strokeWidth: '1' }),
        ),
        h('path', { d: 'M12 80 C9 73 11 65 19 60 C28 54 43 53 60 55 C70 51 79 53 85 57 C91 61 93 69 90 77 C88 87 78 94 66 97 C52 101 34 99 27 93 C18 89 10 84 12 80 Z', fill: 'url(#cat-fur)', stroke: 'var(--cat-outline)', strokeWidth: '1.8', strokeLinejoin: 'round' }),
        coat === 'multicolor' && h('g', null,
          h('path', { d: 'M37 57 C47 53 59 55 64 59 C60 65 53 68 45 67 C40 65 38 61 37 57Z', fill: '#292b2f' }),
          h('path', { d: 'M16 68 C21 62 30 60 37 63 C38 69 33 75 23 78 L14 79Z', fill: '#cf7a31' }),
          h('path', { d: 'M48 72 C54 68 62 70 64 76 C62 81 56 83 50 80Z', fill: '#85878c' }),
        ),
        h('ellipse', { cx: '64', cy: '76', rx: '10', ry: '14', fill: 'var(--cat-belly)', stroke: 'var(--cat-mark)', strokeWidth: '1' }),
        h('path', { d: 'M27 64 Q33 69 39 64 M33 71 Q39 75 45 70', fill: 'none', stroke: 'var(--cat-mark)', strokeWidth: '1.8', strokeLinecap: 'round', opacity: '.8' }),
        h('g', { className: 'cat-companion__paw cat-companion__paw--front-far' },
          h('path', { d: 'M73 77 C75 86 76 95 79 101', fill: 'none', stroke: 'var(--cat-shadow)', strokeWidth: '6', strokeLinecap: 'round' }),
          h('ellipse', { cx: '80', cy: '104', rx: '6.5', ry: '3.7', fill: 'var(--cat-paws)', stroke: 'var(--cat-outline)', strokeWidth: '1' }),
        ),
        h('g', { className: 'cat-companion__paw cat-companion__paw--front-near' },
          h('path', { d: 'M84 76 C87 85 88 95 91 101', fill: 'none', stroke: 'var(--cat-outline)', strokeWidth: '7', strokeLinecap: 'round' }),
          h('ellipse', { cx: '92', cy: '104', rx: '7', ry: '4', fill: 'var(--cat-paws)', stroke: 'var(--cat-outline)', strokeWidth: '1' }),
        ),
        h('path', { d: 'M62 43 C63 34 63 21 68 16 Q70 14 72 18 L81 34 M78 34 L91 17 Q93 15 95 19 C99 28 99 37 98 45', fill: 'url(#cat-fur)', stroke: 'var(--cat-outline)', strokeWidth: '1.8', strokeLinejoin: 'round' }),
        h('path', { d: 'M68 29 Q69 22 71 21 L77 33 M83 32 L92 21 Q94 28 94 34', fill: '#d7aabb', opacity: '.95' }),
        h('circle', { cx: '80', cy: '46', r: '21', fill: 'url(#cat-face)', stroke: 'var(--cat-outline)', strokeWidth: '1.8' }),
        coat === 'multicolor' && h('g', null,
          h('path', { d: 'M61 43 C60 31 68 24 78 25 L80 35 C73 35 69 39 68 45Z', fill: '#292b2f' }),
          h('path', { d: 'M85 26 C95 28 101 36 101 45 L93 43 C92 36 89 32 84 31Z', fill: '#cf7a31' }),
        ),
        mood === 'sleep'
          ? h('path', { d: 'M83 44 Q87 49 91 44', fill: 'none', stroke: '#514d58', strokeWidth: '2', strokeLinecap: 'round' })
          : h('g', null,
            h('ellipse', { cx: '86', cy: '43', rx: '3.2', ry: '5', fill: '#403b51' }),
            h('circle', { cx: '87', cy: '41', r: '1.2', fill: '#fff' }),
          ),
        h('ellipse', { cx: '98', cy: '54', rx: '9', ry: '6.5', fill: 'var(--cat-belly)' }),
        h('ellipse', { cx: '105', cy: '54', rx: '2', ry: '1.5', fill: '#df9bac' }),
        h('path', { d: 'M104 56 Q102 60 99 58 M104 58 L111 57 M104 60 L111 62 M103 55 L111 54', fill: 'none', stroke: 'var(--cat-mark)', strokeWidth: '1', strokeLinecap: 'round' }),
      ),
      h('g', { className: 'cat-companion__pose cat-companion__pose--sleep cat-companion__body' },
        h('path', { d: 'M42 83 C44 70 56 62 72 61 C89 60 103 69 105 82 C107 94 97 103 81 105 C64 108 47 101 42 91 Z', fill: 'var(--cat-fur-base)', stroke: 'var(--cat-outline)', strokeWidth: '1.8', strokeLinejoin: 'round' }),
        coat === 'multicolor' && h('g', null,
          h('path', { d: 'M55 65 C64 60 74 62 77 68 C75 75 65 80 57 77Z', fill: '#292b2f' }),
          h('path', { d: 'M82 69 C94 68 101 74 102 83 C97 89 89 89 82 83Z', fill: '#cf7a31' }),
          h('path', { d: 'M59 88 C68 84 75 87 76 94 C70 100 61 99 55 95Z', fill: '#85878c' }),
        ),
        h('path', { d: 'M56 68 C63 77 63 89 56 99 M69 64 C77 75 77 91 69 103 M83 65 C91 75 92 88 86 100', fill: 'none', stroke: 'var(--cat-mark)', strokeWidth: '2.4', strokeLinecap: 'round', opacity: '.82' }),
        h('path', { d: 'M39 87 C43 91 48 94 54 95', fill: 'none', stroke: 'var(--cat-belly)', strokeWidth: '8', strokeLinecap: 'round' }),
        h('ellipse', { cx: '49', cy: '98', rx: '8', ry: '4.5', fill: 'var(--cat-paws)', stroke: 'var(--cat-outline)', strokeWidth: '1' }),
        h('ellipse', { cx: '59', cy: '99', rx: '8', ry: '4.5', fill: 'var(--cat-paws)', stroke: 'var(--cat-outline)', strokeWidth: '1' }),
        h('path', { d: 'M13 68 L14 51 Q15 48 17 51 L29 66 M31 65 L42 52 Q44 50 46 53 L48 72', fill: 'var(--cat-fur-base)', stroke: 'var(--cat-outline)', strokeWidth: '2', strokeLinejoin: 'round' }),
        h('path', { d: 'M17 63 L16 55 L23 66 M35 64 L42 56 L43 67', fill: '#d7aabb' }),
        h('circle', { cx: '29', cy: '78', r: '21', fill: 'var(--cat-face-light)', stroke: 'var(--cat-outline)', strokeWidth: '1.8' }),
        coat === 'multicolor' && h('g', null,
          h('path', { d: 'M9 78 C8 66 16 59 26 58 L28 68 C21 68 17 73 17 80Z', fill: '#292b2f' }),
          h('path', { d: 'M31 59 C41 61 48 69 48 78 L40 76 C39 69 35 65 30 64Z', fill: '#cf7a31' }),
        ),
        h('ellipse', { cx: '14', cy: '83', rx: '9', ry: '6.5', fill: 'var(--cat-belly)' }),
        h('path', { d: 'M22 75 Q26 79 30 75', fill: 'none', stroke: '#514d58', strokeWidth: '2', strokeLinecap: 'round' }),
        h('ellipse', { cx: '7', cy: '80', rx: '2', ry: '1.5', fill: '#df9bac' }),
        h('path', { d: 'M8 83 Q11 87 15 84 M8 84 L1 82 M9 86 L2 88', fill: 'none', stroke: 'var(--cat-outline)', strokeWidth: '1', strokeLinecap: 'round' }),
      ),
    ),
    mood === 'sleep' && h('span', { className: 'cat-companion__zzz', 'aria-hidden': 'true' }, 'z z'),
    hearts && h('span', { className: 'cat-companion__heart', 'aria-hidden': 'true' }, '♥'),
    meowText && h('span', { className: 'cat-companion__meow', 'aria-hidden': 'true' }, 'мяу!'),
  );
}

function QuickCalculator({ onClose }) {
  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState(null);
  const [operator, setOperator] = useState(null);
  const [replace, setReplace] = useState(false);
  const press = (key) => {
    if (/^\d$/.test(key)) {
      setDisplay((current) => (replace || current === '0' ? key : current + key));
      setReplace(false);
    } else if (key === 'AC') {
      setDisplay('0'); setStored(null); setOperator(null); setReplace(false);
    } else if (key === 'CE') {
      setDisplay((current) => current.length > 1 ? current.slice(0, -1) : '0');
    } else if (key === '=') {
      if (operator && stored !== null) {
        const a = Number(stored); const b = Number(display.replace(',', '.'));
        const result = operator === '+' ? a + b : operator === '−' ? a - b : operator === '×' ? a * b : operator === '%' ? (b ? a % b : 0) : b ? a / b : 0;
        setDisplay(String(Number(result.toFixed(8)))); setStored(null); setOperator(null); setReplace(true);
      }
    } else if (key === ',') {
      if (replace) { setDisplay('0,'); setReplace(false); }
      else if (!display.includes(',')) setDisplay(`${display},`);
    } else {
      setStored(display.replace(',', '.')); setOperator(key); setReplace(true);
    }
  };
  const keys = ['AC', 'CE', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', ',', '='];
  return h('aside', { className: 'quick-calc', 'aria-label': 'Калькулятор' },
    h('div', { className: 'quick-calc__head' }, h('span', null, 'БЫСТРЫЙ РАСЧЁТ'), h('button', { type: 'button', onClick: onClose, 'aria-label': 'Закрыть' }, '×')),
    h('output', { className: 'quick-calc__display' }, display),
    h('div', { className: 'quick-calc__keys' }, keys.map((key) => h('button', {
      key, type: 'button', className: key === '=' ? 'key key--accent' : ['÷', '×', '−', '+'].includes(key) ? 'key key--operator' : 'key',
      onClick: () => press(key === '÷' ? '/' : key),
    }, key))),
  );
}

const root = document.getElementById('app');
if (root && window.React && window.ReactDOM) createRoot(root).render(h(Calculator));
