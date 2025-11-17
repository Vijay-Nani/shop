const STORAGE_KEY = 'vijayShopItems';

/**
 * --- UTILITY FUNCTIONS ---
 * Stores data and retrieves data from localStorage.
 */
const getItems = () => {
    const itemsJson = localStorage.getItem(STORAGE_KEY);
    // Parse JSON or return an empty array if null/invalid
    return itemsJson ? JSON.parse(itemsJson) : [];
};

const saveItems = (items) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};


/**
 * --- RENDERING FUNCTIONS (Main Page) ---
 */

// Draws a single item in the list
const createItemElement = (item) => {
    const li = document.createElement('li');
    li.className = 'item-list-item';
    li.dataset.id = item.id;
    li.style.display = 'flex'; // Ensure visibility for filtering

    // Placeholder image is used if no image URL is stored
    li.innerHTML = `
        <img src="${item.imageUrl || 'placeholder.png'}" alt="${item.name}" class="item-image">
        <div class="item-details">${item.name}</div>
        <div class="item-actions">
            <input type="checkbox" class="item-checkbox" ${item.selected ? 'checked' : ''} onchange="toggleItemSelection('${item.id}', this.checked)">
            <button class="button delete-btn" onclick="deleteItem('${item.id}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    return li;
};

// Renders the entire list and updates the selected count
const renderItemList = () => {
    const itemList = document.getElementById('itemList');
    if (!itemList) return; // Only execute on index.html

    itemList.innerHTML = '';
    const items = getItems();
    let selectedCount = 0;

    items.forEach(item => {
        itemList.appendChild(createItemElement(item));
        if (item.selected) {
            selectedCount++;
        }
    });

    // Update the counter in the 'View Selected' button
    document.getElementById('selectedCount').textContent = selectedCount;
};


/**
 * --- ITEM MANAGEMENT FUNCTIONS (Main Page) ---
 */

// Handles adding a new item
const addItem = (e) => {
    e.preventDefault();

    const itemNameInput = document.getElementById('itemName');
    const itemImageInput = document.getElementById('itemImage');

    const name = itemNameInput.value.trim();
    if (!name) return;

    let imageUrl = '';
    
    // Check if an image was uploaded (either file or camera capture)
    if (itemImageInput.files && itemImageInput.files[0]) {
        // Use URL.createObjectURL to create a temporary URL for display
        // Note: This URL is only valid for the current browser session.
        imageUrl = URL.createObjectURL(itemImageInput.files[0]);
    }

    const items = getItems();
    const newItem = {
        id: Date.now().toString(), // Simple unique ID
        name: name,
        imageUrl: imageUrl,
        selected: false,
        timestamp: new Date().toLocaleString() // For Excel export context
    };

    items.push(newItem);
    saveItems(items);
    renderItemList();

    // Reset form
    document.getElementById('addItemForm').reset();
};

// Toggles the 'selected' status of an item
const toggleItemSelection = (id, isChecked) => {
    const items = getItems();
    const item = items.find(i => i.id === id);
    if (item) {
        item.selected = isChecked;
        saveItems(items);
        renderItemList(); // Re-render to update the count
    }
};

// Deletes an item from the list
const deleteItem = (id) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    let items = getItems();
    items = items.filter(item => item.id !== id);
    saveItems(items);
    renderItemList();
};

// Filters items based on search input
const filterItems = () => {
    const searchInput = document.getElementById('searchInput');
    const filter = searchInput.value.toUpperCase();
    const ul = document.getElementById('itemList');
    const items = ul.getElementsByTagName('li');

    for (let i = 0; i < items.length; i++) {
        const itemDetails = items[i].querySelector('.item-details');
        if (itemDetails) {
            const textValue = itemDetails.textContent || itemDetails.innerText;
            if (textValue.toUpperCase().indexOf(filter) > -1) {
                items[i].style.display = 'flex';
            } else {
                items[i].style.display = 'none';
            }
        }
    }
};


/**
 * --- RENDERING FUNCTIONS (Selected Page) ---
 */

const renderSelectedItems = () => {
    const selectedItemList = document.getElementById('selectedItemList');
    const itemsTitle = document.getElementById('selectedItemsTitle');
    const emptyMessage = document.getElementById('emptyMessage');
    if (!selectedItemList) return; // Only execute on selected.html

    const selectedItems = getItems().filter(item => item.selected);
    selectedItemList.innerHTML = '';

    if (selectedItems.length === 0) {
        emptyMessage.style.display = 'block';
        selectedItemList.style.display = 'none';
    } else {
        emptyMessage.style.display = 'none';
        selectedItemList.style.display = 'block';
        selectedItems.forEach(item => {
            const li = document.createElement('li');
            li.className = 'item-list-item';
            // Only show image and name on this page
            li.innerHTML = `
                <img src="${item.imageUrl || 'placeholder.png'}" alt="${item.name}" class="item-image">
                <div class="item-details">${item.name}</div>
            `;
            selectedItemList.appendChild(li);
        });
    }
    itemsTitle.innerHTML = `<i class="fas fa-check-double"></i> Your Selected Items (${selectedItems.length})`;
};


/**
 * --- SHARE & EXPORT FUNCTIONS (Selected Page) ---
 */

const getSelectedItemsNames = () => {
    return getItems()
        .filter(item => item.selected)
        .map(item => item.name);
};

// 1. Export to Excel (.xlsx) using SheetJS
const exportToExcel = () => {
    const selectedItems = getItems().filter(item => item.selected);
    if (selectedItems.length === 0) {
        alert("Please select items before exporting to Excel.");
        return;
    }

    // Data structure for the Excel file
    const data = [
        ["Item Name", "Date/Time Added", "Item ID"], // Header row
        ...selectedItems.map(item => [item.name, item.timestamp, item.id])
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Selected Items");

    // Generate and download the file
    XLSX.writeFile(workbook, "Syam_Shop_Selected_Items.xlsx");
};

// 2. Export to Notepad (.txt)
const exportToNotepad = () => {
    const itemsNames = getSelectedItemsNames();
    if (itemsNames.length === 0) {
        alert("Please select items before downloading a TXT file.");
        return;
    }

    const fileContent = "Vijay Shop - Selected Items:\n\n" + itemsNames.join('\n');
    const blob = new Blob([fileContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    // Create a temporary link and click it to trigger the download
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Syam_Shop_Selected_Items.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// 3. Share via WhatsApp
const shareViaWhatsApp = () => {
    const itemsNames = getSelectedItemsNames();
    if (itemsNames.length === 0) {
        alert("Please select items before sharing via WhatsApp.");
        return;
    }

    const header = "🛒 *Vijay Shop - Selected Items:*\n\n";
    const itemList = itemsNames.map((name, index) => `${index + 1}. ${name}`).join('\n');
    const footer = "\n\n_Generated by Syam Shop App_";

    const fullMessage = header + itemList + footer;

    // Encode the message for the URL
    const encodedMessage = encodeURIComponent(fullMessage);

    // WhatsApp URL scheme
    const whatsappUrl = `https://wa.me/?text=${encodedMessage}`;

    // Open WhatsApp
    window.open(whatsappUrl, '_blank');
};


/**
 * --- INITIALIZATION ---
 */

document.addEventListener('DOMContentLoaded', () => {
    // Check which page we are on and run the appropriate setup function
    const path = window.location.pathname;

    if (path.includes('selected.html')) {
        renderSelectedItems();
        // Expose global functions for the buttons on this page
        window.exportToExcel = exportToExcel;
        window.exportToNotepad = exportToNotepad;
        window.shareViaWhatsApp = shareViaWhatsApp;
    } else {
        // Default to index.html logic
        renderItemList();
        
        // Setup event listeners for the main page
        const addItemForm = document.getElementById('addItemForm');
        if (addItemForm) {
            addItemForm.addEventListener('submit', addItem);
        }

        // Expose global functions for the main page
        window.toggleItemSelection = toggleItemSelection;
        window.deleteItem = deleteItem;
        window.filterItems = filterItems;
    }
});