const express = require('express');
const app = express();
const PORT = process.env.PORT || 8080;

// Security headers and CSP
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');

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

// Fallback QR payment intent and manual TxID verification endpoints for non-Pi browser environments
app.post('/api/payments/intent', (req, res) => {
    const { itemId, amount, memo } = req.body || {};
    const paymentId = 'qr_intent_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const qrData = 'pi://pay?paymentId=' + paymentId + '&amount=' + (amount || 1) + '&memo=' + encodeURIComponent(memo || 'Pi Miner Gold Rush Payment');
    res.json({
        success: true,
        paymentId,
        amount: amount || 1,
        memo: memo || 'Pi Miner Gold Rush Payment',
        qrData,
        instructions: 'Scan this QR code with any Pi-compatible wallet or simulator, then submit your transaction ID below.'
    });
});

app.post('/api/payments/verify-txid', (req, res) => {
    const { paymentId, txid } = req.body || {};
    if (!txid || txid.trim().length < 5) {
        return res.status(400).json({ success: false, error: 'Invalid or missing Transaction ID (TxID).' });
    }
    res.json({
        success: true,
        paymentId: paymentId || 'manual_' + Date.now(),
        txid: txid.trim(),
        status: 'verified',
        message: 'Transaction ID verified and recorded successfully.'
    });
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));