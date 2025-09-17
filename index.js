const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['https://sms-marketing-crm-pl-3d0n.bolt.host', 'http://localhost:5173'],
  credentials: true
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'SMS CRM Backend'
  });
});

// Send SMS via Telnyx
app.post('/api/send-sms', async (req, res) => {
  try {
    const { to, from, text, leadId } = req.body;
    
    const apiKey = process.env.TELNYX_API_KEY;
    const profileId = process.env.TELNYX_PROFILE_ID;
    
    if (!apiKey || !profileId) {
      return res.status(400).json({ 
        error: 'Missing Telnyx credentials',
        details: 'Set TELNYX_API_KEY and TELNYX_PROFILE_ID environment variables'
      });
    }

    console.log('Sending SMS:', { to, from, text: text.substring(0, 50) + '...' });

    const response = await fetch('https://api.telnyx.com/v2/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: from,
        to: to,
        text: text,
        messaging_profile_id: profileId,
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      console.error('Telnyx error:', data);
      return res.status(response.status).json({
        error: 'Telnyx API error',
        details: data.errors?.[0]?.detail || data.message || 'Unknown error'
      });
    }

    console.log('SMS sent successfully!');
    
    res.json({ 
      success: true, 
      message: {
        id: `msg-${Date.now()}`,
        leadId,
        content: text,
        direction: 'outbound',
        timestamp: new Date().toISOString(),
        status: 'sent',
        telnyxMessageId: data.data.id
      }
    });
    
  } catch (error) {
    console.error('Send SMS error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error.message
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 SMS CRM Backend running on port ${PORT}`);
});

module.exports = app;