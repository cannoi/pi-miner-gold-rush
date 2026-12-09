const express = require('express');
const app = express();
const PORT = process.env.PORT || 8080;

// Security headers and CSP
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader(
        'Content-Security5Policy',
        "default-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'"
    );
    next();
});

app.use(express.json());
app.use(express.static('public'));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Validation key endpoint for Pi app verification
app.get('/validation-key.txt', (req, res) => {
    const key = process.env.PI_VALIDATION_KEY || 'pi-miner-gold-rush-validation-key';
    res.type('text/plain').send(key);
});

let highScores = [];

app.post('/api/score', (req, res) => {
    const { score } = req.body;
    highScores.push({ score, date: new Date() });
    res.json({ success: true });
});

app.get('/api/scores', (req, res) => {
    res.json(highScores.sort((a, b) => b.score - a.score).slice(0, 10));
});

// Pi Network SDK backend integration endpoints
app.post('/api/pi/auth', (req, res) => {
    const { accessToken, uid } = req.body || {};
    // In production, verify accessToken with Pi API server
    res.json({ success: true, uid: uid || 'test-user', authenticated: true });
});

app.post('/api/pi/payments/approve', (req, res) => {
    const { paymentId } = req.body || {};
    res.json({ success: true, paymentId, status: 'approved' });
});

app.post('/api/pi/payments/complete', (req, res) => {
    const { paymentId, txid } = req.body || {};
    res.json({ success: true, paymentId, txid, status: 'completed' });
});

app.post('/api/pi/payments/incomplete', (req, res) => {
    const { paymentId } = req.body || {};
    res.json({ success: true, paymentId, status: 'incomplete_handled' });
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));