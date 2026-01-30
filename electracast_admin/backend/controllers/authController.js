export const login = async (req, res) => {
    const { email, password } = req.body;

    // Simple mock authentication for Admin
    if (email === 'admin@podcast.admin' && password === '123456') {
        return res.json({
            token: 'mock-jwt-token-12345',
            user: {
                id: 1,
                name: 'Admin User',
                email: 'admin@podcast.admin',
                role: 'admin'
            }
        });
    }

    res.status(401).json({ message: 'Invalid credentials' });
};

export const requestAccess = async (req, res) => {
    const { name, email, reason } = req.body;

    // In a real app, this would create a 'PendingUser' record or email Admins
    console.log(`[Access Request] Name: ${name}, Email: ${email}, Reason: ${reason}`);

    // Mock successful request
    res.json({
        message: 'Your access request has been submitted. An administrator will review it shortly.'
    });
};
