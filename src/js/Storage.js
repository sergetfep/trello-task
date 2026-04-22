import defaultState from './defaultState.js';

export default class Storage {
  constructor(key) {
    this.key = key;
  }

  load() {
    const savedState = localStorage.getItem(this.key);

    if (!savedState) {
      return structuredClone(defaultState);
    }

    try {
      const parsedState = JSON.parse(savedState);

      if (!Array.isArray(parsedState)) {
        return structuredClone(defaultState);
      }

      return parsedState;
    } catch (error) {
      return structuredClone(defaultState);
    }
  }

  save(state) {
    localStorage.setItem(this.key, JSON.stringify(state));
  }
}
