// Advanced Template Management

// Emoji collections
const emojis = {
    smileys: ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😋', '😎', '🤩', '🥳', '😏', '😒', '🙄', '😬', '😮', '🤔', '🤫', '🤭', '🤗', '🤯', '😱', '😴', '🤮', '🤧', '😷'],
    gestures: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '👊', '✊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '💪', '🦾'],
    hearts: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️', '😍', '🥰', '😘', '😻', '💑', '💏'],
    objects: ['📱', '💻', '🖥️', '📞', '☎️', '📧', '📨', '📩', '📬', '📭', '📮', '📦', '📫', '🏷️', '💼', '📁', '📂', '📅', '📆', '🗓️', '📇', '📈', '📉', '📊', '📋', '📌', '📍', '🔗', '✂️', '📎', '🖇️', '📐'],
    symbols: ['✅', '❌', '⭕', '❗', '❓', '⁉️', '‼️', '💯', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '▶️', '⏸️', '⏹️', '⏺️', '⏭️', '⏮️', '⏩', '⏪', '🔀', '🔁', '🔂', '🔃', '🔄', '🔙', '🔚']
};

// Template state
let currentTemplateType = 'text';
let currentVariables = [];
let currentReplyButtons = [];
let currentCtaButtons = [];

// Initialize template editor
document.addEventListener('DOMContentLoaded', () => {
    initTemplateEditor();
});

function initTemplateEditor() {
    // Type selection
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.addEventListener('click', () => selectTemplateType(btn.dataset.type));
    });

    // Formatting toolbar
    document.querySelectorAll('.format-btn[data-format]').forEach(btn => {
        btn.addEventListener('click', () => applyFormatting(btn.dataset.format));
    });

    // Emoji picker
    const emojiBtn = document.getElementById('emojiPickerBtn');
    const emojiPicker = document.getElementById('emojiPicker');
    
    if (emojiBtn && emojiPicker) {
        emojiBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const rect = emojiBtn.getBoundingClientRect();
            emojiPicker.style.display = emojiPicker.style.display === 'none' ? 'block' : 'none';
            emojiPicker.style.top = `${rect.bottom + 5}px`;
            emojiPicker.style.left = `${rect.left}px`;
            loadEmojis('smileys');
        });

        document.addEventListener('click', (e) => {
            if (!emojiPicker.contains(e.target) && e.target !== emojiBtn) {
                emojiPicker.style.display = 'none';
            }
        });

        document.querySelectorAll('.emoji-cat').forEach(cat => {
            cat.addEventListener('click', () => {
                document.querySelectorAll('.emoji-cat').forEach(c => c.classList.remove('active'));
                cat.classList.add('active');
                loadEmojis(cat.dataset.category);
            });
        });
    }

    // Variable handling
    const addVarBtn = document.getElementById('addVariableBtn');
    if (addVarBtn) {
        addVarBtn.addEventListener('click', showVariableModal);
    }

    document.querySelectorAll('.var-tag').forEach(tag => {
        tag.addEventListener('click', () => insertVariable(tag.dataset.var));
    });

    const addNewVarBtn = document.getElementById('addNewVariable');
    if (addNewVarBtn) {
        addNewVarBtn.addEventListener('click', showVariableModal);
    }

    // Variable modal
    const closeVarModal = document.getElementById('closeVariableModal');
    const cancelVar = document.getElementById('cancelVariable');
    const confirmVar = document.getElementById('confirmVariable');
    
    if (closeVarModal) closeVarModal.addEventListener('click', hideVariableModal);
    if (cancelVar) cancelVar.addEventListener('click', hideVariableModal);
    if (confirmVar) confirmVar.addEventListener('click', addCustomVariable);

    // Button type selection
    const buttonTypeSelect = document.getElementById('buttonType');
    if (buttonTypeSelect) {
        buttonTypeSelect.addEventListener('change', handleButtonTypeChange);
    }

    // Reply buttons
    const addReplyBtn = document.getElementById('addReplyButton');
    if (addReplyBtn) {
        addReplyBtn.addEventListener('click', addReplyButton);
    }

    // CTA buttons
    const addUrlBtn = document.getElementById('addUrlButton');
    const addCallBtn = document.getElementById('addCallButton');
    if (addUrlBtn) addUrlBtn.addEventListener('click', () => addCtaButton('url'));
    if (addCallBtn) addCallBtn.addEventListener('click', () => addCtaButton('call'));

    // Character count
    const templateContent = document.getElementById('templateContent');
    if (templateContent) {
        templateContent.addEventListener('input', () => {
            updateCharCount();
            updatePreview();
        });
    }

    // Other inputs that affect preview
    ['templateMediaUrl', 'templateFooter', 'templateName'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', updatePreview);
    });

    // Clear template
    const clearBtn = document.getElementById('clearTemplate');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearTemplate);
    }

    // Test preview
    const testBtn = document.getElementById('testPreview');
    if (testBtn) {
        testBtn.addEventListener('click', testPreviewWithSampleData);
    }

    // Filter templates
    const filterCat = document.getElementById('filterCategory');
    const searchInput = document.getElementById('searchTemplates');
    if (filterCat) filterCat.addEventListener('change', filterTemplates);
    if (searchInput) searchInput.addEventListener('input', filterTemplates);

    // Initialize first reply button remove handler
    initReplyButtonHandlers();
}

function selectTemplateType(type) {
    currentTemplateType = type;
    
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === type);
    });

    // Show/hide type-specific fields
    const mediaField = document.querySelector('.media-field');
    const locationFields = document.querySelector('.location-fields');
    const contactFields = document.querySelector('.contact-fields');

    if (mediaField) mediaField.style.display = (type === 'media' || type === 'document') ? 'block' : 'none';
    if (locationFields) locationFields.style.display = type === 'location' ? 'block' : 'none';
    if (contactFields) contactFields.style.display = type === 'contact' ? 'block' : 'none';

    updatePreview();
}

function applyFormatting(format) {
    const textarea = document.getElementById('templateContent');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);

    let formattedText;
    let wrapper;

    switch (format) {
        case 'bold':
            wrapper = '*';
            break;
        case 'italic':
            wrapper = '_';
            break;
        case 'strike':
            wrapper = '~';
            break;
        case 'mono':
            wrapper = '```';
            break;
        default:
            return;
    }

    if (selectedText) {
        formattedText = text.substring(0, start) + wrapper + selectedText + wrapper + text.substring(end);
        textarea.value = formattedText;
        textarea.setSelectionRange(start + wrapper.length, end + wrapper.length);
    } else {
        formattedText = text.substring(0, start) + wrapper + wrapper + text.substring(end);
        textarea.value = formattedText;
        textarea.setSelectionRange(start + wrapper.length, start + wrapper.length);
    }

    textarea.focus();
    updatePreview();
}

function loadEmojis(category) {
    const grid = document.getElementById('emojiGrid');
    if (!grid) return;

    grid.innerHTML = '';
    const emojiList = emojis[category] || emojis.smileys;

    emojiList.forEach(emoji => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = emoji;
        btn.addEventListener('click', () => insertEmoji(emoji));
        grid.appendChild(btn);
    });
}

function insertEmoji(emoji) {
    const textarea = document.getElementById('templateContent');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const text = textarea.value;
    textarea.value = text.substring(0, start) + emoji + text.substring(start);
    textarea.setSelectionRange(start + emoji.length, start + emoji.length);
    textarea.focus();
    
    document.getElementById('emojiPicker').style.display = 'none';
    updatePreview();
}

function showVariableModal() {
    const modal = document.getElementById('variableModal');
    if (modal) {
        modal.classList.add('active');
        document.getElementById('newVariableName').value = '';
        document.getElementById('newVariableDefault').value = '';
        document.getElementById('newVariableName').focus();
    }
}

function hideVariableModal() {
    const modal = document.getElementById('variableModal');
    if (modal) modal.classList.remove('active');
}

function addCustomVariable() {
    const nameInput = document.getElementById('newVariableName');
    const defaultInput = document.getElementById('newVariableDefault');
    
    const name = nameInput.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const defaultVal = defaultInput.value.trim();

    if (!name) {
        showToast('Please enter a variable name', 'error');
        return;
    }

    insertVariable(name);
    
    if (!currentVariables.find(v => v.name === name)) {
        currentVariables.push({ name, default: defaultVal });
        updateVariablesList();
    }

    hideVariableModal();
}

function insertVariable(varName) {
    const textarea = document.getElementById('templateContent');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const text = textarea.value;
    const varText = `{{${varName}}}`;
    
    textarea.value = text.substring(0, start) + varText + text.substring(start);
    textarea.setSelectionRange(start + varText.length, start + varText.length);
    textarea.focus();

    if (!currentVariables.find(v => v.name === varName)) {
        currentVariables.push({ name: varName, default: '' });
        updateVariablesList();
    }

    updatePreview();
}

function updateVariablesList() {
    const list = document.getElementById('variablesList');
    if (!list) return;

    if (currentVariables.length === 0) {
        list.innerHTML = '<small class="text-muted">No variables added yet</small>';
        return;
    }

    list.innerHTML = currentVariables.map((v, i) => `
        <div class="variable-item">
            <span class="var-name">{{${v.name}}}</span>
            <button type="button" class="remove-var" data-index="${i}" title="Remove">×</button>
        </div>
    `).join('');

    list.querySelectorAll('.remove-var').forEach(btn => {
        btn.addEventListener('click', () => {
            currentVariables.splice(parseInt(btn.dataset.index), 1);
            updateVariablesList();
        });
    });
}

function handleButtonTypeChange() {
    const type = document.getElementById('buttonType').value;
    const replySection = document.getElementById('replyButtonsSection');
    const ctaSection = document.getElementById('ctaButtonsSection');

    if (replySection) replySection.style.display = type === 'reply' ? 'block' : 'none';
    if (ctaSection) ctaSection.style.display = type === 'cta' ? 'block' : 'none';

    updatePreview();
}

function initReplyButtonHandlers() {
    document.querySelectorAll('.reply-btn-input').forEach(input => {
        input.addEventListener('input', updatePreview);
    });

    document.querySelectorAll('#replyButtonsList .remove-btn-item').forEach(btn => {
        btn.addEventListener('click', function() {
            if (document.querySelectorAll('#replyButtonsList .button-item').length > 1) {
                this.parentElement.remove();
                updatePreview();
            }
        });
    });
}

function addReplyButton() {
    const list = document.getElementById('replyButtonsList');
    if (!list) return;

    const count = list.querySelectorAll('.button-item').length;
    if (count >= 3) {
        showToast('Maximum 3 reply buttons allowed', 'warning');
        return;
    }

    const item = document.createElement('div');
    item.className = 'button-item';
    item.innerHTML = `
        <input type="text" class="reply-btn-input" placeholder="Button ${count + 1} text" maxlength="20">
        <button type="button" class="remove-btn-item" title="Remove">×</button>
    `;

    list.appendChild(item);

    item.querySelector('.reply-btn-input').addEventListener('input', updatePreview);
    item.querySelector('.remove-btn-item').addEventListener('click', function() {
        if (document.querySelectorAll('#replyButtonsList .button-item').length > 1) {
            item.remove();
            updatePreview();
        }
    });

    updatePreview();
}

function addCtaButton(type) {
    const list = document.getElementById('ctaButtonsList');
    if (!list) return;

    const count = list.querySelectorAll('.cta-button-item').length;
    if (count >= 2) {
        showToast('Maximum 2 CTA buttons allowed', 'warning');
        return;
    }

    const item = document.createElement('div');
    item.className = 'cta-button-item';
    item.dataset.ctaType = type;

    if (type === 'url') {
        item.innerHTML = `
            <div class="cta-header">
                <span class="cta-type">🔗 URL Button</span>
                <button type="button" class="remove-btn-item" title="Remove">×</button>
            </div>
            <div class="form-group">
                <input type="text" class="cta-label" placeholder="Button label (e.g., Visit Website)" maxlength="20">
            </div>
            <div class="form-group">
                <input type="text" class="cta-value" placeholder="https://example.com">
            </div>
        `;
    } else {
        item.innerHTML = `
            <div class="cta-header">
                <span class="cta-type">📞 Call Button</span>
                <button type="button" class="remove-btn-item" title="Remove">×</button>
            </div>
            <div class="form-group">
                <input type="text" class="cta-label" placeholder="Button label (e.g., Call Us)" maxlength="20">
            </div>
            <div class="form-group">
                <input type="text" class="cta-value" placeholder="+1234567890">
            </div>
        `;
    }

    list.appendChild(item);

    item.querySelectorAll('input').forEach(input => {
        input.addEventListener('input', updatePreview);
    });

    item.querySelector('.remove-btn-item').addEventListener('click', () => {
        item.remove();
        updatePreview();
    });

    updatePreview();
}

function updateCharCount() {
    const textarea = document.getElementById('templateContent');
    const counter = document.getElementById('charCount');
    if (textarea && counter) {
        counter.textContent = textarea.value.length;
    }
}

function updatePreview() {
    const previewText = document.getElementById('previewText');
    const previewMedia = document.getElementById('previewMedia');
    const previewBubble = document.getElementById('previewBubble');
    
    if (!previewText || !previewMedia || !previewBubble) return;

    const content = document.getElementById('templateContent')?.value || '';
    const mediaUrl = document.getElementById('templateMediaUrl')?.value || '';
    const footer = document.getElementById('templateFooter')?.value || '';
    const buttonType = document.getElementById('buttonType')?.value || '';

    // Format text for WhatsApp style
    let formattedText = content
        .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
        .replace(/_([^_]+)_/g, '<em>$1</em>')
        .replace(/~([^~]+)~/g, '<del>$1</del>')
        .replace(/```([^`]+)```/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');

    previewText.innerHTML = formattedText || 'Your message will appear here...';

    // Show media placeholder if needed
    if ((currentTemplateType === 'media' || currentTemplateType === 'document') && mediaUrl) {
        previewMedia.style.display = 'block';
        if (currentTemplateType === 'media' && (mediaUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i) || mediaUrl.includes('image'))) {
            previewMedia.innerHTML = `<img src="${mediaUrl}" onerror="this.parentElement.innerHTML='<div class=\\'placeholder\\'>🖼️</div>'" alt="Media">`;
        } else {
            previewMedia.innerHTML = '<div class="placeholder">📄</div>';
            previewMedia.classList.add('placeholder');
        }
    } else if (currentTemplateType === 'location') {
        previewMedia.style.display = 'block';
        previewMedia.innerHTML = '<div class="placeholder">📍</div>';
        previewMedia.classList.add('placeholder');
    } else {
        previewMedia.style.display = 'none';
        previewMedia.classList.remove('placeholder');
    }

    // Remove old footer and buttons
    const oldFooter = previewBubble.querySelector('.message-footer');
    const oldButtons = previewBubble.querySelector('.message-buttons');
    if (oldFooter) oldFooter.remove();
    if (oldButtons) oldButtons.remove();

    // Add footer
    if (footer) {
        const footerEl = document.createElement('div');
        footerEl.className = 'message-footer';
        footerEl.textContent = footer;
        previewBubble.querySelector('.message-time').before(footerEl);
    }

    // Add buttons preview
    if (buttonType) {
        const buttonsEl = document.createElement('div');
        buttonsEl.className = 'message-buttons';

        if (buttonType === 'reply') {
            document.querySelectorAll('#replyButtonsList .reply-btn-input').forEach(input => {
                if (input.value.trim()) {
                    const btn = document.createElement('div');
                    btn.className = 'preview-button';
                    btn.textContent = input.value;
                    buttonsEl.appendChild(btn);
                }
            });
        } else if (buttonType === 'cta') {
            document.querySelectorAll('#ctaButtonsList .cta-button-item').forEach(item => {
                const label = item.querySelector('.cta-label')?.value;
                if (label) {
                    const btn = document.createElement('div');
                    btn.className = `preview-button ${item.dataset.ctaType}-btn`;
                    btn.textContent = label;
                    buttonsEl.appendChild(btn);
                }
            });
        }

        if (buttonsEl.children.length > 0) {
            previewBubble.querySelector('.message-time').before(buttonsEl);
        }
    }
}

function testPreviewWithSampleData() {
    const sampleData = {
        name: 'John Doe',
        phone: '+1234567890',
        email: 'john@example.com',
        company: 'Acme Inc',
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const textarea = document.getElementById('templateContent');
    const previewText = document.getElementById('previewText');
    
    if (!textarea || !previewText) return;

    let content = textarea.value;
    
    // Replace variables with sample data
    content = content.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
        return sampleData[varName] || match;
    });

    // Format text
    content = content
        .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
        .replace(/_([^_]+)_/g, '<em>$1</em>')
        .replace(/~([^~]+)~/g, '<del>$1</del>')
        .replace(/```([^`]+)```/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');

    previewText.innerHTML = content || 'Your message will appear here...';
    showToast('Preview updated with sample data', 'success');
}

function clearTemplate() {
    document.getElementById('templateName').value = '';
    document.getElementById('templateContent').value = '';
    document.getElementById('templateMediaUrl').value = '';
    document.getElementById('templateFooter').value = '';
    document.getElementById('templateCategory').value = 'general';
    document.getElementById('buttonType').value = '';
    
    // Reset buttons
    document.getElementById('replyButtonsList').innerHTML = `
        <div class="button-item">
            <input type="text" class="reply-btn-input" placeholder="Button 1 text" maxlength="20">
            <button type="button" class="remove-btn-item" title="Remove">×</button>
        </div>
    `;
    document.getElementById('ctaButtonsList').innerHTML = '';
    document.getElementById('replyButtonsSection').style.display = 'none';
    document.getElementById('ctaButtonsSection').style.display = 'none';
    
    currentVariables = [];
    updateVariablesList();
    initReplyButtonHandlers();
    
    selectTemplateType('text');
    updateCharCount();
    updatePreview();
}

// Load templates from localStorage
function loadTemplates() {
    const saved = localStorage.getItem('whatsapp_templates_v2');
    if (saved) {
        state.templates = JSON.parse(saved);
        renderTemplates();
        updateTemplateSelect();
    }
}

// Save templates to localStorage
function saveTemplatesToStorage() {
    localStorage.setItem('whatsapp_templates_v2', JSON.stringify(state.templates));
}

// Save new template
function saveNewTemplate() {
    const name = document.getElementById('templateName')?.value.trim();
    const content = document.getElementById('templateContent')?.value.trim();
    const category = document.getElementById('templateCategory')?.value || 'general';
    const mediaUrl = document.getElementById('templateMediaUrl')?.value.trim();
    const footer = document.getElementById('templateFooter')?.value.trim();
    const buttonType = document.getElementById('buttonType')?.value;

    if (!name) {
        showToast('Please enter a template name', 'error');
        return;
    }

    if (!content && currentTemplateType !== 'location' && currentTemplateType !== 'contact') {
        showToast('Please enter message content', 'error');
        return;
    }

    // Collect buttons
    let buttons = [];
    if (buttonType === 'reply') {
        document.querySelectorAll('#replyButtonsList .reply-btn-input').forEach(input => {
            if (input.value.trim()) {
                buttons.push({ type: 'reply', text: input.value.trim() });
            }
        });
    } else if (buttonType === 'cta') {
        document.querySelectorAll('#ctaButtonsList .cta-button-item').forEach(item => {
            const label = item.querySelector('.cta-label')?.value.trim();
            const value = item.querySelector('.cta-value')?.value.trim();
            if (label && value) {
                buttons.push({
                    type: item.dataset.ctaType,
                    label,
                    value
                });
            }
        });
    }

    // Extract variables from content
    const variables = [];
    const varRegex = /\{\{(\w+)\}\}/g;
    let match;
    while ((match = varRegex.exec(content)) !== null) {
        if (!variables.includes(match[1])) {
            variables.push(match[1]);
        }
    }

    const template = {
        id: Date.now().toString(),
        name,
        type: currentTemplateType,
        category,
        content,
        mediaUrl,
        footer,
        buttons,
        buttonType,
        variables,
        createdAt: new Date().toISOString()
    };

    state.templates.push(template);
    saveTemplatesToStorage();
    renderTemplates();
    updateTemplateSelect();
    clearTemplate();

    showToast('Template saved successfully!', 'success');
}

// Render templates list
function renderTemplates(filter = {}) {
    const list = document.getElementById('templatesList');
    if (!list) return;

    let templates = state.templates;

    // Apply filters
    if (filter.category) {
        templates = templates.filter(t => t.category === filter.category);
    }
    if (filter.search) {
        const search = filter.search.toLowerCase();
        templates = templates.filter(t => 
            t.name.toLowerCase().includes(search) || 
            t.content.toLowerCase().includes(search)
        );
    }

    if (templates.length === 0) {
        list.innerHTML = '<p class="empty-state">No templates found</p>';
        return;
    }

    const typeIcons = {
        text: '📝',
        media: '🖼️',
        document: '📄',
        location: '📍',
        contact: '👤'
    };

    list.innerHTML = templates.map(template => `
        <div class="template-card" data-id="${template.id}">
            <span class="template-type-badge">${typeIcons[template.type] || '📝'}</span>
            <div class="template-category">${template.category}</div>
            <h4>${escapeHtml(template.name)}</h4>
            <div class="template-preview">${escapeHtml(template.content)}</div>
            <div class="template-meta">
                ${template.variables?.length ? `<span class="meta-item">📋 ${template.variables.length} variables</span>` : ''}
                ${template.buttons?.length ? `<span class="meta-item">🔘 ${template.buttons.length} buttons</span>` : ''}
                ${template.footer ? `<span class="meta-item">📎 Footer</span>` : ''}
            </div>
            <div class="template-actions">
                <button class="btn btn-secondary btn-small use-template">Use</button>
                <button class="btn btn-secondary btn-small edit-template">Edit</button>
                <button class="btn btn-danger btn-small delete-template">Delete</button>
            </div>
        </div>
    `).join('');

    // Add event listeners
    list.querySelectorAll('.use-template').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.template-card');
            const template = state.templates.find(t => t.id === card.dataset.id);
            if (template) useTemplate(template);
        });
    });

    list.querySelectorAll('.edit-template').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.template-card');
            const template = state.templates.find(t => t.id === card.dataset.id);
            if (template) editTemplate(template);
        });
    });

    list.querySelectorAll('.delete-template').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const card = e.target.closest('.template-card');
            deleteTemplate(card.dataset.id);
        });
    });
}

function filterTemplates() {
    const category = document.getElementById('filterCategory')?.value || '';
    const search = document.getElementById('searchTemplates')?.value || '';
    renderTemplates({ category, search });
}

// Use a template
function useTemplate(template) {
    if (elements.manualMessage) {
        // Format the complete message with buttons and footer included
        let fullMessage = template.content;
        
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
        
        elements.manualMessage.value = fullMessage;
    }
    switchTab('manual');
    showToast('Template loaded - buttons included in message', 'success');
}

// Edit a template
function editTemplate(template) {
    document.getElementById('templateName').value = template.name;
    document.getElementById('templateContent').value = template.content;
    document.getElementById('templateCategory').value = template.category || 'general';
    document.getElementById('templateMediaUrl').value = template.mediaUrl || '';
    document.getElementById('templateFooter').value = template.footer || '';

    selectTemplateType(template.type || 'text');

    // Load buttons
    if (template.buttonType) {
        document.getElementById('buttonType').value = template.buttonType;
        handleButtonTypeChange();

        if (template.buttonType === 'reply' && template.buttons) {
            const list = document.getElementById('replyButtonsList');
            list.innerHTML = '';
            template.buttons.forEach((btn, i) => {
                const item = document.createElement('div');
                item.className = 'button-item';
                item.innerHTML = `
                    <input type="text" class="reply-btn-input" placeholder="Button ${i + 1} text" maxlength="20" value="${escapeHtml(btn.text)}">
                    <button type="button" class="remove-btn-item" title="Remove">×</button>
                `;
                list.appendChild(item);
            });
            initReplyButtonHandlers();
        } else if (template.buttonType === 'cta' && template.buttons) {
            const list = document.getElementById('ctaButtonsList');
            list.innerHTML = '';
            template.buttons.forEach(btn => {
                addCtaButton(btn.type);
                const items = list.querySelectorAll('.cta-button-item');
                const lastItem = items[items.length - 1];
                lastItem.querySelector('.cta-label').value = btn.label;
                lastItem.querySelector('.cta-value').value = btn.value;
            });
        }
    }

    // Delete old template
    state.templates = state.templates.filter(t => t.id !== template.id);
    saveTemplatesToStorage();
    renderTemplates();

    updateCharCount();
    updatePreview();
    
    // Scroll to editor
    document.querySelector('.template-editor-advanced').scrollIntoView({ behavior: 'smooth' });
    
    showToast('Template loaded for editing', 'success');
}

// Delete a template
function deleteTemplate(id) {
    if (!confirm('Are you sure you want to delete this template?')) return;

    state.templates = state.templates.filter(t => t.id !== id);
    saveTemplatesToStorage();
    renderTemplates();
    updateTemplateSelect();
    showToast('Template deleted', 'success');
}

// Apply template to data
function applyTemplate(templateContent, data) {
    let result = templateContent;

    const regex = /\{\{(\w+)\}\}/g;
    result = result.replace(regex, (match, variable) => {
        const value = data.data?.[variable] ||
            data.data?.[variable.toLowerCase()] ||
            data[variable] ||
            data[variable.toLowerCase()] ||
            match;
        return value;
    });

    return result;
}

// Helper
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
