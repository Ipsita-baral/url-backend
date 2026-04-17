async function run() {
  const loginRes = await fetch('http://localhost:5005/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@healthcare.com', password: 'password123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.data?.token;

  console.log("Testing OTP List (Admin)...");
  const otpRes = await fetch('http://localhost:5005/api/otp?page=1&limit=10', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log("OTP status:", otpRes.status);
  console.log("OTP data:", await otpRes.text());
}
run();
