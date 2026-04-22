import './css/style.css';
import Storage from './js/Storage.js';
import TrelloBoard from './js/TrelloBoard.js';

const container = document.querySelector('#board');
const storage = new Storage('trello-board-state');
const board = new TrelloBoard(container, storage);

board.init();
