import React, {useState} from 'react';
import {Cross, HomeIndicator, ScrollArea, StatusBar, WebView} from './Native.jsx';

const hexCells = Array.from({length: 13}, (_, row) =>
  Array.from({length: 7}, (_, column) => ({
    row: row - 6,
    column: column - 3,
    left: (column - 3 + (row % 2 ? .5 : 0)) * 84,
    top: (row - 6) * 72,
  }))).flat().filter(cell => Math.abs(cell.left) < 230 && Math.abs(cell.top) <= 432);

function distance(a, b) {
  const row = a.row - b.row;
  const column = (a.left - b.left) / 84 - row / 2;
  return Math.max(Math.abs(row), Math.abs(column), Math.abs(row + column));
}

export function Hexes({platform, close}) {
  const [selected, setSelected] = useState([]);
  const remaining = Math.max(0, 3 - selected.length);
  const noun = selected.length === 1 ? 'гекс' : selected.length < 5 ? 'гекса' : 'гексов';

  function toggle(index) {
    setSelected(current => current.includes(index) ? current.filter(item => item !== index) : [...current, index]);
  }

  return <div className="native-screen hex-screen">
    <StatusBar platform={platform} />
    <div className="hex-actions">
      <span className="hex-rules"><span aria-hidden>ⓘ</span> правила</span>
      <button className="native-square destination-close" type="button" onClick={close} aria-label="Закрыть Гексы"><Cross /></button>
    </div>
    {selected.length > 0 && <div className="hex-count" aria-live="polite"><strong>{selected.length}</strong> {noun}</div>}
    <main className="hex-grid" aria-label="Ячейки карты">
      {hexCells.map((cell, index) => {
        const chosen = selected.includes(index);
        const proximity = selected.length ? Math.min(...selected.map(item => distance(cell, hexCells[item]))) : 0;
        if (proximity > 2) return null;
        const faded = proximity === 2;
        const style = {'--cell-x': cell.left / 390 * 100 + 'cqw', '--cell-y': cell.top / 390 * 100 + 'cqw'};
        if (faded) return <span key={index} className="hex-cell hex-cell--edge" style={style} aria-hidden />;
        const action = chosen ? 'Снять отметку: ячейка ' : 'Ячейка ';
        const glyph = chosen ? 'hex-remove.svg' : 'hex-select.svg';
        return <button type="button" key={index} className="hex-cell"
          data-center={cell.row === 0 && cell.column === 0 || undefined} aria-label={action + (index + 1)}
          aria-pressed={chosen} onClick={() => toggle(index)} style={style}>
          <img src={'./assets/' + glyph} width={chosen ? 24 : 16} height={chosen ? 24 : 16} alt="" />
        </button>;
      })}
    </main>
    <div className="hex-footer" role="status">
      <h1 className="sr-only">выбери гексы</h1>
      <p>{selected.length === 0 ? 'чтобы начать аренду зоны на карте выбери стартовый гекс'
        : remaining ? `для размещения своего контента нужно ещё минимум ${remaining} ${remaining === 1 ? 'гекс' : 'гекса'}`
        : `Выбрано ячеек: ${selected.length}`}</p>
    </div>
    <HomeIndicator />
  </div>;
}

const eventTasks = [
  {type: 'воспоминание дня', logo: 'event-clock.svg', title: 'вам снился этот человек?', hint: 'гости твоего профиля за год'},
  {type: 'самокат', logo: 'event-samokat.svg', title: 'самокатимся к вам', hint: 'найди театр на карте'},
];

function EventMain() {
  return <ScrollArea className="event-main">
    <div className="event-display" role="img" aria-label="Новогодняя хваталка и коробка с призами" />
    <div className="event-header-glyphs" aria-hidden>
      <img src="./assets/event-question.svg" width="16" height="16" alt="" />
      <img src="./assets/event-sound.svg" width="23" height="23" alt="" />
    </div>
    <div className="event-balances" aria-label="Баланс">
      <span className="event-balance event-balance--tickets" aria-label="Билеты: 0">
        <img src="./assets/event-ticket.webp" alt="" />0
      </span>
      <span className="event-balance event-balance--tokens" aria-label="Жетоны: 0">
        <img src="./assets/event-token.webp" alt="" />0
      </span>
    </div>
    <section className="event-tasks" aria-labelledby="event-tasks-title">
      <h1 id="event-tasks-title">задания</h1>
      <div className="event-task-cards">
        {eventTasks.map((task, index) => <article key={task.type} className={'event-task' + (index ? ' event-task--partner' : '')}>
          <header><span><img src={'./assets/' + task.logo} alt={index ? task.type : ''} />{!index && task.type}</span>
            <b>+10 <img src="./assets/event-token.webp" width="16" height="16" alt="жетонов" /></b>
          </header>
          <strong>{task.title}</strong><small>{task.hint}</small>
          <img className="event-chevron" src="./assets/event-chevron.svg" width="12" height="12" alt="" />
        </article>)}
      </div>
    </section>
    <div className="event-calendar" aria-label="Даты декабря" tabIndex={0}>
      <time className="event-day event-day--current" dateTime="2026-12-14">14<small>декабря</small></time>
      {Array.from({length: 17}, (_, index) => index + 15).map(day =>
        <time className="event-day" dateTime={`2026-12-${day}`} key={day}>{day}</time>)}
    </div>
  </ScrollArea>;
}

export function NewYear({platform, stage, close, finishIntro}) {
  const intro = stage !== 'main';
  return <WebView platform={platform} close={close} className={`event-view ${intro ? 'event-view--intro' : ''}`}
    status={!intro}>
    {intro ? <ScrollArea className="event-intro">
      <span className="event-play" aria-hidden>▷</span>
      <h1>каждый день —<br />новый факт о тебе<br />в 2026-м</h1>
      <p>открывай свои воспоминания за уходящий год, выполняй задания и собирай жетоны — а потом лови в хваталке подарки и билетики на розыгрыш главных призов</p>
      <button type="button" onClick={finishIntro} aria-label="пропустить">Пропустить</button>
    </ScrollArea> : <EventMain />}
  </WebView>;
}
