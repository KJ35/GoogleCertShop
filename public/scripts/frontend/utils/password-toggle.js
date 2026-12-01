export function initializePasswordToggles(root = document) {
  root.querySelectorAll(".password-toggle").forEach(toggle => {
    const inputId = toggle.getAttribute("aria-controls");
    const input = root.getElementById(inputId);
    if (!input) {
      throw new Error(`Password visibility control requires input #${inputId}.`);
    }

    toggle.addEventListener("click", () => {
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(visible));
      toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    });
  });
}
