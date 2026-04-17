async function run() {
  const loginRes = await fetch('http://localhost:5005/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'doctor@healthcare.com', password: 'password123' })
  });
  const token = (await loginRes.json()).data?.token;

  console.log("Testing PUT...");
  const putRes = await fetch('http://localhost:5005/api/doctor-availability/me', {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  console.log("PUT status:", putRes.status);
  console.log("PUT data:", await putRes.text());
}
run();
