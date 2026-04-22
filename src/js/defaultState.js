const defaultState = [
  {
    id: 'todo',
    title: 'TODO',
    cards: [
      { id: 'card-1', text: 'Закончить домашнее задание' },
      { id: 'card-2', text: 'Проверить сборку проекта' },
    ],
  },
  {
    id: 'in-progress',
    title: 'IN PROGRESS',
    cards: [
      { id: 'card-3', text: 'Сделать drag and drop для карточек' },
    ],
  },
  {
    id: 'done',
    title: 'DONE',
    cards: [
      { id: 'card-4', text: 'Подготовить структуру проекта' },
    ],
  },
];

export default defaultState;
