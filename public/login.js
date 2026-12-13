(() => {
  const form = document.getElementById("login-form");
  const inputUser = document.getElementById("login-username");
  const inputPass = document.getElementById("login-password");
  const errorBox = document.getElementById("login-error");
  const btnGuest = document.getElementById("btn-guest");

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove("hidden");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.classList.add("hidden");

    const username = inputUser.value.trim();
    const password = inputPass.value;

    if (!username || !password) {
      showError("Username dan kata sandi wajib diisi.");
      return;
    }

    const result = await OurBakoAPI.login(username, password);
    if (!result.ok) {
      showError(result.error);
      return;
    }
    window.location.href = "/static/index.html";
  });

  btnGuest.addEventListener("click", () => {
    OurBakoAPI.loginAsGuest();
    window.location.href = "/static/index.html";
  });
})();
