// Provides shared initialization and element lookup for page controllers.
export default class PageController {
  constructor() {
    if (new.target === PageController) {
      throw new Error("PageController is abstract and cannot be instantiated directly.");
    }
  }

  static get pageSelector() {
    throw new Error(`${this.name} must define a pageSelector.`);
  }

  // Initialize a controller only when its page-specific marker is present.
  static initialize() {
    if (!document.querySelector(this.pageSelector)) {
      return;
    }

    const controller = new this();
    controller.initializePage();
  }

  // Return a required element or report the missing selector.
  getRequiredElement(selector, root = document) {
    const element = root.querySelector(selector);
    if (!element) {
      throw new Error(`${this.constructor.name} requires ${selector}.`);
    }

    return element;
  }

  // Subclasses implement page-specific event setup and startup behavior.
  initializePage() {
    throw new Error(`${this.constructor.name} must implement initializePage().`);
  }
}
