// CSV Parsing and Handling

// Drag and Drop handlers
function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.dropZone.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.dropZone.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    elements.dropZone.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processFile(file);
    }
}

function processFile(file) {
    if (!file.name.endsWith('.csv')) {
        showToast('Please upload a CSV file', 'error');
        return;
    }
    
    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            if (results.errors.length > 0) {
                console.warn('CSV parsing warnings:', results.errors);
            }
            
            processCSVData(results.data, results.meta.fields);
        },
        error: function(error) {
            showToast('Error parsing CSV file', 'error');
            console.error('CSV parse error:', error);
        }
    });
}

function processCSVData(data, fields) {
    // Normalize field names to lowercase
    const normalizedFields = fields.map(f => f.toLowerCase().trim());
    
    // Try to find phone and message columns
    const phoneIndex = findColumnIndex(normalizedFields, ['phone', 'msisdn', 'number', 'mobile', 'phonenumber', 'phone_number', 'tel', 'telephone']);
    const messageIndex = findColumnIndex(normalizedFields, ['message', 'msg', 'text', 'content', 'body']);
    const nameIndex = findColumnIndex(normalizedFields, ['name', 'fullname', 'full_name', 'firstname', 'first_name']);
    
    if (phoneIndex === -1) {
        showToast('Could not find phone column in CSV. Expected columns: phone, msisdn, number, mobile', 'error');
        return;
    }
    
    // Get original field names (preserving case)
    const phoneField = fields[phoneIndex];
    const messageField = messageIndex !== -1 ? fields[messageIndex] : null;
    const nameField = nameIndex !== -1 ? fields[nameIndex] : null;
    
    // Process rows
    state.csvContacts = data.map(row => {
        const contact = {
            phone: String(row[phoneField] || '').trim(),
            message: messageField ? String(row[messageField] || '').trim() : '',
            selected: true,
            status: 'pending',
            // Store all original data for template variables
            data: {}
        };
        
        // Store all fields as potential template variables
        fields.forEach(field => {
            contact.data[field.toLowerCase()] = row[field];
        });
        
        // Also store with original case
        Object.assign(contact.data, row);
        
        // Store name separately if found
        if (nameField && row[nameField]) {
            contact.name = row[nameField];
        }
        
        return contact;
    }).filter(c => c.phone); // Filter out rows without phone numbers
    
    if (state.csvContacts.length === 0) {
        showToast('No valid contacts found in CSV', 'error');
        return;
    }
    
    // Check if we have messages
    const hasMessages = state.csvContacts.some(c => c.message);
    if (!hasMessages) {
        showToast('No message column found. Please select a template or ensure your CSV has a "message" column.', 'warning');
    }
    
    updateCsvPreview();
    updateTemplateSelect();
    showToast(`Loaded ${state.csvContacts.length} contacts`, 'success');
}

function findColumnIndex(fields, possibleNames) {
    for (const name of possibleNames) {
        const index = fields.indexOf(name);
        if (index !== -1) return index;
    }
    return -1;
}

// Export contacts to CSV
function exportContactsToCSV(contacts, filename = 'contacts.csv') {
    const headers = ['phone', 'message', 'status'];
    const rows = contacts.map(c => [
        c.phone,
        `"${(c.message || '').replace(/"/g, '""')}"`,
        c.status
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    downloadFile(csv, filename, 'text/csv');
}
