
const loginForm = document.getElementById("sknLoginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

async function restoreLogin() {
  const { data: { session }, error } =
    await supabaseClient.auth.getSession();

  if (error || !session) return;

  const { data: profile, error: profileError } =
    await supabaseClient
      .from("profiles")
      .select("role")
      .eq("id", session.user.id)
      .maybeSingle();

  if (!profileError && profile) {
    document.getElementById("sknLogin").style.display = "none";
    applyUserRole(profile.role);
  }
}

function applyUserRole(role) {
  console.log("Logged in role:", role);

  // The database remains the authority for permissions.
  // We will add role-specific score controls next.
  window.sknUserRole = role;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginButton.disabled = true;
  loginMessage.textContent = "Checking login...";

  try {
    let phone = document.getElementById("phone").value.trim();
    const accessCode =
      document.getElementById("accessCode").value;

    phone = phone.replace(/\s+/g, "");

    if (/^[6-9]\d{9}$/.test(phone)) {
      phone = "+91" + phone;
    }

    if (!/^\+91[6-9]\d{9}$/.test(phone)) {
      throw new Error("Enter a valid Indian mobile number.");
    }

    // Create anonymous Supabase session if needed.
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    if (!sessionData.session) {
      const { error } =
        await supabaseClient.auth.signInAnonymously();

      if (error) throw error;
    }

    // Verify phone and access code on the server.
    const { data, error } =
      await supabaseClient.functions.invoke("skn-login", {
        body: {
          phone,
          access_code: accessCode
        }
      });

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "Login failed.");
    }

    document.getElementById("sknLogin").style.display = "none";

    applyUserRole(data.role);

    alert(
      data.role === "admin"
        ? "Welcome, Tournament Administrator!"
        : "Welcome to SKN Sports Club!"
    );

  } catch (error) {
    loginMessage.textContent =
      error.message || "Unable to login. Please try again.";
  } finally {
    loginButton.disabled = false;
  }
});

restoreLogin();
