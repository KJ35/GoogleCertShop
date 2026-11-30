export class FakeElement {
  constructor() {
    this.dataset = {};
    this.attributes = {};
    this.children = [];
    this.listeners = {};
    this.classNames = new Set();
    this.classList = {
      add: name => this.classNames.add(name),
      remove: name => this.classNames.delete(name),
      contains: name => this.classNames.has(name),
      toggle: (name, force) => {
        const shouldAdd = force === undefined ? !this.classNames.has(name) : force;
        if (shouldAdd) this.classNames.add(name);
        else this.classNames.delete(name);
        return shouldAdd;
      }
    };
  }

  append(...elements) {
    this.children.push(...elements);
  }

  replaceChildren(...elements) {
    this.children = elements;
  }

  addEventListener(type, handler) {
    this.listeners[type] = handler;
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  querySelectorAll(selector) {
    return this.queries?.[selector] ?? [];
  }
}

export class MemoryStorage {
  constructor(value = null) {
    this.value = value;
  }

  getItem() {
    return this.value;
  }

  setItem(key, value) {
    this.value = value;
  }
}

export const products = [
  {
    id: 1,
    category: "shoes",
    name: "Alpha Shoe",
    price: 100,
    sale: null,
    newRelease: false,
    birthDate: "2020-01-01",
    image: "Images/alpha.png",
    imageAlt: "Alpha shoe"
  },
  {
    id: 2,
    category: "clothing",
    name: "Beta Hoodie",
    price: 80,
    sale: 40,
    newRelease: true,
    birthDate: "2020-01-01",
    image: "Images/beta.png",
    imageAlt: "Beta hoodie"
  }
];
