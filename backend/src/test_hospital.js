async function run() {
  const loginRes = await fetch('http://localhost:5005/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'hospital@healthcare.com', password: 'password123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.data?.token;

  console.log("Testing Hospital Dashboard...");
  const dashRes = await fetch('http://localhost:5005/api/dashboard/hospital', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log("Dashboard status:", dashRes.status);
  console.log("Dashboard data:", await dashRes.text());
}
run();
