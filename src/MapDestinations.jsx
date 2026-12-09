import React, {useState} from 'react';
import {Cross, HomeIndicator, StatusBar, WebView} from './Native.jsx';

const hexCells = Array.from({length: 11}, (_, row) =>
  Array.from({length: row % 2 ? 5 : 6}, (_, column) => [row, column])).flat();

export function Hexes({platform, close}) {
  const [selected, setSelected] = useState([]);
  function toggle(index) {
    setSelected(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index]);
  }
  const remaining = Math.max(0, 3 - selected.length);
  return <div className="native-screen hex-screen">
    <StatusBar platform={platform} branded={false} />
    <button className="native-square destination-close" type="button" onClick={close} aria-label="Закрыть Гексы"><Cross /></button>
    {selected.length > 0 && <div className="hex-count" aria-hidden>{selected.length}<small>гекс{selected.length === 1 ? '' : 'а'}</small></div>}
    <main className="hex-grid" aria-label="Ячейки карты">
      {hexCells.map(([row, column], index) =>
        <button type="button" key={index} className="hex-cell" aria-label={`Ячейка ${index + 1}`}
          aria-pressed={selected.includes(index)} onClick={() => toggle(index)}
          style={{left: `${(column - (row % 2 ? 0 : .5)) * 21.54}%`, top: `${row * 9.35 - 4}%`}}>
          <span aria-hidden>{selected.includes(index) ? '✓' : '+'}</span>
        </button>)}
    </main>
    <div className="hex-footer" role="status">
      <h1 className="sr-only">выбери гексы</h1>
      <p>{selected.length === 0 ? 'чтобы начать аренду зоны на карте выбери стартовый гекс'
        : remaining ? `для размещения своего контента нужно ещё минимум ${remaining} гекса`
        : `Выбрано ячеек: ${selected.length}`}</p>
    </div>
    <HomeIndicator />
  </div>;
}

export function NewYear({platform, stage, close, finishIntro}) {
  const intro = stage !== 'main';
  return <WebView platform={platform} close={close}>
    {intro ? <main className="event-intro">
      <img src="./assets/ny-event-prize.webp" alt="" />
      <h1>каждый день — новый факт о тебе в 2026-м</h1>
      <p>открывай свои воспоминания за год, выполняй задания и собирай жетоны</p>
      <button type="button" onClick={finishIntro}>пропустить</button>
    </main> : <main className="event-main">
      <div className="event-display" aria-hidden>
        <div className="event-window"><span>✦</span><span>✦</span><span>✦</span></div>
        <img src="./assets/ny-event-prize.webp" alt="" />
      </div>
      <h1>задания</h1>
      <div className="event-task"><small>воспоминание дня</small><strong>вам снился этот человек?</strong></div>
      <div className="event-task"><small>самокат</small><strong>самокатимся к вам</strong></div>
      <time dateTime="2026-12-14">14 декабря</time>
    </main>}
  </WebView>;
}
