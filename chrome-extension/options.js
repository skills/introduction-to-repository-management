const DEFAULT_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = "gpt-4o-mini";
const form = document.querySelector("#settings-form");
const endpointInput = document.querySelector("#endpoint");
const apiKeyInput = document.querySelector("#api-key");
const modelInput = document.querySelector("#model");
const saveButton = document.querySelector("#save-button");
const settingsMessage = document.querySelector("#settings-message");

document.addEventListener("DOMContentLoaded", loadSettings);
form.addEventListener("submit", saveSettings);

async function loadSettings() {
  try {
    const settings = await chrome.storage.local.get(["endpoint", "apiKey", "model"]);
    endpointInput.value = settings.endpoint || DEFAULT_ENDPOINT;
    apiKeyInput.value = settings.apiKey || "";
    modelInput.value = settings.model || DEFAULT_MODEL;
  } catch (error) {
    showMessage(error instanceof Error ? error.message : "读取设置失败。", true);
  }
}

async function saveSettings(event) {
  event.preventDefault();
  showMessage("");

  const endpoint = endpointInput.value.trim();
  const apiKey = apiKeyInput.value.trim();
  const model = modelInput.value.trim();

  if (!model) {
    showMessage("请填写模型名称。", true);
    return;
  }

  let url;
  try {
    url = new URL(endpoint);
    if (!isAllowedProtocol(url) || url.username || url.password) {
      throw new Error("API 地址必须使用 HTTPS，或使用本机 localhost/127.0.0.1 地址。");
    }
  } catch (error) {
    showMessage(error instanceof Error ? error.message : "请输入有效的 API 地址。", true);
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "正在请求权限…";

  try {
    const originPattern = `${url.origin}/*`;
    const alreadyGranted = await chrome.permissions.contains({ origins: [originPattern] });
    if (!alreadyGranted) {
      const granted = await chrome.permissions.request({ origins: [originPattern] });
      if (!granted) {
        throw new Error("未获得 API 网站访问权限，设置未保存。");
      }
    }

    await chrome.storage.local.set({ endpoint, apiKey, model });
    showMessage("设置已保存在此浏览器中。");
  } catch (error) {
    showMessage(error instanceof Error ? error.message : "保存设置失败。", true);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "保存设置";
  }
}

function isAllowedProtocol(url) {
  if (url.protocol === "https:") {
    return true;
  }
  return url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1");
}

function showMessage(text, isError = false) {
  settingsMessage.textContent = text;
  settingsMessage.classList.toggle("visible", Boolean(text));
  settingsMessage.classList.toggle("error", isError);
}
