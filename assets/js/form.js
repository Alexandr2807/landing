(function () {
  const form = document.querySelector("#lead-form");
  const statusNode = document.querySelector("[data-form-status]");
  const config = window.LEAD_FORM_CONFIG || {};

  if (!form || !statusNode) return;

  function setStatus(message, type) {
    statusNode.textContent = message;
    statusNode.classList.remove("is-success", "is-error");
    if (type) statusNode.classList.add(`is-${type}`);
  }

  function normalizePhone(value) {
    return value.replace(/[^\d+]/g, "").trim();
  }

  function collectFormData() {
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    return {
      name: String(payload.name || "").trim(),
      phone: normalizePhone(String(payload.phone || "")),
      messenger: String(payload.messenger || "").trim(),
      requestType: String(payload.requestType || "").trim(),
      comment: String(payload.comment || "").trim(),
      source: config.source || "realtor-landing",
      pageUrl: window.location.href,
      createdAt: new Date().toISOString()
    };
  }

  function validate(payload) {
    if (!payload.name) return "Укажите имя.";
    if (!payload.phone || payload.phone.length < 7) return "Укажите корректный телефон.";
    if (!payload.requestType) return "Выберите, с какой задачей нужна помощь.";
    if (!form.elements.agreement.checked) return "Подтвердите согласие на обработку персональных данных.";
    return "";
  }

  async function sendToAppsScript(payload) {
    const url = String(config.appsScriptUrl || "").trim();

    if (!url) {
      await new Promise((resolve) => setTimeout(resolve, config.demoModeDelayMs || 600));
      return { ok: true, demo: true };
    }

    const response = await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    return { ok: true, response };
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = form.querySelector('button[type="submit"]');
    const payload = collectFormData();
    const validationError = validate(payload);

    if (validationError) {
      setStatus(validationError, "error");
      return;
    }

    try {
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Отправляем...";
      }
      setStatus("", "");

      const result = await sendToAppsScript(payload);
      form.reset();

      if (result.demo) {
        setStatus("Заявка принята в демо-режиме. Подключите Apps Script URL в assets/js/config.js для реальной отправки.", "success");
      } else {
        setStatus("Спасибо! Заявка отправлена. Юлия свяжется с вами по указанным контактам.", "success");
      }
    } catch (error) {
      console.error("Lead form error:", error);
      setStatus("Не удалось отправить заявку. Проверьте подключение Apps Script или попробуйте позже.", "error");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Отправить заявку";
      }
    }
  });
})();
