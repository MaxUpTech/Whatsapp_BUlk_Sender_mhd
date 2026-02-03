// Main Application Logic for WhatsApp Web Automation

// State
const state = {
    csvContacts: [],
    manualContacts: [],
    templates: [],
    connected: false,
    user: null,
    sending: false,
    abortController: null,
    messageDelay: 30
};

// DOM Elements
const elements = {
    // Connection
    connectionStatus: document.getElementById('connectionStatus'),
    qrSection: document.getElementById('qrSection'),
    qrLoading: document.getElementById('qrLoading'),
    qrCode: document.getElementById('qrCode'),
    qrImage: document.getElementById('qrImage'),
    connectedInfo: document.getElementById('connectedInfo'),
    logoutBtn: document.getElementById('logoutBtn'),
    mainApp: document.getElementById('mainApp'),
    
    // Tabs
    tabs: document.querySelectorAll('.tab'),
    tabContents: document.querySelectorAll('.tab-content'),
    
    // CSV Tab
    dropZone: document.getElementById('dropZone'),
    csvFile: document.getElementById('csvFile'),
    csvPreview: document.getElementById('csvPreview'),
    contactCount: document.getElementById('contactCount'),
    previewTable: document.getElementById('previewTable'),
    selectAll: document.getElementById('selectAll'),
    clearCsv: document.getElementById('clearCsv'),
    sendBulkBtn: document.getElementById('sendBulkBtn'),
    templateSelect: document.getElementById('templateSelect'),
    
    // Manual Tab
    manualPhone: document.getElementById('manualPhone'),
    manualMessage: document.getElementById('manualMessage'),
    addToList: document.getElementById('addToList'),
    sendSingle: document.getElementById('sendSingle'),
    bulkNumbers: document.getElementById('bulkNumbers'),
    bulkMessage: document.getElementById('bulkMessage'),
    addBulkToList: document.getElementById('addBulkToList'),
    manualList: document.getElementById('manualList'),
    manualCount: document.getElementById('manualCount'),
    manualTable: document.getElementById('manualTable'),
    selectAllManual: document.getElementById('selectAllManual'),
    clearManualList: document.getElementById('clearManualList'),
    sendManualBulkBtn: document.getElementById('sendManualBulkBtn'),
    
    // Templates Tab
    templateName: document.getElementById('templateName'),
    templateContent: document.getElementById('templateContent'),
    saveTemplate: document.getElementById('saveTemplate'),
    templatesList: document.getElementById('templatesList'),
    
    // Settings Tab
    messageDelay: document.getElementById('messageDelay'),
    settingsUserName: document.getElementById('settingsUserName'),
    settingsUserNumber: document.getElementById('settingsUserNumber'),
    restartConnection: document.getElementById('restartConnection'),
    disconnectBtn: document.getElementById('disconnectBtn'),
    
    // Progress
    progressSection: document.getElementById('progressSection'),
    progressTitle: document.getElementById('progressTitle'),
    progressFill: document.getElementById('progressFill'),
    sentCount: document.getElementById('sentCount'),
    failedCount: document.getElementById('failedCount'),
    pendingCount: document.getElementById('pendingCount'),
    waitingInfo: document.getElementById('waitingInfo'),
    waitSeconds: document.getElementById('waitSeconds'),
    waitFill: document.getElementById('waitFill'),
    cancelSending: document.getElementById('cancelSending'),
    progressActions: document.getElementById('progressActions'),
    exportResults: document.getElementById('exportResults'),
    closeProgress: document.getElementById('closeProgress'),
    
    // Toast
    toastContainer: document.getElementById('toastContainer')
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadTemplates();
    loadSettings();
    setupEventListeners();
    checkWhatsAppStatus();
    
    // Poll for status every 3 seconds
    setInterval(checkWhatsAppStatus, 3000);
});

// Check WhatsApp connection status
async function checkWhatsAppStatus() {
    try {
        const response = await fetch('/api/whatsapp/status');
        const data = await response.json();
        
        if (data.ready) {
            setConnected(true, data.user);
        } else if (data.qrCode) {
            showQRCode(data.qrCode);
        } else {
            setConnected(false);
        }
    } catch (error) {
        console.error('Status check error:', error);
    }
}

function setConnected(connected, user = null) {
    state.connected = connected;
    state.user = user;
    
    if (connected) {
        elements.connectionStatus.className = 'connection-status connected';
        elements.connectionStatus.querySelector('.status-text').textContent = 
            user ? `Connected: ${user.name}` : 'Connected';
        
        elements.qrLoading.style.display = 'none';
        elements.qrCode.style.display = 'none';
        elements.connectedInfo.style.display = 'block';
        elements.connectedInfo.querySelector('.user-name').textContent = user?.name || 'Connected';
        elements.connectedInfo.querySelector('.user-number').textContent = user?.number ? `+${user.number}` : '';
        
        elements.mainApp.style.display = 'block';
        
        // Update settings tab
        elements.settingsUserName.textContent = user?.name || '-';
        elements.settingsUserNumber.textContent = user?.number ? `+${user.number}` : '-';
    } else {
        elements.connectionStatus.className = 'connection-status disconnected';
        elements.connectionStatus.querySelector('.status-text').textContent = 'Disconnected';
        
        elements.connectedInfo.style.display = 'none';
        elements.mainApp.style.display = 'none';
    }
}

function showQRCode(qrDataUrl) {
    elements.qrLoading.style.display = 'none';
    elements.qrCode.style.display = 'block';
    elements.qrImage.src = qrDataUrl;
    elements.connectedInfo.style.display = 'none';
}

// Event Listeners Setup
function setupEventListeners() {
    // Tab switching
    elements.tabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });
    
    // WhatsApp connection
    elements.logoutBtn.addEventListener('click', logout);
    elements.restartConnection?.addEventListener('click', restartConnection);
    elements.disconnectBtn?.addEventListener('click', logout);
    
    // CSV upload
    elements.dropZone.addEventListener('dragover', handleDragOver);
    elements.dropZone.addEventListener('dragleave', handleDragLeave);
    elements.dropZone.addEventListener('drop', handleDrop);
    elements.csvFile.addEventListener('change', handleFileSelect);
    elements.clearCsv.addEventListener('click', clearCsvContacts);
    elements.selectAll.addEventListener('change', toggleSelectAllCsv);
    elements.sendBulkBtn.addEventListener('click', sendCsvMessages);
    elements.templateSelect.addEventListener('change', applyTemplateToCSV);
    
    // Manual entry
    elements.addToList.addEventListener('click', addManualContact);
    elements.sendSingle.addEventListener('click', sendSingleMessage);
    elements.addBulkToList.addEventListener('click', addBulkContacts);
    elements.clearManualList.addEventListener('click', clearManualContacts);
    elements.selectAllManual.addEventListener('change', toggleSelectAllManual);
    elements.sendManualBulkBtn.addEventListener('click', sendManualMessages);
    
    // Templates
    elements.saveTemplate.addEventListener('click', saveNewTemplate);
    
    // Settings
    elements.messageDelay?.addEventListener('change', saveSettings);
    
    // Progress
    elements.cancelSending.addEventListener('click', cancelSending);
    elements.exportResults.addEventListener('click', exportResults);
    elements.closeProgress.addEventListener('click', closeProgress);
}

// Settings
function loadSettings() {
    const saved = localStorage.getItem('whatsapp_settings_v2');
    if (saved) {
        const settings = JSON.parse(saved);
        state.messageDelay = settings.messageDelay || 30;
        if (elements.messageDelay) {
            elements.messageDelay.value = state.messageDelay;
        }
    }
}

function saveSettings() {
    state.messageDelay = parseInt(elements.messageDelay?.value) || 30;
    if (state.messageDelay < 10) state.messageDelay = 10;
    localStorage.setItem('whatsapp_settings_v2', JSON.stringify({
        messageDelay: state.messageDelay
    }));
}

// WhatsApp Connection
async function logout() {
    if (confirm('Are you sure you want to disconnect WhatsApp?')) {
        try {
            await fetch('/api/whatsapp/logout', { method: 'POST' });
            setConnected(false);
            elements.qrLoading.style.display = 'block';
            elements.qrCode.style.display = 'none';
            showToast('Disconnected from WhatsApp', 'success');
        } catch (error) {
            showToast('Error disconnecting', 'error');
        }
    }
}

async function restartConnection() {
    try {
        await fetch('/api/whatsapp/restart', { method: 'POST' });
        setConnected(false);
        elements.qrLoading.style.display = 'block';
        elements.qrCode.style.display = 'none';
        showToast('Restarting WhatsApp connection...', 'success');
    } catch (error) {
        showToast('Error restarting connection', 'error');
    }
}

// Tab Switching
function switchTab(tabName) {
    elements.tabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabName);
    });
    
    elements.tabContents.forEach(content => {
        content.classList.toggle('active', content.id === `${tabName}-tab`);
    });
}

// CSV Preview Update
function updateCsvPreview() {
    const tbody = elements.previewTable.querySelector('tbody');
    tbody.innerHTML = '';
    
    state.csvContacts.forEach((contact, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" data-index="${index}" ${contact.selected ? 'checked' : ''}></td>
            <td>${escapeHtml(contact.phone)}</td>
            <td class="message-cell" title="${escapeHtml(contact.message)}">${escapeHtml(contact.message)}</td>
            <td><span class="status status-${contact.status}">${contact.status}</span></td>
        `;
        
        row.querySelector('input[type="checkbox"]').addEventListener('change', (e) => {
            state.csvContacts[index].selected = e.target.checked;
            updateSelectAllState();
        });
        
        tbody.appendChild(row);
    });
    
    elements.contactCount.textContent = state.csvContacts.length;
    elements.csvPreview.style.display = state.csvContacts.length > 0 ? 'block' : 'none';
    updateSelectAllState();
}

function updateSelectAllState() {
    const allSelected = state.csvContacts.every(c => c.selected);
    const someSelected = state.csvContacts.some(c => c.selected);
    elements.selectAll.checked = allSelected;
    elements.selectAll.indeterminate = someSelected && !allSelected;
}

function toggleSelectAllCsv() {
    const checked = elements.selectAll.checked;
    state.csvContacts.forEach(c => c.selected = checked);
    updateCsvPreview();
}

function clearCsvContacts() {
    state.csvContacts = [];
    elements.csvFile.value = '';
    updateCsvPreview();
}

// Manual Contacts Functions
function addManualContact() {
    const phone = elements.manualPhone.value.trim();
    const message = elements.manualMessage.value.trim();
    
    if (!phone) {
        showToast('Please enter a phone number', 'error');
        return;
    }
    
    if (!message) {
        showToast('Please enter a message', 'error');
        return;
    }
    
    state.manualContacts.push({
        phone,
        message,
        selected: true,
        status: 'pending'
    });
    
    elements.manualPhone.value = '';
    elements.manualMessage.value = '';
    updateManualList();
    showToast('Contact added to list', 'success');
}

function addBulkContacts() {
    const numbers = elements.bulkNumbers.value.trim().split('\n').filter(n => n.trim());
    const message = elements.bulkMessage.value.trim();
    
    if (numbers.length === 0) {
        showToast('Please enter phone numbers', 'error');
        return;
    }
    
    if (!message) {
        showToast('Please enter a message', 'error');
        return;
    }
    
    numbers.forEach(phone => {
        state.manualContacts.push({
            phone: phone.trim(),
            message,
            selected: true,
            status: 'pending'
        });
    });
    
    elements.bulkNumbers.value = '';
    elements.bulkMessage.value = '';
    updateManualList();
    showToast(`${numbers.length} contacts added to list`, 'success');
}

function updateManualList() {
    const tbody = elements.manualTable.querySelector('tbody');
    tbody.innerHTML = '';
    
    state.manualContacts.forEach((contact, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" data-index="${index}" ${contact.selected ? 'checked' : ''}></td>
            <td>${escapeHtml(contact.phone)}</td>
            <td class="message-cell" title="${escapeHtml(contact.message)}">${escapeHtml(contact.message)}</td>
            <td><span class="status status-${contact.status}">${contact.status}</span></td>
            <td><button class="delete-btn" data-index="${index}">Remove</button></td>
        `;
        
        row.querySelector('input[type="checkbox"]').addEventListener('change', (e) => {
            state.manualContacts[index].selected = e.target.checked;
        });
        
        row.querySelector('.delete-btn').addEventListener('click', () => {
            state.manualContacts.splice(index, 1);
            updateManualList();
        });
        
        tbody.appendChild(row);
    });
    
    elements.manualCount.textContent = state.manualContacts.length;
    elements.manualList.style.display = state.manualContacts.length > 0 ? 'block' : 'none';
}

function toggleSelectAllManual() {
    const checked = elements.selectAllManual.checked;
    state.manualContacts.forEach(c => c.selected = checked);
    updateManualList();
}

function clearManualContacts() {
    state.manualContacts = [];
    updateManualList();
}

// Sending Functions
async function sendSingleMessage() {
    const phone = elements.manualPhone.value.trim();
    const message = elements.manualMessage.value.trim();
    
    if (!phone || !message) {
        showToast('Please enter phone number and message', 'error');
        return;
    }
    
    if (!state.connected) {
        showToast('WhatsApp is not connected', 'error');
        return;
    }
    
    elements.sendSingle.disabled = true;
    elements.sendSingle.textContent = 'Sending...';
    
    // Get current template buttons if any (from the active template in state)
    const activeTemplate = state.activeTemplate || null;
    const buttons = activeTemplate?.buttons || [];
    const footer = activeTemplate?.footer || '';
    
    try {
        const response = await fetch('/api/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, message, buttons, footer })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Message sent successfully!', 'success');
            elements.manualPhone.value = '';
            elements.manualMessage.value = '';
            state.activeTemplate = null;
        } else {
            showToast(`Failed to send: ${data.error}`, 'error');
        }
    } catch (error) {
        showToast('Error sending message', 'error');
    } finally {
        elements.sendSingle.disabled = false;
        elements.sendSingle.textContent = 'Send Now';
    }
}

async function sendCsvMessages() {
    const selectedContacts = state.csvContacts.filter(c => c.selected && c.status === 'pending');
    if (selectedContacts.length === 0) {
        showToast('No contacts selected', 'error');
        return;
    }
    await sendBulkMessages(selectedContacts, state.csvContacts, updateCsvPreview);
}

async function sendManualMessages() {
    const selectedContacts = state.manualContacts.filter(c => c.selected && c.status === 'pending');
    if (selectedContacts.length === 0) {
        showToast('No contacts selected', 'error');
        return;
    }
    await sendBulkMessages(selectedContacts, state.manualContacts, updateManualList);
}

async function sendBulkMessages(selectedContacts, allContacts, updateFn) {
    if (!state.connected) {
        showToast('WhatsApp is not connected', 'error');
        return;
    }
    
    state.sending = true;
    const delay = state.messageDelay;
    
    showProgress(selectedContacts.length);
    
    // Prepare contacts data with buttons and footer
    const contactsData = selectedContacts.map(c => ({
        phone: c.phone,
        message: c.message,
        buttons: c.buttons || [],
        footer: c.footer || ''
    }));
    
    // Use Server-Sent Events for streaming updates
    const params = new URLSearchParams({
        contacts: JSON.stringify(contactsData),
        delay: delay
    });
    
    try {
        const eventSource = new EventSource(`/api/send-bulk-stream?${params}`);
        
        state.abortController = { close: () => eventSource.close() };
        
        eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);
            
            if (data.type === 'result') {
                // Find and update the contact
                const contact = selectedContacts[data.index];
                if (contact) {
                    contact.status = data.success ? 'sent' : 'failed';
                    if (data.error) contact.error = data.error;
                }
                
                updateProgress(data.sent, data.failed, data.total);
                updateFn();
                
                elements.waitingInfo.style.display = 'none';
            } else if (data.type === 'waiting') {
                showWaiting(data.seconds);
            } else if (data.type === 'complete') {
                eventSource.close();
                state.sending = false;
                finishProgress();
                
                if (data.sent > 0) {
                    showToast(`${data.sent} message(s) sent successfully`, 'success');
                }
                if (data.failed > 0) {
                    showToast(`${data.failed} message(s) failed`, 'error');
                }
            } else if (data.type === 'error') {
                eventSource.close();
                state.sending = false;
                showToast(data.message, 'error');
                closeProgress();
            }
        };
        
        eventSource.onerror = () => {
            eventSource.close();
            state.sending = false;
            finishProgress();
        };
        
    } catch (error) {
        state.sending = false;
        showToast('Error sending messages', 'error');
        closeProgress();
    }
}

// Progress Functions
function showProgress(total) {
    elements.progressSection.style.display = 'block';
    elements.progressActions.style.display = 'none';
    elements.cancelSending.style.display = 'inline-flex';
    elements.progressTitle.textContent = 'Sending Messages...';
    elements.pendingCount.textContent = total;
    elements.sentCount.textContent = 0;
    elements.failedCount.textContent = 0;
    elements.progressFill.style.width = '0%';
    elements.waitingInfo.style.display = 'none';
}

function updateProgress(sent, failed, total) {
    const completed = sent + failed;
    const percent = (completed / total) * 100;
    
    elements.progressFill.style.width = `${percent}%`;
    elements.sentCount.textContent = sent;
    elements.failedCount.textContent = failed;
    elements.pendingCount.textContent = total - completed;
}

function showWaiting(seconds) {
    elements.waitingInfo.style.display = 'block';
    elements.waitSeconds.textContent = seconds;
    
    // Animate the wait bar
    elements.waitFill.style.transition = 'none';
    elements.waitFill.style.width = '0%';
    
    setTimeout(() => {
        elements.waitFill.style.transition = `width ${seconds}s linear`;
        elements.waitFill.style.width = '100%';
    }, 50);
}

function finishProgress() {
    elements.progressActions.style.display = 'flex';
    elements.cancelSending.style.display = 'none';
    elements.progressTitle.textContent = 'Sending Complete';
    elements.waitingInfo.style.display = 'none';
}

function cancelSending() {
    if (state.abortController) {
        state.abortController.close();
    }
    state.sending = false;
    finishProgress();
    showToast('Sending cancelled', 'warning');
}

function closeProgress() {
    elements.progressSection.style.display = 'none';
}

function exportResults() {
    const contacts = [...state.csvContacts, ...state.manualContacts].filter(c => c.status !== 'pending');
    
    if (contacts.length === 0) {
        showToast('No results to export', 'error');
        return;
    }
    
    const csv = [
        ['Phone', 'Message', 'Status', 'Error'].join(','),
        ...contacts.map(c => [
            `"${c.phone}"`,
            `"${c.message.replace(/"/g, '""')}"`,
            c.status,
            `"${c.error || ''}"`
        ].join(','))
    ].join('\n');
    
    downloadFile(csv, 'whatsapp_results.csv', 'text/csv');
}

// Template Functions
function updateTemplateSelect() {
    elements.templateSelect.innerHTML = '<option value="">Use message from CSV</option>';
    state.templates.forEach(template => {
        const option = document.createElement('option');
        option.value = template.id;
        option.textContent = template.name;
        elements.templateSelect.appendChild(option);
    });
}

function applyTemplateToCSV() {
    const templateId = elements.templateSelect.value;
    if (!templateId) return;
    
    const template = state.templates.find(t => t.id === templateId);
    if (!template) return;
    
    state.csvContacts.forEach(contact => {
        // Apply template variables
        let fullMessage = applyTemplate(template.content, contact);
        
        // Add buttons as text
        if (template.buttons && template.buttons.length > 0) {
            fullMessage += '\n\n';
            
            const replyButtons = template.buttons.filter(b => b.type === 'reply');
            const ctaButtons = template.buttons.filter(b => b.type === 'url' || b.type === 'call');
            
            if (replyButtons.length > 0) {
                fullMessage += '📋 *Reply Options:*\n';
                replyButtons.forEach((btn, i) => {
                    fullMessage += `▪️ Reply *${i + 1}* for "${btn.text}"\n`;
                });
            }
            
            if (ctaButtons.length > 0) {
                ctaButtons.forEach(btn => {
                    if (btn.type === 'url') {
                        fullMessage += `\n🔗 *${btn.label}:* ${btn.value}`;
                    } else if (btn.type === 'call') {
                        fullMessage += `\n📞 *${btn.label}:* ${btn.value}`;
                    }
                });
            }
        }
        
        // Add footer
        if (template.footer) {
            fullMessage += `\n\n_${template.footer}_`;
        }
        
        contact.message = fullMessage;
    });
    
    updateCsvPreview();
    showToast('Template applied with buttons', 'success');
}

// Utility Functions
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}
