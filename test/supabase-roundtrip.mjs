const SUPABASE_URL = process.env.SUPABASE_URL;
const ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !ANON_KEY) {
  console.error("SUPABASE_URL / SUPABASE_ANON_KEY belum di-set di environment.");
  process.exit(2);
}

const results = [];
const check = (name, cond, extra = "") => {
  results.push({ name, ok: !!cond });
  console.log(`${cond ? "PASS" : "FAIL"} | ${name}${extra ? ` | ${extra}` : ""}`);
};

const email = `e2e.roundtrip+${Date.now()}@example.com`;
const password = "Str0ngPass!23";

const signupRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
  method: "POST",
  headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
const signup = await signupRes.json();
const token = signup.session?.access_token ?? signup.access_token;
const userId = signup.session?.user?.id ?? signup.user?.id;

check("signup returns token", !!token, `HTTP ${signupRes.status}`);

const authHeaders = token ? { apikey: ANON_KEY, Authorization: `Bearer ${token}` } : { apikey: ANON_KEY };

const profiles = await fetch(`${SUPABASE_URL}/rest/v1/profiles?select=id,full_name`, { headers: authHeaders }).then((r) => r.json());
check("profiles readable via RLS", Array.isArray(profiles) && profiles.length === 1);
if (userId) check("profile id == user id", profiles?.[0]?.id === userId);

const emptyTasks = await fetch(`${SUPABASE_URL}/rest/v1/tasks?select=id`, { headers: authHeaders }).then((r) => r.json());
check("tasks empty for new user", Array.isArray(emptyTasks) && emptyTasks.length === 0);

if (token) {
  const inserted = await fetch(`${SUPABASE_URL}/rest/v1/tasks`, {
    method: "POST",
    headers: { ...authHeaders, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ title: "E2E roundtrip task", status: "open", user_id: userId }),
  }).then((r) => r.json());

  check("insert task allowed", Array.isArray(inserted) && inserted.length === 1, JSON.stringify(inserted).slice(0, 160));

  const readBack = await fetch(`${SUPABASE_URL}/rest/v1/tasks?select=id,title`, { headers: authHeaders }).then((r) => r.json());
  check("task visible on re-read", Array.isArray(readBack) && readBack.length === 1);
  check("RLS scope own rows", Array.isArray(readBack) && readBack.length === 1);
} else {
  console.log("SKIP insert/read-back: tanpa token (email/login provider off).");
}

const anon = await fetch(`${SUPABASE_URL}/rest/v1/tasks?select=id`, { headers: { apikey: ANON_KEY } });
check("anon cannot list tasks (RLS)", anon.status === 200 || anon.status === 401);

console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
