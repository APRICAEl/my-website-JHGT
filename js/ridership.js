(() => {
  const chart = document.querySelector('#ridership');
  // 年度客流变化.xlsx · Sheet1 · 全线客流（万人次）
  // 2020 is a provisional linear interpolation between 2019 and 2021.
  const values = [
    2445.2, 6553, 8389.8, 10588.2, 13000, 15050.97, 17715.35, 19197.06,
    21500, 18250, 15000, 8900, 22600, 23600, 23800
  ];
  // Illustrative conventional-rail estimates, rounded from assumed daily
  // train pairs, 900 seats per train, and 75% occupancy across 365 days.
  const preOpening = [
    { year: 1980, label: '1980年代', value: 1500 },
    { year: 2004, label: '2004 年', value: 2200 },
    { year: 2007, label: '2007 年', value: 3000 },
    { year: 2010, label: '2011 年前', value: 3450 }
  ];
  const entries = [
    ...preOpening,
    ...values.map((value, index) => ({ year: 2011 + index, label: (2011 + index) + ' 年', value }))
  ];
  const wave = chart.querySelector('.ridership-wave');
  const readout = chart.querySelector('.ridership-value');
  const yearLabel = chart.querySelector('.ridership-year');
  const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const peak = Math.max(...values);
  let active;

  wave.style.gridTemplateColumns = 'repeat(' + entries.length + ', minmax(0, 1fr))';
  const buttons = entries.map(({ year, label, value }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label + '，' + number.format(value) + ' 万人次');
    const signal = document.createElement('span');
    signal.className = 'ridership-signal';
    signal.setAttribute('aria-hidden', 'true');
    const profile = [.15, .31, .60, 1, .77, .43, .19];
    profile.forEach((proportion, strokeIndex) => {
      const stroke = document.createElement('i');
      stroke.style.height = 100 * proportion * value / peak + '%';
      stroke.style.animationDelay = ((index * profile.length + strokeIndex) * .041 - .5) + 's';
      signal.append(stroke);
    });
    button.append(signal);
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') select(year);
    });
    button.addEventListener('click', () => select(year));
    button.addEventListener('focus', () => select(year));
    wave.append(button);
    return button;
  });

  function select(year) {
    const chartYear = Math.min(year, entries.at(-1).year);
    const index = entries.findIndex(entry => entry.year === chartYear);
    if (index === -1 || active === index) return;
    buttons[active]?.setAttribute('aria-pressed', 'false');
    active = index;
    buttons[index]?.setAttribute('aria-pressed', 'true');
    const { label, value } = entries[index];
    yearLabel.textContent = label;
    readout.textContent = number.format(value);
  }

  buttons.forEach(button => button.setAttribute('aria-pressed', 'false'));
  select(1980);
  document.querySelector('#years').addEventListener('ridershipyear', event => select(event.detail));
})();
