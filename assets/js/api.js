(function () {
  "use strict";

  function getBaseUrl() {
    if (window.BOOK_HEAVEN_API_BASE) return window.BOOK_HEAVEN_API_BASE.replace(/\/?$/, "/");
    var configured = document.querySelector('meta[name="book-heaven-api-base"]');
    if (configured && configured.content) return configured.content.replace(/\/?$/, "/");
    if (
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") &&
      window.location.port === "8080"
    ) {
      return window.location.protocol + "//" + window.location.hostname + ":8000/api/";
    }
    return "/api/";
  }

  var baseUrl = getBaseUrl();
  var absoluteBaseUrl = new URL(baseUrl, window.location.href).toString();

  function endpoint(path) {
    return new URL(path.replace(/^\/+/, ""), absoluteBaseUrl).toString();
  }

  async function responseData(response) {
    var text = await response.text();
    var data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch (error) {
      data = { detail: response.statusText || "The server returned an unreadable response." };
    }
    if (!response.ok) {
      var message = data.detail || data.error || "The request could not be completed.";
      if (typeof message !== "string") message = JSON.stringify(message);
      if (data && typeof data === "object" && !data.detail && !data.error) {
        message = Object.keys(data).map(function (key) {
          var value = data[key];
          return key + ": " + (Array.isArray(value) ? value.join(" ") : String(value));
        }).join(" ");
      }
      var failure = new Error(message);
      failure.status = response.status;
      failure.data = data;
      throw failure;
    }
    return data;
  }

  async function getCsrfToken() {
    var response = await fetch(endpoint("auth/csrf/"), {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" }
    });
    var data = await responseData(response);
    if (!data.csrf_token) throw new Error("The server did not provide a CSRF token.");
    return data.csrf_token;
  }

  async function request(path, options) {
    options = options || {};
    var method = (options.method || "GET").toUpperCase();
    var headers = { Accept: "application/json" };
    var body;

    if (options.body instanceof FormData) {
      body = options.body;
    } else if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.body);
    }

    if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
      headers["X-CSRFToken"] = await getCsrfToken();
    }
    var response = await fetch(endpoint(path), {
      method: method,
      credentials: "include",
      headers: headers,
      body: body
    });
    return responseData(response);
  }

  window.BookHeavenAPI = {
    baseUrl: baseUrl,
    request: request,
    get: function (path) { return request(path); },
    post: function (path, body) { return request(path, { method: "POST", body: body }); },
    patch: function (path, body) { return request(path, { method: "PATCH", body: body }); },
    delete: function (path) { return request(path, { method: "DELETE" }); }
  };
}());
