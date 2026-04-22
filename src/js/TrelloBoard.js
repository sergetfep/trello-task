function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function openForm(columnElement) {
  const button = columnElement.querySelector('.add-card');
  const form = columnElement.querySelector('.add-card-form');
  const input = form.querySelector('.add-card-form__input');

  button.classList.add('hidden');
  form.classList.remove('hidden');
  input.focus();
}

function closeForm(columnElement) {
  const button = columnElement.querySelector('.add-card');
  const form = columnElement.querySelector('.add-card-form');
  const input = form.querySelector('.add-card-form__input');

  input.value = '';
  form.classList.add('hidden');
  button.classList.remove('hidden');
}

function createCard(card) {
  const cardElement = document.createElement('div');
  cardElement.className = 'card';
  cardElement.dataset.cardId = card.id;
  cardElement.innerHTML = `
    <button class="card__delete" type="button" aria-label="Удалить карточку">✕</button>
    <div class="card__text">${escapeHtml(card.text)}</div>
  `;

  return cardElement;
}

export default class TrelloBoard {
  constructor(container, storage) {
    this.container = container;
    this.storage = storage;
    this.state = this.storage.load();

    this.draggedCardId = null;
    this.draggedFromColumnId = null;
    this.draggedElement = null;
    this.placeholder = null;
    this.shiftX = 0;
    this.shiftY = 0;

    this.onColumnClick = this.onColumnClick.bind(this);
    this.onDocumentMouseMove = this.onDocumentMouseMove.bind(this);
    this.onDocumentMouseUp = this.onDocumentMouseUp.bind(this);
    this.onDocumentMouseDown = this.onDocumentMouseDown.bind(this);
  }

  init() {
    this.render();
    this.bindEvents();
  }

  bindEvents() {
    this.container.addEventListener('click', this.onColumnClick);
    document.addEventListener('mousedown', this.onDocumentMouseDown);
  }

  render() {
    this.container.innerHTML = '';

    this.state.forEach((column) => {
      const columnElement = document.createElement('div');
      columnElement.className = 'column';
      columnElement.dataset.columnId = column.id;

      const titleElement = document.createElement('h2');
      titleElement.className = 'column__title';
      titleElement.textContent = column.title;

      const cardsElement = document.createElement('div');
      cardsElement.className = 'column__cards';

      column.cards.forEach((card) => {
        cardsElement.append(createCard(card));
      });

      const controlsElement = document.createElement('div');
      controlsElement.className = 'column__controls';
      controlsElement.innerHTML = `
        <button class="add-card" type="button">+ Add another card</button>
        <form class="add-card-form hidden">
          <textarea
            class="add-card-form__input"
            placeholder="Enter a title for this card"
          ></textarea>
          <div class="add-card-form__actions">
            <button class="add-card-form__submit" type="submit">Add Card</button>
            <button class="add-card-form__cancel" type="button">✕</button>
          </div>
        </form>
      `;

      columnElement.append(titleElement, cardsElement, controlsElement);
      this.container.append(columnElement);
    });
  }

  onColumnClick(event) {
    const columnElement = event.target.closest('.column');

    if (!columnElement) {
      return;
    }

    if (event.target.classList.contains('add-card')) {
      openForm(columnElement);
      return;
    }

    if (event.target.classList.contains('add-card-form__cancel')) {
      closeForm(columnElement);
      return;
    }

    if (event.target.classList.contains('add-card-form__submit')) {
      event.preventDefault();
      this.addCard(columnElement);
      return;
    }

    if (event.target.classList.contains('card__delete')) {
      const cardElement = event.target.closest('.card');
      this.deleteCard(
        columnElement.dataset.columnId,
        cardElement.dataset.cardId,
      );
    }
  }

  addCard(columnElement) {
    const { columnId } = columnElement.dataset;
    const input = columnElement.querySelector('.add-card-form__input');
    const text = input.value.trim();

    if (!text) {
      input.focus();
      return;
    }

    const column = this.state.find((item) => item.id === columnId);

    column.cards.push({
      id: `card-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      text,
    });

    this.storage.save(this.state);
    this.render();
  }

  deleteCard(columnId, cardId) {
    const column = this.state.find((item) => item.id === columnId);
    column.cards = column.cards.filter((card) => card.id !== cardId);

    this.storage.save(this.state);
    this.render();
  }

  onDocumentMouseDown(event) {
    if (event.button !== 0) {
      return;
    }

    if (event.target.classList.contains('card__delete')) {
      return;
    }

    const cardElement = event.target.closest('.card');

    if (!cardElement) {
      return;
    }

    event.preventDefault();
    this.startDrag(cardElement, event.clientX, event.clientY);
  }

  startDrag(cardElement, clientX, clientY) {
    const cardRect = cardElement.getBoundingClientRect();
    const columnElement = cardElement.closest('.column');

    this.draggedCardId = cardElement.dataset.cardId;
    this.draggedFromColumnId = columnElement.dataset.columnId;
    this.shiftX = clientX - cardRect.left;
    this.shiftY = clientY - cardRect.top;

    this.placeholder = document.createElement('div');
    this.placeholder.className = 'card-placeholder';
    this.placeholder.style.height = `${cardRect.height}px`;

    cardElement.after(this.placeholder);

    this.draggedElement = cardElement.cloneNode(true);
    this.draggedElement.classList.add('card_dragged');
    this.draggedElement.style.width = `${cardRect.width}px`;
    this.draggedElement.style.left = `${clientX - this.shiftX}px`;
    this.draggedElement.style.top = `${clientY - this.shiftY}px`;

    document.body.append(this.draggedElement);
    cardElement.remove();

    document.body.classList.add('dragging');
    document.addEventListener('mousemove', this.onDocumentMouseMove);
    document.addEventListener('mouseup', this.onDocumentMouseUp);
  }

  onDocumentMouseMove(event) {
    if (!this.draggedElement) {
      return;
    }

    this.draggedElement.style.left = `${event.clientX - this.shiftX}px`;
    this.draggedElement.style.top = `${event.clientY - this.shiftY}px`;

    const pointElement = document.elementFromPoint(
      event.clientX,
      event.clientY,
    );
    const columnElement = pointElement ? pointElement.closest('.column') : null;

    if (!columnElement) {
      return;
    }

    const cardsElement = columnElement.querySelector('.column__cards');
    const cards = Array.from(cardsElement.querySelectorAll('.card'));

    const targetCard = cards.find((card) => {
      const rect = card.getBoundingClientRect();
      return event.clientY < rect.top + rect.height / 2;
    });

    if (!targetCard) {
      cardsElement.append(this.placeholder);
      return;
    }

    cardsElement.insertBefore(this.placeholder, targetCard);
  }

  onDocumentMouseUp() {
    if (!this.draggedElement || !this.placeholder) {
      return;
    }

    const columnElement = this.placeholder.closest('.column');
    const { columnId } = columnElement.dataset;
    const placeholderIndex = Array.from(
      this.placeholder.parentElement.children,
    ).indexOf(this.placeholder);

    this.moveCard(
      this.draggedFromColumnId,
      columnId,
      this.draggedCardId,
      placeholderIndex,
    );

    this.draggedElement.remove();
    this.placeholder.remove();

    this.draggedElement = null;
    this.placeholder = null;
    this.draggedCardId = null;
    this.draggedFromColumnId = null;

    document.body.classList.remove('dragging');
    document.removeEventListener('mousemove', this.onDocumentMouseMove);
    document.removeEventListener('mouseup', this.onDocumentMouseUp);

    this.storage.save(this.state);
    this.render();
  }

  moveCard(fromColumnId, toColumnId, cardId, targetIndex) {
    const fromColumn = this.state.find((column) => column.id === fromColumnId);
    const toColumn = this.state.find((column) => column.id === toColumnId);
    const cardIndex = fromColumn.cards.findIndex((card) => card.id === cardId);
    const [card] = fromColumn.cards.splice(cardIndex, 1);

    toColumn.cards.splice(targetIndex, 0, card);
  }
}
