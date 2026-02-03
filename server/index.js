require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;

// WhatsApp Client State
let whatsappClient = null;
let clientReady = false;
let currentQR = null;
let clientInfo = null;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Initialize WhatsApp Client
function initWhatsAppClient() {
    if (whatsappClient) {
        return;
    }

    console.log('Initializing WhatsApp client...');
    
    whatsappClient = new Client({
        authStrategy: new LocalAuth({
            dataPath: path.join(__dirname, '../.wwebjs_auth')
        }),
        puppeteer: {
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-accelerated-2d-canvas',
                '--no-first-run',
                '--no-zygote',
                '--disable-gpu'
            ]
        }
    });

    whatsappClient.on('qr', async (qr) => {
        console.log('QR Code received');
        currentQR = await qrcode.toDataURL(qr);
        clientReady = false;
    });

    whatsappClient.on('ready', () => {
        console.log('WhatsApp client is ready!');
        clientReady = true;
        currentQR = null;
        clientInfo = whatsappClient.info;
    });

    whatsappClient.on('authenticated', () => {
        console.log('WhatsApp client authenticated');
    });

    whatsappClient.on('auth_failure', (msg) => {
        console.error('WhatsApp authentication failed:', msg);
        clientReady = false;
    });

    whatsappClient.on('disconnected', (reason) => {
        console.log('WhatsApp client disconnected:', reason);
        clientReady = false;
        currentQR = null;
        whatsappClient = null;
        // Reinitialize after disconnect
        setTimeout(initWhatsAppClient, 5000);
    });

    // Handle errors
    whatsappClient.on('error', (error) => {
        console.error('WhatsApp client error:', error);
    });

    // Keep connection alive
    whatsappClient.on('change_state', (state) => {
        console.log('WhatsApp state changed:', state);
    });

    whatsappClient.initialize().catch(err => {
        console.error('Failed to initialize WhatsApp client:', err);
        whatsappClient = null;
        setTimeout(initWhatsAppClient, 10000);
    });
}

// Start WhatsApp client on server start
initWhatsAppClient();

// API Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        whatsapp: {
            ready: clientReady,
            hasQR: !!currentQR
        }
    });
});

// Get WhatsApp status and QR code
app.get('/api/whatsapp/status', (req, res) => {
    res.json({
        ready: clientReady,
        qrCode: currentQR,
        user: clientReady && clientInfo ? {
            name: clientInfo.pushname,
            number: clientInfo.wid.user
        } : null
    });
});

// Logout from WhatsApp
app.post('/api/whatsapp/logout', async (req, res) => {
    try {
        if (whatsappClient) {
            await whatsappClient.logout();
            clientReady = false;
            currentQR = null;
            clientInfo = null;
        }
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Restart WhatsApp client
app.post('/api/whatsapp/restart', async (req, res) => {
    try {
        if (whatsappClient) {
            await whatsappClient.destroy();
            whatsappClient = null;
        }
        clientReady = false;
        currentQR = null;
        clientInfo = null;
        
        setTimeout(initWhatsAppClient, 1000);
        res.json({ success: true, message: 'Restarting WhatsApp client...' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Format phone number for WhatsApp
function formatPhoneNumber(phone) {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '');
    
    // Remove leading zeros
    cleaned = cleaned.replace(/^0+/, '');
    
    // Add @c.us suffix for WhatsApp
    return cleaned + '@c.us';
}

// Convert buttons to text-based alternatives
function formatMessageWithButtons(message, buttons, footer) {
    let formattedMessage = message;
    
    // Add buttons as text options
    if (buttons && buttons.length > 0) {
        formattedMessage += '\n\n';
        
        const hasReplyButtons = buttons.some(b => b.type === 'reply');
        const hasCtaButtons = buttons.some(b => b.type === 'url' || b.type === 'call');
        
        if (hasReplyButtons) {
            formattedMessage += '📋 *Reply Options:*\n';
            buttons.filter(b => b.type === 'reply').forEach((btn, i) => {
                formattedMessage += `▪️ Reply *${i + 1}* for "${btn.text}"\n`;
            });
        }
        
        if (hasCtaButtons) {
            buttons.filter(b => b.type === 'url').forEach(btn => {
                formattedMessage += `\n🔗 *${btn.label}:* ${btn.value}`;
            });
            buttons.filter(b => b.type === 'call').forEach(btn => {
                formattedMessage += `\n📞 *${btn.label}:* ${btn.value}`;
            });
        }
    }
    
    // Add footer
    if (footer) {
        formattedMessage += `\n\n_${footer}_`;
    }
    
    return formattedMessage;
}

// Send a single message
app.post('/api/send', async (req, res) => {
    try {
        const { phone, message, buttons, footer } = req.body;
        
        // Format message with buttons and footer if provided
        const formattedMessage = formatMessageWithButtons(message, buttons, footer);
        
        if (!phone || !message) {
            return res.status(400).json({ error: 'Phone and message are required' });
        }
        
        if (!clientReady || !whatsappClient) {
            return res.status(503).json({ 
                error: 'WhatsApp is not connected. Please scan the QR code first.' 
            });
        }
        
        const chatId = formatPhoneNumber(phone);
        
        try {
            // Check if number is registered on WhatsApp
            const isRegistered = await whatsappClient.isRegisteredUser(chatId);
            if (!isRegistered) {
                return res.status(400).json({ 
                    error: 'This number is not registered on WhatsApp',
                    phone 
                });
            }
            
            // Send the message (with buttons converted to text)
            const result = await whatsappClient.sendMessage(chatId, formattedMessage);
            
            res.json({
                success: true,
                messageId: result.id._serialized,
                to: phone,
                timestamp: result.timestamp
            });
        } catch (sendError) {
            // Check if it's a detached frame error - need to reconnect
            if (sendError.message && sendError.message.includes('detached')) {
                console.log('Detached frame detected, reconnecting...');
                clientReady = false;
                
                // Try to restart the client
                try {
                    if (whatsappClient) {
                        await whatsappClient.destroy();
                    }
                } catch (e) {
                    console.log('Error destroying client:', e.message);
                }
                whatsappClient = null;
                setTimeout(initWhatsAppClient, 2000);
                
                return res.status(503).json({ 
                    error: 'WhatsApp connection lost. Reconnecting... Please try again in a moment.',
                    reconnecting: true
                });
            }
            throw sendError;
        }
    } catch (error) {
        console.error('Send error:', error);
        res.status(500).json({ 
            error: error.message 
        });
    }
});

// Send bulk messages with delay
app.post('/api/send-bulk', async (req, res) => {
    try {
        const { contacts, delaySeconds = 30 } = req.body;
        
        if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
            return res.status(400).json({ error: 'Contacts array is required' });
        }
        
        if (!clientReady || !whatsappClient) {
            return res.status(503).json({ 
                error: 'WhatsApp is not connected. Please scan the QR code first.' 
            });
        }
        
        // Start processing in background and return immediately
        res.json({ 
            success: true, 
            message: 'Bulk sending started',
            total: contacts.length,
            estimatedTime: `${Math.ceil((contacts.length * delaySeconds) / 60)} minutes`
        });
        
    } catch (error) {
        console.error('Bulk send error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Stream-based bulk sending with Server-Sent Events
app.get('/api/send-bulk-stream', async (req, res) => {
    const contacts = JSON.parse(req.query.contacts || '[]');
    const delaySeconds = parseInt(req.query.delay) || 30;
    
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    if (!clientReady || !whatsappClient) {
        res.write(`data: ${JSON.stringify({ type: 'error', message: 'WhatsApp not connected' })}\n\n`);
        res.end();
        return;
    }
    
    let sent = 0;
    let failed = 0;
    
    for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        const { phone, message, buttons, footer } = contact;
        
        // Format message with buttons and footer
        const formattedMessage = formatMessageWithButtons(message, buttons, footer);
        
        try {
            const chatId = formatPhoneNumber(phone);
            
            // Check if registered
            const isRegistered = await whatsappClient.isRegisteredUser(chatId);
            
            if (!isRegistered) {
                failed++;
                res.write(`data: ${JSON.stringify({ 
                    type: 'result', 
                    index: i,
                    phone, 
                    success: false, 
                    error: 'Not on WhatsApp',
                    sent,
                    failed,
                    total: contacts.length
                })}\n\n`);
                continue;
            }
            
            // Send message with formatted buttons
            await whatsappClient.sendMessage(chatId, formattedMessage);
            sent++;
            
            res.write(`data: ${JSON.stringify({ 
                type: 'result', 
                index: i,
                phone, 
                success: true,
                sent,
                failed,
                total: contacts.length
            })}\n\n`);
            
            // Delay before next message (except for the last one)
            if (i < contacts.length - 1) {
                res.write(`data: ${JSON.stringify({ 
                    type: 'waiting', 
                    seconds: delaySeconds,
                    nextIndex: i + 1
                })}\n\n`);
                
                await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
            }
            
        } catch (error) {
            failed++;
            res.write(`data: ${JSON.stringify({ 
                type: 'result', 
                index: i,
                phone, 
                success: false, 
                error: error.message,
                sent,
                failed,
                total: contacts.length
            })}\n\n`);
        }
    }
    
    res.write(`data: ${JSON.stringify({ 
        type: 'complete', 
        sent, 
        failed, 
        total: contacts.length 
    })}\n\n`);
    
    res.end();
});

// Check if a number is on WhatsApp
app.post('/api/check-number', async (req, res) => {
    try {
        const { phone } = req.body;
        
        if (!clientReady || !whatsappClient) {
            return res.status(503).json({ error: 'WhatsApp not connected' });
        }
        
        const chatId = formatPhoneNumber(phone);
        const isRegistered = await whatsappClient.isRegisteredUser(chatId);
        
        res.json({ phone, registered: isRegistered });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Templates (stored in memory)
let templates = [];

app.get('/api/templates', (req, res) => {
    res.json({ templates });
});

app.post('/api/templates', (req, res) => {
    const { name, content, variables } = req.body;
    
    if (!name || !content) {
        return res.status(400).json({ error: 'Name and content are required' });
    }
    
    const template = {
        id: Date.now().toString(),
        name,
        content,
        variables: variables || [],
        createdAt: new Date().toISOString()
    };
    
    templates.push(template);
    res.json({ success: true, template });
});

app.delete('/api/templates/:id', (req, res) => {
    const { id } = req.params;
    templates = templates.filter(t => t.id !== id);
    res.json({ success: true });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Waiting for WhatsApp connection...');
});
