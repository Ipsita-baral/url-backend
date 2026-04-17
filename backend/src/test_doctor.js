const loginParams = {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'doctor@healthcare.com', password: 'password123' })
};

fetch('http://localhost:5005/api/auth/login', loginParams)
  .then(res => res.json())
  .then(loginData => {
    const token = loginData.data?.token;
    if (!token) {
      console.error("Login failed", loginData);
      return;
    }
    console.log("Token acquired.");
    
    fetch('http://localhost:5005/api/dashboard/doctor', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(dashData => console.log(JSON.stringify(dashData, null, 2)))
    .catch(console.error);

    fetch('http://localhost:5005/api/doctor-availability/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(dashData => console.log("Availability:", JSON.stringify(dashData, null, 2)))
      .catch(console.error);

  })
  .catch(console.error);
